"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, Scale, Search } from "lucide-react";
import { normalizeArabic, toArabicIndicDigits } from "@/lib/arabic-normalize";
import type { Messages } from "@/lib/i18n";
import type { LegislationsData, Locale } from "@/types/corpus";
import { useApp } from "@/components/providers/AppProvider";
import { PassageCard } from "@/components/reading/PassageCard";

interface LegislationsClientProps {
  locale: Locale;
  messages: Messages;
  data: LegislationsData;
}

export function LegislationsClient({ locale, messages, data }: LegislationsClientProps) {
  const { hydrated, isBookmarked, toggleBookmark } = useApp();
  const [selectedTopic, setSelectedTopic] = useState<string>("all");
  const [selectedProphet, setSelectedProphet] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [openSectionIds, setOpenSectionIds] = useState<Set<string>>(() => {
    const first = data.sections[0]?.id;
    return first ? new Set([first]) : new Set();
  });

  const isFiltering =
    selectedTopic !== "all" || selectedProphet !== "all" || query.trim().length > 0;

  function toggleSection(id: string) {
    setOpenSectionIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAllSections() {
    if (openSectionIds.size >= filteredSections.length) {
      setOpenSectionIds(new Set());
    } else {
      setOpenSectionIds(new Set(filteredSections.map((s) => s.id)));
    }
  }

  const isRtl = locale === "ar" || locale === "ur";
  const formatNum = (n: number) => n.toLocaleString("en-US");

  const topics = useMemo(() => {
    const set = new Set<string>();
    for (const sec of data.sections) {
      for (const e of sec.entries) set.add(e.topicCategory);
    }
    return Array.from(set);
  }, [data.sections]);

  const prophetsInData = useMemo(() => {
    const set = new Set<string>();
    for (const sec of data.sections) {
      for (const s of sec.sectionProphets) set.add(s);
    }
    return Array.from(set);
  }, [data.sections]);

  const filteredSections = useMemo(() => {
    const normQ = normalizeArabic(query);
    return data.sections
      .map((sec) => {
        const entries = sec.entries.filter((entry) => {
          if (selectedTopic !== "all" && entry.topicCategory !== selectedTopic) return false;
          if (selectedProphet !== "all" && !entry.linkedProphets.includes(selectedProphet)) {
            return false;
          }
          if (normQ) {
            const hay = normalizeArabic(
              `${entry.title} ${entry.summary} ${sec.title} ${entry.passages
                .flatMap((p) => p.verses.map((v) => v.textUthmani))
                .join(" ")}`
            );
            if (!hay.includes(normQ)) return false;
          }
          return true;
        });
        return { ...sec, entries };
      })
      .filter((sec) => sec.entries.length > 0);
  }, [data.sections, selectedTopic, selectedProphet, query]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="editorial-card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl space-y-2">
            <span className="font-kufi inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
              <Scale className="h-3.5 w-3.5" />
              {messages.nav.legislations}
            </span>
            <h1 className="font-calligraphy text-3xl font-bold text-[var(--ink)] sm:text-4xl">
              {data.title}
            </h1>
            <p
              className={
                isRtl
                  ? "arabic-prose text-[var(--ink-muted)]"
                  : "text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base"
              }
            >
              {data.methodologyText}
            </p>
          </div>

          {locale === "ar" ? (
            <div
              lang="ar"
              dir="rtl"
              className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-xs font-bold text-[var(--accent)] tabular-nums"
            >
              {formatNum(data.declaredStats.sectionsCount)} قسماً •{" "}
              {formatNum(data.declaredStats.entriesCount)} بنداً •{" "}
              {formatNum(data.declaredStats.versesCount)} آية
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-xs font-bold text-[var(--accent)] tabular-nums">
              {formatNum(data.declaredStats.sectionsCount)} {messages.topics.sectionPlural} •{" "}
              {formatNum(data.declaredStats.versesCount)} {messages.ui.versesCount}
            </div>
          )}
        </div>

        {/* Filters */}
        <div className="mt-6 space-y-3 border-t border-[var(--border)] pt-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={messages.phase4.searchPlaceholder}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] py-2 ps-9 pe-3 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <select
              value={selectedProphet}
              onChange={(e) => setSelectedProphet(e.target.value)}
              className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-medium text-[var(--ink)] sm:text-sm"
            >
              <option value="all">{messages.phase4.allProphets}</option>
              {prophetsInData.map((slug) => (
                <option key={slug} value={slug}>
                  {messages.prophets[slug as keyof typeof messages.prophets] || slug}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Sticky Topics Bar */}
      <div className="sticky top-[74px] z-30 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/95 p-3 shadow-sm backdrop-blur-md">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setSelectedTopic("all")}
            className={`inline-flex min-h-[36px] shrink-0 items-center rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
              selectedTopic === "all"
                ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                : "border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            {messages.phase4.allTopics}
          </button>
          {topics.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => {
                setSelectedTopic(topic);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className={`inline-flex min-h-[36px] shrink-0 items-center rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                selectedTopic === topic
                  ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                  : "border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              {topic}
            </button>
          ))}
        </div>
      </div>

      {/* Sections Controls */}
      {!isFiltering && filteredSections.length > 1 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={toggleAllSections}
            className="inline-flex min-h-[36px] items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            {openSectionIds.size >= filteredSections.length
              ? messages.ui.collapseAll
              : messages.ui.expandAll}
          </button>
        </div>
      )}

      {/* Sections & Entries */}
      <section className="space-y-4">
        {filteredSections.map((sec) => {
          const isOpen = isFiltering || openSectionIds.has(sec.id);
          return (
            <div key={sec.id} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
                <button
                  type="button"
                  onClick={() => toggleSection(sec.id)}
                  aria-expanded={isOpen}
                  className="flex min-h-[36px] flex-1 items-center justify-between gap-3 text-start"
                >
                  <h2 className="text-lg font-bold text-[var(--ink)] sm:text-xl">
                    <span className="text-[var(--accent)]">
                      {isRtl ? toArabicIndicDigits(sec.order) : sec.order}.{" "}
                    </span>
                    {sec.title}
                    <span className="ms-2 text-xs font-medium text-[var(--ink-muted)]">
                      ({formatNum(sec.entries.length)})
                    </span>
                  </h2>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform ${
                      isOpen ? "rotate-180 text-[var(--accent)]" : ""
                    }`}
                  />
                </button>
                {sec.sectionProphets.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {sec.sectionProphets.map((slug) => (
                      <Link
                        key={slug}
                        href={`/${locale}/prophets/${slug}`}
                        className="inline-flex min-h-[36px] items-center rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent)] hover:underline"
                      >
                        {messages.prophets[slug as keyof typeof messages.prophets] || slug}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {isOpen && (
                <div className="space-y-4">
                  {sec.entries.map((entry) => (
                    <article
                      key={entry.id}
                      id={entry.id}
                      className="editorial-card scroll-mt-24 space-y-4 rounded-2xl p-6"
                    >
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-xl font-bold text-[var(--ink)]">{entry.title}</h3>
                          <span className="rounded-full bg-[var(--gold-soft)] px-3 py-1 text-xs font-semibold text-[var(--gold)]">
                            {entry.topicCategory}
                          </span>
                        </div>
                        <p
                          className={
                            isRtl
                              ? "arabic-prose text-[var(--ink-muted)]"
                              : "text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base"
                          }
                        >
                          {entry.summary}
                        </p>
                      </div>

                      <div className="space-y-3">
                        {entry.passages.map((ps) => (
                          <PassageCard
                            key={ps.id}
                            passage={ps}
                            locale={locale}
                            messages={messages}
                            bookmarked={hydrated && isBookmarked(`passage:${ps.id}`)}
                            onToggleBookmark={() =>
                              toggleBookmark({
                                id: `passage:${ps.id}`,
                                kind: "legislation",
                                title: entry.title,
                                subtitle: `سورة ${ps.surahName} (${ps.ayahRangeLabel})`,
                                href: `/legislations#${entry.id}`,
                              })
                            }
                          />
                        ))}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}
