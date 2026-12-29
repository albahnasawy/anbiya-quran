#!/usr/bin/env node
/**
 * Generates 1080×1080 emerald-and-gold Prophet Story Verse Cards
 * using exact local UthmanicHafs / Madinah Mushaf QCF V2 glyphs + DG-Kufi branding.
 * Rendered via local playwright-core (Chromium HarfBuzz shaping) so Arabic tashkeel
 * and Quranic ligatures are 100% faithful to the Mushaf.
 *
 * Usage:
 *   node scripts/generate-verse-cards.mjs --only=adam:adam-stage-1-p1
 *   node scripts/generate-verse-cards.mjs --prophet=adam
 *   node scripts/generate-verse-cards.mjs --limit=10
 *   node scripts/generate-verse-cards.mjs --all
 *
 * Upload the resulting out/verse-cards/ folder to Cloudflare R2 under:
 *   <bucket>/reels/verse-cards/
 */

import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const ROOT = process.cwd();
const CORPUS_DIR = path.join(ROOT, "data", "corpus");
const PROPHETS_DIR = path.join(CORPUS_DIR, "prophets");
const UTHMANIC_FONT_PATH = path.join(ROOT, "src", "fonts", "UthmanicHafs1Ver18.woff2");
const QCF_DIR = path.join(ROOT, "public", "fonts", "qcf-v2");
const KUFI_FONT_PATH = path.join(ROOT, "src", "fonts", "DG-Kufi.ttf");
const WORDMARK_PATH = path.join(ROOT, "public", "brand", "wordmark-gold.svg");
const BG_PATH = path.join(ROOT, "public", "reels-bg", "makkah-emerald.webp");

const args = process.argv.slice(2);
const getArg = (name) => {
  const hit = args.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : null;
};
const ONLY = getArg("only");
const PROPHET = getArg("prophet");
const LIMIT = getArg("limit") ? Number.parseInt(getArg("limit"), 10) : null;
const ALL = args.includes("--all");
const THEME_MODE = getArg("theme") || "alternate"; // "alternate" | "paper" | "emerald"
const OUT_DIR = path.resolve(ROOT, getArg("out") || "out/verse-cards");
const SITE_LABEL = "anbiya-quran.vercel.app";

const UTHMANIC_B64 = fs.existsSync(UTHMANIC_FONT_PATH)
  ? fs.readFileSync(UTHMANIC_FONT_PATH).toString("base64")
  : "";
const KUFI_B64 = fs.existsSync(KUFI_FONT_PATH)
  ? fs.readFileSync(KUFI_FONT_PATH).toString("base64")
  : "";
const WORDMARK_GOLD_SVG = fs.existsSync(WORDMARK_PATH)
  ? fs.readFileSync(WORDMARK_PATH, "utf8")
  : "";
const WORDMARK_EMERALD_PATH = path.join(ROOT, "public", "brand", "wordmark-emerald.svg");
const WORDMARK_EMERALD_SVG = fs.existsSync(WORDMARK_EMERALD_PATH)
  ? fs.readFileSync(WORDMARK_EMERALD_PATH, "utf8")
  : WORDMARK_GOLD_SVG;
const BG_DATA_URI = fs.existsSync(BG_PATH)
  ? `data:image/webp;base64,${fs.readFileSync(BG_PATH).toString("base64")}`
  : "";
const PAPER_BG_PATH = path.join(ROOT, "public", "reels-bg", "islamic-paper.webp");
const PAPER_BG_DATA_URI = fs.existsSync(PAPER_BG_PATH)
  ? `data:image/webp;base64,${fs.readFileSync(PAPER_BG_PATH).toString("base64")}`
  : "";

const qcfFontCache = new Map();
function getQcfFontB64(pageNum) {
  if (qcfFontCache.has(pageNum)) return qcfFontCache.get(pageNum);
  const p = path.join(QCF_DIR, `p${pageNum}.woff2`);
  if (!fs.existsSync(p)) return null;
  const b64 = fs.readFileSync(p).toString("base64");
  qcfFontCache.set(pageNum, b64);
  return b64;
}

function toArabicDigits(n) {
  const map = "٠١٢٣٤٥٦٧٨٩";
  return String(n).replace(/\d/g, (d) => map[Number(d)]);
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function collectCandidates() {
  const master = JSON.parse(fs.readFileSync(path.join(CORPUS_DIR, "index.json"), "utf8"));
  const items = [];
  const onlySet = ONLY ? new Set(ONLY.split(",").map((s) => s.trim())) : null;

  for (const p of master.prophets) {
    if (PROPHET && p.slug !== PROPHET) continue;
    const storyPath = path.join(PROPHETS_DIR, `${p.slug}.json`);
    if (!fs.existsSync(storyPath)) continue;
    const story = JSON.parse(fs.readFileSync(storyPath, "utf8"));

    for (const stage of story.stages) {
      for (const passage of stage.passages) {
        const key = `${p.slug}:${passage.id}`;
        if (onlySet && !onlySet.has(key) && !onlySet.has(passage.id)) continue;

        if (!onlySet && !ALL && !PROPHET) {
          const rawLen = passage.verses.map((v) => v.textUthmani).join(" ").length;
          if (passage.verses.length === 0 || passage.verses.length > 5 || rawLen > 560) {
            continue;
          }
        } else if (!onlySet && ALL) {
          const rawLen = passage.verses.map((v) => v.textUthmani).join(" ").length;
          if (passage.verses.length === 0 || passage.verses.length > 5 || rawLen > 560) {
            continue;
          }
        }

        items.push({
          prophetSlug: p.slug,
          prophetNameAr: p.nameAr,
          prophetDisplayTitle: p.displayTitle,
          stageTitle: stage.title,
          passageId: passage.id,
          surahName: passage.surahName,
          ayahRangeLabel: passage.ayahRangeLabel,
          verses: passage.verses,
        });
      }
    }
  }

  if (LIMIT && Number.isFinite(LIMIT) && LIMIT > 0) {
    return items.slice(0, LIMIT);
  }
  return items;
}

function buildVerseHtmlAndFonts(verses) {
  const neededPages = new Set();
  let canUseQcf = true;

  for (const v of verses) {
    if (!v.qcfV2Segments || v.qcfV2Segments.length === 0) {
      canUseQcf = false;
      break;
    }
    for (const seg of v.qcfV2Segments) {
      if (!getQcfFontB64(seg.page)) {
        canUseQcf = false;
        break;
      }
      neededPages.add(seg.page);
    }
    if (v.qcfV2End) {
      if (!getQcfFontB64(v.qcfV2End.page)) {
        canUseQcf = false;
        break;
      }
      neededPages.add(v.qcfV2End.page);
    }
    if (!canUseQcf) break;
  }

  if (canUseQcf && neededPages.size > 0) {
    const fontCss = Array.from(neededPages)
      .map(
        (pg) => `@font-face {
          font-family: 'QCF_P${pg}';
          src: url(data:font/woff2;base64,${getQcfFontB64(pg)}) format('woff2');
          font-display: block;
        }`
      )
      .join("\n");

    const markup = verses
      .map((v) => {
        const segs = v.qcfV2Segments
          .map((s) =>
            Array.from(s.code)
              .map(
                (ch) =>
                  `<span class="qcf-w" style="font-family:'QCF_P${s.page}';">${escapeHtml(
                    ch
                  )}</span>`
              )
              .join(" ")
          )
          .join(" ");
        const end = v.qcfV2End
          ? `<span class="ayah-end" style="font-family:'QCF_P${v.qcfV2End.page}';">${escapeHtml(
              v.qcfV2End.code
            )}</span>`
          : `<span class="ayah-num">﴿${toArabicDigits(v.ayahNumber)}﴾</span>`;
        return `${segs} ${end}`;
      })
      .join(" ");

    return { fontCss, markup, isQcf: true };
  }

  const markup = verses
    .map(
      (v) =>
        `${escapeHtml(v.textUthmani)} <span class="ayah-num">﴿${toArabicDigits(
          v.ayahNumber
        )}﴾</span>`
    )
    .join(" ");
  return { fontCss: "", markup, isQcf: false };
}

function chooseFontSize(charCount, isQcf) {
  if (charCount <= 90) return isQcf ? 62 : 56;
  if (charCount <= 160) return isQcf ? 54 : 48;
  if (charCount <= 260) return isQcf ? 46 : 42;
  if (charCount <= 380) return isQcf ? 40 : 36;
  return isQcf ? 35 : 31;
}

function buildCardHtml(item, variant = "emerald") {
  const isPaper = variant === "paper";
  const { fontCss, markup, isQcf } = buildVerseHtmlAndFonts(item.verses);
  const charCount = item.verses.map((v) => v.textUthmani).join(" ").length;
  const fontSize = chooseFontSize(charCount, isQcf);
  const lineHeight = isQcf ? 1.95 : 1.9;
  const wordmarkSvg = isPaper ? WORDMARK_EMERALD_SVG : WORDMARK_GOLD_SVG;

  const pageBg = isPaper ? "#f6f2eb" : "#062118";
  const canvasGrad = isPaper
    ? "radial-gradient(circle at 50% 42%, #fcfaf6 0%, #f6f2eb 58%, #ebe3d3 100%)"
    : "radial-gradient(circle at 50% 42%, rgba(20, 92, 66, 0.72) 0%, rgba(7, 37, 27, 0.94) 65%, #041811 100%)";
  const bgUri = isPaper ? PAPER_BG_DATA_URI : BG_DATA_URI;
  const bgOpacity = isPaper ? "0.18" : "0.14";
  const bgBlend = isPaper ? "multiply" : "luminosity";
  const vignetteGrad = isPaper
    ? "radial-gradient(circle at 50% 50%, transparent 45%, rgba(169, 129, 66, 0.14) 100%)"
    : "radial-gradient(circle at 50% 50%, transparent 40%, rgba(3, 16, 11, 0.75) 100%)";
  const outerBorder = isPaper ? "rgba(15, 81, 50, 0.34)" : "rgba(217, 168, 76, 0.42)";
  const innerBorder = isPaper ? "rgba(169, 129, 66, 0.32)" : "rgba(217, 168, 76, 0.18)";
  const diamondColor = isPaper ? "#0f5132" : "#F5D487";
  const badgeBg = isPaper ? "#0f5132" : "rgba(11, 51, 38, 0.72)";
  const badgeBorder = isPaper ? "#0f5132" : "rgba(245, 212, 135, 0.45)";
  const badgeColor = isPaper ? "#f6f2eb" : "#F5D487";
  const badgeDot = isPaper ? "#f5d487" : "#F5D487";
  const stageColor = isPaper ? "#556059" : "rgba(247, 243, 232, 0.85)";
  const verseBoxBg = isPaper ? "rgba(255, 255, 255, 0.82)" : "rgba(5, 27, 20, 0.56)";
  const verseBoxBorder = isPaper ? "rgba(15, 81, 50, 0.16)" : "rgba(245, 212, 135, 0.22)";
  const verseBoxShadow = isPaper
    ? "0 12px 32px rgba(31, 36, 33, 0.06)"
    : "inset 0 1px 0 rgba(255, 255, 255, 0.05), 0 16px 40px rgba(0, 0, 0, 0.3)";
  const verseColor = isPaper ? "#1f2421" : "#FAF6EC";
  const verseShadow = isPaper ? "none" : "0 2px 12px rgba(0, 0, 0, 0.45)";
  const ayahColor = isPaper ? "#0f5132" : "#F5D487";
  const sourceBg = isPaper ? "#e6f0eb" : "rgba(8, 38, 28, 0.78)";
  const sourceBorder = isPaper ? "rgba(15, 81, 50, 0.28)" : "rgba(245, 212, 135, 0.35)";
  const sourceColor = isPaper ? "#0f5132" : "#F5D487";
  const dividerGrad = isPaper
    ? "linear-gradient(90deg, transparent, rgba(169, 129, 66, 0.65), transparent)"
    : "linear-gradient(90deg, transparent, rgba(245, 212, 135, 0.65), transparent)";
  const siteUrlColor = isPaper ? "#0f5132" : "rgba(245, 212, 135, 0.92)";

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<style>
  ${
    KUFI_B64
      ? `@font-face {
    font-family: 'DGKufi';
    src: url(data:font/ttf;base64,${KUFI_B64}) format('truetype');
    font-weight: 100 900;
    font-style: normal;
  }`
      : ""
  }
  ${
    UTHMANIC_B64
      ? `@font-face {
    font-family: 'UthmanicHafs';
    src: url(data:font/woff2;base64,${UTHMANIC_B64}) format('woff2');
    font-display: block;
  }`
      : ""
  }
  ${fontCss}

  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1080px;
    height: 1080px;
    overflow: hidden;
    background: ${pageBg};
    font-family: 'DGKufi', 'Segoe UI', Tahoma, Arial, sans-serif;
  }
  .canvas {
    position: relative;
    width: 1080px;
    height: 1080px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    padding: 86px 86px 76px;
    background: ${canvasGrad};
  }
  .bg-texture {
    position: absolute;
    inset: 0;
    ${bgUri ? `background-image: url('${bgUri}');` : ""}
    background-size: cover;
    background-position: center;
    opacity: ${bgOpacity};
    mix-blend-mode: ${bgBlend};
  }
  .vignette {
    position: absolute;
    inset: 0;
    background: ${vignetteGrad};
  }
  .outer-frame {
    position: absolute;
    inset: 34px;
    border: 2px solid ${outerBorder};
    border-radius: 36px;
  }
  .inner-frame {
    position: absolute;
    inset: 48px;
    border: 1px solid ${innerBorder};
    border-radius: 26px;
  }
  .corner-diamond {
    position: absolute;
    width: 12px;
    height: 12px;
    background: ${diamondColor};
    transform: rotate(45deg);
    opacity: 0.85;
  }
  .cd-tl { top: 29px; left: 29px; }
  .cd-tr { top: 29px; right: 29px; }
  .cd-bl { bottom: 29px; left: 29px; }
  .cd-br { bottom: 29px; right: 29px; }

  .top-section {
    position: relative;
    z-index: 10;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    text-align: center;
  }
  .badge {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 9px 26px;
    border-radius: 999px;
    border: 1px solid ${badgeBorder};
    background: ${badgeBg};
    color: ${badgeColor};
    font-size: 22px;
    font-weight: 700;
  }
  .dot {
    width: 7px;
    height: 7px;
    background: ${badgeDot};
    transform: rotate(45deg);
  }
  .stage {
    color: ${stageColor};
    font-size: 23px;
    font-weight: 600;
    max-width: 820px;
    line-height: 1.45;
  }

  .verse-wrap {
    position: relative;
    z-index: 10;
    width: 100%;
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px 18px;
  }
  .verse-box {
    width: 100%;
    max-width: 880px;
    padding: 40px 38px;
    border-radius: 28px;
    border: 1px solid ${verseBoxBorder};
    background: ${verseBoxBg};
    box-shadow: ${verseBoxShadow};
    text-align: center;
  }
  .verse-text {
    direction: rtl;
    unicode-bidi: isolate;
    font-family: 'UthmanicHafs', serif;
    font-size: ${fontSize}px;
    line-height: ${lineHeight};
    color: ${verseColor};
    text-shadow: ${verseShadow};
    word-spacing: ${isQcf ? "-0.14em" : "0.06em"};
    overflow-wrap: break-word;
  }
  .qcf-w {
    display: inline-block;
  }
  .ayah-end {
    color: ${ayahColor};
    margin: 0 4px;
  }
  .ayah-num {
    font-family: 'UthmanicHafs', serif;
    color: ${ayahColor};
    font-size: 0.82em;
    margin: 0 4px;
  }

  .bottom-section {
    position: relative;
    z-index: 10;
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 18px;
  }
  .source-pill {
    padding: 8px 28px;
    border-radius: 999px;
    border: 1px solid ${sourceBorder};
    background: ${sourceBg};
    color: ${sourceColor};
    font-size: 22px;
    font-weight: 700;
  }
  .divider {
    width: 300px;
    height: 1.5px;
    background: ${dividerGrad};
  }
  .footer-bar {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 8px;
  }
  .brand-mini {
    width: 112px;
    height: 54px;
    display: flex;
    align-items: center;
  }
  .brand-mini svg {
    width: 100%;
    height: 100%;
  }
  .site-url {
    direction: ltr;
    font-family: 'Segoe UI', system-ui, sans-serif;
    font-size: 21px;
    font-weight: 700;
    color: ${siteUrlColor};
    letter-spacing: 0.3px;
  }
</style>
</head>
<body>
  <div class="canvas">
    <div class="bg-texture"></div>
    <div class="vignette"></div>
    <div class="outer-frame"></div>
    <div class="inner-frame"></div>
    <div class="corner-diamond cd-tl"></div>
    <div class="corner-diamond cd-tr"></div>
    <div class="corner-diamond cd-bl"></div>
    <div class="corner-diamond cd-br"></div>

    <div class="top-section">
      <div class="badge">
        <span class="dot"></span>
        <span>من قصة ${escapeHtml(item.prophetDisplayTitle)}</span>
        <span class="dot"></span>
      </div>
      <p class="stage">«${escapeHtml(item.stageTitle)}»</p>
    </div>

    <div class="verse-wrap">
      <div class="verse-box">
        <p class="verse-text">${markup}</p>
      </div>
    </div>

    <div class="bottom-section">
      <div class="source-pill">سورة ${escapeHtml(item.surahName)} — ${escapeHtml(
    item.ayahRangeLabel
  )}</div>
      <div class="divider"></div>
      <div class="footer-bar">
        <div class="brand-mini">${wordmarkSvg}</div>
        <div class="site-url">${SITE_LABEL}</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

async function launchBrowser() {
  for (const channel of ["msedge", "chrome", undefined]) {
    try {
      return await chromium.launch({
        headless: true,
        ...(channel ? { channel } : {}),
      });
    } catch {
      // Try next channel
    }
  }
  throw new Error("Could not launch Edge, Chrome, or Playwright Chromium.");
}

async function main() {
  const candidates = collectCandidates();
  if (candidates.length === 0) {
    console.log("No matching passages found.");
    return;
  }

  console.log(`Generating ${candidates.length} verse card(s) into ${OUT_DIR}...`);
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const browser = await launchBrowser();
  try {
    const page = await browser.newPage({
      viewport: { width: 1080, height: 1080 },
      deviceScaleFactor: 1,
    });

    let done = 0;
    for (const item of candidates) {
      const targetDir = path.join(OUT_DIR, item.prophetSlug);
      fs.mkdirSync(targetDir, { recursive: true });
      const outFile = path.join(targetDir, `${item.passageId}.jpg`);

      const variant =
        THEME_MODE === "paper"
          ? "paper"
          : THEME_MODE === "emerald"
            ? "emerald"
            : done % 2 === 0
              ? "paper"
              : "emerald";
      const html = buildCardHtml(item, variant);
      await page.setContent(html, { waitUntil: "domcontentloaded" });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: outFile,
        type: "jpeg",
        quality: 90,
      });

      done++;
      if (done <= 5 || done % 25 === 0 || done === candidates.length) {
        console.log(`[${done}/${candidates.length}] ${item.prophetSlug}/${item.passageId}.jpg`);
      }
    }
  } finally {
    await browser.close();
  }

  console.log("Done!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
