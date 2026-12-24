"use client";

import React, { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, ChevronDown, Search, Sparkles } from "lucide-react";
import { normalizeArabic, toArabicIndicDigits } from "@/lib/arabic-normalize";
import { SURAH_NAME_EN } from "@/lib/surah-names-en";
import type { Messages } from "@/lib/i18n";
import type { Locale, QuranTopicVolume } from "@/types/corpus";
import { useApp } from "@/components/providers/AppProvider";
import { PassageCard } from "@/components/reading/PassageCard";

interface TopicVolumeClientProps {
  locale: Locale;
  messages: Messages;
  volume: QuranTopicVolume;
}

const PAGE_SIZE = 12;

export function TopicVolumeClient({ locale, messages, volume }: TopicVolumeClientProps) {
  const { hydrated, isBookmarked, toggleBookmark } = useApp();
  const [activeSectionId, setActiveSectionId] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(12);
  const [openPassageIds, setOpenPassageIds] = useState<Set<string>>(() => {
    const first = volume.sections.find((s) => s.passages.length > 0)?.passages[0]?.id;
    return first ? new Set([first]) : new Set();
  });
  const [, startTransition] = useTransition();

  const t = messages.topics;
  const isRtl = locale === "ar" || locale === "ur";
  const BackArrow = isRtl ? ArrowRight : ArrowLeft;
  const formatNum = (n: number) => n.toLocaleString("en-US");

  const volTitle = t.volumes[volume.id as keyof typeof t.volumes]?.title || volume.title;
  const volDesc = t.volumes[volume.id as keyof typeof t.volumes]?.desc || volume.description;
  const getSecTitle = (secId: string, fallback: string) =>
    t.sections[secId as keyof typeof t.sections] || fallback;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reqSec = params.get("section");
    if (reqSec && volume.sections.some((s) => s.id === reqSec)) {
      setActiveSectionId(reqSec);
    }
  }, [volume.sections]);

  const handleSelectSection = (secId: string) => {
    startTransition(() => {
      setActiveSectionId(secId);
      setVisibleCount(PAGE_SIZE);
      const targetFirst = volume.sections
        .filter((s) => secId === "all" || s.id === secId)
        .find((s) => s.passages.length > 0)?.passages[0]?.id;
      setOpenPassageIds(targetFirst ? new Set([targetFirst]) : new Set());
    });
  };

  function togglePassage(id: string) {
    setOpenPassageIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAllVisible() {
    const visibleIds = visibleItems.map((i) => i.passage.id);
    const allOpen = visibleIds.length > 0 && visibleIds.every((id) => openPassageIds.has(id));
    if (allOpen) {
      setOpenPassageIds(new Set());
    } else {
      setOpenPassageIds(new Set(visibleIds));
    }
  }

  // Pre-compute normalized search text once per volume for instant filtering
  const indexedItems = useMemo(() => {
    const list: Array<{
      sectionId: string;
      sectionTitle: string;
      searchText: string;
      passage: QuranTopicVolume["sections"][number]["passages"][number];
    }> = [];

    for (const sec of volume.sections) {
      for (const ps of sec.passages) {
        list.push({
          sectionId: sec.id,
          sectionTitle: sec.title,
          searchText: normalizeArabic(
            `${ps.surahName} ${sec.title} ${ps.verses.map((v) => v.textUthmani).join(" ")}`
          ),
          passage: ps,
        });
      }
    }
    return list;
  }, [volume]);

  const filteredItems = useMemo(() => {
    const normQ = normalizeArabic(query);
    return indexedItems.filter((item) => {
      if (activeSectionId !== "all" && item.sectionId !== activeSectionId) return false;
      if (normQ && !item.searchText.includes(normQ)) return false;
      return true;
    });
  }, [indexedItems, activeSectionId, query]);

  const visibleItems = filteredItems.slice(0, visibleCount);
  const hasMore = visibleCount < filteredItems.length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="editorial-card rounded-3xl p-6 sm:p-8">
        <div className="mb-4">
          <Link
            href={`/${locale}/topics`}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <BackArrow className="h-3.5 w-3.5" />
            <span>{messages.nav.topics}</span>
          </Link>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl space-y-2">
            <span className="font-kufi inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
              <Sparkles className="h-3.5 w-3.5" />
              {messages.nav.topics}
            </span>
            <h1
              className={`text-3xl font-bold text-[var(--ink)] sm:text-4xl ${
                isRtl ? "font-calligraphy" : ""
              }`}
            >
              {volTitle}
            </h1>
            <p
              className={
                isRtl
                  ? "arabic-prose text-[var(--ink-muted)]"
                  : "text-sm leading-relaxed text-[var(--ink-muted)]"
              }
            >
              {volDesc}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-xs font-bold text-[var(--accent)]">
            {formatNum(volume.sectionsCount)}{" "}
            {volume.sectionsCount === 1 ? t.sectionSingular : t.sectionPlural} •{" "}
            {formatNum(volume.versesCount)} {t.versesLabel} •{" "}
            {formatNum(volume.surahsCount)} {t.surahsLabel}
          </div>
        </div>
      </section>

      {/* Sub-topic Filter & Search Bar */}
      <div className="sticky top-[74px] z-30 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-sm">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            <button
              type="button"
              onClick={() => handleSelectSection("all")}
              className={`inline-flex min-h-[36px] shrink-0 items-center rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeSectionId === "all"
                  ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                  : "border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              {messages.phase4.allTopics} ({formatNum(volume.versesCount)})
            </button>
            {volume.sections.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => handleSelectSection(sec.id)}
                className={`inline-flex min-h-[36px] shrink-0 items-center rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  activeSectionId === sec.id
                    ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                    : "border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                {isRtl ? toArabicIndicDigits(sec.order) : sec.order}.{" "}
                {getSecTitle(sec.id, sec.title)} ({formatNum(sec.versesCount)})
              </button>
            ))}
          </div>

          <div className="relative min-w-[200px] lg:w-64">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder={messages.phase4.searchPlaceholder}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] py-1.5 ps-8 pe-3 text-xs text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Passages (collapsible accordion cards like Prophets — only first open by default) */}
      {visibleItems.length === 0 ? (
        <div className="editorial-card flex flex-col items-center justify-center gap-2 rounded-2xl p-12 text-center">
          <BookOpen className="h-7 w-7 text-[var(--ink-muted)] opacity-60" />
          <p className="text-sm font-semibold text-[var(--ink)]">
            {messages.ui.noSearchResultsTitle}
          </p>
        </div>
      ) : (
        <section className="space-y-3">
          {visibleItems.length > 1 && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={toggleAllVisible}
                className="inline-flex min-h-[36px] items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                {visibleItems.every((i) => openPassageIds.has(i.passage.id))
                  ? messages.ui.collapseAll
                  : messages.ui.expandAll}
              </button>
            </div>
          )}

          {visibleItems.map((item) => {
            const isOpen = openPassageIds.has(item.passage.id);
            return (
              <div key={item.passage.id} className="space-y-2">
                <button
                  type="button"
                  onClick={() => togglePassage(item.passage.id)}
                  aria-expanded={isOpen}
                  className={`flex min-h-[48px] w-full flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-start transition-colors ${
                    isOpen
                      ? "border-[var(--accent)]/50 bg-[var(--accent-soft)]/50"
                      : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]/50"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[var(--gold-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--gold)]">
                      {getSecTitle(item.sectionId, item.sectionTitle)}
                    </span>
                    {isRtl ? (
                      <>
                        <span lang="ar" dir="rtl" className="text-sm font-bold text-[var(--ink)]">
                          سورة {item.passage.surahName}
                        </span>
                        <span lang="ar" dir="rtl" className="text-xs font-medium text-[var(--ink-muted)]">
                          {item.passage.ayahRangeLabel}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-sm font-bold text-[var(--ink)]">
                          {SURAH_NAME_EN[item.passage.surahNumber] || item.passage.surahName}
                        </span>
                        <span dir="ltr" className="text-xs font-medium text-[var(--ink-muted)] tabular-nums">
                          {item.passage.ayahStart === item.passage.ayahEnd
                            ? `${item.passage.surahNumber}:${item.passage.ayahStart}`
                            : `${item.passage.surahNumber}:${item.passage.ayahStart}–${item.passage.ayahEnd}`}
                          {" · "}
                          {formatNum(item.passage.verses.length)} {messages.ui.versesCount}
                        </span>
                      </>
                    )}
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform ${
                      isOpen ? "rotate-180 text-[var(--accent)]" : ""
                    }`}
                  />
                </button>

                {isOpen && (
                  <PassageCard
                    passage={item.passage}
                    locale={locale}
                    messages={messages}
                    bookmarked={hydrated && isBookmarked(`passage:${item.passage.id}`)}
                    onToggleBookmark={() =>
                      toggleBookmark({
                        id: `passage:${item.passage.id}`,
                        kind: "topic",
                        title: getSecTitle(item.sectionId, item.sectionTitle),
                        subtitle: `سورة ${item.passage.surahName} (${item.passage.ayahRangeLabel})`,
                        href: `/topics/${volume.id}#${item.passage.id}`,
                      })
                    }
                  />
                )}
              </div>
            );
          })}

          {hasMore && (
            <div className="flex justify-center pt-4">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-6 py-2.5 text-sm font-semibold text-[var(--ink)] shadow-sm transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <ChevronDown className="h-4 w-4" />
                <span>
                  {t.loadMore} ({formatNum(filteredItems.length - visibleCount)}{" "}
                  {t.remainingPassages})
                </span>
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
