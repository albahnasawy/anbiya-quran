#!/usr/bin/env node
/**
 * Automated 1080×1920 (9:16) Azkar & Prophets' Duas Reel generator.
 * Uses local playwright-core (Edge/Chrome/Chromium) + ffmpeg + local UthmanicHafs font.
 *
 * Usage:
 *   npm run reels:generate
 *   node scripts/generate-azkar-reels.mjs --only=dua-yunus,dua-musa
 *   node scripts/generate-azkar-reels.mjs --out=out/reels
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright-core";

const ROOT = process.cwd();
const CORPUS_PATH = path.join(ROOT, "data", "corpus", "azkar-reels.json");
const FONT_PATH = path.join(ROOT, "src", "fonts", "UthmanicHafs1Ver18.woff2");

function parseArgs() {
  const args = process.argv.slice(2);
  let only = null;
  let outDir = path.join(ROOT, "out", "reels");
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
    }
  }
  return { only, outDir };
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
  };
}

function buildReelHtml(reel, fontDataUri) {
  const c = getThemeColors(reel.theme);
  const textLen = reel.textAr.length;
  const fontSizePx =
    textLen > 240 ? 44 : textLen > 160 ? 52 : textLen > 100 ? 60 : 72;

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
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1080px;
    height: 1920px;
    overflow: hidden;
    background: radial-gradient(circle at 50% 24%, ${c.bg} 0%, ${c.bg2} 100%);
    color: ${c.ink};
    font-family: system-ui, "Segoe UI", Tahoma, sans-serif;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    padding: 150px 96px 190px;
    position: relative;
  }
  .frame-outer {
    position: absolute;
    inset: 48px;
    border: 2px solid ${c.border};
    border-radius: 44px;
    pointer-events: none;
  }
  .frame-inner {
    position: absolute;
    inset: 64px;
    border: 1px solid ${c.border};
    border-radius: 34px;
    opacity: 0.55;
    pointer-events: none;
  }
  .top {
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20px;
    z-index: 2;
  }
  .emblem {
    width: 56px;
    height: 56px;
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .emblem span {
    position: absolute;
    width: 38px;
    height: 38px;
    border: 2.5px solid ${c.gold};
    border-radius: 5px;
  }
  .emblem span:last-child {
    transform: rotate(45deg);
    opacity: 0.78;
  }
  .title {
    font-size: 42px;
    font-weight: 700;
    color: ${c.gold};
    letter-spacing: 0;
  }
  .center {
    width: 100%;
    padding: 64px 54px;
    border-radius: 36px;
    border: 1.5px solid ${c.border};
    background: ${c.cardBg};
    text-align: center;
    z-index: 2;
  }
  .verse {
    font-family: "UthmanicHafs", "Traditional Arabic", serif;
    font-size: ${fontSizePx}px;
    line-height: 2.15;
    color: ${c.ink};
    font-weight: 400;
  }
  .repeat {
    margin-top: 34px;
    display: inline-block;
    padding: 10px 26px;
    border-radius: 999px;
    border: 1.5px solid ${c.border};
    font-size: 28px;
    color: ${c.gold};
    font-weight: 600;
  }
  .bottom {
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 18px;
    z-index: 2;
  }
  .source {
    font-size: 32px;
    color: ${c.muted};
    font-weight: 600;
  }
  .divider {
    width: 120px;
    height: 2px;
    background: ${c.gold};
    opacity: 0.6;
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
    opacity: 0.85;
  }
</style>
</head>
<body>
  <div class="frame-outer"></div>
  <div class="frame-inner"></div>

  <div class="top">
    <div class="emblem"><span></span><span></span></div>
    <div class="title">${escapeHtml(reel.titleAr)}</div>
  </div>

  <div class="center">
    <p class="verse">${escapeHtml(reel.textAr)}</p>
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
  const res = await fetch(url);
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

async function buildAudio(reel, tmpDir) {
  if (!reel.audioUrls || reel.audioUrls.length === 0) {
    return null;
  }

  const partPaths = [];
  for (let i = 0; i < reel.audioUrls.length; i++) {
    const dest = path.join(tmpDir, `${reel.id}-part-${i}.mp3`);
    await downloadFile(reel.audioUrls[i], dest);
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
  const { only, outDir } = parseArgs();
  const data = JSON.parse(fs.readFileSync(CORPUS_PATH, "utf8"));
  const fontB64 = fs.readFileSync(FONT_PATH).toString("base64");
  const fontDataUri = `data:font/woff2;base64,${fontB64}`;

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
      const html = buildReelHtml(reel, fontDataUri);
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
        audioPath = await buildAudio(reel, tmpDir);
      } catch (err) {
        console.warn(`\n  [warn] audio failed for ${reel.id}: ${err.message} (using silent track)`);
      }

      const audioDur = audioPath ? probeDurationSec(audioPath) : null;
      const totalDur = Math.max(reel.durationSec || 12, audioDur ? Math.ceil(audioDur + 1.5) : 12);
      const fadeOutStart = Math.max(0.5, totalDur - 0.7).toFixed(2);

      const vf = [
        "scale=1080:1920",
        "format=yuv420p",
        `fade=t=in:st=0:d=0.6`,
        `fade=t=out:st=${fadeOutStart}:d=0.7`,
      ].join(",");

      const ffmpegArgs = audioPath
        ? [
            "-y",
            "-loop", "1",
            "-framerate", "30",
            "-t", String(totalDur),
            "-i", pngPath,
            "-i", audioPath,
            "-filter_complex", `[0:v]${vf}[v];[1:a]apad=pad_dur=2,afade=t=out:st=${fadeOutStart}:d=0.6[a]`,
            "-map", "[v]",
            "-map", "[a]",
            "-c:v", "libx264",
            "-preset", "medium",
            "-crf", "24",
            "-c:a", "aac",
            "-b:a", "128k",
            "-shortest",
            "-movflags", "+faststart",
            mp4Path,
          ]
        : [
            "-y",
            "-loop", "1",
            "-framerate", "30",
            "-t", String(totalDur),
            "-i", pngPath,
            "-f", "lavfi",
            "-t", String(totalDur),
            "-i", "anullsrc=channel_layout=stereo:sample_rate=44100",
            "-vf", vf,
            "-c:v", "libx264",
            "-preset", "medium",
            "-crf", "24",
            "-c:a", "aac",
            "-b:a", "96k",
            "-shortest",
            "-movflags", "+faststart",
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
