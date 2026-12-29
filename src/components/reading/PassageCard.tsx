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
  Share2,
  Volume2,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { QcfPassageVerses } from "@/components/reading/QcfVerseText";
import { toArabicIndicDigits } from "@/lib/arabic-normalize";
import { fetchPassageTranslations } from "@/lib/quran-api";
import { isAllowedExternalUrl } from "@/lib/sanitize";
import { SURAH_NAME_EN } from "@/lib/surah-names-en";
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
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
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

  function getFormattedPassageText() {
    const verseText = passage.verses
      .map((v) => `${v.textUthmani} ﴿${toArabicIndicDigits(v.ayahNumber)}﴾`)
      .join(" ");
    return `﴿ ${verseText} ﴾\n[سورة ${passage.surahName} — ${passage.ayahRangeLabel}]`;
  }

  function getPassageShareUrl() {
    if (typeof window !== "undefined" && window.location.origin) {
      return `${window.location.origin}${window.location.pathname}#${passage.id}`;
    }
    return `https://anbiya-quran.vercel.app/${locale}#${passage.id}`;
  }

  async function handleCopy() {
    const full = getFormattedPassageText();
    try {
      await navigator.clipboard.writeText(full);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  }

  async function handleSharePassage() {
    const text = getFormattedPassageText();
    const url = getPassageShareUrl();
    const title = `سورة ${passage.surahName} — ${passage.ayahRangeLabel}`;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
      }
    }
    setShareMenuOpen((prev) => !prev);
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
      style={{ contentVisibility: "auto", containIntrinsicSize: "0 240px" }}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)]/80 pb-3">
        {locale === "ar" || locale === "ur" ? (
          <div lang="ar" dir="rtl" className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-sm font-bold text-[var(--accent)]">
              سورة {passage.surahName}
            </span>
            <span className="text-sm font-medium text-[var(--ink-muted)]">
              {passage.ayahRangeLabel}
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-sm font-bold text-[var(--accent)]">
              <span>{SURAH_NAME_EN[passage.surahNumber] || passage.surahName}</span>
              <span className="opacity-50">·</span>
              <span lang="ar" dir="rtl" className="font-semibold">
                {passage.surahName}
              </span>
            </span>
            <span dir="ltr" className="text-sm font-medium text-[var(--ink-muted)] tabular-nums">
              {passage.ayahStart === passage.ayahEnd
                ? `${passage.surahNumber}:${passage.ayahStart}`
                : `${passage.surahNumber}:${passage.ayahStart}–${passage.ayahEnd}`}
            </span>
          </div>
        )}

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleListen}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors sm:min-h-0 sm:px-2.5 sm:py-1 ${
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
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--accent)] sm:min-h-0 sm:px-2.5 sm:py-1"
          >
            <BookOpenText className="h-3.5 w-3.5" />
            <span>{messages.tafsir.button}</span>
          </button>

          {locale !== "ar" && (
            <button
              type="button"
              onClick={handleToggleTranslation}
              aria-expanded={translationOpen}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors sm:min-h-0 sm:px-2.5 sm:py-1 ${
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
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors sm:min-h-0 sm:px-2.5 sm:py-1 ${
              copied
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
            }`}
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
            onClick={handleSharePassage}
            aria-expanded={shareMenuOpen}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors sm:min-h-0 sm:px-2.5 sm:py-1 ${
              shareMenuOpen
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            }`}
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>{messages.azkar.shareReel}</span>
          </button>

          <button
            type="button"
            onClick={onToggleBookmark}
            aria-pressed={bookmarked}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors sm:min-h-0 sm:px-2.5 sm:py-1 ${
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
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--accent)] sm:min-h-0 sm:px-2.5 sm:py-1"
          >
            <span>{messages.prophet.openQuranCom}</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* Quick platform share strip (zero-hang direct links) */}
      {shareMenuOpen &&
        (() => {
          const text = getFormattedPassageText();
          const url = getPassageShareUrl();
          const encUrl = encodeURIComponent(url);
          const encText = encodeURIComponent(`${text}\n\n${url}`);
          const encShort = encodeURIComponent(text);
          return (
            <div className="no-print mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2.5">
              <a
                href={`https://wa.me/?text=${encText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[32px] items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink-muted)] hover:border-[#25D366] hover:text-[#25D366]"
              >
                WhatsApp
              </a>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encUrl}&quote=${encShort}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[32px] items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink-muted)] hover:border-[#1877F2] hover:text-[#1877F2]"
              >
                Facebook
              </a>
              <a
                href={`https://twitter.com/intent/tweet?text=${encShort}&url=${encUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[32px] items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink-muted)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
              >
                X
              </a>
              <a
                href={`https://t.me/share/url?url=${encUrl}&text=${encShort}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[32px] items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink-muted)] hover:border-[#26A5E4] hover:text-[#26A5E4]"
              >
                Telegram
              </a>
            </div>
          );
        })()}

      {/* Copy confirmation toast */}
      {copied && (
        <div
          role="status"
          aria-live="polite"
          className="no-print mb-3 inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent)]"
        >
          <Check className="h-3.5 w-3.5 shrink-0" />
          <span>{messages.prophet.copiedToast}</span>
        </div>
      )}

      {/* Verbatim Madinah Mushaf QCF V2 Quran Verses on solid high-contrast reading surface */}
      <QcfPassageVerses
        verses={passage.verses}
        activePlayingVerseKey={activePlayingVerseKey}
        tafsirButtonLabel={messages.tafsir.button}
        onSelectVerseForTafsir={(idx) => openTafsir(passage, idx)}
      />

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
