#!/usr/bin/env node
/**
 * Animated 30 FPS 1080×1920 (9:16) Tasbeeh & Dhikr Counter Reel generator.
 * Uses local playwright-core (Edge/Chrome/Chromium) piped straight into ffmpeg,
 * with exact Madinah Mushaf QCF V2 glyphs and synthesized zero-music SFX
 * cleanly mixed with real Quranic/Azkar audio.
 *
 * Usage:
 *   npm run reels:counter
 *   node scripts/generate-counter-reels.mjs --only=salawat-counter
 *   node scripts/generate-counter-reels.mjs --style=floating-glass --preview-only
 *   node scripts/generate-counter-reels.mjs --style=floating-phone --only=salawat-counter
 *   node scripts/generate-counter-reels.mjs --style=floating-glass --all-reciters --out=out/reels
 *   node scripts/generate-counter-reels.mjs --only=salawat-counter --audio=path/to/voice.mp3
 *   node scripts/generate-counter-reels.mjs --reciter=dossary --only=salawat-counter
 *   node scripts/generate-counter-reels.mjs --out=out/reels-counter --storyboard=tmp/sb
 *
 * Styles: floating-glass (default), floating-phone, full
 * Reciters: alafasy (default), husary, abdulbasit, minshawi, dossary, minshawi-mujawwad
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawn } from "node:child_process";
import { chromium } from "playwright-core";

const ROOT = process.cwd();
const FONT_PATH = path.join(ROOT, "src", "fonts", "UthmanicHafs1Ver18.woff2");
const QCF_DIR = path.join(ROOT, "public", "fonts", "qcf-v2");
const BG_DIR = path.join(ROOT, "public", "reels-bg");
const PROPHETS_DIR = path.join(ROOT, "data", "corpus", "prophets");
const TOPICS_PATH = path.join(ROOT, "data", "corpus", "quran-topics.json");

const FPS = 30;
const WIDTH = 1080;
const HEIGHT = 1920;
const SAMPLE_RATE = 44100;

const RECITERS_MAP = {
  alafasy: "Alafasy_128kbps",
  husary: "Husary_128kbps",
  abdulbasit: "Abdul_Basit_Murattal_192kbps",
  minshawi: "Minshawy_Murattal_128kbps",
  dossary: "Yasser_Ad-Dussary_128kbps",
  "minshawi-mujawwad": "Minshawy_Mujawwad_192kbps",
};

const PRESETS = [
  {
    id: "salawat-counter",
    eyebrowAr: "عَدَّادُ الذِّكْرِ",
    titleAr: "الصَّلَاةُ عَلَى النَّبِيِّ ﷺ",
    subtitleAr: "",
    repeatCount: 33,
    visualType: "rosette",
    karaokeWords: ["اللَّهُمَّ", "صَلِّ", "وَسَلِّمْ", "عَلَى", "نَبِيِّنَا", "مُحَمَّدٍ"],
    karaokeCols: 3,
    bgFile: "madinah-night.webp",
    scrimCss:
      "linear-gradient(180deg, rgba(4,24,17,0.82) 0%, rgba(4,24,17,0.72) 48%, rgba(4,24,17,0.52) 72%, rgba(3,16,11,0.86) 100%)",
    palette: {
      ink: "#f8f4ea",
      muted: "#c6d8cf",
      gold: "#e7c574",
      goldBright: "#fae3a6",
      accent: "#6cd6a8",
      petal1: "#1a7554",
      petal2: "#9ee8c5",
      cardBg: "rgba(5, 26, 18, 0.62)",
      cardBorder: "rgba(231, 197, 116, 0.34)",
      beadOff: "rgba(255, 255, 255, 0.16)",
      outroBg: "radial-gradient(circle at 50% 44%, #0d3626 0%, #061c14 58%, #030e0a 100%)",
    },
    verseKey: "33:56",
    verseFontPx: 42,
    sourceAr: "سورة الأحزاب — الآية 56",
    audioUrl: "https://everyayah.com/data/Alafasy_128kbps/033056.mp3",
    introLocalFile: "data/azkar-audio/salawat-intro.mp3",
    spokenDhikrFile: "data/azkar-audio/salawat-once.mp3",
    spokenGapSec: 0.22,
  },
  {
    id: "tasbih-counter",
    eyebrowAr: "عَدَّادُ التَّسْبِيحِ",
    titleAr: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ\nسُبْحَانَ اللَّهِ الْعَظِيمِ",
    subtitleAr: "",
    repeatCount: 33,
    visualType: "sapling",
    karaokeWords: ["سُبْحَانَ", "اللَّهِ", "وَبِحَمْدِهِ", "سُبْحَانَ", "اللَّهِ", "الْعَظِيمِ"],
    karaokeCols: 3,
    bgFile: "blue-quran.webp",
    scrimCss: "rgba(6, 14, 30, 0.16)",
    palette: {
      ink: "#f7f2e6",
      muted: "#c2cfe2",
      gold: "#e8c468",
      goldBright: "#fce5a2",
      accent: "#6ad39e",
      petal1: "#1c7a52",
      petal2: "#9ae3ba",
      cardBg: "rgba(8, 19, 39, 0.62)",
      cardBorder: "rgba(232, 196, 104, 0.34)",
      beadOff: "rgba(255, 255, 255, 0.16)",
      outroBg: "radial-gradient(circle at 50% 44%, #12274e 0%, #081329 58%, #040914 100%)",
    },
    hadithAr: "«كَلِمَتَانِ خَفِيفَتَانِ عَلَى اللِّسَانِ، ثَقِيلَتَانِ فِي الْمِيزَانِ، حَبِيبَتَانِ إِلَى الرَّحْمَـٰنِ»",
    sourceAr: "صحيح البخاري (6406) — صحيح مسلم (2694)",
    audioUrl: "https://www.hisnmuslim.com/audio/ar/256.mp3",
    introLocalFile: "data/azkar-audio/tasbih-intro.mp3",
    spokenDhikrFile: "data/azkar-audio/tasbih-once.mp3",
    spokenGapSec: 0.22,
  },
  {
    id: "hamd-counter",
    eyebrowAr: "عَدَّادُ الذِّكْرِ",
    titleAr: "الْحَمْدُ لِلَّهِ",
    subtitleAr: "حَمْدًا كَثِيرًا طَيِّبًا مُبَارَكًا فِيهِ",
    repeatCount: 33,
    visualType: "rosette",
    bgFile: "blue-quran.webp",
    scrimCss: "rgba(6, 14, 30, 0.12)",
    palette: {
      ink: "#f7f3ea",
      muted: "#c4d2e5",
      gold: "#e8c676",
      goldBright: "#fbe4a8",
      accent: "#7ec4f2",
      petal1: "#245b96",
      petal2: "#b9e0ff",
      cardBg: "rgba(8, 19, 39, 0.60)",
      cardBorder: "rgba(232, 198, 118, 0.34)",
      beadOff: "rgba(255, 255, 255, 0.16)",
      outroBg: "radial-gradient(circle at 50% 44%, #142c57 0%, #081329 58%, #040914 100%)",
    },
    verseKey: "1:2",
    verseFontPx: 54,
    sourceAr: "سورة الفاتحة — الآية 2",
    audioUrl: "https://everyayah.com/data/Alafasy_128kbps/001002.mp3",
    spokenDhikrFile: "data/azkar-audio/hamd-once.mp3",
    spokenGapSec: 0.22,
  },
  {
    id: "takbir-counter",
    eyebrowAr: "عَدَّادُ التَّسْبِيحِ",
    titleAr: "اللَّهُ أَكْبَرُ",
    subtitleAr: "",
    repeatCount: 33,
    visualType: "rosette",
    karaokeWords: ["اللَّهُ", "أَكْبَرُ"],
    karaokeCols: 2,
    bgFile: "makkah-emerald.webp",
    scrimCss:
      "linear-gradient(180deg, rgba(4,24,17,0.82) 0%, rgba(4,24,17,0.70) 48%, rgba(4,24,17,0.48) 72%, rgba(3,16,11,0.86) 100%)",
    palette: {
      ink: "#f8f3e8",
      muted: "#cbe0d5",
      gold: "#e5c680",
      goldBright: "#fae3a6",
      accent: "#6ce0ae",
      petal1: "#166e4e",
      petal2: "#a8f0cf",
      cardBg: "rgba(6, 26, 18, 0.60)",
      cardBorder: "rgba(229, 198, 128, 0.34)",
      beadOff: "rgba(255, 255, 255, 0.16)",
      outroBg: "radial-gradient(circle at 50% 44%, #0d3626 0%, #061c14 58%, #030e0a 100%)",
    },
    verseKey: "74:3",
    verseFontPx: 58,
    sourceAr: "سورة المدثر — الآية 3",
    audioUrl: "https://everyayah.com/data/Alafasy_128kbps/074003.mp3",
    spokenDhikrFile: "data/azkar-audio/takbir-once.mp3",
    spokenGapSec: 0.18,
  },
];

/* ------------------------------------------------------------------ */
/* CLI & corpus helpers                                                */
/* ------------------------------------------------------------------ */

function parseArgs() {
  const args = process.argv.slice(2);
  let only = null;
  let outDir = path.join(ROOT, "out", "reels-counter");
  let reciter = "alafasy";
  let style = "floating-glass";
  let previewOnly = false;
  let allReciters = false;
  let customAudio = null;
  let storyboardDir = null;
  for (const arg of args) {
    if (arg.startsWith("--only=")) {
      only = new Set(
        arg.slice("--only=".length).split(",").map((s) => s.trim()).filter(Boolean)
      );
    } else if (arg.startsWith("--out=")) {
      outDir = path.resolve(ROOT, arg.slice("--out=".length));
    } else if (arg.startsWith("--reciter=")) {
      reciter = arg.slice("--reciter=".length).trim().toLowerCase();
    } else if (arg.startsWith("--style=")) {
      style = arg.slice("--style=".length).trim().toLowerCase();
    } else if (arg === "--preview-only") {
      previewOnly = true;
    } else if (arg === "--all-reciters") {
      allReciters = true;
    } else if (arg.startsWith("--audio=")) {
      customAudio = path.resolve(arg.slice("--audio=".length));
    } else if (arg.startsWith("--storyboard=")) {
      storyboardDir = path.resolve(arg.slice("--storyboard=".length));
    }
  }
  const reciterFolder = RECITERS_MAP[reciter];
  if (!reciterFolder) {
    throw new Error(
      `Unknown reciter "${reciter}". Choose one of: ${Object.keys(RECITERS_MAP).join(", ")}`
    );
  }
  if (!["floating-glass", "floating-phone", "full"].includes(style)) {
    throw new Error(`Unknown style "${style}". Choose one of: floating-glass, floating-phone, full`);
  }
  return { only, outDir, reciter, reciterFolder, style, previewOnly, allReciters, customAudio, storyboardDir };
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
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

function getQcfFontDataUri(page) {
  const b64 = fs.readFileSync(path.join(QCF_DIR, `p${page}.woff2`)).toString("base64");
  return `data:font/woff2;base64,${b64}`;
}

function getBgDataUri(bgFile) {
  const full = path.join(BG_DIR, bgFile);
  if (!fs.existsSync(full)) return "";
  return `data:image/webp;base64,${fs.readFileSync(full).toString("base64")}`;
}

/* ------------------------------------------------------------------ */
/* Zero-music procedural SFX synthesizer (pure stereo 16-bit WAV)      */
/* ------------------------------------------------------------------ */

function writeStereoWav(destPath, left, right, sampleRate = SAMPLE_RATE) {
  const numSamples = left.length;
  const buffer = Buffer.alloc(44 + numSamples * 4);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + numSamples * 4, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(2, 22); // stereo
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 4, 28);
  buffer.writeUInt16LE(4, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(numSamples * 4, 40);

  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    buffer.writeInt16LE(Math.round(l * 32767), 44 + i * 4);
    buffer.writeInt16LE(Math.round(r * 32767), 44 + i * 4 + 2);
  }
  fs.writeFileSync(destPath, buffer);
}

/** Generate gentle intro whoosh + tactile pearl bead clicks + warm completion chime */
function synthesizeCounterSfx(destPath, totalDur, countStart, countStep, repeatCount) {
  const totalSamples = Math.ceil(totalDur * SAMPLE_RATE);
  const L = new Float32Array(totalSamples);
  const R = new Float32Array(totalSamples);

  // 1) Soft airy intro whoosh (t = 0.12s .. 0.92s)
  const wStart = Math.floor(0.12 * SAMPLE_RATE);
  const wLen = Math.floor(0.8 * SAMPLE_RATE);
  let lp1 = 0;
  let lp2 = 0;
  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff - 0.5;
  };
  for (let i = 0; i < wLen && wStart + i < totalSamples; i++) {
    const u = i / wLen;
    const env = Math.sin(Math.PI * u) ** 1.6 * 0.14;
    const cutoff = 0.04 + 0.18 * Math.sin(Math.PI * u);
    const noise = rand();
    lp1 += cutoff * (noise - lp1);
    lp2 += cutoff * (lp1 - lp2);
    const pan = 0.35 + 0.3 * u;
    L[wStart + i] += lp2 * env * (1 - pan);
    R[wStart + i] += lp2 * env * pan;
  }

  // 2) Tactile wooden-pearl bead click on each count (no harsh tick)
  for (let c = 1; c <= repeatCount; c++) {
    const t0 = countStart + (c - 1) * countStep;
    const startIdx = Math.floor(t0 * SAMPLE_RATE);
    const clickLen = Math.floor(0.036 * SAMPLE_RATE);
    const baseFreq = 980 + (c % 3) * 42;
    const pan = 0.5 + ((c - 1) / Math.max(1, repeatCount - 1) - 0.5) * 0.32;
    for (let i = 0; i < clickLen && startIdx + i < totalSamples; i++) {
      const s = i / SAMPLE_RATE;
      const env = Math.exp(-s * 165) * 0.24;
      const body =
        Math.sin(2 * Math.PI * baseFreq * s) * 0.65 +
        Math.sin(2 * Math.PI * baseFreq * 2.18 * s) * 0.25 * Math.exp(-s * 120) +
        Math.sin(2 * Math.PI * 310 * s) * 0.18;
      L[startIdx + i] += body * env * (1 - pan);
      R[startIdx + i] += body * env * pan;
    }
  }

  // 3) Warm peaceful harmonic chime at completion (after final count completes)
  const chimeTime =
    (typeof arguments[5] === "number" ? arguments[5] : countStart + (repeatCount - 1) * countStep + 0.08);
  const cStart = Math.floor(chimeTime * SAMPLE_RATE);
  const chimeLen = Math.floor(2.0 * SAMPLE_RATE);
  const notes = [
    { f: 523.25, a: 0.20, d: 2.2 }, // C5
    { f: 659.25, a: 0.13, d: 2.7 }, // E5
    { f: 783.99, a: 0.10, d: 3.1 }, // G5
    { f: 1046.5, a: 0.06, d: 3.8 }, // C6
  ];
  for (let i = 0; i < chimeLen && cStart + i < totalSamples; i++) {
    const s = i / SAMPLE_RATE;
    const attack = Math.min(1, s / 0.02);
    let sample = 0;
    for (const n of notes) {
      sample += Math.sin(2 * Math.PI * n.f * s) * n.a * Math.exp(-s * n.d);
    }
    const v = sample * attack * 0.55;
    L[cStart + i] += v * 0.96;
    R[cStart + i] += v * 1.04;
  }

  writeStereoWav(destPath, L, R);
}

/* ------------------------------------------------------------------ */
/* Animated HTML/SVG Stage                                             */
/* ------------------------------------------------------------------ */

function buildCounterHtml(preset, uthmanicUri, qcfVerseMap, timing, style = "floating-glass") {
  const p = preset.palette;
  const bgUri = getBgDataUri(preset.bgFile);
  const isFloating = style === "floating-glass" || style === "floating-phone";
  const isPhone = style === "floating-phone";
  const isTitleTwoLines = preset.titleAr.includes("\n");
  const effectiveVerseFontPx = isFloating ? Math.round((preset.verseFontPx || 44) * 0.88) : (preset.verseFontPx || 44);
  const titleHtml = preset.titleAr
    .split("\n")
    .map((line) => `<div>${escapeHtml(line)}</div>`)
    .join("");
  const subtitleHtml = preset.subtitleAr
    ? preset.subtitleAr
        .split("\n")
        .map((line) => `<div>${escapeHtml(line)}</div>`)
        .join("")
    : "";

  let extraFontFaces = "";
  let supportInnerHtml = "";
  if (preset.verseKey && qcfVerseMap.has(preset.verseKey)) {
    const entry = qcfVerseMap.get(preset.verseKey);
    const pages = new Set();
    const parts = [];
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
    supportInnerHtml = `<p class="support-verse verse-qcf" style="font-size:${effectiveVerseFontPx}px;">${parts.join("")}</p>`;
  } else if (preset.hadithAr) {
    supportInnerHtml = `<p class="support-verse support-hadith">${escapeHtml(preset.hadithAr)}</p>`;
  }

  // Karaoke word pills if present
  const karaokeHtml =
    preset.karaokeWords && preset.karaokeWords.length > 0
      ? `<div class="karaoke-grid" style="grid-template-columns: repeat(${preset.karaokeCols || 3}, minmax(0, 1fr));">
          ${preset.karaokeWords
            .map((w, i) => `<div class="k-pill" id="kp-${i}">${escapeHtml(w)}</div>`)
            .join("")}
         </div>`
      : "";

  // 33 pearl beads (RTL: right-most bead is #1, left-most is #33)
  const beadsHtml = Array.from({ length: preset.repeatCount })
    .map((_, i) => `<span class="bead" id="bead-${i + 1}"></span>`)
    .join("");

  // Deterministic soft luminous golden bokeh bubbles + dust motes (outer & inner)
  const particles = Array.from({ length: 34 }).map((_, i) => {
    const seed = (i * 9301 + 49297) % 233280;
    const isBokeh = i % 3 === 0;
    const x = 40 + ((seed * 37) % 1000);
    const y0 = 60 + ((seed * 73) % 1760);
    const r = isBokeh ? 14 + ((seed * 13) % 22) : 2.4 + ((seed * 13) % 34) / 10;
    const speed = isBokeh ? 9 + ((seed * 19) % 14) : 14 + ((seed * 19) % 24);
    const op = isBokeh
      ? (0.14 + ((seed * 11) % 14) / 100).toFixed(2)
      : (0.34 + ((seed * 11) % 36) / 100).toFixed(2);
    return { x, y0, r, speed, op, isBokeh, phase: (i * 0.7).toFixed(2) };
  });
  const innerParticles = Array.from({ length: 20 }).map((_, i) => {
    const seed = (i * 7919 + 12347) % 233280;
    const isBokeh = i % 3 === 0;
    const x = 40 + ((seed * 41) % 840);
    const y0 = 60 + ((seed * 67) % 1340);
    const r = isBokeh ? 12 + ((seed * 17) % 20) : 2.2 + ((seed * 11) % 28) / 10;
    const speed = isBokeh ? 8 + ((seed * 23) % 12) : 12 + ((seed * 13) % 18);
    const op = isBokeh
      ? (0.14 + ((seed * 7) % 12) / 100).toFixed(2)
      : (0.28 + ((seed * 11) % 30) / 100).toFixed(2);
    return { x, y0, r, speed, op, isBokeh, phase: (i * 0.9 + 1.1).toFixed(2) };
  });

  // Pre-build rosette petals (33 sculpted pointed Islamic petals fanning clockwise from 12 o'clock)
  const rosettePetalsSvg = Array.from({ length: preset.repeatCount })
    .map((_, i) => {
      const angle = (i / preset.repeatCount) * 360;
      const len = i % 2 === 0 ? 132 : 114;
      const w = i % 2 === 0 ? 22 : 18;
      return `<g transform="rotate(${angle.toFixed(2)})">
        <path id="petal-${i + 1}" class="petal"
          d="M 0 -22 C ${w} -${(len * 0.44).toFixed(1)}, ${(w * 0.72).toFixed(1)} -${(len * 0.82).toFixed(1)}, 0 -${len} C -${(w * 0.72).toFixed(1)} -${(len * 0.82).toFixed(1)}, -${w} -${(len * 0.44).toFixed(1)}, 0 -22 Z"
          fill="${i % 2 === 0 ? "url(#petalGradA)" : "url(#petalGradB)"}"
          stroke="rgba(250,227,166,0.52)" stroke-width="1.15"
          opacity="0" transform="scale(0.1)"/>
      </g>`;
    })
    .join("\n");

  // Pre-build sapling leaves (33 emerald leaves sprouting along curved trunk & branches)
  const saplingLeaves = [];
  for (let i = 0; i < preset.repeatCount; i++) {
    const t = i / (preset.repeatCount - 1);
    const branchIdx = i % 5;
    let lx, ly, rot;
    if (branchIdx === 0) {
      // Main trunk rising upward
      lx = 0 + (i % 2 === 0 ? -12 : 12);
      ly = -45 - t * 195;
      rot = i % 2 === 0 ? -52 : 52;
    } else if (branchIdx === 1) {
      // Lower left branch
      const u = t * 0.95 + 0.05;
      lx = -10 - u * 112;
      ly = -75 - u * 72 + (i % 2 === 0 ? -6 : 8);
      rot = i % 2 === 0 ? -115 : -25;
    } else if (branchIdx === 2) {
      // Lower right branch
      const u = t * 0.95 + 0.05;
      lx = 10 + u * 112;
      ly = -88 - u * 76 + (i % 2 === 0 ? -6 : 8);
      rot = i % 2 === 0 ? 115 : 25;
    } else if (branchIdx === 3) {
      // Upper left branch
      const u = t * 0.9 + 0.1;
      lx = -8 - u * 86;
      ly = -140 - u * 90 + (i % 2 === 0 ? -5 : 7);
      rot = i % 2 === 0 ? -100 : -35;
    } else {
      // Upper right branch
      const u = t * 0.9 + 0.1;
      lx = 8 + u * 86;
      ly = -152 - u * 88 + (i % 2 === 0 ? -5 : 7);
      rot = i % 2 === 0 ? 100 : 35;
    }
    saplingLeaves.push({ lx: lx.toFixed(1), ly: ly.toFixed(1), rot: rot.toFixed(1), s: (0.85 + (i % 3) * 0.16).toFixed(2) });
  }
  const saplingLeavesSvg = saplingLeaves
    .map(
      (lf, idx) => `<g id="leaf-${idx + 1}" data-base="translate(${lf.lx}, ${lf.ly}) rotate(${lf.rot}) " transform="translate(${lf.lx}, ${lf.ly}) rotate(${lf.rot}) scale(0)" opacity="0">
        <path d="M 0 0 C 12 -10, 14 -28, 0 -42 C -14 -28, -12 -10, 0 0 Z"
          fill="${idx % 2 === 0 ? "url(#petalGradA)" : "url(#petalGradB)"}"
          stroke="rgba(250,227,166,0.45)" stroke-width="1"/>
        <line x1="0" y1="-2" x2="0" y2="-34" stroke="rgba(255,255,255,0.28)" stroke-width="0.9"/>
      </g>`
    )
    .join("\n");

  const visualSvg =
    preset.visualType === "sapling"
      ? `<svg id="growth-svg" width="${isFloating ? 320 : 380}" height="${isFloating ? 286 : 340}" viewBox="-190 -300 380 340" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="growthGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="${p.goldBright}" stop-opacity="0.55"/>
              <stop offset="50%" stop-color="${p.accent}" stop-opacity="0.22"/>
              <stop offset="100%" stop-color="${p.accent}" stop-opacity="0"/>
            </radialGradient>
            <linearGradient id="petalGradA" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stop-color="${p.petal1}"/>
              <stop offset="100%" stop-color="${p.petal2}"/>
            </linearGradient>
            <linearGradient id="petalGradB" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stop-color="${p.accent}"/>
              <stop offset="100%" stop-color="${p.goldBright}"/>
            </linearGradient>
          </defs>
          <circle id="completion-halo" cx="0" cy="-148" r="168" fill="url(#growthGlow)" opacity="0"/>
          <g stroke="#b89358" stroke-linecap="round" fill="none">
            <path id="trunk-main" d="M 0 12 C 4 -65, -4 -145, 0 -240" stroke-width="8" opacity="0.92"/>
            <path id="branch-l1" d="M -1 -74 C -42 -96, -86 -116, -124 -146" stroke-width="4.5" opacity="0.88"/>
            <path id="branch-r1" d="M 1 -88 C 44 -112, 88 -132, 126 -160" stroke-width="4.5" opacity="0.88"/>
            <path id="branch-l2" d="M -1 -140 C -34 -168, -64 -192, -96 -226" stroke-width="3.4" opacity="0.85"/>
            <path id="branch-r2" d="M 1 -152 C 34 -180, 66 -202, 96 -236" stroke-width="3.4" opacity="0.85"/>
          </g>
          ${saplingLeavesSvg}
        </svg>`
      : `<svg id="growth-svg" width="${isFloating ? 320 : 380}" height="${isFloating ? 286 : 340}" viewBox="-190 -170 380 340" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="growthGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="${p.goldBright}" stop-opacity="0.62"/>
              <stop offset="46%" stop-color="${p.accent}" stop-opacity="0.26"/>
              <stop offset="100%" stop-color="${p.accent}" stop-opacity="0"/>
            </radialGradient>
            <linearGradient id="petalGradA" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stop-color="${p.petal1}" stop-opacity="0.95"/>
              <stop offset="68%" stop-color="${p.petal2}" stop-opacity="0.92"/>
              <stop offset="100%" stop-color="${p.goldBright}" stop-opacity="0.96"/>
            </linearGradient>
            <linearGradient id="petalGradB" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stop-color="${p.petal1}" stop-opacity="0.85"/>
              <stop offset="72%" stop-color="${p.accent}" stop-opacity="0.88"/>
              <stop offset="100%" stop-color="#f7f2e4" stop-opacity="0.95"/>
            </linearGradient>
          </defs>
          <circle id="completion-halo" cx="0" cy="0" r="168" fill="url(#growthGlow)" opacity="0"/>
          <circle cx="0" cy="0" r="142" fill="none" stroke="${p.gold}" stroke-width="0.9" stroke-dasharray="4 7" opacity="0.26"/>
          <g id="rosette-group">
            ${rosettePetalsSvg}
          </g>
          <circle cx="0" cy="0" r="24" fill="rgba(5,20,14,0.88)" stroke="${p.goldBright}" stroke-width="2.4"/>
          <circle cx="0" cy="0" r="10.5" fill="${p.goldBright}" opacity="0.92"/>
        </svg>`;

  const ringR = isFloating ? 72 : 82;
  const dialSize = isFloating ? 166 : 186;
  const ringCirc = (2 * Math.PI * ringR).toFixed(2);
  const bodyBgCss = isFloating
    ? p.outroBg
    : bgUri
      ? `url("${bgUri}") center/cover no-repeat`
      : "#061c14";
  const stageTransformCss = isFloating
    ? `
    .card-shell {
      position: absolute;
      left: 50%;
      top: ${isPhone ? 76 : 86}px;
      width: ${isPhone ? 900 : 924}px;
      height: ${isPhone ? 1490 : 1470}px;
      margin-left: -${isPhone ? 450 : 462}px;
      border-radius: ${isPhone ? 66 : 54}px;
      z-index: 4;
      transform-origin: center center;
      box-shadow: 0 46px 104px rgba(0, 0, 0, 0.72), 0 0 58px rgba(231, 197, 116, 0.12);
      padding: ${isPhone ? "12px" : "0"};
      ${isPhone ? "background: linear-gradient(155deg, rgba(231,197,116,0.44) 0%, rgba(22,38,32,0.92) 38%, rgba(9,16,13,0.96) 72%, rgba(231,197,116,0.34) 100%);" : ""}
    }
    .card-inner {
      position: relative;
      width: 100%;
      height: 100%;
      border-radius: ${isPhone ? 54 : 54}px;
      overflow: hidden;
      background: ${bgUri ? `url("${bgUri}") center/${preset.bgFile === "blue-quran.webp" ? "100% 100%" : "cover"} no-repeat` : "#061c14"};
      border: ${isPhone ? "1px solid rgba(231,197,116,0.22)" : "1.8px solid rgba(231,197,116,0.42)"};
    }
    .card-inner::after {
      content: "";
      position: absolute;
      inset: 0;
      border-radius: inherit;
      pointer-events: none;
      background: linear-gradient(145deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.0) 28%, rgba(255,255,255,0.0) 76%, rgba(231,197,116,0.06) 100%);
      z-index: 5;
    }
    .phone-speaker {
      position: absolute;
      top: 26px;
      left: 50%;
      transform: translateX(-50%);
      width: 96px;
      height: 8px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.24);
      border: 1px solid rgba(255, 255, 255, 0.12);
      z-index: 6;
    }
    .phone-btn-l1, .phone-btn-l2, .phone-btn-r1 {
      position: absolute;
      width: 5px;
      background: rgba(231, 197, 116, 0.34);
      border-radius: 3px;
      z-index: 2;
    }
    .phone-btn-l1 { left: -4px; top: 240px; height: 68px; }
    .phone-btn-l2 { left: -4px; top: 326px; height: 68px; }
    .phone-btn-r1 { right: -4px; top: 276px; height: 102px; }
    .card-content {
      position: relative;
      z-index: 4;
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: ${isPhone ? 68 : 56}px 46px 40px;
    }
    .card-scrim {
      position: absolute;
      inset: 0;
      background: ${preset.scrimCss};
      z-index: 1;
    }
    .card-inset-rule {
      position: absolute;
      inset: 16px;
      border-radius: ${isPhone ? 40 : 40}px;
      border: 0.9px solid rgba(231, 197, 116, 0.18);
      pointer-events: none;
      z-index: 2;
    }
    `
    : "";

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8"/>
<style>
  @font-face {
    font-family: "UthmanicHafs";
    src: url("${uthmanicUri}") format("woff2");
    font-weight: 400;
    font-style: normal;
  }
  ${extraFontFaces}
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: ${WIDTH}px;
    height: ${HEIGHT}px;
    overflow: hidden;
    background: ${bodyBgCss};
    font-family: system-ui, "Segoe UI", Tahoma, sans-serif;
    color: ${p.ink};
    position: relative;
  }
  .scrim {
    position: absolute;
    inset: 0;
    background: ${isFloating ? "transparent" : preset.scrimCss};
    z-index: 1;
  }
  #particles {
    position: absolute;
    inset: 0;
    z-index: 2;
    pointer-events: none;
  }
  .frame-border {
    position: absolute;
    inset: 38px;
    border-radius: 28px;
    border: 1.25px solid ${p.gold};
    opacity: ${isFloating ? "0" : "0.24"};
    z-index: 3;
    pointer-events: none;
  }
  .frame-border-inner {
    position: absolute;
    inset: 48px;
    border-radius: 22px;
    border: 0.7px solid ${p.gold};
    opacity: ${isFloating ? "0" : "0.14"};
    z-index: 3;
    pointer-events: none;
  }
  ${stageTransformCss}
  #main-stage:not(.card-shell) {
    position: absolute;
    inset: 0;
    z-index: 4;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 122px 76px 0;
  }
  .header {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: ${isFloating ? 10 : 14}px;
    width: 100%;
  }
  .emblem {
    width: ${isFloating ? 44 : 50}px;
    height: ${isFloating ? 44 : 50}px;
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .emblem span {
    position: absolute;
    width: ${isFloating ? 28 : 32}px;
    height: ${isFloating ? 28 : 32}px;
    border: 2.2px solid ${p.gold};
    border-radius: 5px;
  }
  .emblem span:last-child {
    transform: rotate(45deg);
    opacity: 0.85;
  }
  .eyebrow {
    font-size: ${isFloating ? 23 : 26}px;
    font-weight: 600;
    color: ${p.muted};
    letter-spacing: 0.02em;
    opacity: 0.92;
  }
  .dhikr-title {
    font-family: "UthmanicHafs", "Traditional Arabic", serif;
    font-size: ${isFloating ? (isTitleTwoLines ? 58 : 70) : (isTitleTwoLines ? 66 : 80)}px;
    line-height: 1.40;
    color: ${p.goldBright};
    font-weight: 400;
    font-synthesis: none;
    text-shadow: 0 4px 26px rgba(0, 0, 0, 0.55), 0 0 28px rgba(231, 197, 116, 0.28);
    margin-top: 2px;
  }
  .dhikr-subtitle {
    font-size: ${isFloating ? 30 : 35}px;
    line-height: 1.58;
    color: ${p.ink};
    font-weight: 500;
    text-shadow: 0 2px 14px rgba(0, 0, 0, 0.45);
    margin-top: 2px;
  }
  .karaoke-grid {
    display: grid;
    gap: 12px;
    margin-top: 14px;
    width: 100%;
    max-width: ${isFloating ? 690 : 780}px;
  }
  .k-pill {
    padding: 10px 16px;
    border-radius: 16px;
    border: 1.2px solid rgba(255, 255, 255, 0.14);
    background: rgba(255, 255, 255, 0.06);
    color: ${p.muted};
    font-family: "UthmanicHafs", "Traditional Arabic", serif;
    font-size: ${isFloating ? 30 : 34}px;
    line-height: 1.3;
    text-align: center;
    font-weight: 400;
    font-synthesis: none;
  }
  .k-pill.active {
    background: linear-gradient(135deg, ${p.goldBright} 0%, ${p.gold} 100%);
    color: #16140f;
    border-color: ${p.goldBright};
    box-shadow: 0 0 26px rgba(231, 197, 116, 0.55);
  }
  .visual-wrap {
    margin-top: ${isFloating ? 16 : 30}px;
    height: ${isFloating ? 286 : 340}px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .dial-wrap {
    margin-top: ${isFloating ? 8 : 14}px;
    position: relative;
    width: ${dialSize}px;
    height: ${dialSize}px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .dial-bg {
    position: absolute;
    inset: 9px;
    border-radius: 999px;
    background: rgba(5, 18, 13, 0.72);
    border: 1px solid rgba(231, 197, 116, 0.22);
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
  }
  .dial-svg {
    position: absolute;
    inset: 0;
    transform: rotate(-90deg);
  }
  #count-num {
    position: relative;
    z-index: 2;
    font-size: ${isFloating ? 58 : 66}px;
    font-weight: 700;
    color: ${p.ink};
    line-height: 1;
    font-variant-numeric: tabular-nums;
    text-shadow: 0 2px 12px rgba(0, 0, 0, 0.45);
  }
  .beads-bar {
    margin-top: ${isFloating ? 20 : 28}px;
    width: 100%;
    max-width: ${isFloating ? 800 : 900}px;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    direction: rtl;
    padding: 0 4px;
  }
  .bead {
    width: ${isFloating ? 14 : 16}px;
    height: ${isFloating ? 14 : 16}px;
    border-radius: 999px;
    background: ${p.beadOff};
    box-shadow: inset 0 1px 2px rgba(255, 255, 255, 0.16);
  }
  .bead.lit {
    background: radial-gradient(circle at 35% 30%, #fff4cf 0%, ${p.goldBright} 45%, ${p.gold} 100%);
    box-shadow: 0 0 8px rgba(231, 197, 116, 0.45);
  }
  .bead.current {
    transform: scale(1.42);
    box-shadow: 0 0 18px rgba(250, 227, 166, 0.95), 0 0 6px #fff;
  }
  .support-card {
    margin-top: ${isFloating ? 22 : 32}px;
    width: 100%;
    max-width: ${isFloating ? 800 : 900}px;
    padding: ${isFloating ? "22px 28px 18px" : "28px 38px 24px"};
    border-radius: ${isFloating ? 24 : 28}px;
    border: 1.3px solid ${p.cardBorder};
    background: ${p.cardBg};
    backdrop-filter: blur(8px);
    text-align: center;
    box-shadow: 0 14px 36px rgba(0, 0, 0, 0.34);
  }
  .support-verse {
    color: ${p.ink};
    line-height: 2.04;
    font-weight: 400;
    font-synthesis: none;
    word-spacing: 0;
    letter-spacing: 0;
  }
  .support-hadith {
    font-family: "Segoe UI", "Tahoma", system-ui, serif;
    font-size: ${isFloating ? 29 : 34}px;
    line-height: 1.9;
    font-weight: 500;
  }
  .ayah-end {
    color: ${p.gold};
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-inline: 6px;
    line-height: 1;
    font-weight: 400;
    font-synthesis: none;
  }
  .support-source {
    margin-top: 8px;
    font-size: ${isFloating ? 21 : 24}px;
    font-weight: 600;
    color: ${p.muted};
  }
  .mini-brand {
    margin-top: ${isFloating ? "auto" : "24px"};
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 5px;
    padding: ${isFloating ? "10px 24px" : "12px 28px"};
    border-radius: 18px;
    background: rgba(4, 20, 14, 0.56);
    border: 1px solid rgba(231, 197, 116, 0.22);
    backdrop-filter: blur(6px);
  }
  .mini-divider {
    width: 68px;
    height: 1.5px;
    background: ${p.gold};
    opacity: 0.72;
  }
  .mini-name {
    font-size: ${isFloating ? 22 : 25}px;
    font-weight: 700;
    color: ${p.goldBright};
    text-shadow: 0 2px 10px rgba(0, 0, 0, 0.65);
  }
  .mini-url {
    font-size: ${isFloating ? 16 : 18}px;
    color: ${p.muted};
    direction: ltr;
    opacity: 0.92;
  }

  /* Closing Sadaqah Jariyah Screen */
  #outro-stage {
    position: absolute;
    inset: 0;
    z-index: 10;
    background: ${p.outroBg};
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 28px;
    text-align: center;
    opacity: 0;
    pointer-events: none;
  }
  .outro-emblem {
    width: 108px;
    height: 108px;
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .outro-emblem span {
    position: absolute;
    width: 70px;
    height: 70px;
    border: 3.5px solid ${p.goldBright};
    border-radius: 10px;
    box-shadow: 0 0 28px rgba(231, 197, 116, 0.38);
  }
  .outro-emblem span:nth-of-type(2) {
    transform: rotate(45deg);
    opacity: 0.92;
  }
  .outro-core {
    width: 18px;
    height: 18px;
    border-radius: 999px;
    background: ${p.goldBright};
    box-shadow: 0 0 20px ${p.goldBright};
  }
  .outro-title {
    font-family: "UthmanicHafs", "Traditional Arabic", serif;
    font-size: 86px;
    color: ${p.goldBright};
    font-weight: 400;
    font-synthesis: none;
    text-shadow: 0 4px 32px rgba(231, 197, 116, 0.36);
  }
  .outro-sub {
    font-size: 32px;
    color: ${p.ink};
    font-weight: 500;
    opacity: 0.9;
  }
  .outro-divider {
    width: 140px;
    height: 2px;
    background: ${p.gold};
    opacity: 0.72;
    margin-top: 12px;
  }
  .outro-brand {
    font-size: 38px;
    font-weight: 700;
    color: ${p.gold};
  }
  .outro-domain {
    font-size: 25px;
    color: ${p.muted};
    direction: ltr;
    opacity: 0.88;
  }
</style>
</head>
<body>
  <div class="scrim"></div>
  <svg id="particles" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
    <defs>
      <radialGradient id="bokehGrad" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${p.goldBright}" stop-opacity="0.95"/>
        <stop offset="55%" stop-color="${p.gold}" stop-opacity="0.35"/>
        <stop offset="100%" stop-color="${p.gold}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    ${particles
      .map(
        (pt, i) =>
          `<circle id="pt-${i}" cx="${pt.x}" cy="${pt.y0}" r="${pt.r.toFixed(1)}" fill="${pt.isBokeh ? "url(#bokehGrad)" : p.goldBright}" opacity="${pt.op}"/>`
      )
      .join("")}
  </svg>
  <div class="frame-border"></div>
  <div class="frame-border-inner"></div>

  ${isFloating
    ? `<div id="main-stage" class="card-shell">
        ${isPhone ? `<div class="phone-btn-l1"></div><div class="phone-btn-l2"></div><div class="phone-btn-r1"></div>` : ""}
        <div class="card-inner">
          <div class="card-scrim"></div>
          <svg class="card-particles" style="position:absolute;inset:0;width:100%;height:100%;z-index:2;pointer-events:none;" viewBox="0 0 924 1470">
            <defs>
              <radialGradient id="innerBokeh" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="${p.goldBright}" stop-opacity="0.9"/>
                <stop offset="55%" stop-color="${p.accent}" stop-opacity="0.28"/>
                <stop offset="100%" stop-color="${p.gold}" stop-opacity="0"/>
              </radialGradient>
            </defs>
            ${innerParticles
              .map(
                (pt, i) =>
                  `<circle id="ipt-${i}" cx="${pt.x}" cy="${pt.y0}" r="${pt.r.toFixed(1)}" fill="${pt.isBokeh ? "url(#innerBokeh)" : p.goldBright}" opacity="${pt.op}"/>`
              )
              .join("")}
          </svg>
          <div class="card-inset-rule" style="${preset.bgFile === "blue-quran.webp" ? "display:none;" : ""}"></div>
          ${isPhone ? `<div class="phone-speaker"></div>` : ""}
          <div class="card-content">
            <div class="header">
              <div class="emblem"><span></span><span></span></div>
              <div class="eyebrow">${escapeHtml(preset.eyebrowAr)}</div>
              <h1 class="dhikr-title">${titleHtml}</h1>
              ${subtitleHtml ? `<div class="dhikr-subtitle">${subtitleHtml}</div>` : ""}
              ${karaokeHtml}
            </div>

            <div class="visual-wrap" id="visual-wrap">
              ${visualSvg}
            </div>

            <div class="dial-wrap" id="dial-wrap">
              <div class="dial-bg"></div>
              <svg class="dial-svg" width="${dialSize}" height="${dialSize}" viewBox="0 0 ${dialSize} ${dialSize}">
                <circle cx="${dialSize / 2}" cy="${dialSize / 2}" r="${ringR}" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="6.5"/>
                <circle id="ring-arc" cx="${dialSize / 2}" cy="${dialSize / 2}" r="${ringR}" fill="none" stroke="${p.goldBright}" stroke-width="7.5"
                  stroke-linecap="round" stroke-dasharray="${ringCirc}" stroke-dashoffset="${ringCirc}"/>
              </svg>
              <div id="count-num">٠</div>
            </div>

            <div class="beads-bar">${beadsHtml}</div>

            <div class="support-card">
              ${supportInnerHtml}
              <div class="support-source">${escapeHtml(preset.sourceAr)}</div>
            </div>

            <div class="mini-brand">
              <div class="mini-divider"></div>
              <div class="mini-name">الأنبياء في القرآن</div>
              <div class="mini-url">anbiya-quran.vercel.app</div>
            </div>
          </div>
        </div>
      </div>`
    : `<div id="main-stage">
        <div class="header">
          <div class="emblem"><span></span><span></span></div>
          <div class="eyebrow">${escapeHtml(preset.eyebrowAr)}</div>
          <h1 class="dhikr-title">${titleHtml}</h1>
          ${subtitleHtml ? `<div class="dhikr-subtitle">${subtitleHtml}</div>` : ""}
          ${karaokeHtml}
        </div>

        <div class="visual-wrap" id="visual-wrap">
          ${visualSvg}
        </div>

        <div class="dial-wrap" id="dial-wrap">
          <div class="dial-bg"></div>
          <svg class="dial-svg" width="${dialSize}" height="${dialSize}" viewBox="0 0 ${dialSize} ${dialSize}">
            <circle cx="${dialSize / 2}" cy="${dialSize / 2}" r="${ringR}" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="6.5"/>
            <circle id="ring-arc" cx="${dialSize / 2}" cy="${dialSize / 2}" r="${ringR}" fill="none" stroke="${p.goldBright}" stroke-width="7.5"
              stroke-linecap="round" stroke-dasharray="${ringCirc}" stroke-dashoffset="${ringCirc}"/>
          </svg>
          <div id="count-num">٠</div>
        </div>

        <div class="beads-bar">${beadsHtml}</div>

        <div class="support-card">
          ${supportInnerHtml}
          <div class="support-source">${escapeHtml(preset.sourceAr)}</div>
        </div>

        <div class="mini-brand">
          <div class="mini-divider"></div>
          <div class="mini-name">الأنبياء في القرآن</div>
          <div class="mini-url">anbiya-quran.vercel.app</div>
        </div>
      </div>`}

  <div id="outro-stage">
    <div class="outro-emblem" id="outro-emblem"><span></span><span></span><div class="outro-core"></div></div>
    <div class="outro-title">صدقة جارية</div>
    <div class="outro-sub">شاركها لتكون في ميزان حسناتك</div>
    <div class="outro-divider"></div>
    <div class="outro-brand">الأنبياء في القرآن</div>
    <div class="outro-domain">anbiya-quran.vercel.app</div>
  </div>

<script>
  const T = ${JSON.stringify(timing)};
  const REPEAT = ${preset.repeatCount};
  const RING_CIRC = ${ringCirc};
  const VISUAL_TYPE = ${JSON.stringify(preset.visualType)};
  const KARAOKE_COUNT = ${(preset.karaokeWords || []).length};
  const PARTICLES = ${JSON.stringify(particles)};
  const INNER_PARTICLES = ${JSON.stringify(innerParticles)};
  const IS_FLOATING = ${JSON.stringify(isFloating)};
  const ARABIC_DIGITS = ["٠","١","٢","٣","٤","٥","٦","٧","٨","٩"];

  function toArabicDigits(n) {
    return String(n).replace(/[0-9]/g, (d) => ARABIC_DIGITS[Number(d)]);
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function easeOutCubic(x) { return 1 - Math.pow(1 - x, 3); }
  function easeOutBack(x) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  const leafBaseTransforms = {};
  if (VISUAL_TYPE === "sapling") {
    for (let i = 1; i <= REPEAT; i++) {
      const el = document.getElementById("leaf-" + i);
      if (el) {
        leafBaseTransforms[i] = el.getAttribute("data-base") || "";
      }
    }
  }

  window.renderFrame = function (t) {
    // 1) Floating golden bokeh bubbles & dust particles (outer + inner card)
    for (let i = 0; i < PARTICLES.length; i++) {
      const pt = PARTICLES[i];
      const el = document.getElementById("pt-" + i);
      if (!el) continue;
      let y = pt.y0 - t * pt.speed;
      while (y < -30) y += 1980;
      const x = pt.x + Math.sin(t * 0.65 + Number(pt.phase)) * 20;
      el.setAttribute("cy", y.toFixed(1));
      el.setAttribute("cx", x.toFixed(1));
    }
    for (let i = 0; i < INNER_PARTICLES.length; i++) {
      const pt = INNER_PARTICLES[i];
      const el = document.getElementById("ipt-" + i);
      if (!el) continue;
      let y = pt.y0 - t * pt.speed;
      while (y < -30) y += 1530;
      const x = pt.x + Math.sin(t * 0.55 + Number(pt.phase)) * 16;
      el.setAttribute("cy", y.toFixed(1));
      el.setAttribute("cx", x.toFixed(1));
    }

    // 2) Main stage intro fade + subtle breathing scale
    const introP = easeOutCubic(clamp(t / 0.85, 0, 1));
    const outroStart = T.outroStart;
    const outroFade = clamp((t - outroStart) / 0.65, 0, 1);
    const mainStage = document.getElementById("main-stage");
    mainStage.style.opacity = String((introP * (1 - outroFade)).toFixed(3));
    if (IS_FLOATING) {
      const floatY = (1 - introP) * 42 + Math.sin(t * 0.9) * 10;
      const tiltDeg = -1.65 + Math.sin(t * 0.55) * 0.55;
      const sc = 0.96 + introP * 0.04;
      mainStage.style.transform =
        "translateY(" + floatY.toFixed(1) + "px) rotate(" + tiltDeg.toFixed(2) + "deg) scale(" + sc.toFixed(4) + ")";
    } else {
      mainStage.style.transform = "translateY(" + ((1 - introP) * 26).toFixed(1) + "px)";
    }

    // 3) Current count & beat pulse
    let count = 0;
    let beatAge = 999;
    if (t >= T.countStart) {
      const elapsed = t - T.countStart;
      count = Math.min(REPEAT, Math.floor(elapsed / T.countStep) + 1);
      const countAt = T.countStart + (count - 1) * T.countStep;
      beatAge = Math.max(0, t - countAt);
    }

    const pulse = count > 0 ? Math.exp(-beatAge * 10.5) : 0;
    document.getElementById("count-num").textContent = toArabicDigits(count);
    document.getElementById("dial-wrap").style.transform = "scale(" + (1 + pulse * 0.065).toFixed(4) + ")";

    // Smoothly interpolated ring arc progress
    const smoothCount =
      count === 0
        ? 0
        : Math.min(REPEAT, (count - 1) + easeOutCubic(clamp(beatAge / (T.countStep * 0.55), 0, 1)));
    const arcOffset = RING_CIRC * (1 - smoothCount / REPEAT);
    document.getElementById("ring-arc").setAttribute("stroke-dashoffset", arcOffset.toFixed(2));

    // 4) 33 RTL Pearl beads
    for (let i = 1; i <= REPEAT; i++) {
      const b = document.getElementById("bead-" + i);
      if (!b) continue;
      if (i < count) {
        b.className = "bead lit";
      } else if (i === count) {
        b.className = "bead lit current";
      } else {
        b.className = "bead";
      }
    }

    // 2b) Subtle breathing golden glow on supporting verse/hadith card during intro recitation
    const supCard = document.querySelector(".support-card");
    if (supCard && T.introStart !== undefined && t >= T.introStart && t < T.countStart) {
      const pulseIntro = 0.55 + 0.45 * Math.sin(t * 2.8);
      supCard.style.borderColor = "rgba(250, 227, 166, " + (0.55 + pulseIntro * 0.30).toFixed(2) + ")";
      supCard.style.boxShadow = "0 14px 36px rgba(0,0,0,0.34), 0 0 " + Math.round(18 + pulseIntro * 18) + "px rgba(231, 197, 116, 0.32)";
    } else if (supCard) {
      supCard.style.borderColor = "";
      supCard.style.boxShadow = "";
    }

    // 5) Karaoke active word highlight
    if (KARAOKE_COUNT > 0) {
      let activeIdx = -1;
      if (count > 0) {
        if (T.spokenDur && T.spokenDur > 0 && t < T.countStart + REPEAT * T.countStep) {
          const frac = clamp(beatAge / T.spokenDur, 0, 0.9999);
          activeIdx = Math.floor(frac * KARAOKE_COUNT);
        } else {
          activeIdx = (count - 1) % KARAOKE_COUNT;
        }
      }
      for (let i = 0; i < KARAOKE_COUNT; i++) {
        const kp = document.getElementById("kp-" + i);
        if (!kp) continue;
        const isOn = i === activeIdx;
        kp.className = isOn ? "k-pill active" : "k-pill";
        if (isOn) {
          kp.style.background = "linear-gradient(135deg, ${p.goldBright} 0%, ${p.gold} 100%)";
          kp.style.color = "#16140f";
          kp.style.borderColor = "${p.goldBright}";
          kp.style.boxShadow = "0 0 26px rgba(231, 197, 116, 0.65)";
        } else {
          kp.style.background = "";
          kp.style.color = "";
          kp.style.borderColor = "";
          kp.style.boxShadow = "";
        }
      }
    }

    // 6) Growing visual centerpiece (rosette petals or sapling leaves)
    if (VISUAL_TYPE === "rosette") {
      for (let i = 1; i <= REPEAT; i++) {
        const pet = document.getElementById("petal-" + i);
        if (!pet) continue;
        if (i <= count) {
          const bornAt = T.countStart + (i - 1) * T.countStep;
          const age = clamp((t - bornAt) / 0.42, 0, 1);
          const sc = easeOutBack(age);
          pet.setAttribute("opacity", Math.min(1, age * 2.2).toFixed(3));
          pet.setAttribute("transform", "scale(" + sc.toFixed(3) + ")");
        } else {
          pet.setAttribute("opacity", "0");
          pet.setAttribute("transform", "scale(0.1)");
        }
      }
      const rg = document.getElementById("rosette-group");
      if (rg) rg.setAttribute("transform", "rotate(" + (Math.sin(t * 0.45) * 1.6).toFixed(2) + ")");
    } else {
      for (let i = 1; i <= REPEAT; i++) {
        const lf = document.getElementById("leaf-" + i);
        if (!lf) continue;
        if (i <= count) {
          const bornAt = T.countStart + (i - 1) * T.countStep;
          const age = clamp((t - bornAt) / 0.45, 0, 1);
          const sc = easeOutBack(age) * (0.85 + ((i - 1) % 3) * 0.14);
          lf.setAttribute("opacity", Math.min(1, age * 2.0).toFixed(3));
          lf.setAttribute("transform", leafBaseTransforms[i] + "scale(" + sc.toFixed(3) + ")");
        } else {
          lf.setAttribute("opacity", "0");
          lf.setAttribute("transform", leafBaseTransforms[i] + "scale(0)");
        }
      }
    }

    // Completion halo bloom at count 33
    const doneTime = T.countStart + (REPEAT - 1) * T.countStep;
    const halo = document.getElementById("completion-halo");
    if (halo) {
      if (t >= doneTime) {
        const hAge = clamp((t - doneTime) / 0.65, 0, 1);
        const hPulse = 0.78 + 0.22 * Math.sin((t - doneTime) * 4.2);
        halo.setAttribute("opacity", (easeOutCubic(hAge) * hPulse).toFixed(3));
      } else {
        halo.setAttribute("opacity", ((count / REPEAT) * 0.24).toFixed(3));
      }
    }

    // 7) Closing Sadaqah Jariyah card + end fade-to-black
    const outroStage = document.getElementById("outro-stage");
    const endFade = clamp((T.totalDur - t) / 0.55, 0, 1);
    const outOp = outroFade * (t > T.totalDur - 0.55 ? endFade : 1);
    outroStage.style.opacity = outOp.toFixed(3);
    const oe = document.getElementById("outro-emblem");
    if (oe) {
      oe.style.transform = "rotate(" + ((t - outroStart) * 14).toFixed(2) + "deg)";
    }
  };
  window.renderFrame(0);
</script>
</body>
</html>`;
}

/* ------------------------------------------------------------------ */
/* Audio download & FFmpeg mix                                         */
/* ------------------------------------------------------------------ */

async function downloadFile(url, destPath) {
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok) throw new Error(`HTTP ${res.status} downloading ${url}`);
  fs.writeFileSync(destPath, Buffer.from(await res.arrayBuffer()));
}

function probeDurationSec(filePath) {
  const out = execFileSync(
    "ffprobe",
    [
      "-v", "error",
      "-show_entries", "format=duration",
      "-of", "default=noprint_wrappers=1:nokey=1",
      filePath,
    ],
    { encoding: "utf8" }
  ).trim();
  const n = Number(out);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function decodeToStereoFloat32(audioPath, tmpDir, tag) {
  const rawPath = path.join(tmpDir, `${tag}.f32`);
  execFileSync(
    "ffmpeg",
    ["-y", "-i", audioPath, "-f", "f32le", "-acodec", "pcm_f32le", "-ac", "2", "-ar", String(SAMPLE_RATE), rawPath],
    { stdio: "ignore" }
  );
  const buf = fs.readFileSync(rawPath);
  fs.rmSync(rawPath, { force: true });
  return new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4));
}

function addClipIntoStereo(L, R, clipStereo, startSec, gain = 1.0) {
  const startIdx = Math.floor(startSec * SAMPLE_RATE);
  const frames = Math.floor(clipStereo.length / 2);
  for (let i = 0; i < frames; i++) {
    const idx = startIdx + i;
    if (idx < 0 || idx >= L.length) continue;
    L[idx] += clipStereo[i * 2] * gain;
    R[idx] += clipStereo[i * 2 + 1] * gain;
  }
}

async function buildSpoken33Audio(preset, reciterFolder, tmpDir, timing) {
  const sfxWav = path.join(tmpDir, `${preset.id}-sfx.wav`);
  const chimeTime = timing.countStart + (preset.repeatCount - 1) * timing.countStep + timing.spokenDur + 0.08;
  synthesizeCounterSfx(
    sfxWav,
    timing.totalDur,
    timing.countStart,
    timing.countStep,
    preset.repeatCount,
    chimeTime
  );

  // Prepare intro verse/hadith audio
  let introPath;
  if (preset.introLocalFile) {
    introPath = path.resolve(ROOT, preset.introLocalFile);
  } else {
    const resolvedUrl = preset.audioUrl.includes("/Alafasy_128kbps/")
      ? preset.audioUrl.replace("/Alafasy_128kbps/", `/${reciterFolder}/`)
      : preset.audioUrl;
    introPath = path.join(tmpDir, `${preset.id}-intro.mp3`);
    if (!fs.existsSync(introPath)) await downloadFile(resolvedUrl, introPath);
  }
  const spokenPath = path.resolve(ROOT, preset.spokenDhikrFile);

  // Sample-accurate stereo PCM assembly: intro verse/hadith + 33x spoken Dhikr!
  const totalSamples = Math.ceil(timing.totalDur * SAMPLE_RATE);
  const vL = new Float32Array(totalSamples);
  const vR = new Float32Array(totalSamples);

  const introPcm = decodeToStereoFloat32(introPath, tmpDir, `${preset.id}-intro`);
  const spokenPcm = decodeToStereoFloat32(spokenPath, tmpDir, `${preset.id}-spoken`);

  addClipIntoStereo(vL, vR, introPcm, timing.introStart, 1.0);
  for (let c = 0; c < preset.repeatCount; c++) {
    const t0 = timing.countStart + c * timing.countStep;
    addClipIntoStereo(vL, vR, spokenPcm, t0, 1.0);
  }

  const voiceWav = path.join(tmpDir, `${preset.id}-voice.wav`);
  writeStereoWav(voiceWav, vL, vR);

  const mixedWav = path.join(tmpDir, `${preset.id}-mixed-spoken33.wav`);
  const fadeOutSt = Math.max(1, timing.totalDur - 0.85).toFixed(2);
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i", sfxWav,
      "-i", voiceWav,
      "-filter_complex",
      `[0:a]volume=0.28[sfx];[1:a]volume=1.0[vox];[sfx][vox]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.95,afade=t=out:st=${fadeOutSt}:d=0.8[out]`,
      "-map", "[out]",
      "-t", String(timing.totalDur),
      "-ar", String(SAMPLE_RATE),
      "-ac", "2",
      mixedWav,
    ],
    { stdio: "ignore" }
  );
  return mixedWav;
}

async function buildMixedAudio(preset, reciterFolder, tmpDir, timing, customAudioPath = null, suffix = "") {
  const sfxWav = path.join(tmpDir, `${preset.id}-sfx.wav`);
  if (!fs.existsSync(sfxWav)) {
    synthesizeCounterSfx(
      sfxWav,
      timing.totalDur,
      timing.countStart,
      timing.countStep,
      preset.repeatCount
    );
  }

  let recPath = null;
  if (customAudioPath) {
    recPath = customAudioPath;
  } else if (preset.audioUrl) {
    const resolvedUrl = preset.audioUrl.includes("/Alafasy_128kbps/")
      ? preset.audioUrl.replace("/Alafasy_128kbps/", `/${reciterFolder}/`)
      : preset.audioUrl;
    recPath = path.join(tmpDir, `${preset.id}-rec-${suffix || "default"}.mp3`);
    if (!fs.existsSync(recPath)) {
      await downloadFile(resolvedUrl, recPath);
    }
  } else {
    return sfxWav;
  }

  const mixedWav = path.join(tmpDir, `${preset.id}-mixed-${suffix || "default"}.wav`);
  const delayMs = Math.round(timing.countStart * 1000);
  const fadeOutSt = Math.max(1, timing.totalDur - 0.8).toFixed(2);

  // Mix crystal-clear recitation (volume 1.0) with gentle ducked bead clicks (volume 0.36)
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i", sfxWav,
      "-i", recPath,
      "-filter_complex",
      `[0:a]volume=0.36[sfx];[1:a]adelay=${delayMs}|${delayMs},volume=1.0,apad[rec];[sfx][rec]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.95,afade=t=out:st=${fadeOutSt}:d=0.75[out]`,
      "-map", "[out]",
      "-t", String(timing.totalDur),
      "-ar", String(SAMPLE_RATE),
      "-ac", "2",
      mixedWav,
    ],
    { stdio: "ignore" }
  );
  return mixedWav;
}

function encodeFramesVideoOnly(page, totalFrames, videoPath, storyboardConfig) {
  return new Promise(async (resolve, reject) => {
    const ffmpeg = spawn(
      "ffmpeg",
      [
        "-y",
        "-f", "image2pipe",
        "-vcodec", "mjpeg",
        "-framerate", String(FPS),
        "-i", "pipe:0",
        "-an",
        "-c:v", "libx264",
        "-preset", "medium",
        "-crf", "21",
        "-pix_fmt", "yuv420p",
        "-movflags", "+faststart",
        videoPath,
      ],
      { stdio: ["pipe", "ignore", "pipe"] }
    );

    let stderrBuf = "";
    ffmpeg.stderr.on("data", (d) => { stderrBuf += d.toString(); });
    ffmpeg.on("error", reject);

    const exitPromise = new Promise((resExit, rejExit) => {
      ffmpeg.on("close", (code) => {
        if (code === 0) resExit();
        else rejExit(new Error(`ffmpeg exited ${code}: ${stderrBuf.slice(-400)}`));
      });
    });

    try {
      for (let f = 0; f < totalFrames; f++) {
        const t = f / FPS;
        await page.evaluate((timeSec) => window.renderFrame(timeSec), t);

        if (storyboardConfig && storyboardConfig.frames.has(f)) {
          const name = storyboardConfig.frames.get(f);
          await page.screenshot({
            path: path.join(storyboardConfig.dir, `${name}.png`),
            type: "png",
          });
        }

        const jpeg = await page.screenshot({ type: "jpeg", quality: 92 });
        if (!ffmpeg.stdin.write(jpeg)) {
          await new Promise((r) => ffmpeg.stdin.once("drain", r));
        }

        if (f > 0 && f % 120 === 0) {
          process.stdout.write(`${Math.round((f / totalFrames) * 100)}% `);
        }
      }
      ffmpeg.stdin.end();
      await exitPromise;
      resolve();
    } catch (err) {
      ffmpeg.kill();
      reject(err);
    }
  });
}

function muxAudioVideo(videoPath, audioPath, mp4Path) {
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i", videoPath,
      "-i", audioPath,
      "-c:v", "copy",
      "-c:a", "aac",
      "-b:a", "128k",
      "-shortest",
      "-movflags", "+faststart",
      mp4Path,
    ],
    { stdio: "ignore" }
  );
}

async function launchBrowser() {
  for (const channel of ["msedge", "chrome", undefined]) {
    try {
      return await chromium.launch({
        headless: true,
        ...(channel ? { channel } : {}),
      });
    } catch {
      // try next
    }
  }
  throw new Error("Could not launch Edge, Chrome, or Playwright Chromium.");
}

function encodeFramesToMp4(page, totalFrames, audioPath, mp4Path, storyboardConfig, crf = 21, presetName = "medium") {
  return new Promise(async (resolve, reject) => {
    const ffmpeg = spawn(
      "ffmpeg",
      [
        "-y",
        "-f", "image2pipe",
        "-vcodec", "mjpeg",
        "-framerate", String(FPS),
        "-i", "pipe:0",
        "-i", audioPath,
        "-c:v", "libx264",
        "-preset", presetName,
        "-crf", String(crf),
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "128k",
        "-shortest",
        "-movflags", "+faststart",
        mp4Path,
      ],
      { stdio: ["pipe", "ignore", "pipe"] }
    );

    let stderrBuf = "";
    ffmpeg.stderr.on("data", (d) => { stderrBuf += d.toString(); });
    ffmpeg.on("error", reject);

    const exitPromise = new Promise((resExit, rejExit) => {
      ffmpeg.on("close", (code) => {
        if (code === 0) resExit();
        else rejExit(new Error(`ffmpeg exited ${code}: ${stderrBuf.slice(-400)}`));
      });
    });

    try {
      for (let f = 0; f < totalFrames; f++) {
        const t = f / FPS;
        await page.evaluate((timeSec) => window.renderFrame(timeSec), t);

        if (storyboardConfig && storyboardConfig.frames.has(f)) {
          const name = storyboardConfig.frames.get(f);
          await page.screenshot({
            path: path.join(storyboardConfig.dir, `${name}.png`),
            type: "png",
          });
        }

        const jpeg = await page.screenshot({ type: "jpeg", quality: 92 });
        if (!ffmpeg.stdin.write(jpeg)) {
          await new Promise((r) => ffmpeg.stdin.once("drain", r));
        }

        if (f > 0 && f % 120 === 0) {
          process.stdout.write(`${Math.round((f / totalFrames) * 100)}% `);
        }
      }
      ffmpeg.stdin.end();
      await exitPromise;
      resolve();
    } catch (err) {
      ffmpeg.kill();
      reject(err);
    }
  });
}

/* ------------------------------------------------------------------ */
/* Main                                                                */
/* ------------------------------------------------------------------ */

async function main() {
  const { only, outDir, reciter, reciterFolder, style, previewOnly, allReciters, customAudio, storyboardDir } = parseArgs();
  console.log(
    `Counter generator | style: ${style} | ${allReciters ? "ALL 4 reciters" : `reciter: ${reciter} (${reciterFolder})`}${customAudio ? ` | audio: ${customAudio}` : ""}${previewOnly ? " | preview-only" : ""}`
  );

  const targets = only ? PRESETS.filter((p) => only.has(p.id)) : PRESETS;
  if (targets.length === 0) {
    console.log("No matching counter presets found.");
    return;
  }

  const uthmanicUri = `data:font/woff2;base64,${fs.readFileSync(FONT_PATH).toString("base64")}`;
  const qcfVerseMap = loadQcfVerseMap();
  const tmpDir = path.join(outDir, "_tmp");
  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(tmpDir, { recursive: true });
  if (storyboardDir) fs.mkdirSync(storyboardDir, { recursive: true });

  const browser = await launchBrowser();
  const context = await browser.newContext({
    viewport: { width: WIDTH, height: HEIGHT },
    deviceScaleFactor: 1,
  });
  const FOUR_RECITERS = ["alafasy", "husary", "abdulbasit", "minshawi"];

  try {
    for (const preset of targets) {
      const page = await context.newPage();
      try {
      const timing = {
        countStart: 1.2,
        countStep: 0.68,
        outroStart: 24.6,
        totalDur: 28.0,
      };
      const isSpoken33 = Boolean(!customAudio && preset.spokenDhikrFile);
      const isMulti = !customAudio && !isSpoken33 && allReciters && Boolean(preset.audioUrl?.includes("/Alafasy_128kbps/"));

      if (isSpoken33) {
        let introDur = 0;
        if (preset.introLocalFile) {
          introDur = probeDurationSec(path.resolve(ROOT, preset.introLocalFile)) || 0;
        } else if (preset.audioUrl) {
          const probeUrl = preset.audioUrl.includes("/Alafasy_128kbps/")
            ? preset.audioUrl.replace("/Alafasy_128kbps/", `/${reciterFolder}/`)
            : preset.audioUrl;
          const introPath = path.join(tmpDir, `${preset.id}-intro.mp3`);
          await downloadFile(probeUrl, introPath);
          introDur = probeDurationSec(introPath) || 0;
        }
        const spokenDur = probeDurationSec(path.resolve(ROOT, preset.spokenDhikrFile)) || 1.5;
        const gap = preset.spokenGapSec ?? 0.18;
        timing.introStart = 0.8;
        timing.spokenDur = Number(spokenDur.toFixed(3));
        timing.countStart = Number((timing.introStart + introDur + 0.65).toFixed(2));
        timing.countStep = Number((spokenDur + gap).toFixed(3));
        timing.outroStart = Number((timing.countStart + preset.repeatCount * timing.countStep + 1.4).toFixed(1));
        timing.totalDur = Number((timing.outroStart + 3.4).toFixed(1));
      } else if (customAudio) {
        const recDur = probeDurationSec(customAudio) || 0;
        const minOutroStart = Math.max(24.6, timing.countStart + recDur + 1.0);
        timing.outroStart = Math.ceil(minOutroStart * 10) / 10;
        timing.totalDur = Math.ceil((timing.outroStart + 3.4) * 10) / 10;
      } else if (isMulti && !previewOnly) {
        let maxRecDur = 0;
        for (const rk of FOUR_RECITERS) {
          const rf = RECITERS_MAP[rk];
          const url = preset.audioUrl.replace("/Alafasy_128kbps/", `/${rf}/`);
          const recPath = path.join(tmpDir, `${preset.id}-rec-${rk}.mp3`);
          await downloadFile(url, recPath);
          maxRecDur = Math.max(maxRecDur, probeDurationSec(recPath) || 0);
        }
        const minOutroStart = Math.max(24.6, timing.countStart + maxRecDur + 1.0);
        timing.outroStart = Math.ceil(minOutroStart * 10) / 10;
        timing.totalDur = Math.ceil((timing.outroStart + 3.4) * 10) / 10;
      } else if (preset.audioUrl) {
        const probeUrl = preset.audioUrl.includes("/Alafasy_128kbps/")
          ? preset.audioUrl.replace("/Alafasy_128kbps/", `/${reciterFolder}/`)
          : preset.audioUrl;
        const quickAudio = path.join(tmpDir, `${preset.id}-rec-default.mp3`);
        await downloadFile(probeUrl, quickAudio);
        const recDur = probeDurationSec(quickAudio) || 0;
        const minOutroStart = Math.max(24.6, timing.countStart + recDur + 1.0);
        timing.outroStart = Math.ceil(minOutroStart * 10) / 10;
        timing.totalDur = Math.ceil((timing.outroStart + 3.4) * 10) / 10;
      }

      const totalFrames = Math.round(timing.totalDur * FPS);
      process.stdout.write(`Rendering ${preset.id} (${style}${previewOnly ? ", preview" : `, ${timing.totalDur}s, ${totalFrames} frames`}) ... `);

      const html = buildCounterHtml(preset, uthmanicUri, qcfVerseMap, timing, style);
      await page.setContent(html, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);

      // Save peak WebP poster at count 33 completion
      const peakSec = Math.min(timing.outroStart - 0.5, timing.countStart + (preset.repeatCount - 1) * timing.countStep + 0.6);
      await page.evaluate((t) => window.renderFrame(t), peakSec);
      const peakPng = path.join(outDir, `${preset.id}-peak.png`);
      const posterWebp = path.join(outDir, `${preset.id}.webp`);
      await page.screenshot({ path: peakPng, type: "png" });
      execFileSync(
        "ffmpeg",
        ["-y", "-i", peakPng, "-c:v", "libwebp", "-q:v", "86", posterWebp],
        { stdio: "ignore" }
      );

      if (previewOnly) {
        const webpKB = Math.round(fs.statSync(posterWebp).size / 1024);
        console.log(`done (preview PNG + WebP ${webpKB}KB)`);
        continue;
      }

      fs.rmSync(peakPng, { force: true });
      const sbConfig = storyboardDir
        ? {
            dir: storyboardDir,
            frames: new Map([
              [Math.round((timing.countStart + 0.12) * FPS), `${preset.id}-01-start`],
              [Math.round((timing.countStart + 15 * timing.countStep + 0.12) * FPS), `${preset.id}-02-mid`],
              [Math.round(peakSec * FPS), `${preset.id}-03-peak`],
              [Math.round((timing.outroStart + 1.6) * FPS), `${preset.id}-04-outro`],
            ]),
          }
        : null;

      if (isMulti) {
        const rawVideo = path.join(tmpDir, `${preset.id}-video.mp4`);
        await encodeFramesVideoOnly(page, totalFrames, rawVideo, sbConfig);
        for (const rk of FOUR_RECITERS) {
          const rf = RECITERS_MAP[rk];
          const destDir = rk === "alafasy" ? outDir : path.join(outDir, rk);
          fs.mkdirSync(destDir, { recursive: true });
          const audioPath = await buildMixedAudio(preset, rf, tmpDir, timing, null, rk);
          const mp4Path = path.join(destDir, `${preset.id}.mp4`);
          muxAudioVideo(rawVideo, audioPath, mp4Path);
          const mp4KB = Math.round(fs.statSync(mp4Path).size / 1024);
          process.stdout.write(`[${rk}:${mp4KB}KB] `);
        }
        const webpKB = Math.round(fs.statSync(posterWebp).size / 1024);
        console.log(`done (WebP ${webpKB}KB)`);
      } else if (isSpoken33) {
        const audioPath = await buildSpoken33Audio(preset, reciterFolder, tmpDir, timing);
        const mp4Path = path.join(outDir, `${preset.id}.mp4`);
        await encodeFramesToMp4(page, totalFrames, audioPath, mp4Path, sbConfig, 23, "fast");
        const mp4KB = Math.round(fs.statSync(mp4Path).size / 1024);
        const webpKB = Math.round(fs.statSync(posterWebp).size / 1024);
        console.log(`done (spoken-33, ${timing.totalDur}s, MP4 ${mp4KB}KB, WebP ${webpKB}KB)`);
      } else {
        const audioPath = await buildMixedAudio(preset, reciterFolder, tmpDir, timing, customAudio, "default");
        const mp4Path = path.join(outDir, `${preset.id}.mp4`);
        await encodeFramesToMp4(page, totalFrames, audioPath, mp4Path, sbConfig);
        const mp4KB = Math.round(fs.statSync(mp4Path).size / 1024);
        const webpKB = Math.round(fs.statSync(posterWebp).size / 1024);
        console.log(`done (MP4 ${mp4KB}KB, WebP ${webpKB}KB)`);
      }
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
