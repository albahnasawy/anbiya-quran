"use client";

import React, { useEffect, useState } from "react";
import { BookOpenText, CheckCircle2, Loader2, WifiOff, X } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { TAFSIR_SOURCES, fetchTafsir, type TafsirId } from "@/lib/quran-api";
import { toArabicIndicDigits, toQuranicAyahMarker } from "@/lib/arabic-normalize";
import type { Messages } from "@/lib/i18n";
import type { Locale } from "@/types/corpus";

export function TafsirDrawer({
  locale,
  messages,
}: {
  locale: Locale;
  messages: Messages;
}) {
  const { tafsirTarget, closeTafsir, setTafsirVerseIndex, isOnline } = useApp();
  const [sourceId, setSourceId] = useState<TafsirId>(locale === "en" ? 169 : 14);
  const [loading, setLoading] = useState(false);
  const [html, setHtml] = useState("");
  const [cached, setCached] = useState(false);
  const [errorType, setErrorType] = useState<"none" | "offline" | "network">("none");

  const activeVerse = tafsirTarget
    ? tafsirTarget.passage.verses[tafsirTarget.activeVerseIndex] ?? tafsirTarget.passage.verses[0]
    : null;

  useEffect(() => {
    setSourceId(locale === "en" ? 169 : 14);
  }, [locale]);

  useEffect(() => {
    if (!activeVerse) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setErrorType("none");
      setHtml("");
      setCached(false);
      try {
        const res = await fetchTafsir(sourceId, activeVerse!.verseKey);
        if (cancelled) return;
        setHtml(res.html);
        setCached(res.cached);
      } catch {
        if (cancelled) return;
        setErrorType(isOnline ? "network" : "offline");
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [activeVerse?.verseKey, sourceId, isOnline]);

  if (!tafsirTarget || !activeVerse) {
    return null;
  }

  const sourceMeta = TAFSIR_SOURCES.find((s) => s.id === sourceId) ?? TAFSIR_SOURCES[0];
  const sourceLabels: Record<TafsirId, string> = {
    14: messages.tafsir.sourceIbnKathirAr,
    16: messages.tafsir.sourceMuyassarAr,
    169: messages.tafsir.sourceIbnKathirEn,
  };

  return (
    <div
      className="no-print fixed inset-0 z-[60] flex justify-end bg-black/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={messages.tafsir.drawerTitle}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeTafsir();
      }}
    >
      <div className="flex h-full w-full max-w-2xl flex-col border-s border-[var(--border)] bg-[var(--surface)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <BookOpenText className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-bold text-[var(--ink)]">{messages.tafsir.drawerTitle}</h2>
              <p lang="ar" dir="rtl" className="text-xs text-[var(--ink-muted)]">
                سورة {activeVerse.surahName} — الآية ﴿{toArabicIndicDigits(activeVerse.ayahNumber)}﴾ ({activeVerse.verseKey})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeTafsir}
            aria-label={messages.tafsir.close}
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2 text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {/* Ayah selector when passage has multiple verses */}
          {tafsirTarget.passage.verses.length > 1 && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[var(--ink-muted)]">
                {messages.tafsir.selectAyah}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {tafsirTarget.passage.verses.map((v, idx) => {
                  const active = idx === tafsirTarget.activeVerseIndex;
                  return (
                    <button
                      key={v.verseKey}
                      type="button"
                      onClick={() => setTafsirVerseIndex(idx)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                        active
                          ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                          : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:border-[var(--accent)]"
                      }`}
                    >
                      {locale === "ar" ? toArabicIndicDigits(v.ayahNumber) : v.ayahNumber}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Selected Ayah on Solid High-Contrast Reading Surface */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)]/55 p-4">
            <p lang="ar" dir="rtl" className="quran-text">
              {activeVerse.textQpcHafs ?? activeVerse.textUthmani}
              <span className="ayah-rosette">{toQuranicAyahMarker(activeVerse.ayahNumber)}</span>
            </p>
          </div>

          {/* Tafsir Source Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={messages.tafsir.sourceLabel}>
              {TAFSIR_SOURCES.map((src) => {
                const active = src.id === sourceId;
                return (
                  <button
                    key={src.id}
                    type="button"
                    onClick={() => setSourceId(src.id)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {sourceLabels[src.id]}
                  </button>
                );
              })}
            </div>

            {cached && !loading && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent)]">
                <CheckCircle2 className="h-3 w-3" />
                <span>{messages.tafsir.cachedOffline}</span>
              </span>
            )}
          </div>

          {/* Tafsir Content */}
          {loading ? (
            <div className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-6 text-sm text-[var(--ink-muted)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
              <span>{messages.tafsir.loading}</span>
            </div>
          ) : errorType !== "none" ? (
            <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--gold)]/40 bg-[var(--gold-soft)]/50 p-4 text-sm text-[var(--ink)]">
              <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-[var(--gold)]" />
              <span>
                {errorType === "offline" ? messages.tafsir.offlineUnavailable : messages.tafsir.error}
              </span>
            </div>
          ) : (
            <div
              dir={sourceMeta.dir}
              lang={sourceMeta.lang}
              className={`space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-5 text-[var(--ink)] ${
                sourceMeta.lang === "ar" ? "arabic-prose" : "text-sm leading-7"
              }`}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          )}

          <p className="text-xs text-[var(--ink-muted)]">{messages.tafsir.sourceNote}</p>
        </div>
      </div>
    </div>
  );
}
