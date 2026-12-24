import fs from "node:fs/promises";
import fsSync from "node:fs";
import path from "node:path";

const CORPUS_DIR = path.join(process.cwd(), "data", "corpus");
const FONTS_DIR = path.join(process.cwd(), "public", "fonts", "qcf-v2");
const QCF_CDN_BASE = "https://verses.quran.foundation/fonts/quran/hafs/v2/woff2";

function collectVersesFromPassages(passages, versesList, surahSet) {
  if (!Array.isArray(passages)) return;
  for (const ps of passages) {
    if (!Array.isArray(ps.verses)) continue;
    for (const v of ps.verses) {
      versesList.push(v);
      surahSet.add(v.surahNumber);
    }
  }
}

function collectFromStory(doc, versesList, surahSet) {
  if (Array.isArray(doc.stages)) {
    for (const st of doc.stages) {
      collectVersesFromPassages(st.passages, versesList, surahSet);
    }
  }
  if (Array.isArray(doc.companionTracks)) {
    for (const tr of doc.companionTracks) {
      collectFromStory(tr, versesList, surahSet);
    }
  }
}

function collectFromSections(doc, versesList, surahSet) {
  if (Array.isArray(doc.sections)) {
    for (const sec of doc.sections) {
      collectVersesFromPassages(sec.passages, versesList, surahSet);
      if (Array.isArray(sec.entries)) {
        for (const entry of sec.entries) {
          collectVersesFromPassages(entry.passages, versesList, surahSet);
        }
      }
      if (Array.isArray(sec.items)) {
        for (const item of sec.items) {
          collectVersesFromPassages(item.passages, versesList, surahSet);
        }
      }
    }
  }
}

function collectFromTopics(doc, versesList, surahSet) {
  if (!Array.isArray(doc.volumes)) return;
  for (const vol of doc.volumes) {
    collectFromSections(vol, versesList, surahSet);
  }
}

async function fetchWithRetry(url, opts = {}, retries = 4) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, opts);
      if (res.ok) return res;
      if ((res.status === 429 || res.status >= 500) && attempt < retries) {
        await new Promise((r) => setTimeout(r, 800 * attempt));
        continue;
      }
      return res;
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, 800 * attempt));
    }
  }
}

async function fetchSurahQcfV2(surahNumber) {
  const map = new Map();
  let page = 1;
  while (true) {
    const url = `https://api.quran.com/api/v4/verses/by_chapter/${surahNumber}?words=true&word_fields=code_v2,page_number&per_page=300&page=${page}`;
    const res = await fetchWithRetry(url, { headers: { Accept: "application/json" } });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} for surah ${surahNumber} page ${page}`);
    }
    const json = await res.json();
    for (const v of json.verses || []) {
      if (!v.verse_key || !Array.isArray(v.words)) continue;
      const segments = [];
      let endMarker = null;

      for (const w of v.words) {
        const wPage = Number(w.page_number || v.page_number);
        const wCode = w.code_v2 || "";
        if (!wPage || !wCode) continue;

        if (w.char_type_name === "end") {
          endMarker = { page: wPage, code: wCode };
        } else {
          const prev = segments[segments.length - 1];
          if (prev && prev.page === wPage) {
            prev.code += wCode;
          } else {
            segments.push({ page: wPage, code: wCode });
          }
        }
      }

      if (segments.length > 0) {
        map.set(v.verse_key, { qcfV2Segments: segments, qcfV2End: endMarker });
      }
    }
    if (!json.pagination?.next_page) break;
    page = json.pagination.next_page;
  }
  return map;
}

async function downloadPageFont(pageNumber) {
  const target = path.join(FONTS_DIR, `p${pageNumber}.woff2`);
  if (fsSync.existsSync(target)) {
    const stat = await fs.stat(target);
    if (stat.size > 1000) return false;
  }
  const url = `${QCF_CDN_BASE}/p${pageNumber}.woff2`;
  const res = await fetchWithRetry(url);
  if (!res.ok) {
    throw new Error(`Failed to download ${url}: HTTP ${res.status}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  await fs.writeFile(target, buf);
  return true;
}

async function main() {
  const files = [];
  const prophetDir = path.join(CORPUS_DIR, "prophets");
  const prophetFiles = (await fs.readdir(prophetDir)).filter((f) => f.endsWith(".json"));
  for (const f of prophetFiles) {
    files.push({ filePath: path.join(prophetDir, f), type: "story" });
  }
  files.push({ filePath: path.join(CORPUS_DIR, "legislations.json"), type: "sections" });
  files.push({ filePath: path.join(CORPUS_DIR, "relationships.json"), type: "sections" });
  files.push({ filePath: path.join(CORPUS_DIR, "quran-topics.json"), type: "topics" });

  const docs = [];
  const surahSet = new Set();
  const allVerses = [];

  for (const f of files) {
    const doc = JSON.parse(await fs.readFile(f.filePath, "utf8"));
    const verses = [];
    if (f.type === "story") {
      collectFromStory(doc, verses, surahSet);
    } else if (f.type === "topics") {
      collectFromTopics(doc, verses, surahSet);
    } else {
      collectFromSections(doc, verses, surahSet);
    }
    docs.push({ ...f, doc, verses });
    allVerses.push(...verses);
  }

  const surahs = [...surahSet].sort((a, b) => a - b);
  console.log(`Fetching QCF V2 glyphs for ${allVerses.length} verses across ${surahs.length} surahs...`);

  const qcfMap = new Map();
  const surahQueue = [...surahs];
  const surahWorkers = Array.from({ length: 3 }, async () => {
    while (surahQueue.length > 0) {
      const s = surahQueue.shift();
      if (!s) break;
      const m = await fetchSurahQcfV2(s);
      for (const [k, val] of m.entries()) {
        qcfMap.set(k, val);
      }
    }
  });
  await Promise.all(surahWorkers);

  const usedPages = new Set();
  let updated = 0;
  let missing = 0;

  for (const entry of docs) {
    for (const v of entry.verses) {
      const qcf = qcfMap.get(v.verseKey);
      if (qcf) {
        v.qcfV2Segments = qcf.qcfV2Segments;
        if (qcf.qcfV2End) {
          v.qcfV2End = qcf.qcfV2End;
          usedPages.add(qcf.qcfV2End.page);
        }
        for (const seg of qcf.qcfV2Segments) {
          usedPages.add(seg.page);
        }
        updated += 1;
      } else {
        missing += 1;
        console.warn(`Missing QCF V2 data for ${v.verseKey}`);
      }
    }
    await fs.writeFile(entry.filePath, JSON.stringify(entry.doc, null, 2) + "\n", "utf8");
  }

  const sortedPages = [...usedPages].sort((a, b) => a - b);
  console.log(`Enriched ${updated} verses (${missing} missing). Unique Mushaf V2 pages needed: ${sortedPages.length}`);

  await fs.mkdir(FONTS_DIR, { recursive: true });
  let downloaded = 0;
  const pageQueue = [...sortedPages];
  const fontWorkers = Array.from({ length: 8 }, async () => {
    while (pageQueue.length > 0) {
      const p = pageQueue.shift();
      if (!p) break;
      const didDownload = await downloadPageFont(p);
      if (didDownload) downloaded += 1;
    }
  });
  await Promise.all(fontWorkers);

  // Measure total size of downloaded QCF V2 fonts
  let totalBytes = 0;
  for (const p of sortedPages) {
    const stat = await fs.stat(path.join(FONTS_DIR, `p${p}.woff2`));
    totalBytes += stat.size;
  }

  console.log(
    `Downloaded ${downloaded} new QCF V2 font files. Total bundled: ${sortedPages.length} files (${(
      totalBytes /
      (1024 * 1024)
    ).toFixed(2)} MB).`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
