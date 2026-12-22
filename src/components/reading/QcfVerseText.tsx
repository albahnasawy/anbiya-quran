"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { getQcfV2FontFamily, useQcfV2Pages } from "@/lib/qcf-v2-fonts";
import { toArabicIndicDigits, toQuranicAyahMarker } from "@/lib/arabic-normalize";
import type { QuranVerse } from "@/types/corpus";

function collectVersePages(verses: QuranVerse[]): number[] {
  const pages: number[] = [];
  for (const v of verses) {
    if (v.qcfV2Segments) {
      for (const seg of v.qcfV2Segments) {
        pages.push(seg.page);
      }
    }
    if (v.qcfV2End) {
      pages.push(v.qcfV2End.page);
    }
  }
  return pages;
}

function useNearViewport<T extends HTMLElement>(rootMargin = "600px 0px") {
  const ref = useRef<T | null>(null);
  const [isNear, setIsNear] = useState<boolean>(
    () => typeof window === "undefined" || typeof IntersectionObserver === "undefined"
  );

  useEffect(() => {
    if (isNear) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setIsNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsNear(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [isNear, rootMargin]);

  return { ref, isNear };
}

function renderQcfSegment(seg: { page: number; code: string }, keyPrefix: string) {
  const glyphs = Array.from(seg.code);
  return (
    <span
      key={keyPrefix}
      aria-hidden="true"
      className="select-none"
      style={{ fontFamily: `"${getQcfV2FontFamily(seg.page)}"` }}
    >
      {glyphs.map((glyph, gIdx) => (
        <React.Fragment key={gIdx}>
          {gIdx > 0 && <wbr />}
          {glyph}
        </React.Fragment>
      ))}
    </span>
  );
}

/**
 * Keeps the exact untouched public/fonts/qcf-v2 Madinah Mushaf glyph layer for visual display,
 * while exposing a parallel real Arabic Unicode text layer for:
 * - Browser in-page search (Ctrl+F / window.find)
 * - Screen readers & accessibility
 * - Search engine indexing (SEO)
 * - Manual text copy/selection fallback
 */
export function QcfPassageVerses({
  verses,
  activePlayingVerseKey,
  tafsirButtonLabel,
  onSelectVerseForTafsir,
}: {
  verses: QuranVerse[];
  activePlayingVerseKey: string | null;
  tafsirButtonLabel: string;
  onSelectVerseForTafsir: (index: number) => void;
}) {
  const { ref, isNear } = useNearViewport<HTMLDivElement>();
  const pages = useMemo(() => collectVersePages(verses), [verses]);
  const fontsReady = useQcfV2Pages(pages, isNear);

  const unicodePassageText = useMemo(
    () =>
      verses
        .map((v) => `${v.textUthmani} ﴿${toArabicIndicDigits(v.ayahNumber)}﴾`)
        .join(" "),
    [verses]
  );

  return (
    <div ref={ref} className="relative" data-verse-text={unicodePassageText}>
      {/* Real Unicode Arabic layer for search (Ctrl+F), SEO, and screen readers */}
      <span lang="ar" dir="rtl" className="quran-unicode-layer">
        {unicodePassageText}
      </span>

      <p
        lang="ar"
        dir="rtl"
        className={`quran-text quran-qcf-v2 relative z-[1] transition-opacity duration-150 ${
          fontsReady ? "opacity-100" : "opacity-0"
        }`}
      >
        {verses.map((v, idx) => {
          const isReciting = activePlayingVerseKey === v.verseKey;
          const hasV2 = Boolean(v.qcfV2Segments && v.qcfV2Segments.length > 0);
          return (
            <React.Fragment key={v.verseKey}>
              <span
                className={
                  isReciting
                    ? "rounded-md bg-[var(--accent-soft)] px-1 transition-colors"
                    : undefined
                }
              >
                {hasV2
                  ? v.qcfV2Segments!.map((seg, sIdx) =>
                      renderQcfSegment(seg, `${v.verseKey}-${seg.page}-${sIdx}`)
                    )
                  : v.textQpcHafs ?? v.textUthmani}
              </span>
              <button
                type="button"
                onClick={() => onSelectVerseForTafsir(idx)}
                title={`${tafsirButtonLabel} — ${v.verseKey}`}
                aria-label={`${tafsirButtonLabel} ${v.ayahNumber}`}
                className="ayah-rosette cursor-pointer rounded hover:bg-[var(--gold-soft)]"
                style={
                  v.qcfV2End
                    ? { fontFamily: `"${getQcfV2FontFamily(v.qcfV2End.page)}"` }
                    : undefined
                }
              >
                <span aria-hidden="true">
                  {v.qcfV2End ? v.qcfV2End.code : toQuranicAyahMarker(v.ayahNumber)}
                </span>
              </button>
              <wbr />
            </React.Fragment>
          );
        })}
      </p>
    </div>
  );
}

export function QcfSingleVerse({ verse }: { verse: QuranVerse }) {
  const { ref, isNear } = useNearViewport<HTMLDivElement>();
  const pages = useMemo(() => collectVersePages([verse]), [verse]);
  const fontsReady = useQcfV2Pages(pages, isNear);
  const hasV2 = Boolean(verse.qcfV2Segments && verse.qcfV2Segments.length > 0);
  const unicodeText = `${verse.textUthmani} ﴿${toArabicIndicDigits(verse.ayahNumber)}﴾`;

  return (
    <div ref={ref} className="relative" data-verse-text={unicodeText}>
      <span lang="ar" dir="rtl" className="quran-unicode-layer">
        {unicodeText}
      </span>

      <p
        lang="ar"
        dir="rtl"
        className={`quran-text quran-qcf-v2 relative z-[1] transition-opacity duration-150 ${
          fontsReady ? "opacity-100" : "opacity-0"
        }`}
      >
        {hasV2
          ? verse.qcfV2Segments!.map((seg, sIdx) =>
              renderQcfSegment(seg, `${verse.verseKey}-${seg.page}-${sIdx}`)
            )
          : verse.textQpcHafs ?? verse.textUthmani}
        <span
          aria-hidden="true"
          className="ayah-rosette select-none"
          style={
            verse.qcfV2End
              ? { fontFamily: `"${getQcfV2FontFamily(verse.qcfV2End.page)}"` }
              : undefined
          }
        >
          {verse.qcfV2End ? verse.qcfV2End.code : toQuranicAyahMarker(verse.ayahNumber)}
        </span>
      </p>
    </div>
  );
}
