import fs from "node:fs";
import path from "node:path";
import type {
  AnalyticsData,
  AzkarReelsData,
  LegislationEntry,
  LegislationsData,
  MasterIndexData,
  ProphetStoryData,
  QuranTopicsData,
  RelationshipEntry,
  RelationshipsData,
  SurahIndexItem,
} from "@/types/corpus";

const ROOT = process.cwd();
const CORPUS_DIR = path.join(ROOT, "data", "corpus");
const DERIVED_DIR = path.join(ROOT, "data", "derived");

const cache = new Map<string, unknown>();

function readJsonCached<T>(absPath: string): T {
  const hit = cache.get(absPath);
  if (hit) return hit as T;
  const parsed = JSON.parse(fs.readFileSync(absPath, "utf8")) as T;
  cache.set(absPath, parsed);
  return parsed;
}

export function getMasterIndex(): MasterIndexData {
  return readJsonCached<MasterIndexData>(path.join(CORPUS_DIR, "index.json"));
}

export function getAllProphetSlugs(): string[] {
  return getMasterIndex().prophets.map((p) => p.slug);
}

export function getProphetStory(slug: string): ProphetStoryData | null {
  const safeSlug = slug.replace(/[^a-z-]/g, "");
  const filePath = path.join(CORPUS_DIR, "prophets", `${safeSlug}.json`);
  if (!fs.existsSync(filePath)) return null;
  return readJsonCached<ProphetStoryData>(filePath);
}

export function getRelationships(): RelationshipsData {
  return readJsonCached<RelationshipsData>(path.join(CORPUS_DIR, "relationships.json"));
}

export function getLegislations(): LegislationsData {
  return readJsonCached<LegislationsData>(path.join(CORPUS_DIR, "legislations.json"));
}

export function getQuranTopics(): QuranTopicsData {
  return readJsonCached<QuranTopicsData>(path.join(CORPUS_DIR, "quran-topics.json"));
}

export function getAzkarReels(): AzkarReelsData {
  return readJsonCached<AzkarReelsData>(path.join(CORPUS_DIR, "azkar-reels.json"));
}

export function getSurahIndex(): SurahIndexItem[] {
  return readJsonCached<SurahIndexItem[]>(path.join(DERIVED_DIR, "surah-index.json"));
}

export function getAnalytics(): AnalyticsData {
  return readJsonCached<AnalyticsData>(path.join(DERIVED_DIR, "analytics.json"));
}

export function getProphetRelationships(slug: string): Array<RelationshipEntry & { sectionTitle: string }> {
  const rel = getRelationships();
  const out: Array<RelationshipEntry & { sectionTitle: string }> = [];
  for (const sec of rel.sections) {
    for (const entry of sec.entries) {
      if (entry.linkedProphets.includes(slug)) {
        out.push({ ...entry, sectionTitle: sec.title });
      }
    }
  }
  return out;
}

export function getProphetLegislations(slug: string): Array<
  LegislationEntry & { sectionTitle: string; isNoRulingsSection: boolean }
> {
  const leg = getLegislations();
  const out: Array<LegislationEntry & { sectionTitle: string; isNoRulingsSection: boolean }> = [];
  for (const sec of leg.sections) {
    for (const entry of sec.entries) {
      if (entry.linkedProphets.includes(slug)) {
        out.push({
          ...entry,
          sectionTitle: sec.title,
          isNoRulingsSection: sec.isNoRulingsSection,
        });
      }
    }
  }
  return out;
}
