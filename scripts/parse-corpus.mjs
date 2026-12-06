import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';
import {
  SURAH_BY_NUMBER,
  arabicDigitsToInt,
  normalizeArabic,
  resolveSurahByName,
} from './lib/surahs.mjs';
import {
  PROPHET_BY_SLUG,
  extractProphetSlugsFromText,
  resolveProphetSlug,
} from './lib/prophets-map.mjs';
import {
  EXPANDED_LEGISLATIONS_METHODOLOGY,
  polishEditorialText,
} from './lib/editorial-polish.mjs';
import { AHKAM_EXPANSION_PLAN, expandRangeSpec } from './expand-ahkam.mjs';

const ROOT_DIR = process.cwd();
const MANIFEST_PATH = path.join(ROOT_DIR, 'data', 'raw-manifest.json');
const CORPUS_DIR = path.join(ROOT_DIR, 'data', 'corpus');
const PROPHETS_DIR = path.join(CORPUS_DIR, 'prophets');

function cleanText(str) {
  return String(str || '').replace(/\s+/g, ' ').trim();
}

function stripLeadingOrder(text) {
  const match = text.match(/^([٠-٩0-9]+)\.\s*(.+)$/);
  if (!match) return { order: NaN, title: text };
  return {
    order: arabicDigitsToInt(match[1]),
    title: cleanText(match[2]),
  };
}

function parsePassageRange(rangeText) {
  const clean = cleanText(rangeText);
  let match = clean.match(/^من الآية\s+([٠-٩0-9]+)\s+إلى\s+([٠-٩0-9]+)$/);
  if (match) {
    return {
      ayahStart: arabicDigitsToInt(match[1]),
      ayahEnd: arabicDigitsToInt(match[2]),
    };
  }
  match = clean.match(/^الآية\s+([٠-٩0-9]+)$/);
  if (match) {
    const n = arabicDigitsToInt(match[1]);
    return { ayahStart: n, ayahEnd: n };
  }
  throw new Error(`Unrecognized passage range format: "${clean}"`);
}

function parsePassages($, containerEl, idPrefix) {
  const passages = [];
  $(containerEl)
    .find('.qur-passage')
    .each((idx, el) => {
      const surahRaw = cleanText($(el).find('.qur-passage-title').first().text());
      const surah = resolveSurahByName(surahRaw);
      const ayahRangeLabel = cleanText($(el).find('.qur-passage-range').first().text());
      const { ayahStart, ayahEnd } = parsePassageRange(ayahRangeLabel);

      const verses = [];
      $(el)
        .find('.qur-verse')
        .each((_, vEl) => {
          // Preserve exact Uthmani text verbatim except stripping outer structural whitespace
          const textUthmani = $(vEl).find('.qur-text').text().trim();
          const numRaw = cleanText($(vEl).find('.qur-num').text());
          const ayahNumber = arabicDigitsToInt(numRaw);
          if (!textUthmani || Number.isNaN(ayahNumber)) {
            throw new Error(`Invalid verse in ${idPrefix} (${surahRaw} ${ayahRangeLabel})`);
          }
          verses.push({
            surahNumber: surah.number,
            surahName: surah.nameAr,
            ayahNumber,
            verseKey: `${surah.number}:${ayahNumber}`,
            textUthmani,
          });
        });

      passages.push({
        id: `${idPrefix}-p${idx + 1}`,
        surahNumber: surah.number,
        surahName: surah.nameAr,
        ayahRangeLabel,
        ayahStart,
        ayahEnd,
        verses,
      });
    });
  return passages;
}

function parseFacts($, sectionEl) {
  const rows = [];
  $(sectionEl)
    .find('.file-facts > div')
    .each((_, div) => {
      const label = cleanText($(div).find('dt').text());
      const value = cleanText($(div).find('dd').text());
      if (label || value) rows.push({ label, value });
    });
  return rows;
}

function parseMasterIndex(manifestEntry, html) {
  const $ = cheerio.load(html);
  const title = cleanText($('h1.file-title').text());
  const subtitle = cleanText($('.file-header .file-fact').text());
  const intro = cleanText($('.file-header .file-intro').text());

  let methodology = { heading: '', facts: [] };
  let honorificNote = { heading: '', title: '', text: '' };
  let caveats = { heading: '', title: '', text: '' };
  const prophets = [];

  $('section.file-group').each((_, sec) => {
    const heading = cleanText($(sec).find('h2.file-group-heading').first().text());
    if (heading === 'المصدر والمنهج') {
      methodology = { heading, facts: parseFacts($, sec) };
    } else if (heading === 'لقب الأسماء') {
      const callout = $(sec).find('.file-callout');
      honorificNote = {
        heading,
        title: cleanText(callout.find('.file-strong').text()),
        text: cleanText(callout.find('span').not('.file-strong').text()),
      };
    } else if (heading === 'تنبيهات') {
      const callout = $(sec).find('.file-callout');
      caveats = {
        heading,
        title: cleanText(callout.find('.file-strong').text()),
        text: cleanText(callout.find('span').not('.file-strong').text()),
      };
    } else if (heading === 'الأسماء وعدد ذكرها') {
      $(sec)
        .find('.cn-row')
        .each((idx, row) => {
          const indexOrder = arabicDigitsToInt($(row).find('.cn-num').text()) || idx + 1;
          const nameEl = $(row).find('.cn-name').first();
          const azmLabel = cleanText(nameEl.find('.cn-azm').text()) || null;
          const countLabel = cleanText(nameEl.find('.cn-count').text());

          const clonedName = nameEl.clone();
          clonedName.find('.cn-azm, .cn-count').remove();
          const displayTitle = cleanText(clonedName.text());

          const slug = resolveProphetSlug(displayTitle);
          const meta = PROPHET_BY_SLUG.get(slug);

          const countMatch = countLabel.match(/([٠-٩0-9]+)\s+مرة\s+في\s+([٠-٩0-9]+)\s+سورة/);
          const mentionCount = countMatch ? arabicDigitsToInt(countMatch[1]) : 0;
          const surahCount = countMatch ? arabicDigitsToInt(countMatch[2]) : 0;

          let explicitDescription = '';
          let surahNames = [];
          $(row)
            .find('.cn-sub')
            .each((__, subEl) => {
              const txt = cleanText($(subEl).text());
              if (txt.startsWith('الوصف الصريح في آية الاسم:')) {
                explicitDescription = cleanText(txt.replace('الوصف الصريح في آية الاسم:', ''));
              } else if (txt.startsWith('السور:')) {
                const rawList = txt.replace('السور:', '').trim();
                surahNames = rawList
                  .split(/[،,]/)
                  .map((s) => cleanText(s))
                  .filter(Boolean);
              }
            });

          const surahNumbers = surahNames.map((name) => resolveSurahByName(name).number);

          prophets.push({
            slug,
            indexOrder,
            chronologicalOrder: meta.chronologicalOrder,
            nameAr: meta.nameAr,
            displayTitle,
            isUluAlAzm: meta.isUluAlAzm || Boolean(azmLabel),
            azmLabel,
            countLabel,
            mentionCount,
            surahCount,
            explicitDescription,
            surahNames,
            surahNumbers,
          });
        });
    }
  });

  return {
    title,
    subtitle,
    intro,
    sourceId: manifestEntry.id,
    sourceUrl: manifestEntry.url,
    methodology,
    honorificNote,
    caveats,
    prophets,
  };
}

function parseStoryDocument(manifestEntry, html, trackId = 'chronological') {
  const $ = cheerio.load(html);
  const title = cleanText($('h1.file-title').text());
  const subtitle = cleanText($('.file-header .file-fact').text());
  const intro = cleanText($('.file-header .file-intro').text());
  const closingNote = cleanText($('.file-closing').text());

  const slug = resolveProphetSlug(title);
  const meta = PROPHET_BY_SLUG.get(slug);

  let declaredStats = {
    rows: [],
    stagesCount: 0,
    versesCount: 0,
    passagesCount: 0,
  };
  let methodologyHeading = '';
  let methodologyText = '';
  const timeline = [];
  const stages = [];

  $('section.file-group').each((_, sec) => {
    const heading = cleanText($(sec).find('h2.file-group-heading').first().text());
    if (heading === 'ما في الملف') {
      const rows = parseFacts($, sec);
      let stagesCount = 0;
      let versesCount = 0;
      let passagesCount = 0;

      for (const r of rows) {
        if (r.label === 'المراحل') {
          stagesCount = arabicDigitsToInt(r.value);
        } else if (r.label === 'الآيات') {
          const m = r.value.match(/([٠-٩0-9]+)\s+آية(?:\s+في\s+([٠-٩0-9]+)\s+موضعاً?)?/);
          if (m) {
            versesCount = arabicDigitsToInt(m[1]);
            passagesCount = m[2] ? arabicDigitsToInt(m[2]) : 0;
          }
        }
      }

      if (!stagesCount || !versesCount) {
        const subMatch = subtitle.match(/([٠-٩0-9]+)\s+مرحلة،\s*([٠-٩0-9]+)\s+آية/);
        if (subMatch) {
          stagesCount = stagesCount || arabicDigitsToInt(subMatch[1]);
          versesCount = versesCount || arabicDigitsToInt(subMatch[2]);
        }
      }

      declaredStats = { rows, stagesCount, versesCount, passagesCount };
      const callout = $(sec).find('.file-callout');
      methodologyHeading = cleanText(callout.find('.file-strong').text());
      methodologyText = cleanText(callout.find('span').not('.file-strong').text());
    } else if (heading === 'خط القصة') {
      $(sec)
        .find('.qur-arc-item')
        .each((idx, item) => {
          const order = arabicDigitsToInt($(item).find('.qur-arc-num').text()) || idx + 1;
          const itemTitle = cleanText($(item).find('.qur-arc-title').text());
          const verseCountLabel = cleanText($(item).find('.qur-arc-count').text());
          timeline.push({
            order,
            title: itemTitle,
            verseCountLabel,
            verseCount: arabicDigitsToInt(verseCountLabel),
          });
        });
    } else {
      const { order: parsedOrder, title: stageTitle } = stripLeadingOrder(heading);
      const order = Number.isNaN(parsedOrder) ? stages.length + 1 : parsedOrder;
      const stageId = `${trackId === 'chronological' ? '' : `${trackId}-`}stage-${order}`;
      const passages = parsePassages($, sec, `${slug}-${stageId}`);
      stages.push({
        id: stageId,
        order,
        rawTitle: heading,
        title: stageTitle,
        versesCount: passages.reduce((sum, p) => sum + p.verses.length, 0),
        passages,
      });
    }
  });

  if (!declaredStats.passagesCount) {
    declaredStats.passagesCount = stages.reduce((sum, s) => sum + s.passages.length, 0);
  }

  return {
    slug,
    trackId,
    prophetNameAr: meta.nameAr,
    title,
    subtitle,
    intro,
    sourceId: manifestEntry.id,
    sourceUrl: manifestEntry.url,
    declaredStats,
    methodologyHeading,
    methodologyText,
    timeline,
    stages,
    closingNote,
  };
}

function parseRelationships(manifestEntry, html) {
  const $ = cheerio.load(html);
  const title = cleanText($('h1.file-title').text());
  const subtitle = cleanText($('.file-header .file-fact').text());
  const intro = cleanText($('.file-header .file-intro').text());
  const closingNote = cleanText($('.file-closing').text());

  let declaredStats = { rows: [], sectionsCount: 0, entriesCount: 0, versesCount: 0 };
  let methodologyHeading = '';
  let methodologyText = '';
  const toc = [];
  const sections = [];
  let globalEntryOrder = 0;

  $('section.file-group').each((_, sec) => {
    const heading = cleanText($(sec).find('h2.file-group-heading').first().text());
    if (heading === 'ما في الملف') {
      const rows = parseFacts($, sec);
      let sectionsCount = 0;
      let entriesCount = 0;
      let versesCount = 0;
      for (const r of rows) {
        if (r.label === 'الأقسام') sectionsCount = arabicDigitsToInt(r.value);
        if (r.label === 'البنود') entriesCount = arabicDigitsToInt(r.value);
        if (r.label === 'الآيات') versesCount = arabicDigitsToInt(r.value);
      }
      declaredStats = { rows, sectionsCount, entriesCount, versesCount };
      const callout = $(sec).find('.file-callout');
      methodologyHeading = cleanText(callout.find('.file-strong').text());
      methodologyText = cleanText(callout.find('span').not('.file-strong').text());
    } else if (heading === 'الفهرس') {
      $(sec)
        .find('.qur-arc-item')
        .each((idx, item) => {
          const order = arabicDigitsToInt($(item).find('.qur-arc-num').text()) || idx + 1;
          const itemTitle = cleanText($(item).find('.qur-arc-title').text());
          const countLabel = cleanText($(item).find('.qur-arc-count').text());
          toc.push({ order, title: itemTitle, countLabel, entryCount: arabicDigitsToInt(countLabel) });
        });
    } else {
      const { order: parsedOrder, title: secTitle } = stripLeadingOrder(heading);
      const sectionOrder = Number.isNaN(parsedOrder) ? sections.length + 1 : parsedOrder;
      const entries = [];

      $(sec)
        .find('.qur-item')
        .each((__, itemEl) => {
          globalEntryOrder += 1;
          const entryTitle = cleanText($(itemEl).find('.qur-item-title').first().text());
          const summary = cleanText($(itemEl).find('.qur-note').first().text());
          const tagEl = $(itemEl).find('.qur-tag').first();
          const isTafsir = tagEl.hasClass('qur-tag-t');
          const basis = isTafsir ? 'tafsir' : 'quran';
          const basisLabel = cleanText(tagEl.text());
          const tafsirCitation = cleanText($(itemEl).find('.qur-src').first().text()) || null;
          const passages = parsePassages($, itemEl, `rel-${globalEntryOrder}`);
          const linkedProphets = extractProphetSlugsFromText(`${entryTitle} ${summary}`);
          if (
            linkedProphets.includes('musa') &&
            !linkedProphets.includes('harun') &&
            normalizeArabic(`${entryTitle} ${summary}`).includes(normalizeArabic('أخوه'))
          ) {
            linkedProphets.push('harun');
          }

          entries.push({
            id: `rel-${globalEntryOrder}`,
            order: globalEntryOrder,
            sectionOrder,
            title: entryTitle,
            summary,
            basis,
            basisLabel,
            tafsirCitation,
            linkedProphets,
            passages,
          });
        });

      sections.push({
        id: `rel-sec-${sectionOrder}`,
        order: sectionOrder,
        rawTitle: heading,
        title: secTitle,
        entries,
      });
    }
  });

  return {
    title,
    subtitle,
    intro,
    sourceId: manifestEntry.id,
    sourceUrl: manifestEntry.url,
    declaredStats,
    methodologyHeading,
    methodologyText,
    toc,
    sections,
    closingNote,
  };
}

function classifyLegislationTopic(entryTitle, summary) {
  const norm = normalizeArabic(`${entryTitle} ${summary}`);
  if (/صلاه|وضوء|طهاره|تيمم|زكاه|صدقه|صيام|حج|عمره|قبله|مسجد|اذان|جمعه|عباده|تقوي|استغفار|تسبيح|توبه/.test(norm)) {
    return 'العبادات والشعائر';
  }
  if (/نكاح|زواج|طلاق|عده|رضاع|ظهار|لعان|ميراث|مواريث|وصيه|اسره|والدين|يتامي/.test(norm)) {
    return 'الأسرة والمواريث';
  }
  if (/بيع|ربا|دين|مداينه|كيل|ميزان|مال|انفاق|مكيال|بني اسرائيل|سبت|بقره|قصاص|قضاء|حكم|عدل|شهاده|صلح|قتل|حدود|سرقه|حرابه|قتال|جهاد|اسرى|غنائم|ايمان|كفاره|نذر/.test(norm)) {
    return 'المعاملات والقضاء والتشريع العام';
  }
  if (/طعام|شراب|حلال|حرام|ذبيحه|صيد|خمر|ميسر|حجاب|عوره|غض البصر|استئذان|اداب|لباس/.test(norm)) {
    return 'الآداب والضوابط الاجتماعية';
  }
  return 'أوامر ونواهٍ خاصة';
}

function parseLegislations(manifestEntry, html) {
  const $ = cheerio.load(html);
  const title = cleanText($('h1.file-title').text());
  const subtitle = cleanText($('.file-header .file-fact').text());
  const intro = cleanText($('.file-header .file-intro').text());
  const closingNote = cleanText($('.file-closing').text());

  let declaredStats = { rows: [], sectionsCount: 0, entriesCount: 0, versesCount: 0 };
  let methodologyHeading = '';
  let methodologyText = '';
  const toc = [];
  const sections = [];
  let globalEntryOrder = 0;

  $('section.file-group').each((_, sec) => {
    const heading = cleanText($(sec).find('h2.file-group-heading').first().text());
    if (heading === 'ما في الملف') {
      const rows = parseFacts($, sec);
      let sectionsCount = 0;
      let entriesCount = 0;
      let versesCount = 0;
      for (const r of rows) {
        if (r.label === 'الأقسام') sectionsCount = arabicDigitsToInt(r.value);
        if (r.label === 'البنود') entriesCount = arabicDigitsToInt(r.value);
        if (r.label === 'الآيات') versesCount = arabicDigitsToInt(r.value);
      }
      declaredStats = { rows, sectionsCount, entriesCount, versesCount };
      const callout = $(sec).find('.file-callout');
      methodologyHeading = cleanText(callout.find('.file-strong').text());
      methodologyText = cleanText(callout.find('span').not('.file-strong').text());
    } else if (heading === 'الفهرس') {
      $(sec)
        .find('.qur-arc-item')
        .each((idx, item) => {
          const order = arabicDigitsToInt($(item).find('.qur-arc-num').text()) || idx + 1;
          const itemTitle = cleanText($(item).find('.qur-arc-title').text());
          const countLabel = cleanText($(item).find('.qur-arc-count').text());
          toc.push({ order, title: itemTitle, countLabel, entryCount: arabicDigitsToInt(countLabel) });
        });
    } else {
      const { order: parsedOrder, title: secTitle } = stripLeadingOrder(heading);
      const sectionOrder = Number.isNaN(parsedOrder) ? sections.length + 1 : parsedOrder;
      const isNoRulingsSection = normalizeArabic(secTitle).includes(normalizeArabic('لم أجد لهم أحكاماً'));
      const sectionProphets = isNoRulingsSection ? [] : extractProphetSlugsFromText(secTitle);
      const entries = [];

      $(sec)
        .find('.qur-item')
        .each((__, itemEl) => {
          globalEntryOrder += 1;
          const entryTitle = cleanText($(itemEl).find('.qur-item-title').first().text());
          const summary = cleanText($(itemEl).find('.qur-note').first().text());
          const basisLabel = cleanText($(itemEl).find('.qur-tag').first().text());
          const passages = parsePassages($, itemEl, `leg-${globalEntryOrder}`);

          let linkedProphets = isNoRulingsSection
            ? extractProphetSlugsFromText(entryTitle)
            : [...sectionProphets];
          if (linkedProphets.length === 0) {
            linkedProphets = extractProphetSlugsFromText(`${entryTitle} ${summary}`);
          }

          entries.push({
            id: `leg-${globalEntryOrder}`,
            order: globalEntryOrder,
            sectionOrder,
            title: entryTitle,
            summary,
            basisLabel,
            topicCategory: isNoRulingsSection
              ? 'تنويه بحصر الآيات'
              : classifyLegislationTopic(entryTitle, summary),
            linkedProphets,
            passages,
          });
        });

      sections.push({
        id: `leg-sec-${sectionOrder}`,
        order: sectionOrder,
        rawTitle: heading,
        title: secTitle,
        isNoRulingsSection,
        sectionProphets,
        entries,
      });
    }
  });

  return {
    title,
    subtitle,
    intro,
    sourceId: manifestEntry.id,
    sourceUrl: manifestEntry.url,
    declaredStats,
    methodologyHeading,
    methodologyText,
    toc,
    sections,
    closingNote,
  };
}

function polishStoryFields(doc) {
  doc.title = polishEditorialText(doc.title);
  doc.subtitle = polishEditorialText(doc.subtitle);
  doc.intro = polishEditorialText(doc.intro);
  doc.methodologyHeading = polishEditorialText(doc.methodologyHeading);
  doc.methodologyText = polishEditorialText(doc.methodologyText);
  doc.closingNote = polishEditorialText(doc.closingNote);
  for (const r of doc.declaredStats?.rows || []) {
    r.label = polishEditorialText(r.label);
    r.value = polishEditorialText(r.value);
  }
  for (const t of doc.timeline || []) {
    t.title = polishEditorialText(t.title);
    t.verseCountLabel = polishEditorialText(t.verseCountLabel);
  }
  for (const s of doc.stages || []) {
    s.rawTitle = polishEditorialText(s.rawTitle);
    s.title = polishEditorialText(s.title);
    for (const ps of s.passages || []) {
      ps.ayahRangeLabel = polishEditorialText(ps.ayahRangeLabel);
    }
  }
  return doc;
}

function polishMasterIndexFields(idx) {
  idx.title = polishEditorialText(idx.title);
  idx.subtitle = polishEditorialText(idx.subtitle);
  idx.intro = polishEditorialText(idx.intro);
  if (idx.methodology) {
    idx.methodology.heading = polishEditorialText(idx.methodology.heading);
    for (const f of idx.methodology.facts) {
      f.label = polishEditorialText(f.label);
      f.value = polishEditorialText(f.value);
    }
  }
  if (idx.honorificNote) {
    idx.honorificNote.title = 'توقير أسماء الأنبياء والرسل';
    idx.honorificNote.text = polishEditorialText(idx.honorificNote.text);
  }
  if (idx.caveats) {
    idx.caveats.text = polishEditorialText(idx.caveats.text);
  }
  for (const p of idx.prophets) {
    p.countLabel = polishEditorialText(p.countLabel);
    p.displayTitle = polishEditorialText(p.displayTitle);
    p.explicitDescription = polishEditorialText(p.explicitDescription);
  }
  return idx;
}

function polishRelationshipsFields(rel) {
  rel.title = polishEditorialText(rel.title);
  rel.subtitle = polishEditorialText(rel.subtitle);
  rel.intro = polishEditorialText(rel.intro);
  rel.methodologyHeading = polishEditorialText(rel.methodologyHeading);
  rel.methodologyText = polishEditorialText(rel.methodologyText);
  rel.closingNote = polishEditorialText(rel.closingNote);
  for (const r of rel.declaredStats?.rows || []) {
    r.label = polishEditorialText(r.label);
    r.value = polishEditorialText(r.value);
  }
  for (const t of rel.toc || []) {
    t.title = polishEditorialText(t.title);
    t.countLabel = polishEditorialText(t.countLabel);
  }
  for (const sec of rel.sections) {
    sec.rawTitle = polishEditorialText(sec.rawTitle);
    sec.title = polishEditorialText(sec.title);
    for (const e of sec.entries) {
      e.title = polishEditorialText(e.title);
      e.summary = polishEditorialText(e.summary);
      e.basisLabel = polishEditorialText(e.basisLabel);
      if (e.tafsirCitation) e.tafsirCitation = polishEditorialText(e.tafsirCitation);
      for (const ps of e.passages || []) {
        ps.ayahRangeLabel = polishEditorialText(ps.ayahRangeLabel);
      }
    }
  }
  return rel;
}

function mergeAhkamExpansionAndPolish(leg, ahkamCache) {
  const sec16 = leg.sections.find((s) => s.order === 16);
  if (sec16 && Object.keys(ahkamCache).length > 0) {
    let nextOrder = Math.max(...leg.sections.flatMap((s) => s.entries.map((e) => e.order))) + 1;

    for (const planItem of AHKAM_EXPANSION_PLAN) {
      if (planItem.newEntry) {
        const passages = [];
        let pIdx = 1;
        for (const rSpec of planItem.ranges) {
          const { surahNumber, ayahStart, ayahEnd, keys } = expandRangeSpec(rSpec);
          const surah = SURAH_BY_NUMBER.get(surahNumber);
          const verses = keys.map((k, kIdx) => ({
            surahNumber,
            surahName: surah.nameAr,
            ayahNumber: ayahStart + kIdx,
            verseKey: k,
            textUthmani: ahkamCache[k],
          }));
          passages.push({
            id: `leg-${nextOrder}-p${pIdx++}`,
            surahNumber,
            surahName: surah.nameAr,
            ayahRangeLabel:
              ayahStart === ayahEnd
                ? `الآية ${ayahStart}`
                : `من الآية ${ayahStart} إلى ${ayahEnd}`,
            ayahStart,
            ayahEnd,
            verses,
          });
        }
        sec16.entries.push({
          id: `leg-${nextOrder}`,
          order: nextOrder,
          sectionOrder: 16,
          title: planItem.title,
          summary: planItem.summary,
          basisLabel: 'الحكم مذكور في الآيات',
          topicCategory: planItem.topicCategory,
          linkedProphets: ['muhammad'],
          passages,
        });
        nextOrder += 1;
      } else {
        const target = sec16.entries.find((e) => e.title.includes(planItem.matchTitle));
        if (!target) continue;
        if (planItem.newTitle) target.title = planItem.newTitle;
        const existingVerseKeys = new Set(
          target.passages.flatMap((ps) => ps.verses.map((v) => v.verseKey))
        );
        let pIdx = target.passages.length + 1;
        for (const rSpec of planItem.ranges) {
          const { surahNumber, ayahStart, ayahEnd, keys } = expandRangeSpec(rSpec);
          const unaddedKeys = keys.filter((k) => !existingVerseKeys.has(k));
          if (unaddedKeys.length === 0) continue;
          const surah = SURAH_BY_NUMBER.get(surahNumber);
          const verses = unaddedKeys.map((k) => {
            existingVerseKeys.add(k);
            const aNum = Number(k.split(':')[1]);
            return {
              surahNumber,
              surahName: surah.nameAr,
              ayahNumber: aNum,
              verseKey: k,
              textUthmani: ahkamCache[k],
            };
          });
          const minAyah = verses[0].ayahNumber;
          const maxAyah = verses[verses.length - 1].ayahNumber;
          target.passages.push({
            id: `${target.id}-p${pIdx++}`,
            surahNumber,
            surahName: surah.nameAr,
            ayahRangeLabel:
              minAyah === maxAyah
                ? `الآية ${minAyah}`
                : `من الآية ${minAyah} إلى ${maxAyah}`,
            ayahStart: minAyah,
            ayahEnd: maxAyah,
            verses,
          });
        }
      }
    }
  }

  // Recompute counts & polish prose
  let totalEntries = 0;
  let totalVerses = 0;
  for (const t of leg.toc || []) {
    t.title = polishEditorialText(t.title);
    t.countLabel = polishEditorialText(t.countLabel);
  }
  for (const sec of leg.sections) {
    sec.rawTitle = polishEditorialText(sec.rawTitle);
    sec.title = polishEditorialText(sec.title);
    for (const e of sec.entries) {
      totalEntries += 1;
      e.title = polishEditorialText(e.title);
      e.summary = polishEditorialText(e.summary);
      e.basisLabel = polishEditorialText(e.basisLabel);
      for (const ps of e.passages || []) {
        ps.ayahRangeLabel = polishEditorialText(ps.ayahRangeLabel);
      }
      totalVerses += e.passages.reduce((s, p) => s + p.verses.length, 0);
    }
  }

  leg.title = polishEditorialText(leg.title);
  leg.subtitle = `${totalEntries} بنداً، ${totalVerses} آية`;
  leg.intro = polishEditorialText(leg.intro);
  leg.methodologyHeading = polishEditorialText(leg.methodologyHeading);
  leg.methodologyText = EXPANDED_LEGISLATIONS_METHODOLOGY;
  leg.closingNote =
    'جُمع نص الآيات من واجهة Quran.com بالرسم العثماني دون تغيير، وشمل قسم شريعة نبي الله محمد صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ عشرين باباً جامعاً لآيات الأحكام في القرآن الكريم.';
  leg.declaredStats = {
    rows: [
      { label: 'الأقسام', value: `${leg.sections.length} قسماً` },
      { label: 'البنود', value: `${totalEntries} بنداً` },
      { label: 'الآيات', value: `${totalVerses} آية` },
      { label: 'المصدر', value: 'Quran.com (واجهة api.quran.com بالرسم العثماني)' },
    ],
    sectionsCount: leg.sections.length,
    entriesCount: totalEntries,
    versesCount: totalVerses,
  };

  return leg;
}

async function main() {
  await fs.mkdir(PROPHETS_DIR, { recursive: true });
  const manifest = JSON.parse(await fs.readFile(MANIFEST_PATH, 'utf8'));
  const cachePath = path.join(ROOT_DIR, 'data', 'ahkam-expansion-cache.json');
  const ahkamCache = fsSync.existsSync(cachePath)
    ? JSON.parse(await fs.readFile(cachePath, 'utf8'))
    : {};

  let masterIndex = null;
  let relationships = null;
  let legislations = null;
  const primaryStories = new Map();
  let muhammadExplicitTrack = null;

  for (const entry of manifest) {
    const html = await fs.readFile(path.join(ROOT_DIR, entry.file), 'utf8');
    if (entry.role === 'master_index') {
      masterIndex = polishMasterIndexFields(parseMasterIndex(entry, html));
    } else if (entry.role === 'relationships') {
      relationships = polishRelationshipsFields(parseRelationships(entry, html));
    } else if (entry.role === 'legislations') {
      legislations = mergeAhkamExpansionAndPolish(parseLegislations(entry, html), ahkamCache);
    } else if (entry.role === 'prophet_story') {
      if (entry.id === 'z67hpip0pkan') {
        muhammadExplicitTrack = polishStoryFields(parseStoryDocument(entry, html, 'explicit-mentions'));
      } else {
        const trackId = entry.id === '568i5oqo56ba' ? 'mission-events' : 'chronological';
        const parsed = polishStoryFields(parseStoryDocument(entry, html, trackId));
        if (primaryStories.has(parsed.slug)) {
          throw new Error(`Duplicate primary story for slug: ${parsed.slug}`);
        }
        primaryStories.set(parsed.slug, parsed);
      }
    }
  }

  if (!masterIndex || !relationships || !legislations) {
    throw new Error('Missing masterIndex, relationships, or legislations.');
  }
  if (!muhammadExplicitTrack || !primaryStories.has('muhammad')) {
    throw new Error('Missing Muhammad primary or companion track.');
  }

  // Attach Muhammad's explicit-mentions track as companionTracks[0]
  const muhammadDoc = primaryStories.get('muhammad');
  muhammadDoc.companionTracks = [muhammadExplicitTrack];

  // Ensure every other prophet has companionTracks: [] and write all 25 files
  for (const p of masterIndex.prophets) {
    const story = primaryStories.get(p.slug);
    if (!story) {
      throw new Error(`Missing story file for index prophet: ${p.slug}`);
    }
    if (!story.companionTracks) {
      story.companionTracks = [];
    }
    p.storyStats = {
      stagesCount: story.declaredStats.stagesCount,
      versesCount: story.declaredStats.versesCount,
      passagesCount: story.declaredStats.passagesCount,
      companionTracksCount: story.companionTracks.length,
    };
    await fs.writeFile(
      path.join(PROPHETS_DIR, `${p.slug}.json`),
      JSON.stringify(story, null, 2),
      'utf8'
    );
  }

  await fs.writeFile(path.join(CORPUS_DIR, 'index.json'), JSON.stringify(masterIndex, null, 2), 'utf8');
  await fs.writeFile(path.join(CORPUS_DIR, 'relationships.json'), JSON.stringify(relationships, null, 2), 'utf8');
  await fs.writeFile(path.join(CORPUS_DIR, 'legislations.json'), JSON.stringify(legislations, null, 2), 'utf8');

  console.log(`Parsed master index (${masterIndex.prophets.length} prophets)`);
  console.log(`Parsed ${primaryStories.size} prophet story files (+1 companion track for muhammad)`);
  console.log(`Parsed relationships (${relationships.sections.length} sections)`);
  console.log(`Parsed legislations (${legislations.sections.length} sections)`);
}

main().catch((err) => {
  console.error('PARSE FAILED:', err);
  process.exit(1);
});
