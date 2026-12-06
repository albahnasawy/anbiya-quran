import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import { SURAH_BY_NUMBER } from './lib/surahs.mjs';

const ROOT_DIR = process.cwd();
const CORPUS_DIR = path.join(ROOT_DIR, 'data', 'corpus');
const DERIVED_DIR = path.join(ROOT_DIR, 'data', 'derived');

function assert(cond, msg, errors) {
  if (!cond) errors.push(msg);
}

function validatePassages(passages, contextLabel, errors) {
  let verseCount = 0;
  for (const ps of passages) {
    const surah = SURAH_BY_NUMBER.get(ps.surahNumber);
    assert(Boolean(surah), `${contextLabel}: invalid surahNumber ${ps.surahNumber}`, errors);
    assert(ps.verses.length > 0, `${contextLabel}: passage ${ps.id} has 0 verses`, errors);
    for (const v of ps.verses) {
      verseCount += 1;
      assert(v.surahNumber === ps.surahNumber, `${contextLabel}: verse surah mismatch in ${ps.id}`, errors);
      assert(
        surah && v.ayahNumber >= 1 && v.ayahNumber <= surah.ayahCount,
        `${contextLabel}: invalid ayah ${v.surahNumber}:${v.ayahNumber} (max ${surah?.ayahCount})`,
        errors
      );
      assert(v.verseKey === `${v.surahNumber}:${v.ayahNumber}`, `${contextLabel}: bad verseKey ${v.verseKey}`, errors);
      assert(typeof v.textUthmani === 'string' && v.textUthmani.trim().length > 0, `${contextLabel}: empty textUthmani at ${v.verseKey}`, errors);
    }
  }
  return verseCount;
}

function verifyStoryDoc(doc, label, errors) {
  assert(doc.stages.length === doc.declaredStats.stagesCount, `${label}: stages.length (${doc.stages.length}) !== declared (${doc.declaredStats.stagesCount})`, errors);
  const totalPassages = doc.stages.reduce((sum, s) => sum + s.passages.length, 0);
  if (doc.declaredStats.passagesCount > 0) {
    assert(
      totalPassages === doc.declaredStats.passagesCount,
      `${label}: passages (${totalPassages}) !== declared (${doc.declaredStats.passagesCount})`,
      errors
    );
  }
  let totalVerses = 0;
  for (const s of doc.stages) {
    totalVerses += validatePassages(s.passages, `${label}/${s.id}`, errors);
  }
  assert(
    totalVerses === doc.declaredStats.versesCount,
    `${label}: verses (${totalVerses}) !== declared (${doc.declaredStats.versesCount})`,
    errors
  );
  return { stages: doc.stages.length, passages: totalPassages, verses: totalVerses };
}

async function main() {
  const errors = [];

  // 1. Verify all 29 raw HTML files & manifest
  const manifest = JSON.parse(await fs.readFile(path.join(ROOT_DIR, 'data', 'raw-manifest.json'), 'utf8'));
  assert(manifest.length === 29, `raw-manifest.json has ${manifest.length} entries, expected 29`, errors);
  for (const item of manifest) {
    const abs = path.join(ROOT_DIR, item.file);
    assert(fsSync.existsSync(abs), `Missing raw HTML file: ${item.file}`, errors);
  }

  // 2. Verify master index
  const indexData = JSON.parse(await fs.readFile(path.join(CORPUS_DIR, 'index.json'), 'utf8'));
  assert(indexData.prophets.length === 25, `index.json has ${indexData.prophets.length} prophets, expected 25`, errors);
  const uluCount = indexData.prophets.filter((p) => p.isUluAlAzm).length;
  assert(uluCount === 5, `index.json has ${uluCount} Ulu al-Azm, expected 5`, errors);

  // 3. Verify 25 prophet story files + Muhammad companion track
  const prophetFiles = (await fs.readdir(path.join(CORPUS_DIR, 'prophets'))).filter((f) => f.endsWith('.json'));
  assert(prophetFiles.length === 25, `Found ${prophetFiles.length} prophet JSON files, expected 25`, errors);

  let grandStoryVerses = 0;
  let grandStoryStages = 0;
  let grandStoryPassages = 0;

  for (const p of indexData.prophets) {
    const storyPath = path.join(CORPUS_DIR, 'prophets', `${p.slug}.json`);
    assert(fsSync.existsSync(storyPath), `Missing prophet JSON for slug: ${p.slug}`, errors);
    if (!fsSync.existsSync(storyPath)) continue;

    const story = JSON.parse(await fs.readFile(storyPath, 'utf8'));
    const stats = verifyStoryDoc(story, `prophet:${p.slug}`, errors);
    grandStoryStages += stats.stages;
    grandStoryPassages += stats.passages;
    grandStoryVerses += stats.verses;

    if (p.slug === 'muhammad') {
      assert(
        Array.isArray(story.companionTracks) && story.companionTracks.length === 1,
        `muhammad.json expected 1 companionTrack, got ${story.companionTracks?.length}`,
        errors
      );
      if (story.companionTracks?.[0]) {
        const trackStats = verifyStoryDoc(story.companionTracks[0], 'prophet:muhammad/explicit-mentions', errors);
        grandStoryStages += trackStats.stages;
        grandStoryPassages += trackStats.passages;
        grandStoryVerses += trackStats.verses;
      }
    }
  }

  // 4. Verify relationships.json
  const relData = JSON.parse(await fs.readFile(path.join(CORPUS_DIR, 'relationships.json'), 'utf8'));
  assert(relData.sections.length === 8, `relationships sections=${relData.sections.length}, expected 8`, errors);
  let relEntries = 0;
  let relVerses = 0;
  for (const sec of relData.sections) {
    for (const entry of sec.entries) {
      relEntries += 1;
      assert(entry.basis === 'quran' || entry.basis === 'tafsir', `Invalid basis in ${entry.id}: ${entry.basis}`, errors);
      assert(entry.linkedProphets.length >= 1, `No linkedProphets in ${entry.id}`, errors);
      relVerses += validatePassages(entry.passages, `rel/${entry.id}`, errors);
    }
  }
  assert(relEntries === 42, `relationships entries=${relEntries}, expected 42`, errors);
  assert(relVerses === 180, `relationships verses=${relVerses}, expected 180`, errors);

  // 5. Verify legislations.json
  const legData = JSON.parse(await fs.readFile(path.join(CORPUS_DIR, 'legislations.json'), 'utf8'));
  assert(legData.sections.length === 17, `legislations sections=${legData.sections.length}, expected 17`, errors);
  let legEntries = 0;
  let legVerses = 0;
  for (const sec of legData.sections) {
    for (const entry of sec.entries) {
      legEntries += 1;
      assert(entry.linkedProphets.length >= 1, `No linkedProphets in ${entry.id}`, errors);
      legVerses += validatePassages(entry.passages, `leg/${entry.id}`, errors);
    }
  }
  assert(legEntries >= 51, `legislations entries=${legEntries}, expected >= 51`, errors);
  assert(legVerses >= 350, `legislations verses=${legVerses}, expected >= 350`, errors);
  assert(
    legEntries === legData.declaredStats.entriesCount,
    `legislations entries (${legEntries}) !== declared (${legData.declaredStats.entriesCount})`,
    errors
  );
  assert(
    legVerses === legData.declaredStats.versesCount,
    `legislations verses (${legVerses}) !== declared (${legData.declaredStats.versesCount})`,
    errors
  );

  // 5b. Editorial cleanliness assertions (zero draft phrases or misspelled salutations)
  const editorialCheckBlob = JSON.stringify({
    index: indexData.methodology,
    honorific: indexData.honorificNote,
    caveats: indexData.caveats,
    relMethod: relData.methodologyText,
    legMethod: legData.methodologyText,
  });
  for (const forbidden of [
    'بطلب المستخدم',
    'بُني عليه ملف نبي الله موسى',
    'لم أحسمها هنا',
    'فاخترتُ أبرز مواضيعها',
    'صَلَّ اللهُ',
  ]) {
    assert(!editorialCheckBlob.includes(forbidden), `Forbidden draft phrase remained: "${forbidden}"`, errors);
  }

  // 6. Verify derived files
  const surahIndex = JSON.parse(await fs.readFile(path.join(DERIVED_DIR, 'surah-index.json'), 'utf8'));
  const searchIndex = JSON.parse(await fs.readFile(path.join(DERIVED_DIR, 'search-index.json'), 'utf8'));
  const analytics = JSON.parse(await fs.readFile(path.join(DERIVED_DIR, 'analytics.json'), 'utf8'));

  assert(surahIndex.length === 114, `surah-index length=${surahIndex.length}, expected 114`, errors);
  assert(searchIndex.length > 500, `search-index suspiciously small: ${searchIndex.length}`, errors);
  assert(analytics.prophetsStats.length === 25, `analytics.prophetsStats=${analytics.prophetsStats.length}, expected 25`, errors);

  if (errors.length > 0) {
    console.error(`CORPUS VERIFICATION FAILED with ${errors.length} error(s):`);
    for (const e of errors) console.error(' -', e);
    process.exit(1);
  }

  console.log('=== CORPUS VERIFICATION PASSED (0 ERRORS) ===');
  console.log(`Raw HTML files:       29/29`);
  console.log(`Master Index:         ${indexData.prophets.length} prophets (${uluCount} Ulu al-Azm)`);
  console.log(`Story Files:          ${prophetFiles.length} prophet JSONs (+1 Muhammad companion track)`);
  console.log(`Story Totals:         ${grandStoryStages} stages, ${grandStoryPassages} passages, ${grandStoryVerses} verses`);
  console.log(`Relationships:        ${relData.sections.length} sections, ${relEntries} entries, ${relVerses} verses`);
  console.log(`Legislations:         ${legData.sections.length} sections, ${legEntries} entries, ${legVerses} verses`);
  console.log(`Derived Indexes:      114 surahs, ${searchIndex.length} search records, ${analytics.relationshipGraph.edges.length} graph edges`);
}

main().catch((err) => {
  console.error('VERIFY SCRIPT ERROR:', err);
  process.exit(1);
});
