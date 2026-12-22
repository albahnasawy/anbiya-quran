"use client";

import React, { useMemo, useState } from "react";
import { BookOpen, ChevronDown, Search, Sparkles } from "lucide-react";
import { normalizeArabic, toArabicIndicDigits } from "@/lib/arabic-normalize";
import type { Messages } from "@/lib/i18n";
import type { Locale, QuranTopicsData } from "@/types/corpus";
import { useApp } from "@/components/providers/AppProvider";
import { PassageCard } from "@/components/reading/PassageCard";

interface TopicsClientProps {
  locale: Locale;
  messages: Messages;
  data: QuranTopicsData;
}

const PAGE_SIZE = 24;

export function TopicsClient({ locale, messages, data }: TopicsClientProps) {
  const { hydrated, isBookmarked, toggleBookmark } = useApp();
  const [activeVolId, setActiveVolId] = useState<string>(data.volumes[0]?.id || "creed");
  const [activeSectionId, setActiveSectionId] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const t = messages.topics;
  const isRtl = locale === "ar" || locale === "ur";
  const formatNum = (n: number) => n.toLocaleString("en-US");

  const getVolTitle = (volId: string, fallback: string) =>
    t.volumes[volId as keyof typeof t.volumes]?.title || fallback;
  const getVolDesc = (volId: string, fallback: string) =>
    t.volumes[volId as keyof typeof t.volumes]?.desc || fallback;
  const getSecTitle = (secId: string, fallback: string) =>
    t.sections[secId as keyof typeof t.sections] || fallback;

  const activeVolume = useMemo(
    () => data.volumes.find((v) => v.id === activeVolId) || data.volumes[0],
    [data.volumes, activeVolId]
  );

  const handleSelectVolume = (volId: string) => {
    setActiveVolId(volId);
    setActiveSectionId("all");
    setVisibleCount(PAGE_SIZE);
  };

  const handleSelectSection = (secId: string) => {
    setActiveSectionId(secId);
    setVisibleCount(PAGE_SIZE);
  };

  const filteredItems = useMemo(() => {
    if (!activeVolume) return [];
    const normQ = normalizeArabic(query);
    const list: Array<{
      sectionId: string;
      sectionTitle: string;
      passage: (typeof activeVolume.sections)[number]["passages"][number];
    }> = [];

    for (const sec of activeVolume.sections) {
      if (activeSectionId !== "all" && sec.id !== activeSectionId) continue;
      for (const ps of sec.passages) {
        if (normQ) {
          const hay = normalizeArabic(
            `${ps.surahName} ${sec.title} ${ps.verses.map((v) => v.textUthmani).join(" ")}`
          );
          if (!hay.includes(normQ)) continue;
        }
        list.push({ sectionId: sec.id, sectionTitle: sec.title, passage: ps });
      }
    }
    return list;
  }, [activeVolume, activeSectionId, query]);

  const visibleItems = filteredItems.slice(0, visibleCount);
  const hasMore = visibleCount < filteredItems.length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="editorial-card rounded-3xl p-6 sm:p-8">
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
              {t.pageTitle}
            </h1>
            <p
              className={isRtl ? "arabic-prose text-[var(--ink-muted)]" : "text-sm leading-relaxed text-[var(--ink-muted)]"}
            >
              {activeVolume ? getVolDesc(activeVolume.id, activeVolume.description) : ""}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-xs font-bold text-[var(--accent)]">
            {formatNum(data.totalVolumes)} {t.volumesLabel} • {formatNum(data.totalVerses)} {t.versesLabel}
          </div>
        </div>

        {/* 4 Volume Tabs */}
        <div className="mt-6 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {data.volumes.map((vol) => {
            const active = vol.id === activeVolume?.id;
            return (
              <button
                key={vol.id}
                type="button"
                onClick={() => handleSelectVolume(vol.id)}
                className={`flex flex-col items-start gap-1 rounded-2xl border p-4 text-start transition-all ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent-soft)]/70 shadow-sm"
                    : "border-[var(--border)] bg-[var(--bg)] hover:border-[var(--accent)]/50"
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className={`text-sm font-bold ${
                      active ? "text-[var(--accent)]" : "text-[var(--ink)]"
                    }`}
                  >
                    {getVolTitle(vol.id, vol.title)}
                  </span>
                  <span className="rounded-full bg-[var(--surface)] px-2 py-0.5 text-[11px] font-bold text-[var(--ink-muted)]">
                    {formatNum(vol.versesCount)}
                  </span>
                </div>
                <span className="text-xs text-[var(--ink-muted)]">
                  {formatNum(vol.sectionsCount)}{" "}
                  {vol.sectionsCount === 1 ? t.sectionSingular : t.sectionPlural} •{" "}
                  {formatNum(vol.surahsCount)} {t.surahsLabel}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Sticky Sub-topic & Search Bar */}
      <div className="sticky top-[74px] z-30 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/95 p-3 shadow-sm backdrop-blur-md">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            <button
              type="button"
              onClick={() => handleSelectSection("all")}
              className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeSectionId === "all"
                  ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                  : "border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              {messages.phase4.allTopics} ({formatNum(activeVolume?.versesCount || 0)})
            </button>
            {activeVolume?.sections.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => handleSelectSection(sec.id)}
                className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  activeSectionId === sec.id
                    ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                    : "border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                {isRtl ? toArabicIndicDigits(sec.order) : sec.order}. {getSecTitle(sec.id, sec.title)} ({formatNum(sec.versesCount)})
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

      {/* Passages */}
      {visibleItems.length === 0 ? (
        <div className="editorial-card flex flex-col items-center justify-center gap-2 rounded-2xl p-12 text-center">
          <BookOpen className="h-7 w-7 text-[var(--ink-muted)] opacity-60" />
          <p className="text-sm font-semibold text-[var(--ink)]">{messages.ui.noSearchResultsTitle}</p>
        </div>
      ) : (
        <section className="space-y-4">
          {visibleItems.map((item) => (
            <div key={item.passage.id} className="space-y-1.5">
              <div className="flex items-center gap-2 px-1">
                <span className="rounded-full bg-[var(--gold-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--gold)]">
                  {getSecTitle(item.sectionId, item.sectionTitle)}
                </span>
              </div>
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
                    href: `/topics#${item.passage.id}`,
                  })
                }
              />
            </div>
          ))}

          {hasMore && (
            <div className="flex justify-center pt-4">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-6 py-2.5 text-sm font-semibold text-[var(--ink)] shadow-sm transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <ChevronDown className="h-4 w-4" />
                <span>
                  {t.loadMore} ({formatNum(filteredItems.length - visibleCount)} {t.remainingPassages})
                </span>
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
