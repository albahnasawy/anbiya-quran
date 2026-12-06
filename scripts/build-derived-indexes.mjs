import fs from 'node:fs/promises';
import path from 'node:path';
import { SURAHS, normalizeArabic } from './lib/surahs.mjs';

const ROOT_DIR = process.cwd();
const CORPUS_DIR = path.join(ROOT_DIR, 'data', 'corpus');
const DERIVED_DIR = path.join(ROOT_DIR, 'data', 'derived');

async function main() {
  await fs.mkdir(DERIVED_DIR, { recursive: true });

  const indexData = JSON.parse(await fs.readFile(path.join(CORPUS_DIR, 'index.json'), 'utf8'));
  const relData = JSON.parse(await fs.readFile(path.join(CORPUS_DIR, 'relationships.json'), 'utf8'));
  const legData = JSON.parse(await fs.readFile(path.join(CORPUS_DIR, 'legislations.json'), 'utf8'));

  const stories = new Map();
  for (const p of indexData.prophets) {
    const story = JSON.parse(
      await fs.readFile(path.join(CORPUS_DIR, 'prophets', `${p.slug}.json`), 'utf8')
    );
    stories.set(p.slug, story);
  }

  // 1. Build Surah Index (1..114)
  const surahMap = new Map();
  for (const s of SURAHS) {
    surahMap.set(s.number, {
      surahNumber: s.number,
      nameAr: s.nameAr,
      nameEn: s.nameEn,
      ayahCount: s.ayahCount,
      revelationType: s.revelationType,
      indexProphets: [],
      storyAppearances: [],
      relationshipEntries: [],
      legislationEntries: [],
      distinctProphetSlugs: [],
    });
  }

  for (const p of indexData.prophets) {
    for (const sNum of p.surahNumbers) {
      const target = surahMap.get(sNum);
      if (target) {
        target.indexProphets.push({
          slug: p.slug,
          nameAr: p.nameAr,
          mentionCount: p.mentionCount,
          isUluAlAzm: p.isUluAlAzm,
        });
      }
    }
  }

  function addStoryToSurah(prophetMeta, doc) {
    for (const stage of doc.stages) {
      for (const passage of stage.passages) {
        const target = surahMap.get(passage.surahNumber);
        if (target) {
          target.storyAppearances.push({
            slug: prophetMeta.slug,
            prophetNameAr: prophetMeta.nameAr,
            trackId: doc.trackId,
            stageOrder: stage.order,
            stageId: stage.id,
            stageTitle: stage.title,
            passageId: passage.id,
            ayahRangeLabel: passage.ayahRangeLabel,
            ayahStart: passage.ayahStart,
            ayahEnd: passage.ayahEnd,
            versesCount: passage.verses.length,
          });
        }
      }
    }
  }

  for (const p of indexData.prophets) {
    const story = stories.get(p.slug);
    addStoryToSurah(p, story);
    for (const track of story.companionTracks || []) {
      addStoryToSurah(p, track);
    }
  }

  for (const sec of relData.sections) {
    for (const entry of sec.entries) {
      const seenSurahs = new Set();
      for (const passage of entry.passages) {
        if (seenSurahs.has(passage.surahNumber)) continue;
        seenSurahs.add(passage.surahNumber);
        const target = surahMap.get(passage.surahNumber);
        if (target) {
          target.relationshipEntries.push({
            id: entry.id,
            title: entry.title,
            basis: entry.basis,
            linkedProphets: entry.linkedProphets,
            ayahRangeLabel: passage.ayahRangeLabel,
          });
        }
      }
    }
  }

  for (const sec of legData.sections) {
    for (const entry of sec.entries) {
      const seenSurahs = new Set();
      for (const passage of entry.passages) {
        if (seenSurahs.has(passage.surahNumber)) continue;
        seenSurahs.add(passage.surahNumber);
        const target = surahMap.get(passage.surahNumber);
        if (target) {
          target.legislationEntries.push({
            id: entry.id,
            title: entry.title,
            topicCategory: entry.topicCategory,
            linkedProphets: entry.linkedProphets,
            ayahRangeLabel: passage.ayahRangeLabel,
          });
        }
      }
    }
  }

  const surahIndex = Array.from(surahMap.values()).map((s) => {
    const distinct = new Set([
      ...s.indexProphets.map((x) => x.slug),
      ...s.storyAppearances.map((x) => x.slug),
    ]);
    return {
      ...s,
      distinctProphetSlugs: Array.from(distinct),
    };
  });

  // 2. Build Compact Offline Search Index
  const searchRecords = [];

  for (const p of indexData.prophets) {
    searchRecords.push({
      id: `prophet-${p.slug}`,
      type: 'prophet',
      title: p.displayTitle,
      subtitle: `${p.countLabel}${p.isUluAlAzm ? ` • ${p.azmLabel}` : ''}`,
      href: `/prophets/${p.slug}`,
      prophetSlug: p.slug,
      textPreview: p.surahNames.join('، '),
      searchText: normalizeArabic(
        `${p.displayTitle} ${p.nameAr} ${p.explicitDescription} ${p.surahNames.join(' ')}`
      ),
    });

    const story = stories.get(p.slug);
    const docs = [story, ...(story.companionTracks || [])];
    for (const doc of docs) {
      const trackParam = doc.trackId === 'explicit-mentions' ? '?track=explicit-mentions' : '';
      for (const stage of doc.stages) {
        searchRecords.push({
          id: `stage-${p.slug}-${stage.id}`,
          type: 'stage',
          title: `${p.nameAr}: ${stage.title}`,
          subtitle: doc.title,
          href: `/prophets/${p.slug}${trackParam}#${stage.id}`,
          prophetSlug: p.slug,
          textPreview: `${stage.versesCount} آية`,
          searchText: normalizeArabic(`${p.nameAr} ${stage.title} ${doc.title}`),
        });

        for (const passage of stage.passages) {
          const joinedUthmani = passage.verses.map((v) => v.textUthmani).join(' ');
          const preview =
            joinedUthmani.length > 130 ? `${joinedUthmani.slice(0, 130)}…` : joinedUthmani;
          searchRecords.push({
            id: `passage-${passage.id}`,
            type: 'passage',
            title: `سورة ${passage.surahName} (${passage.ayahRangeLabel})`,
            subtitle: `${p.displayTitle} — ${stage.title}`,
            href: `/prophets/${p.slug}${trackParam}#${passage.id}`,
            prophetSlug: p.slug,
            surahNumber: passage.surahNumber,
            ayahRangeLabel: passage.ayahRangeLabel,
            textPreview: preview,
            searchText: normalizeArabic(
              `${p.nameAr} ${passage.surahName} ${passage.ayahRangeLabel} ${stage.title} ${joinedUthmani}`
            ),
          });
        }
      }
    }
  }

  for (const sec of relData.sections) {
    for (const entry of sec.entries) {
      const joinedUthmani = entry.passages
        .flatMap((ps) => ps.verses.map((v) => v.textUthmani))
        .join(' ');
      searchRecords.push({
        id: entry.id,
        type: 'relationship',
        title: entry.title,
        subtitle: `${sec.title} • ${entry.basisLabel}`,
        href: `/relationships#${entry.id}`,
        textPreview: entry.summary.slice(0, 140),
        searchText: normalizeArabic(
          `${entry.title} ${entry.summary} ${sec.title} ${entry.basisLabel} ${joinedUthmani}`
        ),
      });
    }
  }

  for (const sec of legData.sections) {
    for (const entry of sec.entries) {
      const joinedUthmani = entry.passages
        .flatMap((ps) => ps.verses.map((v) => v.textUthmani))
        .join(' ');
      searchRecords.push({
        id: entry.id,
        type: 'legislation',
        title: entry.title,
        subtitle: `${sec.title} • ${entry.topicCategory}`,
        href: `/legislations#${entry.id}`,
        textPreview: entry.summary.slice(0, 140),
        searchText: normalizeArabic(
          `${entry.title} ${entry.summary} ${sec.title} ${entry.topicCategory} ${joinedUthmani}`
        ),
      });
    }
  }

  // 3. Build Analytics & Relationship Graph
  let totalStoryStages = 0;
  let totalStoryVerses = 0;
  let totalStoryPassages = 0;

  const relCountByProphet = new Map();
  const legCountByProphet = new Map();
  for (const sec of relData.sections) {
    for (const entry of sec.entries) {
      for (const slug of entry.linkedProphets) {
        relCountByProphet.set(slug, (relCountByProphet.get(slug) || 0) + 1);
      }
    }
  }
  for (const sec of legData.sections) {
    if (sec.isNoRulingsSection) continue;
    for (const entry of sec.entries) {
      for (const slug of entry.linkedProphets) {
        legCountByProphet.set(slug, (legCountByProphet.get(slug) || 0) + 1);
      }
    }
  }

  const prophetsStats = indexData.prophets
    .map((p) => {
      const story = stories.get(p.slug);
      totalStoryStages += story.stages.length;
      totalStoryVerses += story.declaredStats.versesCount;
      totalStoryPassages += story.declaredStats.passagesCount;
      for (const t of story.companionTracks || []) {
        totalStoryStages += t.stages.length;
        totalStoryVerses += t.declaredStats.versesCount;
        totalStoryPassages += t.declaredStats.passagesCount;
      }

      return {
        slug: p.slug,
        nameAr: p.nameAr,
        displayTitle: p.displayTitle,
        indexOrder: p.indexOrder,
        chronologicalOrder: p.chronologicalOrder,
        isUluAlAzm: p.isUluAlAzm,
        mentionCount: p.mentionCount,
        indexSurahCount: p.surahCount,
        storyStagesCount: story.declaredStats.stagesCount,
        storyVersesCount: story.declaredStats.versesCount,
        storyPassagesCount: story.declaredStats.passagesCount,
        companionTracksCount: (story.companionTracks || []).length,
        relationshipsCount: relCountByProphet.get(p.slug) || 0,
        legislationsCount: legCountByProphet.get(p.slug) || 0,
        surahNumbers: p.surahNumbers,
      };
    })
    .sort((a, b) => a.chronologicalOrder - b.chronologicalOrder);

  const topSurahsByProphets = [...surahIndex]
    .filter((s) => s.distinctProphetSlugs.length > 0)
    .sort((a, b) => b.distinctProphetSlugs.length - a.distinctProphetSlugs.length)
    .slice(0, 20)
    .map((s) => ({
      surahNumber: s.surahNumber,
      nameAr: s.nameAr,
      revelationType: s.revelationType,
      prophetsCount: s.distinctProphetSlugs.length,
      prophetSlugs: s.distinctProphetSlugs,
    }));

  const graphNodes = prophetsStats.map((p) => ({
    id: p.slug,
    nameAr: p.nameAr,
    chronologicalOrder: p.chronologicalOrder,
    isUluAlAzm: p.isUluAlAzm,
    mentionCount: p.mentionCount,
    storyVersesCount: p.storyVersesCount,
  }));

  const graphEdges = [];
  for (const sec of relData.sections) {
    for (const entry of sec.entries) {
      const list = entry.linkedProphets;
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          graphEdges.push({
            id: `${entry.id}-${list[i]}-${list[j]}`,
            source: list[i],
            target: list[j],
            entryId: entry.id,
            sectionOrder: sec.order,
            title: entry.title,
            basis: entry.basis,
            basisLabel: entry.basisLabel,
          });
        }
      }
    }
  }

  const analytics = {
    summary: {
      totalSourceFiles: 29,
      totalProphets: indexData.prophets.length,
      uluAlAzmCount: indexData.prophets.filter((p) => p.isUluAlAzm).length,
      totalStoryStages,
      totalStoryVerses,
      totalStoryPassages,
      totalRelationshipSections: relData.sections.length,
      totalRelationshipEntries: relData.declaredStats.entriesCount,
      totalRelationshipVerses: relData.declaredStats.versesCount,
      totalLegislationSections: legData.sections.length,
      totalLegislationEntries: legData.declaredStats.entriesCount,
      totalLegislationVerses: legData.declaredStats.versesCount,
      surahsWithIndexMentions: surahIndex.filter((s) => s.indexProphets.length > 0).length,
      surahsWithStoryAppearances: surahIndex.filter((s) => s.storyAppearances.length > 0).length,
    },
    prophetsStats,
    topSurahsByProphets,
    revelationBreakdown: {
      makkiSurahsWithProphets: surahIndex.filter(
        (s) => s.revelationType === 'makki' && s.distinctProphetSlugs.length > 0
      ).length,
      madaniSurahsWithProphets: surahIndex.filter(
        (s) => s.revelationType === 'madani' && s.distinctProphetSlugs.length > 0
      ).length,
    },
    relationshipGraph: {
      nodes: graphNodes,
      edges: graphEdges,
    },
  };

  await fs.mkdir(path.join(ROOT_DIR, 'public', 'data'), { recursive: true });
  await fs.writeFile(path.join(DERIVED_DIR, 'surah-index.json'), JSON.stringify(surahIndex, null, 2), 'utf8');
  await fs.writeFile(path.join(DERIVED_DIR, 'search-index.json'), JSON.stringify(searchRecords, null, 2), 'utf8');
  await fs.writeFile(path.join(ROOT_DIR, 'public', 'data', 'search-index.json'), JSON.stringify(searchRecords), 'utf8');
  await fs.writeFile(path.join(DERIVED_DIR, 'analytics.json'), JSON.stringify(analytics, null, 2), 'utf8');

  console.log(`Built surah-index.json (${surahIndex.length} surahs)`);
  console.log(`Built search-index.json (${searchRecords.length} searchable records)`);
  console.log(
    `Built analytics.json (${graphNodes.length} graph nodes, ${graphEdges.length} graph edges, ${totalStoryVerses} total story verses)`
  );
}

main().catch((err) => {
  console.error('BUILD DERIVED FAILED:', err);
  process.exit(1);
});
