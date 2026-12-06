import type { Locale } from "@/types/corpus";

export const PWA_CACHE_NAME = "anbiya-quran-v6";

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
  prompt(): Promise<void>;
}

declare global {
  interface Window {
    __anbiyaDeferredPrompt?: BeforeInstallPromptEvent | null;
  }
}

export function getDeferredInstallPrompt(): BeforeInstallPromptEvent | null {
  if (typeof window === "undefined") return null;
  return window.__anbiyaDeferredPrompt ?? null;
}

export function setDeferredInstallPrompt(evt: BeforeInstallPromptEvent | null): void {
  if (typeof window === "undefined") return;
  window.__anbiyaDeferredPrompt = evt;
}

export const ALL_PROPHET_SLUGS: readonly string[] = [
  "adam",
  "idris",
  "nuh",
  "hud",
  "salih",
  "ibrahim",
  "lut",
  "ismail",
  "ishaq",
  "yaqub",
  "yusuf",
  "ayyub",
  "shuayb",
  "musa",
  "harun",
  "dhul-kifl",
  "dawud",
  "sulayman",
  "ilyas",
  "al-yasa",
  "yunus",
  "zakariya",
  "yahya",
  "isa",
  "muhammad",
] as const;

export function buildOfflineRouteList(locale: Locale): string[] {
  const staticPages = [
    "/",
    `/${locale}`,
    `/${locale}/relationships`,
    `/${locale}/legislations`,
    `/${locale}/explorer`,
    `/${locale}/compare`,
    `/${locale}/library`,
    `/${locale}/about`,
    `/${locale}/privacy`,
    `/${locale}/terms`,
  ];
  const prophetPages = ALL_PROPHET_SLUGS.map((slug) => `/${locale}/prophets/${slug}`);
  const assets = ["/data/search-index.json", "/manifest.webmanifest"];
  return [...staticPages, ...prophetPages, ...assets];
}

const OFFLINE_FLAG_PREFIX = "anbiya_offline_ready_v1:";

export function isOfflineDownloaded(locale: Locale): boolean {
  if (typeof window === "undefined") return false;
  try {
    return Boolean(window.localStorage.getItem(`${OFFLINE_FLAG_PREFIX}${locale}`));
  } catch {
    return false;
  }
}

export async function downloadEncyclopediaOffline(
  locale: Locale,
  onProgress?: (completed: number, total: number) => void
): Promise<{ cachedCount: number; total: number }> {
  const urls = buildOfflineRouteList(locale);
  const total = urls.length;
  if (typeof window === "undefined" || !("caches" in window)) {
    throw new Error("Cache Storage API unavailable");
  }

  const cache = await window.caches.open(PWA_CACHE_NAME);
  let completed = 0;
  let cachedCount = 0;

  const queue = [...urls];
  const workers = Array.from({ length: 4 }, async () => {
    while (queue.length > 0) {
      const url = queue.shift();
      if (!url) break;
      try {
        const res = await fetch(url, { credentials: "same-origin" });
        if (res.ok) {
          await cache.put(url, res.clone());
          cachedCount += 1;
        }
      } catch {
        // Continue caching remaining routes gracefully
      } finally {
        completed += 1;
        onProgress?.(completed, total);
      }
    }
  });

  await Promise.all(workers);

  if (cachedCount > 0) {
    try {
      window.localStorage.setItem(
        `${OFFLINE_FLAG_PREFIX}${locale}`,
        JSON.stringify({ cachedCount, total, updatedAt: new Date().toISOString() })
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  return { cachedCount, total };
}
