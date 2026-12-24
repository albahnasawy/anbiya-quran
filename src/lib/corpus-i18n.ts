import fs from "node:fs";
import path from "node:path";
import type {
  LegislationEntry,
  LegislationsData,
  Locale,
  ProphetStoryData,
  RelationshipEntry,
  RelationshipsData,
} from "@/types/corpus";

export interface CorpusTranslationBundle {
  prophets?: Record<
    string,
    {
      title?: string;
      subtitle?: string;
      intro?: string;
      stages?: Record<string, string>;
      companion?: Record<
        string,
        {
          title?: string;
          subtitle?: string;
          intro?: string;
          stages?: Record<string, string>;
        }
      >;
    }
  >;
  relationships?: {
    title?: string;
    intro?: string;
    sections?: Record<string, string>;
    entries?: Record<
      string,
      {
        title?: string;
        summary?: string;
        basisLabel?: string;
      }
    >;
  };
  legislations?: {
    title?: string;
    intro?: string;
    sections?: Record<string, string>;
    entries?: Record<
      string,
      {
        title?: string;
        summary?: string;
        topicCategory?: string;
        basisLabel?: string;
      }
    >;
  };
}

const I18N_DIR = path.join(process.cwd(), "data", "i18n");
const bundleCache = new Map<string, CorpusTranslationBundle | null>();

export function getCorpusTranslations(locale: Locale): CorpusTranslationBundle | null {
  if (locale === "ar") return null;
  if (bundleCache.has(locale)) return bundleCache.get(locale) ?? null;
  const filePath = path.join(I18N_DIR, `${locale}.json`);
  if (!fs.existsSync(filePath)) {
    bundleCache.set(locale, null);
    return null;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8")) as CorpusTranslationBundle;
    bundleCache.set(locale, parsed);
    return parsed;
  } catch {
    bundleCache.set(locale, null);
    return null;
  }
}

export function localizeProphetStory(
  story: ProphetStoryData,
  locale: Locale
): ProphetStoryData {
  const bundle = getCorpusTranslations(locale);
  const tr = bundle?.prophets?.[story.slug];
  if (!tr) return story;

  return {
    ...story,
    title: tr.title ?? story.title,
    subtitle: tr.subtitle ?? story.subtitle,
    intro: tr.intro ?? story.intro,
    stages: story.stages.map((s) => ({
      ...s,
      title: tr.stages?.[s.id] ?? s.title,
    })),
    companionTracks: story.companionTracks?.map((track) => {
      const ct = tr.companion?.[track.trackId];
      if (!ct) return track;
      return {
        ...track,
        title: ct.title ?? track.title,
        subtitle: ct.subtitle ?? track.subtitle,
        intro: ct.intro ?? track.intro,
        stages: track.stages.map((s) => ({
          ...s,
          title: ct.stages?.[s.id] ?? s.title,
        })),
      };
    }),
  };
}

export function localizeRelationshipsData(
  data: RelationshipsData,
  locale: Locale
): RelationshipsData {
  const bundle = getCorpusTranslations(locale);
  const tr = bundle?.relationships;
  if (!tr) return data;

  return {
    ...data,
    title: tr.title ?? data.title,
    intro: tr.intro ?? data.intro,
    sections: data.sections.map((sec) => ({
      ...sec,
      title: tr.sections?.[sec.id] ?? sec.title,
      entries: sec.entries.map((e) => {
        const te = tr.entries?.[e.id];
        if (!te) return e;
        return {
          ...e,
          title: te.title ?? e.title,
          summary: te.summary ?? e.summary,
          basisLabel: te.basisLabel ?? e.basisLabel,
        };
      }),
    })),
  };
}

export function localizeProphetRelationshipEntries(
  entries: Array<RelationshipEntry & { sectionTitle: string }>,
  locale: Locale
): Array<RelationshipEntry & { sectionTitle: string }> {
  const bundle = getCorpusTranslations(locale);
  const tr = bundle?.relationships;
  if (!tr) return entries;

  return entries.map((e) => {
    const te = tr.entries?.[e.id];
    if (!te) return e;
    return {
      ...e,
      title: te.title ?? e.title,
      summary: te.summary ?? e.summary,
      basisLabel: te.basisLabel ?? e.basisLabel,
    };
  });
}

export function localizeLegislationsData(
  data: LegislationsData,
  locale: Locale
): LegislationsData {
  const bundle = getCorpusTranslations(locale);
  const tr = bundle?.legislations;
  if (!tr) return data;

  return {
    ...data,
    title: tr.title ?? data.title,
    intro: tr.intro ?? data.intro,
    methodologyText: tr.intro ?? data.methodologyText,
    sections: data.sections.map((sec) => ({
      ...sec,
      title: tr.sections?.[sec.id] ?? sec.title,
      entries: sec.entries.map((e) => {
        const te = tr.entries?.[e.id];
        if (!te) return e;
        return {
          ...e,
          title: te.title ?? e.title,
          summary: te.summary ?? e.summary,
          topicCategory: te.topicCategory ?? e.topicCategory,
          basisLabel: te.basisLabel ?? e.basisLabel,
        };
      }),
    })),
  };
}

export function localizeProphetLegislationEntries(
  entries: Array<LegislationEntry & { sectionTitle: string; isNoRulingsSection: boolean }>,
  locale: Locale
): Array<LegislationEntry & { sectionTitle: string; isNoRulingsSection: boolean }> {
  const bundle = getCorpusTranslations(locale);
  const tr = bundle?.legislations;
  if (!tr) return entries;

  return entries.map((e) => {
    const te = tr.entries?.[e.id];
    if (!te) return e;
    return {
      ...e,
      title: te.title ?? e.title,
      summary: te.summary ?? e.summary,
      topicCategory: te.topicCategory ?? e.topicCategory,
      basisLabel: te.basisLabel ?? e.basisLabel,
    };
  });
}
