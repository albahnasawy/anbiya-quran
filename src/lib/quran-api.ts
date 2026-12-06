import { isAllowedExternalUrl, sanitizeHtml } from "@/lib/sanitize";
import type { Locale, TextDirection } from "@/types/corpus";

export interface ReciterOption {
  id: number;
  nameAr: string;
  nameEn: string;
  everyAyahFolder: string;
}

export const RECITERS: readonly ReciterOption[] = [
  {
    id: 7,
    nameAr: "مشاري راشد العفاسي",
    nameEn: "Mishary Rashid Alafasy",
    everyAyahFolder: "Alafasy_128kbps",
  },
  {
    id: 6,
    nameAr: "محمود خليل الحصري",
    nameEn: "Mahmoud Khalil Al-Husary",
    everyAyahFolder: "Husary_128kbps",
  },
  {
    id: 1,
    nameAr: "عبد الباسط عبد الصمد (مرتل)",
    nameEn: "Abdul Basit (Murattal)",
    everyAyahFolder: "Abdul_Basit_Murattal_192kbps",
  },
  {
    id: 9,
    nameAr: "محمد صديق المنشاوي (مرتل)",
    nameEn: "Muhammad Siddiq Al-Minshawi",
    everyAyahFolder: "Minshawy_Murattal_128kbps",
  },
] as const;

export type TafsirId = 14 | 16 | 169;

export interface TafsirSourceMeta {
  id: TafsirId;
  lang: "ar" | "en";
  dir: TextDirection;
}

export const TAFSIR_SOURCES: readonly TafsirSourceMeta[] = [
  { id: 14, lang: "ar", dir: "rtl" },
  { id: 16, lang: "ar", dir: "rtl" },
  { id: 169, lang: "en", dir: "ltr" },
] as const;

export interface TranslationEdition {
  id: number;
  name: string;
}

export const TRANSLATION_BY_LOCALE: Record<Exclude<Locale, "ar">, TranslationEdition> = {
  en: { id: 20, name: "Sahih International" },
  ur: { id: 234, name: "Fateh Muhammad Jalandhari" },
  id: { id: 33, name: "Kementerian Agama RI" },
  tr: { id: 77, name: "Diyanet İşleri" },
  fr: { id: 31, name: "Muhammad Hamidullah" },
};

const TAFSIR_CACHE_PREFIX = "anbiya_tafsir_v1:";
const TAFSIR_INDEX_KEY = "anbiya_tafsir_keys_v1";
const MAX_TAFSIR_CACHE = 100;

const TR_CACHE_PREFIX = "anbiya_tr_v1:";
const TR_INDEX_KEY = "anbiya_tr_keys_v1";
const MAX_TR_CACHE = 300;

function readBoundedCache<T>(storageKey: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeBoundedCache(storageKey: string, indexKey: string, maxEntries: number, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    const rawKeys = window.localStorage.getItem(indexKey);
    const keys: string[] = rawKeys ? (JSON.parse(rawKeys) as string[]) : [];
    const filtered = keys.filter((k) => k !== storageKey);
    filtered.push(storageKey);
    while (filtered.length > maxEntries) {
      const oldest = filtered.shift();
      if (oldest) {
        window.localStorage.removeItem(oldest);
      }
    }
    window.localStorage.setItem(storageKey, JSON.stringify(value));
    window.localStorage.setItem(indexKey, JSON.stringify(filtered));
  } catch {
    // Ignore storage quota issues cleanly
  }
}

export function getAyahAudioUrl(reciterId: number, surahNumber: number, ayahNumber: number): string {
  const reciter = RECITERS.find((r) => r.id === reciterId) ?? RECITERS[0];
  const sss = String(surahNumber).padStart(3, "0");
  const aaa = String(ayahNumber).padStart(3, "0");
  const url = `https://everyayah.com/data/${reciter.everyAyahFolder}/${sss}${aaa}.mp3`;
  if (!isAllowedExternalUrl(url)) {
    throw new Error("Disallowed audio host");
  }
  return url;
}

export interface TafsirResult {
  html: string;
  resourceName: string;
  cached: boolean;
}

export async function fetchTafsir(tafsirId: TafsirId, verseKey: string): Promise<TafsirResult> {
  const cacheKey = `${TAFSIR_CACHE_PREFIX}${tafsirId}:${verseKey}`;
  const cached = readBoundedCache<{ html: string; resourceName: string }>(cacheKey);
  if (cached && cached.html) {
    return {
      html: sanitizeHtml(cached.html),
      resourceName: cached.resourceName || "",
      cached: true,
    };
  }

  const endpoint = `https://api.quran.com/api/v4/tafsirs/${tafsirId}/by_ayah/${encodeURIComponent(verseKey)}`;
  if (!isAllowedExternalUrl(endpoint)) {
    throw new Error("Disallowed API endpoint");
  }

  const res = await fetch(endpoint, { headers: { Accept: "application/json" } });
  if (!res.ok) {
    throw new Error(`Tafsir API error ${res.status}`);
  }

  const payload = (await res.json()) as {
    tafsir?: { text?: string; resource_name?: string };
  };

  const cleanHtml = sanitizeHtml(payload.tafsir?.text ?? "");
  const resourceName = payload.tafsir?.resource_name ?? "";
  if (cleanHtml) {
    writeBoundedCache(cacheKey, TAFSIR_INDEX_KEY, MAX_TAFSIR_CACHE, {
      html: cleanHtml,
      resourceName,
    });
  }

  return {
    html: cleanHtml,
    resourceName,
    cached: false,
  };
}

export interface PassageTranslationResult {
  sourceName: string;
  verses: Record<string, string>;
  cachedOnly: boolean;
}

export async function fetchPassageTranslations(
  locale: Locale,
  verseKeys: string[]
): Promise<PassageTranslationResult> {
  if (locale === "ar" || verseKeys.length === 0) {
    return { sourceName: "", verses: {}, cachedOnly: false };
  }

  const edition = TRANSLATION_BY_LOCALE[locale];
  const verses: Record<string, string> = {};
  const missing: string[] = [];

  for (const key of verseKeys) {
    const cached = readBoundedCache<{ text: string }>(`${TR_CACHE_PREFIX}${edition.id}:${key}`);
    if (cached?.text) {
      verses[key] = sanitizeHtml(cached.text);
    } else {
      missing.push(key);
    }
  }

  if (missing.length === 0) {
    return { sourceName: edition.name, verses, cachedOnly: true };
  }

  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { sourceName: edition.name, verses, cachedOnly: true };
  }

  // Bounded concurrency of 4 requests at a time
  const queue = [...missing];
  const workers = Array.from({ length: Math.min(4, queue.length) }, async () => {
    while (queue.length > 0) {
      const key = queue.shift();
      if (!key) break;
      const endpoint = `https://api.quran.com/api/v4/verses/by_key/${encodeURIComponent(key)}?translations=${edition.id}`;
      if (!isAllowedExternalUrl(endpoint)) continue;
      const res = await fetch(endpoint, { headers: { Accept: "application/json" } });
      if (!res.ok) continue;
      const payload = (await res.json()) as {
        verse?: { translations?: Array<{ text?: string }> };
      };
      const rawText = payload.verse?.translations?.[0]?.text ?? "";
      const withoutFootnotes = rawText.replace(/<sup\b[^>]*>.*?<\/sup>/gi, "");
      const clean = sanitizeHtml(withoutFootnotes).trim();
      if (clean) {
        verses[key] = clean;
        writeBoundedCache(`${TR_CACHE_PREFIX}${edition.id}:${key}`, TR_INDEX_KEY, MAX_TR_CACHE, {
          text: clean,
        });
      }
    }
  });

  await Promise.all(workers);

  return {
    sourceName: edition.name,
    verses,
    cachedOnly: false,
  };
}
