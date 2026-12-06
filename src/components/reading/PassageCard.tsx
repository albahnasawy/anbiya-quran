"use client";

import React, { useState } from "react";
import {
  BookOpenText,
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  Languages,
  Loader2,
  Pause,
  Volume2,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { toArabicIndicDigits, toQuranicAyahMarker } from "@/lib/arabic-normalize";
import { fetchPassageTranslations } from "@/lib/quran-api";
import { isAllowedExternalUrl } from "@/lib/sanitize";
import type { Messages } from "@/lib/i18n";
import type { Locale, QuranPassage } from "@/types/corpus";

export function PassageCard({
  passage,
  messages,
  bookmarked,
  onToggleBookmark,
  locale = "ar",
}: {
  passage: QuranPassage;
  messages: Messages;
  bookmarked: boolean;
  onToggleBookmark: () => void;
  locale?: Locale;
}) {
  const { audioSession, playPassage, toggleAudioPlay, openTafsir, isOnline } = useApp();
  const [copied, setCopied] = useState(false);
  const [translationOpen, setTranslationOpen] = useState(false);
  const [translationLoading, setTranslationLoading] = useState(false);
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [translationSource, setTranslationSource] = useState("");
  const [translationError, setTranslationError] = useState<"none" | "offline" | "error">("none");

  const quranUrl = `https://quran.com/${passage.surahNumber}/${passage.ayahStart}`;
  const safeExternalUrl = isAllowedExternalUrl(quranUrl) ? quranUrl : "https://quran.com";

  const isThisPassageActive = audioSession?.passageId === passage.id;
  const activePlayingVerseKey =
    isThisPassageActive && audioSession?.verses[audioSession.currentIndex]
      ? audioSession.verses[audioSession.currentIndex].verseKey
      : null;

  async function handleCopy() {
    const verseText = passage.verses
      .map((v) => `${v.textUthmani} ﴿${toArabicIndicDigits(v.ayahNumber)}﴾`)
      .join(" ");
    const full = `${verseText}\n[سورة ${passage.surahName} — ${passage.ayahRangeLabel}]`;
    try {
      await navigator.clipboard.writeText(full);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  }

  function handleListen() {
    if (isThisPassageActive) {
      toggleAudioPlay();
    } else {
      playPassage(passage, 0);
    }
  }

  async function handleToggleTranslation() {
    if (translationOpen) {
      setTranslationOpen(false);
      return;
    }
    setTranslationOpen(true);
    if (Object.keys(translations).length > 0) return;

    setTranslationLoading(true);
    setTranslationError("none");
    try {
      const result = await fetchPassageTranslations(
        locale,
        passage.verses.map((v) => v.verseKey)
      );
      setTranslations(result.verses);
      setTranslationSource(result.sourceName);
      if (Object.keys(result.verses).length === 0) {
        setTranslationError(isOnline ? "error" : "offline");
      }
    } catch {
      setTranslationError(isOnline ? "error" : "offline");
    } finally {
      setTranslationLoading(false);
    }
  }

  return (
    <article
      id={passage.id}
      className="editorial-card scroll-mt-24 rounded-2xl p-5 sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)]/80 pb-3">
        <div lang="ar" dir="rtl" className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-sm font-bold text-[var(--accent)]">
            سورة {passage.surahName}
          </span>
          <span className="text-sm font-medium text-[var(--ink-muted)]">
            {passage.ayahRangeLabel}
          </span>
        </div>

        <div className="no-print flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleListen}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
              isThisPassageActive && audioSession?.isPlaying
                ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            }`}
          >
            {isThisPassageActive && audioSession?.isPlaying ? (
              <Pause className="h-3.5 w-3.5" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" />
            )}
            <span>
              {isThisPassageActive && audioSession?.isPlaying
                ? messages.audio.playing
                : messages.audio.listen}
            </span>
          </button>

          <button
            type="button"
            onClick={() => openTafsir(passage, 0)}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs font-medium text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <BookOpenText className="h-3.5 w-3.5" />
            <span>{messages.tafsir.button}</span>
          </button>

          {locale !== "ar" && (
            <button
              type="button"
              onClick={handleToggleTranslation}
              aria-expanded={translationOpen}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                translationOpen
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
              }`}
            >
              <Languages className="h-3.5 w-3.5" />
              <span>{translationOpen ? messages.translation.hide : messages.translation.show}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs font-medium text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[var(--accent)]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copied ? messages.prophet.copied : messages.prophet.copyPassage}</span>
          </button>

          <button
            type="button"
            onClick={onToggleBookmark}
            aria-pressed={bookmarked}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
              bookmarked
                ? "border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--gold)]"
                : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:border-[var(--gold)]"
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            <span>{bookmarked ? messages.prophet.bookmarked : messages.prophet.bookmark}</span>
          </button>

          <a
            href={safeExternalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs font-medium text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <span>{messages.prophet.openQuranCom}</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* Verbatim Uthmani Quran Verses on solid high-contrast reading surface */}
      <p lang="ar" dir="rtl" className="quran-text">
        {passage.verses.map((v, idx) => {
          const isReciting = activePlayingVerseKey === v.verseKey;
          return (
            <React.Fragment key={v.verseKey}>
              <span
                className={
                  isReciting
                    ? "rounded-md bg-[var(--accent-soft)] px-1 transition-colors"
                    : undefined
                }
              >
                {v.textQpcHafs ?? v.textUthmani}
              </span>
              <button
                type="button"
                onClick={() => openTafsir(passage, idx)}
                title={`${messages.tafsir.button} — ${v.verseKey}`}
                aria-label={`${messages.tafsir.button} ${v.ayahNumber}`}
                className="ayah-rosette cursor-pointer rounded hover:bg-[var(--gold-soft)]"
              >
                {toQuranicAyahMarker(v.ayahNumber)}
              </button>
            </React.Fragment>
          );
        })}
      </p>

      {/* Verified On-Demand Quran.com Translation (Non-Arabic Locales) */}
      {locale !== "ar" && translationOpen && (
        <div className="mt-4 space-y-2 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/45 p-4">
          {translationLoading ? (
            <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
              <span>{messages.translation.loading}</span>
            </div>
          ) : translationError !== "none" ? (
            <p className="text-xs text-[var(--ink-muted)]">
              {translationError === "offline"
                ? messages.translation.offlineUnavailable
                : messages.translation.error}
            </p>
          ) : (
            <>
              <div className="space-y-1.5 text-sm leading-7 text-[var(--ink)]">
                {passage.verses.map((v) =>
                  translations[v.verseKey] ? (
                    <p key={v.verseKey}>
                      <span className="me-1.5 font-semibold text-[var(--accent)]">
                        [{v.ayahNumber}]
                      </span>
                      <span
                        dangerouslySetInnerHTML={{ __html: translations[v.verseKey] }}
                      />
                    </p>
                  ) : null
                )}
              </div>
              <p className="pt-1 text-[11px] text-[var(--ink-muted)]">
                {messages.translation.sourceLabel}
                {translationSource ? ` — ${translationSource}` : ""}
              </p>
            </>
          )}
        </div>
      )}
    </article>
  );
}
