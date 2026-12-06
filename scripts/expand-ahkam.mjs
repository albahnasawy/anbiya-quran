import fs from "node:fs/promises";
import fsSync from "node:fs";
import path from "node:path";

const ROOT_DIR = process.cwd();
const CACHE_PATH = path.join(ROOT_DIR, "data", "ahkam-expansion-cache.json");

export const AHKAM_EXPANSION_PLAN = [
  {
    matchTitle: "الصلاة",
    ranges: ["2:144", "4:43", "4:102", "11:114", "20:132", "73:20"],
  },
  {
    matchTitle: "الطهارة",
    ranges: ["4:43", "9:108"],
  },
  {
    matchTitle: "الزكاة والصدقات",
    ranges: ["2:215", "2:261-264", "2:271", "9:34-35", "51:19", "70:24-25"],
  },
  {
    matchTitle: "الحج والعمرة",
    ranges: ["2:198-203", "5:1-2", "5:97", "22:26-37"],
  },
  {
    matchTitle: "الأطعمة والأشربة",
    ranges: ["2:219", "5:92-93", "6:118-121"],
  },
  {
    matchTitle: "النكاح والمحرمات من النساء",
    ranges: ["2:235", "4:4", "4:25", "33:50-52", "60:10-11"],
  },
  {
    matchTitle: "الطلاق والعدة والرضاعة",
    ranges: ["2:236-237", "2:241", "4:34-35", "4:128-130", "65:5-7"],
  },
  {
    matchTitle: "الميراث",
    newTitle: "الميراث والوصية وأموال اليتامى",
    ranges: ["2:180-182", "4:2-10", "4:33", "5:106-108"],
  },
  {
    matchTitle: "المعاملات المالية",
    ranges: ["3:130", "83:1-6"],
  },
  {
    matchTitle: "القضاء والشهادة والعدل",
    ranges: ["2:188", "4:105-107", "5:42-49", "49:6"],
  },
  {
    matchTitle: "القتل والحدود",
    ranges: ["4:15-16", "5:45", "17:33"],
  },
  {
    matchTitle: "القتال والسلم",
    ranges: ["2:216-217", "8:1", "8:15-16", "8:41", "9:4-7", "9:29", "9:36", "47:4", "59:6-7", "60:8-9"],
  },
  {
    matchTitle: "الوصايا والآداب",
    ranges: ["24:58-61", "31:14-19", "49:1-5", "58:11"],
  },
  {
    matchTitle: "الحجاب وغض البصر",
    ranges: ["24:60", "33:32-33", "33:53", "33:55"],
  },
  {
    matchTitle: "الأيمان والكفارات",
    newTitle: "الأيمان والكفارات والنذور",
    ranges: ["2:224-225", "16:91-94", "66:1-2", "76:7"],
  },
  {
    newEntry: true,
    title: "الوفاء بالعهود والعقود وتحريم الظلم",
    summary:
      "الأمر بالوفاء بالعقود والعهود وأداء الأمانات، وإقامة العدل والإحسان، وتحريم البغي ونقض الأيمان بعد توكيدها.",
    topicCategory: "المعاملات والقضاء والتشريع العام",
    ranges: ["5:1", "16:90-92", "17:34"],
  },
  {
    newEntry: true,
    title: "الشورى والنظام العام والطاعة بالمعروف",
    summary:
      "تشريع الشورى في الأمر العام، وردّ الأمور إلى أولي الأمر والكتاب والسنة، والتحري في الأخبار والتثبت قبل الحكم.",
    topicCategory: "المعاملات والقضاء والتشريع العام",
    ranges: ["3:159", "4:59", "4:83", "42:38"],
  },
  {
    newEntry: true,
    title: "العتق والمكاتبة وتحرير الرقاب",
    summary:
      "تشريع تحرير الرقاب ومكاتبة الأرقاء وإيتائهم من مال الله، وجعل العتق كفارة ومخرجاً في القتل الخطأ والظهار والأيمان.",
    topicCategory: "المعاملات والقضاء والتشريع العام",
    ranges: ["4:92", "24:33", "58:3", "90:11-16"],
  },
];

export function expandRangeSpec(spec) {
  const [surahStr, ayahSpec] = spec.split(":");
  const surahNumber = Number(surahStr);
  if (ayahSpec.includes("-")) {
    const [startStr, endStr] = ayahSpec.split("-");
    const start = Number(startStr);
    const end = Number(endStr);
    const keys = [];
    for (let a = start; a <= end; a++) {
      keys.push(`${surahNumber}:${a}`);
    }
    return { surahNumber, ayahStart: start, ayahEnd: end, keys };
  }
  const n = Number(ayahSpec);
  return { surahNumber, ayahStart: n, ayahEnd: n, keys: [`${surahNumber}:${n}`] };
}

async function fetchVerseUthmani(verseKey) {
  const url = `https://api.quran.com/api/v4/verses/by_key/${verseKey}?fields=text_uthmani`;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${verseKey}`);
      const json = await res.json();
      const textUthmani = json?.verse?.text_uthmani;
      if (!textUthmani) throw new Error(`Missing text_uthmani for ${verseKey}`);
      return textUthmani.trim();
    } catch (err) {
      if (attempt === 3) throw err;
      await new Promise((r) => setTimeout(r, 600 * attempt));
    }
  }
}

async function main() {
  let cache = {};
  if (fsSync.existsSync(CACHE_PATH)) {
    cache = JSON.parse(await fs.readFile(CACHE_PATH, "utf8"));
  }

  const neededKeys = new Set();
  for (const item of AHKAM_EXPANSION_PLAN) {
    for (const r of item.ranges) {
      for (const k of expandRangeSpec(r).keys) {
        neededKeys.add(k);
      }
    }
  }

  const missing = [...neededKeys].filter((k) => !cache[k]);
  console.log(`Total Ahkam expansion keys: ${neededKeys.size}, missing in cache: ${missing.length}`);

  const CONCURRENCY = 6;
  let idx = 0;
  async function worker() {
    while (true) {
      const i = idx++;
      if (i >= missing.length) return;
      const key = missing[i];
      cache[key] = await fetchVerseUthmani(key);
      if ((i + 1) % 25 === 0 || i + 1 === missing.length) {
        console.log(`Fetched ${i + 1}/${missing.length} verses from api.quran.com`);
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, missing.length) }, () => worker()));
  await fs.writeFile(CACHE_PATH, JSON.stringify(cache, null, 2), "utf8");
  console.log(`Saved ${Object.keys(cache).length} Uthmani verses to data/ahkam-expansion-cache.json`);
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}` || process.argv[1]?.endsWith("expand-ahkam.mjs")) {
  main().catch((err) => {
    console.error("AHKAM EXPAND FAILED:", err);
    process.exit(1);
  });
}
