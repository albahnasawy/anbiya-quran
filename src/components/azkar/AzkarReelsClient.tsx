"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Copy,
  Download,
  Pause,
  Play,
  PlayCircle,
  Share2,
  X,
} from "lucide-react";
import type { Messages } from "@/lib/i18n";
import type { AzkarReelCategory, AzkarReelItem, AzkarReelsData, Locale } from "@/types/corpus";
import { useApp } from "@/components/providers/AppProvider";

interface AzkarReelsClientProps {
  locale: Locale;
  messages: Messages;
  data: AzkarReelsData;
  cdnBaseUrl: string;
}

function getReelThemeClasses(theme: AzkarReelItem["theme"]) {
  if (theme === "paper") {
    return {
      bg: "bg-[#f6f2eb] text-[#1f2421] border-[#d5c5ab]",
      bgImg: "/reels-bg/islamic-paper.webp",
      scrim: "bg-[#f6f2eb]/10",
      accent: "text-[#0f5132]",
      gold: "text-[#9a7032]",
      cardBg: "bg-transparent border-transparent",
    };
  }
  if (theme === "night") {
    return {
      bg: "bg-[#0e1513] text-[#efeae0] border-[#d4ae6a]/30",
      bgImg: "/reels-bg/madinah-night.webp",
      scrim: "bg-gradient-to-b from-[#061811]/70 via-[#061811]/45 to-[#061811]/75",
      accent: "text-[#5ac8a3]",
      gold: "text-[#d9b46e]",
      cardBg: "bg-[#071812]/50 border-[#d4ae6a]/30 backdrop-blur-[2px]",
    };
  }
  return {
    bg: "bg-[#0b2f21] text-[#f8f3e8] border-[#d9b46e]/35",
    bgImg: "/reels-bg/makkah-emerald.webp",
    scrim: "bg-gradient-to-b from-[#061811]/65 via-[#061811]/40 to-[#061811]/75",
    accent: "text-[#d9b46e]",
    gold: "text-[#e5c683]",
    cardBg: "bg-[#071812]/50 border-[#d9b46e]/30 backdrop-blur-[2px]",
  };
}

export function AzkarReelsClient({
  locale,
  messages,
  data,
  cdnBaseUrl,
}: AzkarReelsClientProps) {
  const { hydrated, isBookmarked, toggleBookmark } = useApp();
  const [category, setCategory] = useState<"all" | AzkarReelCategory>("all");
  const [selectedReel, setSelectedReel] = useState<AzkarReelItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioTrackIdx, setAudioTrackIdx] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const isRtl = locale === "ar" || locale === "ur";
  const ForwardArrow = isRtl ? ArrowLeft : ArrowRight;
  const az = messages.azkar;

  const categories: Array<{ id: "all" | AzkarReelCategory; label: string }> = [
    { id: "all", label: az.catAll },
    { id: "prophets-duas", label: az.catProphetsDuas },
    { id: "morning", label: az.catMorning },
    { id: "evening", label: az.catEvening },
    { id: "sleep", label: az.catSleep },
    { id: "tasbih", label: az.catTasbih },
  ];

  const categoryLabel = (cat: AzkarReelCategory) =>
    categories.find((c) => c.id === cat)?.label || cat;

  const filteredReels = useMemo(
    () =>
      category === "all"
        ? data.reels
        : data.reels.filter((r) => r.category === category),
    [data.reels, category]
  );

  // Clean up audio when modal closes or switches
  useEffect(() => {
    setIsPlayingAudio(false);
    setAudioTrackIdx(0);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, [selectedReel]);

  useEffect(() => {
    if (!selectedReel) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setSelectedReel(null);
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [selectedReel]);

  function getTitle(reel: AzkarReelItem) {
    return isRtl ? reel.titleAr : reel.titleEn;
  }

  function getSource(reel: AzkarReelItem) {
    return isRtl ? reel.sourceAr : reel.sourceEn;
  }

  function getCaption(reel: AzkarReelItem) {
    const base = isRtl ? reel.captionAr : reel.captionEn;
    return `${base}\n\n${reel.hashtags.join(" ")}\n\nanbiya-quran.vercel.app/${locale}/azkar`;
  }

  async function handleCopyCaption(reel: AzkarReelItem) {
    try {
      await navigator.clipboard.writeText(getCaption(reel));
      setCopiedId(reel.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard failures
    }
  }

  async function handleShare(reel: AzkarReelItem) {
    const shareUrl = `${window.location.origin}/${locale}/azkar#${reel.id}`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: getTitle(reel),
          text: isRtl ? reel.captionAr : reel.captionEn,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopyCaption(reel);
  }

  function toggleAudioPreview(reel: AzkarReelItem) {
    const audio = audioRef.current;
    if (!audio || reel.audioUrls.length === 0) return;
    if (isPlayingAudio) {
      audio.pause();
      setIsPlayingAudio(false);
    } else {
      audio.src = reel.audioUrls[audioTrackIdx] || reel.audioUrls[0];
      audio
        .play()
        .then(() => setIsPlayingAudio(true))
        .catch(() => setIsPlayingAudio(false));
    }
  }

  function handleAudioEnded(reel: AzkarReelItem) {
    if (audioTrackIdx + 1 < reel.audioUrls.length) {
      const nextIdx = audioTrackIdx + 1;
      setAudioTrackIdx(nextIdx);
      const audio = audioRef.current;
      if (audio) {
        audio.src = reel.audioUrls[nextIdx];
        audio.play().catch(() => setIsPlayingAudio(false));
      }
    } else {
      setIsPlayingAudio(false);
      setAudioTrackIdx(0);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="editorial-card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl space-y-2">
            <span className="font-kufi inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
              <PlayCircle className="h-3.5 w-3.5" />
              {az.socialReadyBadge}
            </span>
            <h1
              className={`text-3xl font-bold text-[var(--ink)] sm:text-4xl ${
                isRtl ? "font-calligraphy" : ""
              }`}
            >
              {az.pageTitle}
            </h1>
            <p
              className={
                isRtl
                  ? "arabic-prose text-[var(--ink-muted)]"
                  : "text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base"
              }
            >
              {az.pageSubtitle}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-xs font-bold text-[var(--accent)] tabular-nums">
            {data.reels.length} · 9:16
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="mt-6 flex flex-wrap gap-2 border-t border-[var(--border)] pt-4">
          {categories.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`inline-flex min-h-[36px] items-center rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                    : "border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* 9:16 Vertical Reels Grid — ZERO video preloading */}
      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filteredReels.map((reel) => {
          const t = getReelThemeClasses(reel.theme);
          const posterUrl = cdnBaseUrl ? `${cdnBaseUrl}/${reel.mediaKey}.webp` : null;

          return (
            <button
              key={reel.id}
              id={reel.id}
              type="button"
              onClick={() => setSelectedReel(reel)}
              className={`group relative flex aspect-[9/16] w-full flex-col justify-between overflow-hidden rounded-3xl border text-start shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg ${
                !posterUrl && reel.theme === "paper" ? "px-9 py-9" : "p-5"
              } ${t.bg}`}
            >
              {posterUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={posterUrl}
                    alt={getTitle(reel)}
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/30" />
                </>
              ) : (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={t.bgImg}
                    alt=""
                    loading="lazy"
                    aria-hidden="true"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                  <div className={`absolute inset-0 ${t.scrim}`} />
                </>
              )}

              {/* Top metadata */}
              <div className="relative z-10 flex w-full items-center justify-between gap-2">
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-sm ${
                    posterUrl
                      ? "border-white/25 bg-black/40 text-white"
                      : `${t.cardBg} ${t.gold}`
                  }`}
                >
                  {categoryLabel(reel.category)}
                </span>
                <span
                  dir="ltr"
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                    posterUrl ? "bg-black/45 text-white" : "bg-black/15"
                  }`}
                >
                  {reel.durationSec}s
                </span>
              </div>

              {/* Center Arabic snippet (when no poster image yet) */}
              {!posterUrl && (
                <div
                  className={`relative z-10 my-auto rounded-2xl border p-4 text-center ${t.cardBg}`}
                >
                  <p
                    lang="ar"
                    dir="rtl"
                    className="line-clamp-5 text-lg leading-loose font-normal"
                    style={{ fontFamily: "var(--font-quran), 'UthmanicHafs', serif" }}
                  >
                    {reel.textAr}
                  </p>
                </div>
              )}

              {/* Bottom title & play trigger */}
              <div className="relative z-10 mt-auto flex w-full items-end justify-between gap-3">
                <div className="min-w-0">
                  <h2
                    className={`truncate text-base font-bold ${
                      posterUrl ? "text-white" : ""
                    }`}
                  >
                    {getTitle(reel)}
                  </h2>
                  <p
                    className={`mt-0.5 truncate text-xs font-medium ${
                      posterUrl ? "text-white/80" : "opacity-80"
                    }`}
                  >
                    {getSource(reel)}
                  </p>
                </div>
                <span
                  className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-transform group-hover:scale-105 ${
                    posterUrl
                      ? "border-white/40 bg-white/20 text-white backdrop-blur-sm"
                      : "border-current/30 bg-black/10"
                  }`}
                >
                  <Play className="h-4 w-4 fill-current" />
                </span>
              </div>
            </button>
          );
        })}
      </section>

      {/* Modal Reel Viewer */}
      {selectedReel && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-6"
          onClick={() => setSelectedReel(null)}
          role="dialog"
          aria-modal="true"
          aria-label={getTitle(selectedReel)}
        >
          <div
            className="editorial-card relative grid max-h-[94vh] w-full max-w-4xl grid-cols-1 gap-5 overflow-y-auto rounded-3xl p-4 sm:p-6 md:grid-cols-[320px_1fr]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedReel(null)}
              aria-label="Close"
              className="absolute end-4 top-4 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)]"
            >
              <X className="h-4 w-4" />
            </button>

            {/* 9:16 Stage */}
            <div className="mx-auto w-full max-w-[320px]">
              {cdnBaseUrl ? (
                <video
                  controls
                  playsInline
                  preload="none"
                  poster={`${cdnBaseUrl}/${selectedReel.mediaKey}.webp`}
                  src={`${cdnBaseUrl}/${selectedReel.mediaKey}.mp4`}
                  className="aspect-[9/16] w-full rounded-2xl border border-[var(--border)] bg-black object-cover"
                />
              ) : (
                <div
                  className={`relative flex aspect-[9/16] w-full flex-col justify-between overflow-hidden rounded-2xl border text-center ${
                    selectedReel.theme === "paper" ? "px-11 py-12" : "p-6"
                  } ${
                    getReelThemeClasses(selectedReel.theme).bg
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getReelThemeClasses(selectedReel.theme).bgImg}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div className={`absolute inset-0 ${getReelThemeClasses(selectedReel.theme).scrim}`} />
                  <p className={`relative z-10 text-sm font-bold ${getReelThemeClasses(selectedReel.theme).gold}`}>
                    {selectedReel.titleAr}
                  </p>
                  <div
                    className={`relative z-10 rounded-2xl border p-4 ${
                      selectedReel.theme === "paper" ? "my-auto" : "mt-6 mb-auto"
                    } ${
                      getReelThemeClasses(selectedReel.theme).cardBg
                    }`}
                  >
                    <p
                      lang="ar"
                      dir="rtl"
                      className="text-xl leading-[2.15]"
                      style={{ fontFamily: "var(--font-quran), 'UthmanicHafs', serif" }}
                    >
                      {selectedReel.textAr}
                    </p>
                  </div>
                  <div className="relative z-10 space-y-1">
                    <p className="text-xs font-semibold opacity-90">{selectedReel.sourceAr}</p>
                    <p className={`text-[11px] font-bold ${getReelThemeClasses(selectedReel.theme).gold}`}>
                      الأنبياء في القرآن
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Social Kit & Actions */}
            <div className="flex flex-col justify-between gap-4 pe-0 md:pe-8">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <span className="inline-flex rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
                    {categoryLabel(selectedReel.category)}
                  </span>
                  <h2 className="text-2xl font-bold text-[var(--ink)]">
                    {getTitle(selectedReel)}
                  </h2>
                  <p className="text-xs font-semibold text-[var(--ink-muted)]">
                    {az.sourceLabel}: {getSource(selectedReel)}
                  </p>
                </div>

                {selectedReel.repeatNoteAr && (
                  <p className="rounded-xl border border-[var(--gold)]/40 bg-[var(--gold-soft)]/50 px-3 py-2 text-xs font-semibold text-[var(--ink)]">
                    {isRtl ? selectedReel.repeatNoteAr : selectedReel.repeatNoteEn}
                  </p>
                )}

                <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
                  <p
                    className={
                      isRtl
                        ? "arabic-prose text-sm text-[var(--ink)]"
                        : "text-sm leading-relaxed text-[var(--ink)]"
                    }
                  >
                    {isRtl ? selectedReel.captionAr : selectedReel.captionEn}
                  </p>
                  <p className="mt-2.5 text-xs font-medium text-[var(--accent)]">
                    {selectedReel.hashtags.join(" ")}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {/* Audio Preview when no MP4 is uploaded yet */}
                {!cdnBaseUrl && selectedReel.audioUrls.length > 0 && (
                  <>
                    <audio
                      ref={audioRef}
                      onEnded={() => handleAudioEnded(selectedReel)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => toggleAudioPreview(selectedReel)}
                      className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-ink)] transition-opacity hover:opacity-90"
                    >
                      {isPlayingAudio ? (
                        <>
                          <Pause className="h-4 w-4" />
                          <span>{az.pausePreview}</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4 fill-current" />
                          <span>{az.playPreview}</span>
                        </>
                      )}
                    </button>
                  </>
                )}

                {/* Direct MP4 Download when CDN is live */}
                {cdnBaseUrl && (
                  <a
                    href={`${cdnBaseUrl}/${selectedReel.mediaKey}.mp4`}
                    download={`${selectedReel.id}.mp4`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-ink)] transition-opacity hover:opacity-90"
                  >
                    <Download className="h-4 w-4" />
                    <span>{az.downloadReel}</span>
                  </a>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyCaption(selectedReel)}
                    className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    {copiedId === selectedReel.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <span>{az.copiedCaption}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>{az.copyCaption}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleShare(selectedReel)}
                    className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>{az.shareReel}</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      toggleBookmark({
                        id: `azkar:${selectedReel.id}`,
                        kind: "topic",
                        title: getTitle(selectedReel),
                        subtitle: getSource(selectedReel),
                        href: `/azkar#${selectedReel.id}`,
                      })
                    }
                    className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                      hydrated && isBookmarked(`azkar:${selectedReel.id}`)
                        ? "border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--gold)]"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--gold)]"
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    <span>
                      {hydrated && isBookmarked(`azkar:${selectedReel.id}`)
                        ? messages.prophet.bookmarked
                        : messages.prophet.bookmark}
                    </span>
                  </button>

                  {selectedReel.prophetSlug && (
                    <Link
                      href={`/${locale}/prophets/${selectedReel.prophetSlug}`}
                      className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent)] hover:border-[var(--accent)]"
                    >
                      <span>{az.readProphetStory}</span>
                      <ForwardArrow className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
