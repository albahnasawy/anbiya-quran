import fs from "node:fs/promises";
import path from "node:path";

const CORPUS_DIR = path.join(process.cwd(), "data", "corpus");

function stripTrailingAyahDigits(text) {
  return text.replace(/[\u00A0\s]+[٠-٩]+$/, "").trim();
}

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

async function fetchSurahQpcHafs(surahNumber) {
  const map = new Map();
  let page = 1;
  while (true) {
    const url = `https://api.quran.com/api/v4/verses/by_chapter/${surahNumber}?fields=text_qpc_hafs&per_page=300&page=${page}`;
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} for surah ${surahNumber} page ${page}`);
    }
    const json = await res.json();
    for (const v of json.verses || []) {
      if (v.verse_key && v.text_qpc_hafs) {
        map.set(v.verse_key, stripTrailingAyahDigits(v.text_qpc_hafs));
      }
    }
    if (!json.pagination?.next_page) break;
    page = json.pagination.next_page;
  }
  return map;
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

  const docs = [];
  const surahSet = new Set();
  const allVerses = [];

  for (const f of files) {
    const doc = JSON.parse(await fs.readFile(f.filePath, "utf8"));
    const verses = [];
    if (f.type === "story") {
      collectFromStory(doc, verses, surahSet);
    } else {
      collectFromSections(doc, verses, surahSet);
    }
    docs.push({ ...f, doc, verses });
    allVerses.push(...verses);
  }

  const surahs = [...surahSet].sort((a, b) => a - b);
  console.log(`Found ${allVerses.length} verse instances across ${surahs.length} unique surahs.`);

  const qpcMap = new Map();
  // Fetch with concurrency of 6
  const queue = [...surahs];
  const workers = Array.from({ length: 6 }, async () => {
    while (queue.length > 0) {
      const s = queue.shift();
      if (!s) break;
      const m = await fetchSurahQpcHafs(s);
      for (const [k, val] of m.entries()) {
        qpcMap.set(k, val);
      }
    }
  });
  await Promise.all(workers);

  let updated = 0;
  let missing = 0;
  for (const entry of docs) {
    for (const v of entry.verses) {
      const qpc = qpcMap.get(v.verseKey);
      if (qpc) {
        v.textQpcHafs = qpc;
        updated += 1;
      } else {
        missing += 1;
        console.warn(`Missing text_qpc_hafs for ${v.verseKey}`);
      }
    }
    await fs.writeFile(entry.filePath, JSON.stringify(entry.doc, null, 2) + "\n", "utf8");
  }

  console.log(`Done! Enriched ${updated} verse instances (${missing} missing).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
