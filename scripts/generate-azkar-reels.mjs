#!/usr/bin/env node
/**
 * Automated 1080×1920 (9:16) Azkar & Prophets' Duas Reel generator.
 * Uses local playwright-core (Edge/Chrome/Chromium) + ffmpeg + local UthmanicHafs font.
 *
 * Usage:
 *   npm run reels:generate
 *   node scripts/generate-azkar-reels.mjs --only=dua-yunus,dua-musa
 *   node scripts/generate-azkar-reels.mjs --reciter=husary --only=dua-yunus
 *   node scripts/generate-azkar-reels.mjs --motion --only=dua-yunus
 *   node scripts/generate-azkar-reels.mjs --out=out/reels
 *
 * Reciters: alafasy (default), husary, abdulbasit, minshawi
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright-core";

const ROOT = process.cwd();
const CORPUS_PATH = path.join(ROOT, "data", "corpus", "azkar-reels.json");
const FONT_PATH = path.join(ROOT, "src", "fonts", "UthmanicHafs1Ver18.woff2");
const QCF_DIR = path.join(ROOT, "public", "fonts", "qcf-v2");
const BG_DIR = path.join(ROOT, "public", "reels-bg");
const PROPHETS_DIR = path.join(ROOT, "data", "corpus", "prophets");
const TOPICS_PATH = path.join(ROOT, "data", "corpus", "quran-topics.json");

const BG_MAP = {
  emerald: "makkah-emerald.webp",
  night: "madinah-night.webp",
  paper: "islamic-paper.webp",
  "blue-quran": "blue-quran.webp",
  "waqar-charcoal": "waqar-charcoal.webp",
  "fajr-sakina": "fajr-sakina.webp",
  "obsidian-mushaf": "obsidian-mushaf.webp",
};

const bgCache = new Map();
function getBgDataUri(theme) {
  const file = BG_MAP[theme] || BG_MAP.emerald;
  if (bgCache.has(file)) return bgCache.get(file);
  const fullPath = path.join(BG_DIR, file);
  if (!fs.existsSync(fullPath)) return "";
  const b64 = fs.readFileSync(fullPath).toString("base64");
  const uri = `data:image/webp;base64,${b64}`;
  bgCache.set(file, uri);
  return uri;
}

const qcfFontCache = new Map();

function getQcfFontDataUri(page) {
  if (qcfFontCache.has(page)) return qcfFontCache.get(page);
  const filePath = path.join(QCF_DIR, `p${page}.woff2`);
  const b64 = fs.readFileSync(filePath).toString("base64");
  const uri = `data:font/woff2;base64,${b64}`;
  qcfFontCache.set(page, uri);
  return uri;
}

function loadQcfVerseMap() {
  const map = new Map();
  for (const file of fs.readdirSync(PROPHETS_DIR)) {
    if (!file.endsWith(".json")) continue;
    const d = JSON.parse(fs.readFileSync(path.join(PROPHETS_DIR, file), "utf8"));
    for (const s of d.stages || []) {
      for (const p of s.passages || []) {
        for (const v of p.verses || []) {
          if (v.verseKey && v.qcfV2Segments?.length && !map.has(v.verseKey)) {
            map.set(v.verseKey, {
              qcfV2Segments: v.qcfV2Segments,
              qcfV2End: v.qcfV2End || null,
            });
          }
        }
      }
    }
  }
  if (fs.existsSync(TOPICS_PATH)) {
    const t = JSON.parse(fs.readFileSync(TOPICS_PATH, "utf8"));
    for (const vol of t.volumes || []) {
      for (const s of vol.sections || []) {
        for (const p of s.passages || []) {
          for (const v of p.verses || []) {
            if (v.verseKey && v.qcfV2Segments?.length && !map.has(v.verseKey)) {
              map.set(v.verseKey, {
                qcfV2Segments: v.qcfV2Segments,
                qcfV2End: v.qcfV2End || null,
              });
            }
          }
        }
      }
    }
  }
  return map;
}

const RECITERS_MAP = {
  alafasy: "Alafasy_128kbps",
  husary: "Husary_128kbps",
  abdulbasit: "Abdul_Basit_Murattal_192kbps",
  minshawi: "Minshawy_Murattal_128kbps",
};

function parseArgs() {
  const args = process.argv.slice(2);
  let only = null;
  let outDir = path.join(ROOT, "out", "reels");
  let reciter = "alafasy";
  let motion = false;
  for (const arg of args) {
    if (arg.startsWith("--only=")) {
      only = new Set(
        arg
          .slice("--only=".length)
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      );
    } else if (arg.startsWith("--out=")) {
      outDir = path.resolve(ROOT, arg.slice("--out=".length));
    } else if (arg.startsWith("--reciter=")) {
      reciter = arg.slice("--reciter=".length).trim().toLowerCase();
    } else if (arg === "--motion") {
      motion = true;
    }
  }
  const reciterFolder = RECITERS_MAP[reciter];
  if (!reciterFolder) {
    throw new Error(
      `Unknown reciter "${reciter}". Choose one of: ${Object.keys(RECITERS_MAP).join(", ")}`
    );
  }
  return { only, outDir, reciter, reciterFolder, motion };
}

function getThemeColors(theme) {
  if (theme === "paper") {
    return {
      bg: "#f6f2eb",
      bg2: "#ebe3d5",
      ink: "#1f2421",
      muted: "#556059",
      accent: "#0f5132",
      gold: "#a98142",
      border: "rgba(169, 129, 66, 0.35)",
      cardBg: "rgba(255, 255, 255, 0.72)",
      scrimCss: "rgba(246, 242, 235, 0.08)",
      centerCss: "margin: auto 0; padding: 52px 34px; background: transparent; border: none;",
      paddingCss: "180px 128px 180px",
      textShadowCss: "none",
      repeatBg: "rgba(255,255,255,0.55)",
    };
  }
  if (theme === "blue-quran") {
    return {
      bg: "#09142a",
      bg2: "#050b18",
      ink: "#f7f1e3",
      muted: "#c2cfe2",
      accent: "#e6c373",
      gold: "#e6c373",
      border: "rgba(230, 195, 115, 0.36)",
      cardBg: "rgba(9, 20, 42, 0.45)",
      scrimCss: "rgba(6, 14, 30, 0.04)",
      centerCss: "margin: auto 0; padding: 44px 28px; background: transparent; border: none;",
      paddingCss: "260px 124px 205px",
      textShadowCss: "0 2px 12px rgba(4, 10, 24, 0.55)",
      repeatBg: "rgba(9, 20, 42, 0.55)",
    };
  }
  if (theme === "waqar-charcoal") {
    return {
      bg: "#111315",
      bg2: "#08090b",
      ink: "#f2efe9",
      muted: "#a8a298",
      accent: "#c9bfb0",
      gold: "#c9bfb0",
      border: "rgba(201, 191, 176, 0.34)",
      cardBg: "rgba(15, 17, 20, 0.55)",
      scrimCss: "transparent",
      centerCss: "margin: auto 0; padding: 52px 26px; background: transparent; border: none;",
      paddingCss: "175px 124px 170px",
      textShadowCss: "0 2px 10px rgba(0, 0, 0, 0.38)",
      repeatBg: "rgba(15, 17, 20, 0.65)",
    };
  }
  if (theme === "obsidian-mushaf") {
    return {
      bg: "#101614",
      bg2: "#090d0c",
      ink: "#f6f0e4",
      muted: "#bfb7a8",
      accent: "#e2be70",
      gold: "#e2be70",
      border: "rgba(226, 190, 112, 0.36)",
      cardBg: "rgba(12, 18, 16, 0.55)",
      scrimCss: "rgba(10, 14, 13, 0.02)",
      centerCss: "margin: auto 0; padding: 52px 26px; background: transparent; border: none;",
      paddingCss: "195px 140px 190px",
      textShadowCss: "0 2px 10px rgba(0, 0, 0, 0.45)",
      repeatBg: "rgba(12, 18, 16, 0.65)",
    };
  }
  if (theme === "fajr-sakina") {
    return {
      bg: "#0a1b2a",
      bg2: "#06101a",
      ink: "#faf5ea",
      muted: "#d2dce2",
      accent: "#e8c684",
      gold: "#e8c684",
      border: "rgba(232, 198, 132, 0.36)",
      cardBg: "rgba(8, 22, 32, 0.48)",
      scrimCss: "linear-gradient(180deg, rgba(6,16,26,0.34) 0%, rgba(6,16,26,0.18) 46%, rgba(6,16,26,0.06) 72%, rgba(5,10,15,0.42) 100%)",
      centerCss: "margin-top: 112px; margin-bottom: auto; padding: 54px 36px; border-radius: 32px; border: 1.5px solid rgba(232, 198, 132, 0.36); background: rgba(8, 22, 32, 0.48); backdrop-filter: blur(8px);",
      paddingCss: "130px 88px 115px",
      textShadowCss: "0 2px 14px rgba(0, 0, 0, 0.50)",
      repeatBg: "rgba(8, 22, 32, 0.55)",
    };
  }
  if (theme === "night") {
    return {
      bg: "#0e1513",
      bg2: "#16241f",
      ink: "#efeae0",
      muted: "#b5c2ba",
      accent: "#5ac8a3",
      gold: "#d9b46e",
      border: "rgba(217, 180, 110, 0.32)",
      cardBg: "rgba(22, 33, 29, 0.72)",
      scrimCss: "linear-gradient(180deg, rgba(6,24,17,0.72) 0%, rgba(6,24,17,0.58) 46%, rgba(6,24,17,0.22) 72%, rgba(6,24,17,0.72) 100%)",
      centerCss: "margin-top: 70px; margin-bottom: auto; padding: 50px 46px; border-radius: 32px; border: 1.5px solid rgba(217,180,110,0.34); background: rgba(7,24,18,0.46); backdrop-filter: blur(6px);",
      paddingCss: "130px 88px 110px",
      textShadowCss: "0 2px 14px rgba(0, 0, 0, 0.5)",
      repeatBg: "rgba(6,24,17,0.45)",
    };
  }
  return {
    bg: "#0b2f21",
    bg2: "#061e14",
    ink: "#f8f3e8",
    muted: "#cfe0d7",
    accent: "#d9b46e",
    gold: "#e5c683",
    border: "rgba(217, 180, 110, 0.4)",
    cardBg: "rgba(255, 255, 255, 0.06)",
    scrimCss: "linear-gradient(180deg, rgba(6,24,17,0.72) 0%, rgba(6,24,17,0.58) 46%, rgba(6,24,17,0.22) 72%, rgba(6,24,17,0.72) 100%)",
    centerCss: "margin-top: 70px; margin-bottom: auto; padding: 50px 46px; border-radius: 32px; border: 1.5px solid rgba(217,180,110,0.34); background: rgba(7,24,18,0.46); backdrop-filter: blur(6px);",
    paddingCss: "130px 88px 110px",
    textShadowCss: "0 2px 14px rgba(0, 0, 0, 0.5)",
    repeatBg: "rgba(6,24,17,0.45)",
  };
}

function buildReelHtml(reel, fontDataUri, qcfVerseMap) {
  const c = getThemeColors(reel.theme);
  const bgUri = getBgDataUri(reel.theme);
  const textLen = reel.textAr.length;
  const computedFontPx =
    textLen > 240 ? 44 : textLen > 160 ? 52 : textLen > 100 ? 60 : 70;
  const fontSizePx = reel.fontSizePx || computedFontPx;
  const qcfFontSizePx = reel.fontSizePx || Math.round(computedFontPx * 1.06);

  const useQcf =
    Array.isArray(reel.verseKeys) &&
    reel.verseKeys.length > 0 &&
    reel.verseKeys.every((k) => qcfVerseMap.has(k));

  let extraFontFaces = "";
  let verseInnerHtml = "";

  if (useQcf) {
    const pages = new Set();
    const parts = [];
    for (const key of reel.verseKeys) {
      const entry = qcfVerseMap.get(key);
      for (const seg of entry.qcfV2Segments) {
        pages.add(seg.page);
        const glyphs = Array.from(seg.code)
          .map((g, idx) => (idx > 0 ? `<wbr>${escapeHtml(g)}` : escapeHtml(g)))
          .join("");
        parts.push(`<span style="font-family:'qcf-v2-p${seg.page}';">${glyphs}</span>`);
      }
      if (entry.qcfV2End) {
        pages.add(entry.qcfV2End.page);
        parts.push(
          `<span class="ayah-end" style="font-family:'qcf-v2-p${entry.qcfV2End.page}';">${escapeHtml(entry.qcfV2End.code)}</span>`
        );
      }
      parts.push("<wbr> ");
    }
    extraFontFaces = Array.from(pages)
      .sort((a, b) => a - b)
      .map(
        (page) => `@font-face {
    font-family: "qcf-v2-p${page}";
    src: url("${getQcfFontDataUri(page)}") format("woff2");
    font-weight: 400;
    font-style: normal;
  }`
      )
      .join("\n  ");
    verseInnerHtml = parts.join("");
  } else {
    verseInnerHtml = escapeHtml(reel.textAr);
  }

  const scrimCss = c.scrimCss;
  const centerLayout = c.centerCss;
  const paddingCss = c.paddingCss;
  const textShadowCss = c.textShadowCss;

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<style>
  @font-face {
    font-family: "UthmanicHafs";
    src: url("${fontDataUri}") format("woff2");
    font-weight: 400;
    font-style: normal;
  }
  ${extraFontFaces}
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1080px;
    height: 1920px;
    overflow: hidden;
    background: ${bgUri ? `url("${bgUri}") center/cover no-repeat` : `radial-gradient(circle at 50% 24%, ${c.bg} 0%, ${c.bg2} 100%)`};
    color: ${c.ink};
    font-family: system-ui, "Segoe UI", Tahoma, sans-serif;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    padding: ${paddingCss};
    position: relative;
  }
  .scrim {
    position: absolute;
    inset: 0;
    background: ${scrimCss};
    pointer-events: none;
    z-index: 1;
  }
  .top {
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 18px;
    z-index: 2;
  }
  .emblem {
    width: 52px;
    height: 52px;
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .emblem span {
    position: absolute;
    width: 34px;
    height: 34px;
    border: 2.5px solid ${c.gold};
    border-radius: 5px;
  }
  .emblem span:last-child {
    transform: rotate(45deg);
    opacity: 0.8;
  }
  .title {
    font-size: 40px;
    font-weight: 700;
    color: ${c.gold};
    text-shadow: ${textShadowCss};
  }
  .center {
    width: 100%;
    text-align: center;
    z-index: 2;
    ${centerLayout}
  }
  .verse {
    font-family: "UthmanicHafs", "Traditional Arabic", serif;
    font-size: ${fontSizePx}px;
    line-height: 2.15;
    color: ${c.ink};
    font-weight: 400;
    font-synthesis: none;
    text-shadow: ${textShadowCss};
  }
  .verse-qcf {
    font-size: ${qcfFontSizePx}px;
    line-height: 2.28;
    word-spacing: 0;
    letter-spacing: 0;
    font-synthesis: none;
  }
  .ayah-end {
    color: ${c.gold};
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-inline: 8px;
    line-height: 1;
    font-weight: 400;
    font-synthesis: none;
  }
  .repeat {
    margin-top: 30px;
    display: inline-block;
    padding: 10px 26px;
    border-radius: 999px;
    border: 1.5px solid ${c.border};
    font-size: 26px;
    color: ${c.gold};
    font-weight: 600;
    background: ${c.repeatBg};
  }
  .bottom {
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    z-index: 2;
    text-shadow: ${textShadowCss};
  }
  .source {
    font-size: 32px;
    color: ${c.muted};
    font-weight: 600;
  }
  .divider {
    width: 110px;
    height: 2px;
    background: ${c.gold};
    opacity: 0.7;
  }
  .brand {
    font-size: 30px;
    font-weight: 700;
    color: ${c.gold};
  }
  .domain {
    font-size: 22px;
    color: ${c.muted};
    direction: ltr;
    opacity: 0.9;
  }
</style>
</head>
<body>
  <div class="scrim"></div>

  <div class="top">
    <div class="emblem"><span></span><span></span></div>
    <div class="title">${escapeHtml(reel.titleAr)}</div>
  </div>

  <div class="center">
    <p class="verse ${useQcf ? "verse-qcf" : ""}">${verseInnerHtml}</p>
    ${reel.repeatNoteAr ? `<div class="repeat">${escapeHtml(reel.repeatNoteAr)}</div>` : ""}
  </div>

  <div class="bottom">
    <div class="source">${escapeHtml(reel.sourceAr)}</div>
    <div class="divider"></div>
    <div class="brand">الأنبياء في القرآن</div>
    <div class="domain">anbiya-quran.vercel.app</div>
  </div>
</body>
</html>`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function launchBrowser() {
  for (const channel of ["msedge", "chrome", undefined]) {
    try {
      return await chromium.launch({
        headless: true,
        ...(channel ? { channel } : {}),
      });
    } catch {
      // try next browser option
    }
  }
  throw new Error("Could not launch Edge, Chrome, or Playwright Chromium.");
}

async function downloadFile(url, destPath) {
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok) throw new Error(`HTTP ${res.status} downloading ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(destPath, buf);
}

function probeDurationSec(filePath) {
  try {
    const out = execFileSync(
      "ffprobe",
      [
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        filePath,
      ],
      { encoding: "utf8" }
    ).trim();
    const num = Number(out);
    return Number.isFinite(num) && num > 0 ? num : null;
  } catch {
    return null;
  }
}

async function buildAudio(reel, tmpDir, reciterFolder) {
  if (!reel.audioUrls || reel.audioUrls.length === 0) {
    return null;
  }

  const partPaths = [];
  for (let i = 0; i < reel.audioUrls.length; i++) {
    const raw = reel.audioUrls[i];
    const url = raw.includes("/Alafasy_128kbps/")
      ? raw.replace("/Alafasy_128kbps/", `/${reciterFolder}/`)
      : raw;
    const dest = path.join(tmpDir, `${reel.id}-part-${i}.mp3`);
    await downloadFile(url, dest);
    partPaths.push(dest);
  }

  if (partPaths.length === 1) {
    return partPaths[0];
  }

  const listFile = path.join(tmpDir, `${reel.id}-concat.txt`);
  const listBody = partPaths
    .map((p) => `file '${p.replace(/'/g, "'\\''")}'`)
    .join("\n");
  fs.writeFileSync(listFile, listBody, "utf8");

  const merged = path.join(tmpDir, `${reel.id}-merged.mp3`);
  execFileSync(
    "ffmpeg",
    ["-y", "-f", "concat", "-safe", "0", "-i", listFile, "-c", "copy", merged],
    { stdio: "ignore" }
  );
  return merged;
}

async function main() {
  const { only, outDir, reciter, reciterFolder, motion } = parseArgs();
  console.log(`Using reciter: ${reciter} (${reciterFolder})${motion ? " | motion=ON" : ""}`);
  const data = JSON.parse(fs.readFileSync(CORPUS_PATH, "utf8"));
  const fontB64 = fs.readFileSync(FONT_PATH).toString("base64");
  const fontDataUri = `data:font/woff2;base64,${fontB64}`;
  const qcfVerseMap = loadQcfVerseMap();

  const targets = only
    ? data.reels.filter((r) => only.has(r.id))
    : data.reels;

  if (targets.length === 0) {
    console.log("No matching reels found.");
    return;
  }

  const tmpDir = path.join(outDir, "_tmp");
  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(tmpDir, { recursive: true });

  const browser = await launchBrowser();
  const context = await browser.newContext({
    viewport: { width: 1080, height: 1920 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();

  const summary = [];
  try {
    for (const reel of targets) {
      process.stdout.write(`Generating ${reel.id} ... `);
      const html = buildReelHtml(reel, fontDataUri, qcfVerseMap);
      await page.setContent(html, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);

      const pngPath = path.join(tmpDir, `${reel.id}.png`);
      const webpPath = path.join(outDir, `${reel.id}.webp`);
      const mp4Path = path.join(outDir, `${reel.id}.mp4`);

      await page.screenshot({ path: pngPath, fullPage: false });

      // Convert poster to lightweight WebP
      execFileSync(
        "ffmpeg",
        ["-y", "-i", pngPath, "-c:v", "libwebp", "-q:v", "82", webpPath],
        { stdio: "ignore" }
      );

      // Prepare audio track
      let audioPath = null;
      try {
        audioPath = await buildAudio(reel, tmpDir, reciterFolder);
      } catch (err) {
        console.warn(`\n  [warn] audio failed for ${reel.id}: ${err.message} (using silent track)`);
      }

      const audioDur = audioPath ? probeDurationSec(audioPath) : null;
      const totalDur = Math.max(reel.durationSec || 12, audioDur ? Math.ceil(audioDur + 1.5) : 12);
      const fadeOutStart = Math.max(0.5, totalDur - 0.7).toFixed(2);

      let bokehPng = null;
      if (motion) {
        bokehPng = path.join(tmpDir, `${reel.id}-bokeh.png`);
        const bokehDots = [];
        for (let k = 0; k < 28; k++) {
          const s = (k * 9301 + 49297) % 233280;
          const px = 48 + ((s * 37) % 984);
          const py = 60 + ((s * 73) % 1800);
          const isSoft = k % 3 === 0;
          const r = isSoft ? 14 + ((s * 13) % 20) : 2.6 + ((s * 13) % 30) / 10;
          const op = isSoft
            ? (0.14 + ((s * 11) % 12) / 100).toFixed(2)
            : (0.28 + ((s * 11) % 28) / 100).toFixed(2);
          // Tile both at py and py+1920 so vertical scroll loops seamlessly
          bokehDots.push(`<circle cx="${px}" cy="${py}" r="${r.toFixed(1)}" fill="${isSoft ? "url(#mbokeh)" : "#fae3a6"}" opacity="${op}"/>`);
          bokehDots.push(`<circle cx="${px}" cy="${py + 1920}" r="${r.toFixed(1)}" fill="${isSoft ? "url(#mbokeh)" : "#fae3a6"}" opacity="${op}"/>`);
        }
        const bokehHtml = `<!doctype html><html><body style="margin:0;background:transparent;width:1080px;height:3840px;overflow:hidden;">
          <svg width="1080" height="3840" viewBox="0 0 1080 3840" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <radialGradient id="mbokeh" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="#fae3a6" stop-opacity="0.95"/>
                <stop offset="55%" stop-color="#e5c683" stop-opacity="0.32"/>
                <stop offset="100%" stop-color="#e5c683" stop-opacity="0"/>
              </radialGradient>
            </defs>
            ${bokehDots.join("")}
          </svg>
        </body></html>`;
        const bPage = await context.newPage();
        await bPage.setViewportSize({ width: 1080, height: 3840 });
        await bPage.setContent(bokehHtml, { waitUntil: "load" });
        await bPage.screenshot({ path: bokehPng, omitBackground: true });
        await bPage.close();
      }

      const vf = motion
        ? [
            `zoompan=z='min(1+0.032*on/${Math.max(1, totalDur * 30)},1.035)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1080x1920:fps=30`,
            "format=yuv420p",
          ].join(",")
        : [
            "scale=1080:1920",
            "format=yuv420p",
            `fade=t=in:st=0:d=0.6`,
            `fade=t=out:st=${fadeOutStart}:d=0.7`,
          ].join(",");

      const ffmpegArgs = motion && bokehPng
        ? audioPath
          ? [
              "-y",
              "-loop", "1", "-framerate", "30", "-t", String(totalDur), "-i", pngPath,
              "-loop", "1", "-framerate", "30", "-t", String(totalDur), "-i", bokehPng,
              "-i", audioPath,
              "-filter_complex",
              `[0:v]${vf}[bg];[bg][1:v]overlay=0:'-mod(t*26,1920)':format=auto,format=yuv420p,fade=t=in:st=0:d=0.6,fade=t=out:st=${fadeOutStart}:d=0.7[v];[2:a]apad=pad_dur=2,afade=t=out:st=${fadeOutStart}:d=0.6[a]`,
              "-map", "[v]", "-map", "[a]",
              "-c:v", "libx264", "-preset", "medium", "-crf", "24",
              "-c:a", "aac", "-b:a", "128k",
              "-shortest", "-movflags", "+faststart",
              mp4Path,
            ]
          : [
              "-y",
              "-loop", "1", "-framerate", "30", "-t", String(totalDur), "-i", pngPath,
              "-loop", "1", "-framerate", "30", "-t", String(totalDur), "-i", bokehPng,
              "-f", "lavfi", "-t", String(totalDur), "-i", "anullsrc=channel_layout=stereo:sample_rate=44100",
              "-filter_complex",
              `[0:v]${vf}[bg];[bg][1:v]overlay=0:'-mod(t*26,1920)':format=auto,format=yuv420p,fade=t=in:st=0:d=0.6,fade=t=out:st=${fadeOutStart}:d=0.7[v]`,
              "-map", "[v]", "-map", "2:a",
              "-c:v", "libx264", "-preset", "medium", "-crf", "24",
              "-c:a", "aac", "-b:a", "96k",
              "-shortest", "-movflags", "+faststart",
              mp4Path,
            ]
        : audioPath
          ? [
              "-y",
              "-loop", "1", "-framerate", "30", "-t", String(totalDur), "-i", pngPath,
              "-i", audioPath,
              "-filter_complex", `[0:v]${vf}[v];[1:a]apad=pad_dur=2,afade=t=out:st=${fadeOutStart}:d=0.6[a]`,
              "-map", "[v]", "-map", "[a]",
              "-c:v", "libx264", "-preset", "medium", "-crf", "24",
              "-c:a", "aac", "-b:a", "128k",
              "-shortest", "-movflags", "+faststart",
              mp4Path,
            ]
          : [
              "-y",
              "-loop", "1", "-framerate", "30", "-t", String(totalDur), "-i", pngPath,
              "-f", "lavfi", "-t", String(totalDur), "-i", "anullsrc=channel_layout=stereo:sample_rate=44100",
              "-vf", vf,
              "-c:v", "libx264", "-preset", "medium", "-crf", "24",
              "-c:a", "aac", "-b:a", "96k",
              "-shortest", "-movflags", "+faststart",
              mp4Path,
            ];

      execFileSync("ffmpeg", ffmpegArgs, { stdio: "ignore" });

      const mp4KB = Math.round(fs.statSync(mp4Path).size / 1024);
      const webpKB = Math.round(fs.statSync(webpPath).size / 1024);
      summary.push({ id: reel.id, durationSec: totalDur, mp4KB, webpKB, audio: Boolean(audioPath) });
      console.log(`done (${totalDur}s, MP4 ${mp4KB}KB, WebP ${webpKB}KB)`);
    }
  } finally {
    await browser.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  console.log("\n=== Summary ===");
  for (const row of summary) {
    console.log(`- ${row.id}: ${row.durationSec}s | ${row.mp4KB} KB mp4 | ${row.webpKB} KB webp | audio=${row.audio}`);
  }
  console.log(`\nOutput folder: ${outDir}`);
  console.log("Upload example (Cloudflare R2 via wrangler):");
  console.log("  npx wrangler r2 object put anbiya-azkar-reels/<id>.mp4 --file=out/reels/<id>.mp4 --content-type=video/mp4");
  console.log("  npx wrangler r2 object put anbiya-azkar-reels/<id>.webp --file=out/reels/<id>.webp --content-type=image/webp");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
