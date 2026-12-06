"use client";

import React, { useEffect, useRef, useState } from "react";
import { Pause, Play, SkipBack, SkipForward, Volume2, X } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { LiquidGlassBar } from "@/components/ui/LiquidGlassBar";
import { RECITERS, getAyahAudioUrl } from "@/lib/quran-api";
import { toArabicIndicDigits } from "@/lib/arabic-normalize";
import type { Messages } from "@/lib/i18n";
import type { Locale } from "@/types/corpus";

export function AudioPlayerBar({
  locale,
  messages,
}: {
  locale: Locale;
  messages: Messages;
}) {
  const {
    state,
    audioSession,
    isReadingMode,
    toggleAudioPlay,
    setAudioPlaying,
    nextAudioVerse,
    prevAudioVerse,
    setAudioPlaybackRate,
    setReciterId,
    stopAudio,
  } = useApp();

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const currentVerse = audioSession?.verses[audioSession.currentIndex] ?? null;
  const audioUrl = currentVerse
    ? getAyahAudioUrl(state.reciterId, currentVerse.surahNumber, currentVerse.ayahNumber)
    : "";

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !audioSession || !audioUrl) return;

    setErrorMsg(null);
    if (el.src !== audioUrl) {
      el.src = audioUrl;
      el.load();
    }
    el.playbackRate = audioSession.playbackRate;

    if (audioSession.isPlaying) {
      const playPromise = el.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch((err: unknown) => {
          if (
            err &&
            typeof err === "object" &&
            "name" in err &&
            (err as { name?: string }).name === "AbortError"
          ) {
            return;
          }
          setErrorMsg(messages.audio.offlineError);
          setAudioPlaying(false);
        });
      }
    } else {
      el.pause();
    }
  }, [
    audioUrl,
    audioSession?.isPlaying,
    audioSession?.playbackRate,
    audioSession?.currentIndex,
    messages.audio.offlineError,
    setAudioPlaying,
  ]);

  if (!audioSession || !currentVerse) {
    return null;
  }

  const speedOptions = [0.75, 1, 1.25] as const;
  const currentNum = audioSession.currentIndex + 1;
  const totalNum = audioSession.verses.length;
  const ayahOfText = messages.audio.ayahOf
    .replace("{current}", locale === "ar" ? toArabicIndicDigits(currentNum) : String(currentNum))
    .replace("{total}", locale === "ar" ? toArabicIndicDigits(totalNum) : String(totalNum));

  return (
    <div
      className={`no-print fixed inset-x-3 z-50 mx-auto max-w-4xl transition-all ${
        isReadingMode ? "bottom-20" : "bottom-3"
      }`}
    >
      <LiquidGlassBar radius={20} blur={18} scale={-20}>
        <audio
          ref={audioRef}
          preload="auto"
          onEnded={() => {
            if (audioSession.currentIndex < audioSession.verses.length - 1) {
              nextAudioVerse();
            } else {
              setAudioPlaying(false);
            }
          }}
          onError={() => {
            setErrorMsg(messages.audio.offlineError);
            setAudioPlaying(false);
          }}
        />

        <div className="flex w-full min-w-0 flex-col gap-2 px-3 py-2.5 sm:px-4">
          <div className="flex w-full min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            {/* Transport & Surah Label + Mobile Close */}
            <div className="flex w-full min-w-0 items-center justify-between gap-2 sm:w-auto sm:justify-start">
              <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={prevAudioVerse}
                  disabled={audioSession.currentIndex === 0}
                  title={messages.audio.prevAyah}
                  aria-label={messages.audio.prevAyah}
                  className="shrink-0 rounded-lg border border-[var(--border)] bg-[var(--surface)]/80 p-1.5 text-[var(--ink)] transition-colors hover:border-[var(--accent)] disabled:opacity-40"
                >
                  <SkipBack className="h-4 w-4 rtl:rotate-180" />
                </button>

                <button
                  type="button"
                  onClick={toggleAudioPlay}
                  aria-label={audioSession.isPlaying ? messages.audio.pause : messages.audio.resume}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] shadow-sm transition-opacity hover:opacity-90"
                >
                  {audioSession.isPlaying ? (
                    <Pause className="h-4 w-4" />
                  ) : (
                    <Play className="h-4 w-4" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={nextAudioVerse}
                  disabled={audioSession.currentIndex >= audioSession.verses.length - 1}
                  title={messages.audio.nextAyah}
                  aria-label={messages.audio.nextAyah}
                  className="shrink-0 rounded-lg border border-[var(--border)] bg-[var(--surface)]/80 p-1.5 text-[var(--ink)] transition-colors hover:border-[var(--accent)] disabled:opacity-40"
                >
                  <SkipForward className="h-4 w-4 rtl:rotate-180" />
                </button>

                <div className="ms-1 flex min-w-0 flex-col">
                  <span className="flex items-center gap-1.5 truncate text-xs font-bold text-[var(--ink)] sm:text-sm">
                    <Volume2 className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                    <span lang="ar" dir="rtl" className="truncate">
                      سورة {currentVerse.surahName} — ﴿{toArabicIndicDigits(currentVerse.ayahNumber)}﴾
                    </span>
                  </span>
                  <span className="text-[11px] text-[var(--ink-muted)]">{ayahOfText}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={stopAudio}
                title={messages.audio.close}
                aria-label={messages.audio.close}
                className="shrink-0 rounded-xl border border-[var(--border)] bg-[var(--surface)]/80 p-1.5 text-[var(--ink-muted)] hover:border-red-500/40 hover:text-[var(--ink)] sm:hidden"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Reciter + Speed + Desktop Close */}
            <div className="flex w-full min-w-0 items-center gap-1.5 sm:w-auto">
              <select
                aria-label={messages.audio.reciterLabel}
                value={state.reciterId}
                onChange={(e) => setReciterId(Number(e.target.value))}
                className="min-w-0 flex-1 cursor-pointer truncate rounded-xl border border-[var(--border)] bg-[var(--surface)]/85 px-2.5 py-1 text-xs font-medium text-[var(--ink)] outline-none hover:border-[var(--accent)] sm:flex-initial"
              >
                {RECITERS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {locale === "ar" || locale === "ur" ? r.nameAr : r.nameEn}
                  </option>
                ))}
              </select>

              <div
                className="inline-flex shrink-0 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)]/80 p-0.5"
                role="group"
                aria-label={messages.audio.speedLabel}
              >
                {speedOptions.map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setAudioPlaybackRate(spd)}
                    className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                      audioSession.playbackRate === spd
                        ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                        : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {spd}×
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={stopAudio}
                title={messages.audio.close}
                aria-label={messages.audio.close}
                className="hidden shrink-0 rounded-xl border border-[var(--border)] bg-[var(--surface)]/80 p-1.5 text-[var(--ink-muted)] hover:border-red-500/40 hover:text-[var(--ink)] sm:inline-flex"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {errorMsg && (
            <p className="rounded-lg bg-[var(--gold-soft)] px-2.5 py-1 text-xs text-[var(--ink)]">
              {errorMsg}
            </p>
          )}
        </div>
      </LiquidGlassBar>
    </div>
  );
}
