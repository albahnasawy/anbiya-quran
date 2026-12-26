export type Locale = "ar" | "en" | "ur" | "id" | "tr" | "fr";
export type TextDirection = "rtl" | "ltr";
export type ThemeMode = "paper" | "sepia" | "night";

export interface QcfV2Segment {
  page: number;
  code: string;
}

export interface QuranVerse {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  verseKey: string;
  textUthmani: string;
  textQpcHafs?: string;
  qcfV2Segments?: QcfV2Segment[];
  qcfV2End?: QcfV2Segment;
}

export interface QuranPassage {
  id: string;
  surahNumber: number;
  surahName: string;
  ayahRangeLabel: string;
  ayahStart: number;
  ayahEnd: number;
  verses: QuranVerse[];
}

export interface StoryStage {
  id: string;
  order: number;
  rawTitle: string;
  title: string;
  versesCount: number;
  passages: QuranPassage[];
}

export interface TimelineItem {
  order: number;
  title: string;
  verseCountLabel: string;
  verseCount: number;
}

export interface FactRow {
  label: string;
  value: string;
}

export interface StoryDeclaredStats {
  rows: FactRow[];
  stagesCount: number;
  versesCount: number;
  passagesCount: number;
}

export interface ProphetStoryData {
  slug: string;
  trackId: string;
  prophetNameAr: string;
  title: string;
  subtitle: string;
  intro: string;
  sourceId: string;
  sourceUrl: string;
  declaredStats: StoryDeclaredStats;
  methodologyHeading: string;
  methodologyText: string;
  timeline: TimelineItem[];
  stages: StoryStage[];
  closingNote: string;
  companionTracks?: ProphetStoryData[];
}

export interface ProphetIndexRow {
  slug: string;
  indexOrder: number;
  chronologicalOrder: number;
  nameAr: string;
  displayTitle: string;
  isUluAlAzm: boolean;
  azmLabel: string | null;
  countLabel: string;
  mentionCount: number;
  surahCount: number;
  explicitDescription: string;
  surahNames: string[];
  surahNumbers: number[];
  storyStats: {
    stagesCount: number;
    versesCount: number;
    passagesCount: number;
    companionTracksCount: number;
  };
}

export interface MasterIndexData {
  title: string;
  subtitle: string;
  intro: string;
  sourceId: string;
  sourceUrl: string;
  methodology: {
    heading: string;
    facts: FactRow[];
  };
  honorificNote: {
    heading: string;
    title: string;
    text: string;
  };
  caveats: {
    heading: string;
    title: string;
    text: string;
  };
  prophets: ProphetIndexRow[];
}

export interface RelationshipEntry {
  id: string;
  order: number;
  sectionOrder: number;
  title: string;
  summary: string;
  basis: "quran" | "tafsir";
  basisLabel: string;
  tafsirCitation: string | null;
  linkedProphets: string[];
  passages: QuranPassage[];
}

export interface RelationshipSection {
  id: string;
  order: number;
  rawTitle: string;
  title: string;
  entries: RelationshipEntry[];
}

export interface RelationshipsData {
  title: string;
  subtitle: string;
  intro: string;
  sourceId: string;
  sourceUrl: string;
  declaredStats: {
    rows: FactRow[];
    sectionsCount: number;
    entriesCount: number;
    versesCount: number;
  };
  methodologyHeading: string;
  methodologyText: string;
  toc: Array<{ order: number; title: string; countLabel: string; entryCount: number }>;
  sections: RelationshipSection[];
  closingNote: string;
}

export interface LegislationEntry {
  id: string;
  order: number;
  sectionOrder: number;
  title: string;
  summary: string;
  basisLabel: string;
  topicCategory: string;
  linkedProphets: string[];
  passages: QuranPassage[];
}

export interface LegislationSection {
  id: string;
  order: number;
  rawTitle: string;
  title: string;
  isNoRulingsSection: boolean;
  sectionProphets: string[];
  entries: LegislationEntry[];
}

export interface LegislationsData {
  title: string;
  subtitle: string;
  intro: string;
  sourceId: string;
  sourceUrl: string;
  declaredStats: {
    rows: FactRow[];
    sectionsCount: number;
    entriesCount: number;
    versesCount: number;
  };
  methodologyHeading: string;
  methodologyText: string;
  toc: Array<{ order: number; title: string; countLabel: string; entryCount: number }>;
  sections: LegislationSection[];
  closingNote: string;
}

export interface SurahIndexItem {
  surahNumber: number;
  nameAr: string;
  nameEn: string;
  ayahCount: number;
  revelationType: "makki" | "madani";
  indexProphets: Array<{
    slug: string;
    nameAr: string;
    mentionCount: number;
    isUluAlAzm: boolean;
  }>;
  storyAppearances: Array<{
    slug: string;
    prophetNameAr: string;
    trackId: string;
    stageOrder: number;
    stageId: string;
    stageTitle: string;
    passageId: string;
    ayahRangeLabel: string;
    ayahStart: number;
    ayahEnd: number;
    versesCount: number;
  }>;
  relationshipEntries: Array<{
    id: string;
    title: string;
    basis: "quran" | "tafsir";
    linkedProphets: string[];
    ayahRangeLabel: string;
  }>;
  legislationEntries: Array<{
    id: string;
    title: string;
    topicCategory: string;
    linkedProphets: string[];
    ayahRangeLabel: string;
  }>;
  distinctProphetSlugs: string[];
}

export interface SearchRecord {
  id: string;
  type: "prophet" | "stage" | "passage" | "relationship" | "legislation";
  title: string;
  subtitle: string;
  href: string;
  prophetSlug?: string;
  surahNumber?: number;
  ayahRangeLabel?: string;
  textPreview: string;
  searchText: string;
}

export interface AnalyticsData {
  summary: {
    totalSourceFiles: number;
    totalProphets: number;
    uluAlAzmCount: number;
    totalStoryStages: number;
    totalStoryVerses: number;
    totalStoryPassages: number;
    totalRelationshipSections: number;
    totalRelationshipEntries: number;
    totalRelationshipVerses: number;
    totalLegislationSections: number;
    totalLegislationEntries: number;
    totalLegislationVerses: number;
    surahsWithIndexMentions: number;
    surahsWithStoryAppearances: number;
  };
  prophetsStats: Array<{
    slug: string;
    nameAr: string;
    displayTitle: string;
    indexOrder: number;
    chronologicalOrder: number;
    isUluAlAzm: boolean;
    mentionCount: number;
    indexSurahCount: number;
    storyStagesCount: number;
    storyVersesCount: number;
    storyPassagesCount: number;
    companionTracksCount: number;
    relationshipsCount: number;
    legislationsCount: number;
    surahNumbers: number[];
  }>;
  topSurahsByProphets: Array<{
    surahNumber: number;
    nameAr: string;
    revelationType: "makki" | "madani";
    prophetsCount: number;
    prophetSlugs: string[];
  }>;
  revelationBreakdown: {
    makkiSurahsWithProphets: number;
    madaniSurahsWithProphets: number;
  };
  relationshipGraph: {
    nodes: Array<{
      id: string;
      nameAr: string;
      chronologicalOrder: number;
      isUluAlAzm: boolean;
      mentionCount: number;
      storyVersesCount: number;
    }>;
    edges: Array<{
      id: string;
      source: string;
      target: string;
      entryId: string;
      sectionOrder: number;
      title: string;
      basis: "quran" | "tafsir";
      basisLabel: string;
    }>;
  };
}

export interface QuranTopicSection {
  id: string;
  order: number;
  title: string;
  versesCount: number;
  surahsCount: number;
  passages: QuranPassage[];
}

export interface QuranTopicVolume {
  id: "creed" | "ethics" | "rulings" | "stories";
  order: number;
  title: string;
  description: string;
  versesCount: number;
  surahsCount: number;
  sectionsCount: number;
  sections: QuranTopicSection[];
}

export interface QuranTopicsData {
  title: string;
  subtitle: string;
  totalVerses: number;
  totalVolumes: number;
  volumes: QuranTopicVolume[];
}

export type AzkarReelCategory =
  | "prophets-duas"
  | "counter"
  | "patience"
  | "morning"
  | "evening"
  | "sleep"
  | "tasbih";

export interface AzkarReelItem {
  id: string;
  category: AzkarReelCategory;
  titleAr: string;
  titleEn: string;
  textAr: string;
  sourceAr: string;
  sourceEn: string;
  captionAr: string;
  captionEn: string;
  hashtags: string[];
  prophetSlug?: string;
  durationSec: number;
  theme:
    | "emerald"
    | "paper"
    | "night"
    | "blue-quran"
    | "waqar-charcoal"
    | "fajr-sakina"
    | "obsidian-mushaf";
  mediaKey: string;
  audioUrls: string[];
  multiReciter?: boolean;
  verseKeys?: string[];
  fontSizePx?: number;
  repeatNoteAr?: string;
  repeatNoteEn?: string;
}

export interface AzkarReelsData {
  titleAr: string;
  titleEn: string;
  totalReels: number;
  reels: AzkarReelItem[];
}
