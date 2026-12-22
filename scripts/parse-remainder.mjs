import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';

const ROOT = process.cwd();
const RAW_DIR = path.join(ROOT, 'data', 'raw-html');
const CORPUS_DIR = path.join(ROOT, 'data', 'corpus');
const PROPHETS_DIR = path.join(CORPUS_DIR, 'prophets');
const SURAH_INDEX_PATH = path.join(ROOT, 'data', 'derived', 'surah-index.json');
const OUT_TOPICS_PATH = path.join(CORPUS_DIR, 'quran-topics.json');
const INDEX_PATH = path.join(CORPUS_DIR, 'index.json');

function toAsciiDigits(s) {
  return String(s).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

function normSurahName(s) {
  return String(s || '')
    .replace(/^سورة\s+/, '')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, '')
    .trim();
}

function formatAyahRangeLabel(ayahNumbers) {
  if (ayahNumbers.length === 1) return `الآية ${ayahNumbers[0]}`;
  const isContiguous = ayahNumbers.every((n, i) => i === 0 || n === ayahNumbers[i - 1] + 1);
  if (isContiguous) return `من الآية ${ayahNumbers[0]} إلى ${ayahNumbers[ayahNumbers.length - 1]}`;
  return `${ayahNumbers.length} آيات`;
}

// Group sorted unique verses of a surah into contiguous or same-surah passages
function groupVersesIntoPassages(verses, idPrefix) {
  const sorted = [...verses].sort(
    (a, b) => a.surahNumber - b.surahNumber || a.ayahNumber - b.ayahNumber
  );
  const bySurah = new Map();
  for (const v of sorted) {
    if (!bySurah.has(v.surahNumber)) bySurah.set(v.surahNumber, []);
    const arr = bySurah.get(v.surahNumber);
    if (!arr.some((x) => x.ayahNumber === v.ayahNumber)) arr.push(v);
  }
  const passages = [];
  let pIdx = 1;
  for (const [surahNumber, list] of [...bySurah.entries()].sort((a, b) => a[0] - b[0])) {
    list.sort((a, b) => a.ayahNumber - b.ayahNumber);
    const nums = list.map((v) => v.ayahNumber);
    passages.push({
      id: `${idPrefix}-p${pIdx++}`,
      surahNumber,
      surahName: list[0].surahName,
      ayahRangeLabel: formatAyahRangeLabel(nums),
      ayahStart: nums[0],
      ayahEnd: nums[nums.length - 1],
      verses: list,
    });
  }
  return passages;
}

// Merge new verses into a prophet's existing stage seamlessly (keeping passages sorted cleanly)
function insertVersesIntoStage(stage, newVerses) {
  const existingKeys = new Set();
  for (const p of stage.passages) {
    for (const v of p.verses) existingKeys.add(`${v.surahNumber}:${v.ayahNumber}`);
  }
  const toAdd = newVerses.filter((v) => !existingKeys.has(`${v.surahNumber}:${v.ayahNumber}`));
  if (toAdd.length === 0) return 0;

  // Group all verses in this stage by surahNumber and merge contiguous ranges cleanly
  const bySurah = new Map();
  const surahOrder = [];
  for (const p of stage.passages) {
    if (!bySurah.has(p.surahNumber)) {
      bySurah.set(p.surahNumber, []);
      surahOrder.push(p.surahNumber);
    }
    for (const v of p.verses) {
      bySurah.get(p.surahNumber).push(v);
    }
  }
  for (const v of toAdd) {
    if (!bySurah.has(v.surahNumber)) {
      bySurah.set(v.surahNumber, []);
      surahOrder.push(v.surahNumber);
    }
    bySurah.get(v.surahNumber).push(v);
  }

  // Deduplicate and sort verses within each surah; keep existing surah appearance order
  // and place newly introduced surahs sorted at the end (or in order).
  surahOrder.sort((a, b) => a - b);
  const newPassages = [];
  let pIdx = 1;
  for (const sNum of surahOrder) {
    const uniqMap = new Map();
    for (const v of bySurah.get(sNum)) {
      // Preserve enriched QCF fields if already present
      const prev = uniqMap.get(v.ayahNumber);
      if (!prev || (!prev.qcfV2Segments && v.qcfV2Segments)) {
        uniqMap.set(v.ayahNumber, v);
      }
    }
    const list = [...uniqMap.values()].sort((a, b) => a.ayahNumber - b.ayahNumber);
    // Split into contiguous blocks so passages remain natural Quranic segments
    let block = [list[0]];
    for (let i = 1; i < list.length; i++) {
      if (list[i].ayahNumber - list[i - 1].ayahNumber <= 2) {
        block.push(list[i]);
      } else {
        const nums = block.map((x) => x.ayahNumber);
        newPassages.push({
          id: `${stage.passages[0]?.id?.replace(/-p\d+$/, '') || stage.id}-p${pIdx++}`,
          surahNumber: sNum,
          surahName: block[0].surahName,
          ayahRangeLabel: formatAyahRangeLabel(nums),
          ayahStart: nums[0],
          ayahEnd: nums[nums.length - 1],
          verses: block,
        });
        block = [list[i]];
      }
    }
    if (block.length > 0) {
      const nums = block.map((x) => x.ayahNumber);
      newPassages.push({
        id: `${stage.passages[0]?.id?.replace(/-p\d+$/, '') || stage.id}-p${pIdx++}`,
        surahNumber: sNum,
        surahName: block[0].surahName,
        ayahRangeLabel: formatAyahRangeLabel(nums),
        ayahStart: nums[0],
        ayahEnd: nums[nums.length - 1],
        verses: block,
      });
    }
  }

  stage.passages = newPassages;
  stage.versesCount = newPassages.reduce((acc, p) => acc + p.verses.length, 0);
  return toAdd.length;
}

// Explicit mapping of genuinely prophet-specific verses from file 33 into exact existing stages
// so every prophet's story reads as a single seamless chronological narrative.
const PROPHET_VERSE_STAGE_MAP = {
  musa: {
    '14:6': 8,   // إذ أنجاكم من آل فرعون -> بعد العبور / التذكير بالنعمة
    '2:247': 16, // طالوت وبني إسرائيل -> بعد نبي الله موسى
    '40:28': 5,  // مؤمن آل فرعون -> الدعوة عند فرعون والمحاورة
    '40:29': 5,
    '40:32': 5,  // (moved from nuh section in file 33; actually believer of Pharaoh's family!)
    '40:36': 5,  // فرعون وهامان والصرح
    '40:38': 5,
    '40:39': 5,
    '40:45': 5,
  },
  ibrahim: {
    '9:113': 11, // ما كان للنبي والذين آمنوا أن يستغفروا للمشركين (سياق إبراهيم وأبيه)
  },
  isa: {
    '5:76': 8,   // عبودية المسيح وبيان الحق
    '5:109': 7,  // يوم يجمع الله الرسل -> سؤاله يوم القيامة
  },
  dawud: {
    '5:79': 7,   // كانوا لا يتناهون عن منكر فعلوه -> ذكر نبي الله داود (متابعة الآية 78)
  },
};

// Remaining non-prophet-specific verses from file 33 sections 1–10 routed to their proper topic
const REROUTE_TO_TOPIC = {
  // Stories of nations / past communities
  '22:45': { vol: 'stories', sec: 'nations' },
  '22:48': { vol: 'stories', sec: 'nations' },
  '23:42': { vol: 'stories', sec: 'nations' },
  '17:16': { vol: 'stories', sec: 'nations' },
  '25:38': { vol: 'stories', sec: 'nations' },
  '53:50': { vol: 'stories', sec: 'nations' },
  '53:51': { vol: 'stories', sec: 'nations' },
  '53:53': { vol: 'stories', sec: 'nations' },
  '53:54': { vol: 'stories', sec: 'nations' },
  '7:4':   { vol: 'stories', sec: 'nations' },
  '21:95': { vol: 'stories', sec: 'nations' },
  '7:94':  { vol: 'stories', sec: 'nations' },
  // Debates / disbelievers
  '26:8':   { vol: 'stories', sec: 'debate' },
  '26:9':   { vol: 'stories', sec: 'debate' },
  '26:68':  { vol: 'stories', sec: 'debate' },
  '26:121': { vol: 'stories', sec: 'debate' },
  '26:122': { vol: 'stories', sec: 'debate' },
  '10:96':  { vol: 'stories', sec: 'debate' },
  '53:55':  { vol: 'stories', sec: 'debate' },
  '53:59':  { vol: 'stories', sec: 'debate' },
  '53:60':  { vol: 'stories', sec: 'debate' },
  '53:61':  { vol: 'stories', sec: 'debate' },
  // Seerah & believers
  '3:31':  { vol: 'stories', sec: 'seerah' },
  '9:120': { vol: 'stories', sec: 'seerah' },
  '60:7':  { vol: 'stories', sec: 'believers' },
  '60:13': { vol: 'stories', sec: 'believers' },
  // Hereafter (aquidah)
  '22:51': { vol: 'creed', sec: 'hereafter' },
  '79:14': { vol: 'creed', sec: 'hereafter' },
  '37:53': { vol: 'creed', sec: 'hereafter' },
  '53:57': { vol: 'creed', sec: 'hereafter' },
  '53:58': { vol: 'creed', sec: 'hereafter' },
  '6:158': { vol: 'creed', sec: 'hereafter' },
  '43:66': { vol: 'creed', sec: 'hereafter' },
  '87:13': { vol: 'creed', sec: 'hereafter' },
  '87:16': { vol: 'creed', sec: 'hereafter' },
  // Ethics & worship
  '53:62': { vol: 'ethics', sec: 'reminders' },
  '42:30': { vol: 'ethics', sec: 'reminders' },
  '2:256': { vol: 'rulings', sec: 'main' },
};

async function main() {
  const surahIndex = JSON.parse(await fs.readFile(SURAH_INDEX_PATH, 'utf8'));
  const surahByNorm = new Map();
  for (const s of surahIndex) {
    surahByNorm.set(normSurahName(s.nameAr), s);
  }

  function resolveSurah(rawName) {
    const clean = rawName.replace(/^سورة\s+/, '').trim();
    const hit = surahByNorm.get(normSurahName(clean));
    if (!hit) throw new Error(`Unknown surah name: "${rawName}" (norm="${normSurahName(clean)}")`);
    return hit;
  }

  function parseHtmlSections(fileName) {
    const html = fsSync.readFileSync(path.join(RAW_DIR, fileName), 'utf8');
    const $ = cheerio.load(html);
    const sections = [];
    $('section.file-group').each((idx, el) => {
      const h2 = $(el).find('h2.file-group-heading').first().text().replace(/\s+/g, ' ').trim();
      if (!h2 || h2 === 'ما في الملف' || h2 === 'الأقسام') return;
      const cleanTitle = h2.replace(/^[٠-٩\d]+\.\s*/, '').trim();
      const note = $(el).find('p.qur-note').first().text().replace(/\s+/g, ' ').trim();
      const verses = [];
      $(el).find('.qur-passage').each((_, pe) => {
        const rawSurah = $(pe).find('.qur-passage-title').first().text().trim();
        const surah = resolveSurah(rawSurah);
        $(pe).find('.qur-verse').each((_, ve) => {
          const ayahNum = Number(toAsciiDigits($(ve).find('.qur-num').text().replace(/[^\d٠-٩]/g, '')));
          const textUthmani = $(ve).find('.qur-text').text().replace(/\s+/g, ' ').trim();
          if (!ayahNum || !textUthmani) return;
          verses.push({
            surahNumber: surah.surahNumber,
            surahName: surah.nameAr,
            ayahNumber: ayahNum,
            verseKey: `${surah.surahNumber}:${ayahNum}`,
            textUthmani,
          });
        });
      });
      sections.push({ title: cleanTitle, rawTitle: h2, note, verses });
    });
    return sections;
  }

  // Build map of existing prophet verses across all 25 prophets
  const prophetFiles = (await fs.readdir(PROPHETS_DIR)).filter((f) => f.endsWith('.json'));
  const prophetVerseKeys = new Set();
  for (const pf of prophetFiles) {
    const pd = JSON.parse(await fs.readFile(path.join(PROPHETS_DIR, pf), 'utf8'));
    for (const st of pd.stages) for (const p of st.passages) for (const v of p.verses) {
      prophetVerseKeys.add(v.verseKey);
    }
    if (pd.companionTracks) {
      for (const ct of pd.companionTracks) {
        for (const st of ct.stages) for (const p of st.passages) for (const v of p.verses) {
          prophetVerseKeys.add(v.verseKey);
        }
      }
    }
  }

  const s30 = parseHtmlSections('30-ua1ob0yavu4t.html');
  const s31 = parseHtmlSections('31-r68j39v2mwvq.html');
  const s32 = parseHtmlSections('32-4l13jwdoqo26.html');
  const s33 = parseHtmlSections('33-iyk3if0mxh4o.html');

  // Initialize the 4 unified volumes
  const volumes = {
    creed: {
      id: 'creed',
      order: 1,
      title: 'عقيدة وغيبيات',
      description: 'آيات التوحيد والعقيدة، واليوم الآخر، والقرآن والوحي، والكون والخلق والإنسان.',
      sections: [
        { id: 'creed-tawheed', order: 1, title: s30[0].title, verses: [...s30[0].verses] },
        { id: 'creed-hereafter', order: 2, title: s30[1].title, verses: [...s30[1].verses] },
        { id: 'creed-quran', order: 3, title: s30[2].title, verses: [...s30[2].verses] },
        { id: 'creed-creation', order: 4, title: s30[3].title, verses: [...s30[3].verses] },
      ],
    },
    ethics: {
      id: 'ethics',
      order: 2,
      title: 'أخلاق ومواعظ وآداب',
      description: 'آيات الأخلاق والآداب، والمواعظ والنعم والتذكير، والدعاء والذكر، والأمثال والصور البلاغية.',
      sections: [
        { id: 'ethics-manners', order: 1, title: s31[0].title, verses: [...s31[0].verses] },
        { id: 'ethics-reminders', order: 2, title: s31[1].title, verses: [...s31[1].verses] },
        { id: 'ethics-dua', order: 3, title: s31[2].title, verses: [...s31[2].verses] },
        { id: 'ethics-parables', order: 4, title: s31[3].title, verses: [...s31[3].verses] },
      ],
    },
    rulings: {
      id: 'rulings',
      order: 3,
      title: 'أحكام ومعاملات',
      description: 'الآيات الجامعة للأحكام الشرعية والعبادات والمعاملات مرتبة حسب السور.',
      sections: [
        { id: 'rulings-main', order: 1, title: s32[0].title, verses: [...s32[0].verses] },
      ],
    },
    stories: {
      id: 'stories',
      order: 4,
      title: 'قصص وجدل وسيرة',
      description: 'أخبار الأمم السابقة، والجدل مع المكذبين والمنافقين، والسيرة وأحداث الدعوة، وأحوال المؤمنين والأمة.',
      sections: [
        { id: 'stories-nations', order: 1, title: 'أخبار الأمم', verses: [] },
        { id: 'stories-debate', order: 2, title: 'الجدل مع المكذبين والمنافقين', verses: [] },
        { id: 'stories-seerah', order: 3, title: 'السيرة وأحداث الدعوة', verses: [] },
        { id: 'stories-believers', order: 4, title: 'المؤمنون والأمة', verses: [] },
      ],
    },
  };

  function getSec(volId, secSuffix) {
    return volumes[volId].sections.find((s) => s.id.endsWith(secSuffix));
  }

  // Collect verses from file 33 sections 1–16
  const prophetAdditions = new Map(); // slug -> Map<stageOrder, verses[]>
  function queueProphetVerse(slug, stageOrder, verse) {
    if (!prophetAdditions.has(slug)) prophetAdditions.set(slug, new Map());
    const stMap = prophetAdditions.get(slug);
    if (!stMap.has(stageOrder)) stMap.set(stageOrder, []);
    stMap.get(stageOrder).push(verse);
  }

  for (const sec of s33) {
    if (sec.title === 'أخبار الأمم') {
      getSec('stories', 'nations').verses.push(...sec.verses);
    } else if (sec.title === 'الجدل مع المكذبين والمنافقين') {
      getSec('stories', 'debate').verses.push(...sec.verses);
    } else if (sec.title === 'السيرة وأحداث الدعوة') {
      getSec('stories', 'seerah').verses.push(...sec.verses);
    } else if (sec.title === 'المؤمنون والأمة') {
      getSec('stories', 'believers').verses.push(...sec.verses);
    } else if (sec.title.includes('اليوم الآخر')) {
      // Seamlessly merge into Creed -> Hereafter (no "ليست قصصاً" anywhere!)
      getSec('creed', 'hereafter').verses.push(...sec.verses);
    } else if (sec.title.includes('الأخلاق')) {
      // Seamlessly merge into Ethics -> Manners (no "ليست قصصاً" anywhere!)
      getSec('ethics', 'manners').verses.push(...sec.verses);
    } else {
      // Prophet sections (1..10)
      for (const v of sec.verses) {
        if (prophetVerseKeys.has(v.verseKey)) continue; // already inside prophet file
        let placed = false;
        for (const [slug, map] of Object.entries(PROPHET_VERSE_STAGE_MAP)) {
          if (map[v.verseKey]) {
            queueProphetVerse(slug, map[v.verseKey], v);
            prophetVerseKeys.add(v.verseKey);
            placed = true;
            break;
          }
        }
        if (placed) continue;
        const route = REROUTE_TO_TOPIC[v.verseKey];
        if (route) {
          getSec(route.vol, route.sec).verses.push(v);
        } else {
          getSec('stories', 'nations').verses.push(v);
        }
      }
    }
  }

  // Merge queued prophet verses seamlessly into their existing prophet JSON files
  const indexData = JSON.parse(await fs.readFile(INDEX_PATH, 'utf8'));
  let totalMergedIntoProphets = 0;
  for (const [slug, stMap] of prophetAdditions.entries()) {
    const filePath = path.join(PROPHETS_DIR, `${slug}.json`);
    const pData = JSON.parse(await fs.readFile(filePath, 'utf8'));
    let addedForProphet = 0;
    for (const [stageOrder, verses] of stMap.entries()) {
      const stage = pData.stages.find((s) => s.order === stageOrder);
      if (!stage) continue;
      addedForProphet += insertVersesIntoStage(stage, verses);
    }
    if (addedForProphet > 0) {
      // Update timeline counts, declaredStats, and index.json seamlessly
      const totalVerses = pData.stages.reduce((a, s) => a + s.versesCount, 0);
      const totalPassages = pData.stages.reduce((a, s) => a + s.passages.length, 0);
      for (const t of pData.timeline) {
        const st = pData.stages.find((s) => s.order === t.order);
        if (st) {
          t.verseCount = st.versesCount;
          t.verseCountLabel = `${st.versesCount} ${st.versesCount >= 3 && st.versesCount <= 10 ? 'آيات' : 'آية'}`;
        }
      }
      pData.declaredStats.versesCount = totalVerses;
      pData.declaredStats.passagesCount = totalPassages;
      pData.subtitle = `${pData.stages.length} مرحلة، ${totalVerses} آية`;
      for (const row of pData.declaredStats.rows) {
        if (row.label === 'الآيات') {
          row.value = `${totalVerses} آية في ${totalPassages} موضعاً`;
        }
      }
      await fs.writeFile(filePath, JSON.stringify(pData, null, 2), 'utf8');

      const idxRow = indexData.prophets.find((p) => p.slug === slug);
      if (idxRow) {
        idxRow.storyStats.versesCount = totalVerses;
        idxRow.storyStats.passagesCount = totalPassages;
      }
      totalMergedIntoProphets += addedForProphet;
      console.log(`Merged +${addedForProphet} verses seamlessly into ${slug}.json (now ${totalVerses} verses)`);
    }
  }
  await fs.writeFile(INDEX_PATH, JSON.stringify(indexData, null, 2), 'utf8');

  // Build final deduplicated quran-topics.json sorted in Mushaf order
  const seenKeys = new Set();
  const finalVolumes = Object.values(volumes).map((vol) => {
    const finalSections = vol.sections.map((sec) => {
      const uniq = [];
      for (const v of sec.verses) {
        if (seenKeys.has(v.verseKey)) continue;
        seenKeys.add(v.verseKey);
        uniq.push(v);
      }
      const passages = groupVersesIntoPassages(uniq, sec.id);
      const surahSet = new Set(uniq.map((v) => v.surahNumber));
      return {
        id: sec.id,
        order: sec.order,
        title: sec.title,
        versesCount: uniq.length,
        surahsCount: surahSet.size,
        passages,
      };
    });
    const volVerses = finalSections.reduce((a, s) => a + s.versesCount, 0);
    const volSurahs = new Set(finalSections.flatMap((s) => s.passages.map((p) => p.surahNumber))).size;
    return {
      id: vol.id,
      order: vol.order,
      title: vol.title,
      description: vol.description,
      versesCount: volVerses,
      surahsCount: volSurahs,
      sectionsCount: finalSections.length,
      sections: finalSections,
    };
  });

  const totalTopicVerses = finalVolumes.reduce((a, v) => a + v.versesCount, 0);
  const out = {
    title: 'الموضوعات القرآنية الجامعة',
    subtitle: `${finalVolumes.length} أبواب، ${totalTopicVerses} آية`,
    totalVerses: totalTopicVerses,
    totalVolumes: finalVolumes.length,
    volumes: finalVolumes,
  };

  await fs.writeFile(OUT_TOPICS_PATH, JSON.stringify(out, null, 2), 'utf8');
  console.log(`\nWrote ${OUT_TOPICS_PATH}`);
  console.log(`Total prophet verses merged seamlessly: ${totalMergedIntoProphets}`);
  for (const v of finalVolumes) {
    console.log(`  [${v.id}] ${v.title}: ${v.versesCount} verses (${v.sectionsCount} sections, ${v.surahsCount} surahs)`);
    for (const s of v.sections) {
      console.log(`     - ${s.title}: ${s.versesCount} verses`);
    }
  }
  console.log(`Total topic verses: ${totalTopicVerses}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
