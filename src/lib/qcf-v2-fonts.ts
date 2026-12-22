"use client";

import { useEffect, useState } from "react";

const loadedPageFonts = new Set<number>();
const inflightPageLoads = new Map<number, Promise<boolean>>();

export function getQcfV2FontFamily(page: number): string {
  return `qcf-v2-p${page}`;
}

export function isQcfV2PageLoaded(page: number): boolean {
  return loadedPageFonts.has(page);
}

export function loadQcfV2PageFont(page: number): Promise<boolean> {
  if (typeof window === "undefined" || typeof FontFace === "undefined") {
    return Promise.resolve(false);
  }
  if (loadedPageFonts.has(page)) {
    return Promise.resolve(true);
  }
  const existing = inflightPageLoads.get(page);
  if (existing) {
    return existing;
  }

  const fontName = getQcfV2FontFamily(page);
  const promise = (async () => {
    try {
      const face = new FontFace(
        fontName,
        `url('/fonts/qcf-v2/p${page}.woff2') format('woff2')`,
        { style: "normal", weight: "400", display: "swap" }
      );
      const loaded = await face.load();
      document.fonts.add(loaded);
      loadedPageFonts.add(page);
      return true;
    } catch {
      return false;
    } finally {
      inflightPageLoads.delete(page);
    }
  })();

  inflightPageLoads.set(page, promise);
  return promise;
}

export function useQcfV2Pages(pages: number[], enabled = true): boolean {
  const uniqueKey = Array.from(new Set(pages)).sort((a, b) => a - b).join(",");
  const [ready, setReady] = useState<boolean>(() => {
    if (!uniqueKey) return true;
    return uniqueKey.split(",").every((p) => loadedPageFonts.has(Number(p)));
  });

  useEffect(() => {
    if (!uniqueKey) {
      setReady(true);
      return;
    }
    const pageNums = uniqueKey.split(",").map(Number);
    if (pageNums.every((p) => loadedPageFonts.has(p))) {
      setReady(true);
      return;
    }
    if (!enabled) {
      return;
    }

    let cancelled = false;
    Promise.all(pageNums.map((p) => loadQcfV2PageFont(p))).then((results) => {
      if (!cancelled && results.every(Boolean)) {
        setReady(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [uniqueKey, enabled]);

  return ready;
}
