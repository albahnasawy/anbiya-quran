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
  Loader2,
  Pause,
  Play,
  PlayCircle,
  Share2,
  Volume2,
  X,
} from "lucide-react";
import type { Messages } from "@/lib/i18n";
import type { AzkarReelCategory, AzkarReelItem, AzkarReelsData, Locale } from "@/types/corpus";
import { useApp } from "@/components/providers/AppProvider";

type ReelReciterKey = "alafasy" | "husary" | "abdulbasit" | "minshawi";

const REEL_RECITERS: readonly {
  key: ReelReciterKey;
  nameAr: string;
  nameEn: string;
  everyAyahFolder: string;
}[] = [
  { key: "alafasy", nameAr: "مشاري العفاسي", nameEn: "Mishary Alafasy", everyAyahFolder: "Alafasy_128kbps" },
  { key: "husary", nameAr: "محمود خليل الحصري", nameEn: "Mahmoud Al-Husary", everyAyahFolder: "Husary_128kbps" },
  { key: "abdulbasit", nameAr: "عبد الباسط عبد الصمد", nameEn: "Abdul Basit", everyAyahFolder: "Abdul_Basit_Murattal_192kbps" },
  { key: "minshawi", nameAr: "محمد صديق المنشاوي", nameEn: "Muhammad Al-Minshawi", everyAyahFolder: "Minshawy_Murattal_128kbps" },
];

interface AzkarReelsClientProps {
  locale: Locale;
  messages: Messages;
  data: AzkarReelsData;
  cdnBaseUrl: string;
  initialReelId?: string;
}

export function AzkarReelsClient({
  locale,
  messages,
  data,
  cdnBaseUrl,
  initialReelId,
}: AzkarReelsClientProps) {
  const { hydrated, isBookmarked, toggleBookmark } = useApp();
  const [category, setCategory] = useState<"all" | AzkarReelCategory>("all");
  const [selectedReel, setSelectedReel] = useState<AzkarReelItem | null>(() =>
    initialReelId ? data.reels.find((r) => r.id === initialReelId) ?? null : null
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sharingId, setSharingId] = useState<string | null>(null);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [selectedReciter, setSelectedReciter] = useState<ReelReciterKey>("alafasy");
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioTrackIdx, setAudioTrackIdx] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeFetchAbortRef = useRef<AbortController | null>(null);
  const fileCacheRef = useRef<Map<string, File>>(new Map());
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isRtl = locale === "ar" || locale === "ur";
  const ForwardArrow = isRtl ? ArrowLeft : ArrowRight;
  const az = messages.azkar;

  const categories: Array<{ id: "all" | AzkarReelCategory; label: string }> = [
    { id: "all", label: az.catAll },
    { id: "prophets-duas", label: az.catProphetsDuas },
    { id: "counter", label: az.catCounter },
    { id: "patience", label: az.catPatience },
    { id: "morning", label: az.catMorning },
    { id: "evening", label: az.catEvening },
    { id: "sleep", label: az.catSleep },
    { id: "tasbih", label: az.catTasbih },
  ];

  const hasMultiReciter = (reel: AzkarReelItem) =>
    reel.multiReciter !== false &&
    reel.audioUrls.some((u) => u.includes("/Alafasy_128kbps/"));

  const categoryLabel = (cat: AzkarReelCategory) =>
    categories.find((c) => c.id === cat)?.label || cat;

  const filteredReels = useMemo(
    () =>
      category === "all"
        ? data.reels
        : data.reels.filter((r) => r.category === category),
    [data.reels, category]
  );

  // Clean up audio & abort any in-flight share/download when modal closes or switches
  useEffect(() => {
    setIsPlayingAudio(false);
    setAudioTrackIdx(0);
    setShareFeedback(null);
    if (activeFetchAbortRef.current) {
      activeFetchAbortRef.current.abort();
      activeFetchAbortRef.current = null;
    }
    setSharingId(null);
    setDownloadingId(null);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, [selectedReel, selectedReciter]);

  useEffect(() => {
    return () => {
      if (activeFetchAbortRef.current) {
        activeFetchAbortRef.current.abort();
      }
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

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
    return `${base}\n\n${reel.hashtags.join(" ")}`;
  }

  function getReelVideoUrl(reel: AzkarReelItem, reciter: ReelReciterKey) {
    if (reciter === "alafasy" || !hasMultiReciter(reel)) {
      return `${cdnBaseUrl}/${reel.mediaKey}.mp4`;
    }
    return `${cdnBaseUrl}/${reciter}/${reel.mediaKey}.mp4`;
  }

  function getReelFilename(reel: AzkarReelItem, reciter: ReelReciterKey) {
    if (reciter === "alafasy" || !hasMultiReciter(reel)) {
      return `${reel.id}.mp4`;
    }
    return `${reel.id}-${reciter}.mp4`;
  }

  function getAudioUrlForReciter(url: string, reciter: ReelReciterKey) {
    if (!url.includes("/Alafasy_128kbps/")) return url;
    const folder =
      REEL_RECITERS.find((r) => r.key === reciter)?.everyAyahFolder ?? "Alafasy_128kbps";
    return url.replace("Alafasy_128kbps", folder);
  }

  function showFeedback(msg: string) {
    setShareFeedback(msg);
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(() => setShareFeedback(null), 3500);
  }

  function getReelPageUrl(reel: AzkarReelItem) {
    const origin =
      typeof window !== "undefined" && window.location.origin
        ? window.location.origin
        : "https://anbiya-quran.vercel.app";
    return `${origin}/${locale}/azkar/${reel.id}`;
  }

  function supportsNativeVideoShare(): boolean {
    if (typeof navigator === "undefined" || typeof navigator.canShare !== "function") {
      return false;
    }
    try {
      const probe = new File([""], "reel.mp4", { type: "video/mp4" });
      return navigator.canShare({ files: [probe] });
    } catch {
      return false;
    }
  }

  async function fetchReelFile(
    reel: AzkarReelItem,
    timeoutMs = 10000
  ): Promise<File> {
    const cacheKey = `${reel.id}:${selectedReciter}`;
    const cached = fileCacheRef.current.get(cacheKey);
    if (cached) return cached;

    if (activeFetchAbortRef.current) {
      activeFetchAbortRef.current.abort();
    }
    const controller = new AbortController();
    activeFetchAbortRef.current = controller;
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);

    try {
      const primaryUrl = getReelVideoUrl(reel, selectedReciter);
      let res = await fetch(primaryUrl, { signal: controller.signal });

      // Fallback to default Alafasy video if alternate reciter file isn't uploaded yet
      if (!res.ok && selectedReciter !== "alafasy") {
        res = await fetch(getReelVideoUrl(reel, "alafasy"), {
          signal: controller.signal,
        });
      }
      if (!res.ok) {
        throw new Error(`Failed to fetch reel video (${res.status})`);
      }
      const blob = await res.blob();
      const file = new File([blob], getReelFilename(reel, selectedReciter), {
        type: "video/mp4",
      });

      // Keep cache tiny (max 2 files) so memory stays fast & light
      if (fileCacheRef.current.size >= 2) {
        const oldestKey = fileCacheRef.current.keys().next().value;
        if (oldestKey) fileCacheRef.current.delete(oldestKey);
      }
      fileCacheRef.current.set(cacheKey, file);
      return file;
    } catch (err) {
      if (timedOut) {
        throw new Error("FETCH_TIMEOUT");
      }
      throw err;
    } finally {
      clearTimeout(timer);
      if (activeFetchAbortRef.current === controller) {
        activeFetchAbortRef.current = null;
      }
    }
  }

  function triggerBlobDownload(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function copyTextReliable(text: string): Promise<boolean> {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fall through to legacy textarea copy
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }

  async function handleDownload(reel: AzkarReelItem) {
    if (!cdnBaseUrl || downloadingId === reel.id) return;
    setDownloadingId(reel.id);
    try {
      const file = await fetchReelFile(reel, 15000);
      triggerBlobDownload(file, getReelFilename(reel, selectedReciter));
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        // User switched/closed or timed out — open direct link as fast fallback
        window.open(getReelVideoUrl(reel, selectedReciter), "_blank", "noopener,noreferrer");
      } else {
        window.open(getReelVideoUrl(reel, selectedReciter), "_blank", "noopener,noreferrer");
      }
    } finally {
      setDownloadingId(null);
    }
  }

  async function handleCopyCaption(reel: AzkarReelItem) {
    const ok = await copyTextReliable(getCaption(reel));
    if (ok) {
      setCopiedId(reel.id);
      setTimeout(() => setCopiedId((prev) => (prev === reel.id ? null : prev)), 2000);
    }
  }

  async function handleShare(reel: AzkarReelItem) {
    if (sharingId === reel.id) return;

    const pageUrl = getReelPageUrl(reel);
    const caption = getCaption(reel);
    const title = getTitle(reel);

    // 1. If device doesn't support video file sharing (e.g. desktop / some browsers),
    //    never waste time downloading the MP4 — share text+URL natively or copy immediately.
    if (!cdnBaseUrl || !supportsNativeVideoShare()) {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        try {
          await navigator.share({ title, text: caption, url: pageUrl });
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === "AbortError") return;
        }
      }
      await copyTextReliable(`${caption}\n${pageUrl}`);
      setCopiedId(reel.id);
      setTimeout(() => setCopiedId((prev) => (prev === reel.id ? null : prev)), 2000);
      showFeedback(
        isRtl
          ? "تم نسخ الوصف والرابط — الصقه في فيسبوك أو X أو واتساب"
          : "Caption & link copied — paste it into Facebook, X, or WhatsApp"
      );
      return;
    }

    // 2. Mobile device with native file share support:
    //    Pass files: [file] ONLY (no text/title) so TikTok, Instagram Reels, and YouTube Shorts
    //    appear reliably in Android/iOS Share Sheets, while copying caption to clipboard.
    setSharingId(reel.id);
    try {
      const file = await fetchReelFile(reel, 8000);
      void copyTextReliable(caption);
      await navigator.share({
        files: [file],
      });
      showFeedback(
        isRtl
          ? "تم نسخ الوصف والهاشتاجات — الصقهم داخل التطبيق بعد اختياره"
          : "Caption & hashtags copied — paste them inside the app"
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      if (err instanceof Error && err.message === "FETCH_TIMEOUT") {
        await copyTextReliable(`${caption}\n${pageUrl}`);
        showFeedback(
          isRtl
            ? "حجم الفيديو كبير أو الاتصال بطيء — تم نسخ الوصف والرابط. استخدم «تحميل MP4» لرفعه كريل"
            : "Video is large or connection is slow — caption & link copied. Use Download MP4 to post as a Reel"
        );
        return;
      }
      // If user-gesture expired during download (NotAllowedError):
      // File is now cached, so the very next tap opens native share in 0ms!
      if (err instanceof DOMException && err.name === "NotAllowedError") {
        showFeedback(
          isRtl
            ? "تم تجهيز الفيديو! اضغط «مشاركة» مرة أخرى لإرسال الفيديو فوراً"
            : "Video ready! Tap Share once more to send the video immediately"
        );
        return;
      }
      // Fallback to text+link share or copy
      try {
        await navigator.share({ title, text: caption, url: pageUrl });
      } catch {
        await copyTextReliable(`${caption}\n${pageUrl}`);
        showFeedback(
          isRtl
            ? "تم نسخ الوصف والرابط للمشاركة السريعة"
            : "Caption & link copied for quick sharing"
        );
      }
    } finally {
      setSharingId(null);
    }
  }

  function getDirectShareUrls(reel: AzkarReelItem) {
    const pageUrl = getReelPageUrl(reel);
    const caption = getCaption(reel);
    const encodedUrl = encodeURIComponent(pageUrl);
    const encodedText = encodeURIComponent(`${caption}\n\n${pageUrl}`);
    const encodedShort = encodeURIComponent(caption);
    return {
      whatsapp: `https://wa.me/?text=${encodedText}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedShort}`,
      x: `https://twitter.com/intent/tweet?text=${encodedShort}&url=${encodedUrl}`,
      telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodedShort}`,
    };
  }

  function toggleAudioPreview(reel: AzkarReelItem) {
    const audio = audioRef.current;
    if (!audio || reel.audioUrls.length === 0) return;
    if (isPlayingAudio) {
      audio.pause();
      setIsPlayingAudio(false);
    } else {
      const rawUrl = reel.audioUrls[audioTrackIdx] || reel.audioUrls[0];
      audio.src = getAudioUrlForReciter(rawUrl, selectedReciter);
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
        audio.src = getAudioUrlForReciter(reel.audioUrls[nextIdx], selectedReciter);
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

      {/* 9:16 Vertical Reels Grid — exact QCF V2 WebP posters, ZERO video preloading */}
      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filteredReels.map((reel) => {
          const posterUrl = cdnBaseUrl
            ? `${cdnBaseUrl}/${reel.mediaKey}.webp`
            : `/reels-posters/${reel.mediaKey}.webp`;

          return (
            <button
              key={reel.id}
              id={reel.id}
              type="button"
              onClick={() => setSelectedReel(reel)}
              className="group relative flex aspect-[9/16] w-full flex-col justify-between overflow-hidden rounded-3xl border border-[var(--border)] bg-[#0b2f21] p-4 text-start shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={posterUrl}
                alt={getTitle(reel)}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/35" />

              {/* Top metadata */}
              <div className="relative z-10 flex w-full items-center justify-between gap-2">
                <span className="rounded-full border border-white/25 bg-black/45 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
                  {categoryLabel(reel.category)}
                </span>
                <span
                  dir="ltr"
                  className="rounded-full bg-black/50 px-2 py-0.5 text-[11px] font-bold text-white tabular-nums backdrop-blur-sm"
                >
                  {reel.durationSec}s
                </span>
              </div>

              {/* Bottom title & play trigger */}
              <div className="relative z-10 mt-auto flex w-full items-end justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-base font-bold text-white">
                    {getTitle(reel)}
                  </h2>
                  <p className="mt-0.5 truncate text-xs font-medium text-white/85">
                    {getSource(reel)}
                  </p>
                </div>
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/40 bg-white/20 text-white backdrop-blur-sm transition-transform group-hover:scale-105">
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
                  key={`${selectedReel.id}-${selectedReciter}`}
                  controls
                  playsInline
                  preload="none"
                  poster={`${cdnBaseUrl}/${selectedReel.mediaKey}.webp`}
                  src={getReelVideoUrl(selectedReel, selectedReciter)}
                  className="aspect-[9/16] w-full rounded-2xl border border-[var(--border)] bg-black object-cover"
                />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={`/reels-posters/${selectedReel.mediaKey}.webp`}
                  alt={getTitle(selectedReel)}
                  className="aspect-[9/16] w-full rounded-2xl border border-[var(--border)] object-cover shadow-sm"
                />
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

                {hasMultiReciter(selectedReel) && (
                  <div className="space-y-2 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
                      <Volume2 className="h-3.5 w-3.5 text-[var(--accent)]" />
                      <span>{messages.audio.reciterLabel}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {REEL_RECITERS.map((r) => {
                        const active = selectedReciter === r.key;
                        return (
                          <button
                            key={r.key}
                            type="button"
                            onClick={() => setSelectedReciter(r.key)}
                            className={`inline-flex min-h-[36px] items-center justify-center rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                              active
                                ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                                : "border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
                            }`}
                          >
                            {isRtl ? r.nameAr : r.nameEn}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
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
                  <button
                    type="button"
                    onClick={() => handleDownload(selectedReel)}
                    disabled={downloadingId === selectedReel.id}
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-ink)] transition-opacity hover:opacity-90 disabled:opacity-60"
                  >
                    {downloadingId === selectedReel.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    <span>{az.downloadReel}</span>
                  </button>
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
                    disabled={sharingId === selectedReel.id}
                    className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-60"
                  >
                    {sharingId === selectedReel.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Share2 className="h-3.5 w-3.5" />
                    )}
                    <span>{az.shareReel}</span>
                  </button>
                </div>

                {/* Instant zero-hang direct platform link share buttons */}
                {(() => {
                  const urls = getDirectShareUrls(selectedReel);
                  return (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-medium text-[var(--ink-muted)]">
                        {isRtl
                          ? "مشاركة رابط الريل (بصورة الريل والوصف):"
                          : "Share reel link (with reel poster & caption):"}
                      </p>
                      <div className="grid grid-cols-4 gap-1.5">
                        <a
                          href={urls.whatsapp}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[34px] items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 text-[11px] font-semibold text-[var(--ink-muted)] transition-colors hover:border-[#25D366] hover:text-[#25D366]"
                        >
                          WhatsApp
                        </a>
                        <a
                          href={urls.facebook}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[34px] items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 text-[11px] font-semibold text-[var(--ink-muted)] transition-colors hover:border-[#1877F2] hover:text-[#1877F2]"
                        >
                          Facebook
                        </a>
                        <a
                          href={urls.x}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[34px] items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 text-[11px] font-semibold text-[var(--ink-muted)] transition-colors hover:border-[var(--ink)] hover:text-[var(--ink)]"
                        >
                          X
                        </a>
                        <a
                          href={urls.telegram}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[34px] items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 text-[11px] font-semibold text-[var(--ink-muted)] transition-colors hover:border-[#26A5E4] hover:text-[#26A5E4]"
                        >
                          Telegram
                        </a>
                      </div>
                    </div>
                  );
                })()}

                {shareFeedback && (
                  <p
                    role="status"
                    className="rounded-xl border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-3 py-2 text-center text-xs font-semibold text-[var(--accent)]"
                  >
                    {shareFeedback}
                  </p>
                )}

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
