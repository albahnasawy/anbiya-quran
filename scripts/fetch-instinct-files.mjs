import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import * as cheerio from 'cheerio';

const ROOT_DIR = process.cwd();
const SOURCES_PATH = path.join(ROOT_DIR, 'data', 'sources.json');
const RAW_HTML_DIR = path.join(ROOT_DIR, 'data', 'raw-html');
const MANIFEST_PATH = path.join(ROOT_DIR, 'data', 'raw-manifest.json');

const FORCE = process.argv.includes('--force');
const CONCURRENCY = 3;
const MAX_RETRIES = 2;

const BROWSER_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
];

function findBrowserExecutable() {
  for (const candidate of BROWSER_CANDIDATES) {
    if (fsSync.existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error('No local Chrome or Edge executable found.');
}

function padOrder(order) {
  return String(order).padStart(2, '0');
}

function extractHtmlMeta(html) {
  const $ = cheerio.load(html);
  const title = $('title').first().text().replace(/\s+/g, ' ').trim();
  const h1 = $('h1').first().text().replace(/\s+/g, ' ').trim();
  const textChars = $('body').text().replace(/\s+/g, ' ').trim().length;
  return { title, h1, textChars };
}

async function fetchSingleFile(context, entry) {
  const fileName = `${padOrder(entry.order)}-${entry.id}.html`;
  const outPath = path.join(RAW_HTML_DIR, fileName);

  if (!FORCE && fsSync.existsSync(outPath)) {
    const stat = await fs.stat(outPath);
    if (stat.size > 2000) {
      const existingHtml = await fs.readFile(outPath, 'utf8');
      const meta = extractHtmlMeta(existingHtml);
      if (meta.h1) {
        return {
          ...entry,
          file: `data/raw-html/${fileName}`,
          ...meta,
          htmlBytes: Buffer.byteLength(existingHtml, 'utf8'),
          cached: true,
        };
      }
    }
  }

  let lastError;
  for (let attempt = 1; attempt <= MAX_RETRIES + 1; attempt++) {
    const page = await context.newPage();
    let fallbackPage = null;
    try {
      await page.goto(entry.url, { waitUntil: 'domcontentloaded', timeout: 35000 });
      const iframeLocator = page.locator('iframe[src*="instinctusercontent.com"]').first();
      await iframeLocator.waitFor({ state: 'attached', timeout: 35000 });
      const iframeSrc = await iframeLocator.getAttribute('src');

      let html = '';
      const deadline = Date.now() + 30000;
      let targetFrame = null;
      while (Date.now() < deadline) {
        targetFrame = page.frames().find((f) => f.url().includes('instinctusercontent.com'));
        if (targetFrame) break;
        await page.waitForTimeout(250);
      }

      if (targetFrame) {
        try {
          await targetFrame.waitForSelector('h1', { timeout: 30000 });
          await targetFrame.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
          html = await targetFrame.content();
        } catch {
          html = '';
        }
      }

      if (!html || Buffer.byteLength(html, 'utf8') < 2000 || !extractHtmlMeta(html).h1) {
        if (!iframeSrc) {
          throw new Error(`Missing iframeSrc for ${entry.url}`);
        }
        fallbackPage = await context.newPage();
        await fallbackPage.goto(iframeSrc, { waitUntil: 'domcontentloaded', timeout: 35000 });
        await fallbackPage.waitForSelector('h1', { timeout: 30000 });
        html = await fallbackPage.content();
      }

      const meta = extractHtmlMeta(html);
      const htmlBytes = Buffer.byteLength(html, 'utf8');
      if (htmlBytes < 2000 || !meta.h1) {
        throw new Error(`Incomplete HTML for ${entry.url} (bytes=${htmlBytes}, h1="${meta.h1}")`);
      }

      await fs.writeFile(outPath, html, 'utf8');
      return {
        ...entry,
        file: `data/raw-html/${fileName}`,
        ...meta,
        htmlBytes,
        cached: false,
      };
    } catch (err) {
      lastError = err;
      if (attempt <= MAX_RETRIES) {
        await new Promise((r) => setTimeout(r, 1500 * attempt));
      }
    } finally {
      if (fallbackPage) await fallbackPage.close().catch(() => {});
      await page.close().catch(() => {});
    }
  }

  throw new Error(`Failed ${entry.url} after ${MAX_RETRIES + 1} attempts: ${lastError?.message || lastError}`);
}

async function runPool(items, concurrency, worker) {
  const results = new Array(items.length);
  let nextIndex = 0;

  async function runner() {
    while (true) {
      const current = nextIndex++;
      if (current >= items.length) return;
      const res = await worker(items[current]);
      results[current] = res;
      const tag = res.cached ? 'CACHED' : 'FETCHED';
      console.log(`[${padOrder(res.order)}/${items.length}] ${tag} ${res.id} -> ${res.h1} (${res.htmlBytes} bytes)`);
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => runner()));
  return results;
}

async function main() {
  await fs.mkdir(RAW_HTML_DIR, { recursive: true });
  const sources = JSON.parse(await fs.readFile(SOURCES_PATH, 'utf8'));
  const executablePath = findBrowserExecutable();
  console.log(`Using browser: ${executablePath}`);

  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ['--disable-gpu', '--no-sandbox'],
  });

  try {
    const context = await browser.newContext({
      locale: 'ar-EG',
      viewport: { width: 1280, height: 900 },
    });

    const manifest = await runPool(sources, CONCURRENCY, (entry) => fetchSingleFile(context, entry));
    manifest.sort((a, b) => a.order - b.order);
    await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2), 'utf8');
    console.log(`\nSuccessfully captured ${manifest.length} files into data/raw-html and data/raw-manifest.json`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('FETCH FAILED:', err);
  process.exit(1);
});
