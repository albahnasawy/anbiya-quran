"use client";

import React, { useMemo } from "react";
import { getQcfV2FontFamily, useQcfV2Pages } from "@/lib/qcf-v2-fonts";
import { toQuranicAyahMarker } from "@/lib/arabic-normalize";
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

function renderQcfSegment(seg: { page: number; code: string }, keyPrefix: string) {
  const glyphs = Array.from(seg.code);
  return (
    <span
      key={keyPrefix}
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
  const pages = useMemo(() => collectVersePages(verses), [verses]);
  const fontsReady = useQcfV2Pages(pages);

  return (
    <p
      lang="ar"
      dir="rtl"
      className={`quran-text quran-qcf-v2 transition-opacity duration-150 ${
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
              {v.qcfV2End ? v.qcfV2End.code : toQuranicAyahMarker(v.ayahNumber)}
            </button>
            <wbr />
          </React.Fragment>
        );
      })}
    </p>
  );
}

export function QcfSingleVerse({ verse }: { verse: QuranVerse }) {
  const pages = useMemo(() => collectVersePages([verse]), [verse]);
  const fontsReady = useQcfV2Pages(pages);
  const hasV2 = Boolean(verse.qcfV2Segments && verse.qcfV2Segments.length > 0);

  return (
    <p
      lang="ar"
      dir="rtl"
      className={`quran-text quran-qcf-v2 transition-opacity duration-150 ${
        fontsReady ? "opacity-100" : "opacity-0"
      }`}
    >
      {hasV2
        ? verse.qcfV2Segments!.map((seg, sIdx) =>
            renderQcfSegment(seg, `${verse.verseKey}-${seg.page}-${sIdx}`)
          )
        : verse.textQpcHafs ?? verse.textUthmani}
      <span
        className="ayah-rosette"
        style={
          verse.qcfV2End
            ? { fontFamily: `"${getQcfV2FontFamily(verse.qcfV2End.page)}"` }
            : undefined
        }
      >
        {verse.qcfV2End ? verse.qcfV2End.code : toQuranicAyahMarker(verse.ayahNumber)}
      </span>
    </p>
  );
}
