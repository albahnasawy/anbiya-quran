"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Clock,
  Compass,
  GitBranch,
  LayoutGrid,
  PlayCircle,
  Scale,
  Search,
  Sparkles,
  Table2,
} from "lucide-react";
import { normalizeArabic, toArabicIndicDigits } from "@/lib/arabic-normalize";
import type { Messages } from "@/lib/i18n";
import type { AnalyticsData, Locale, MasterIndexData, ProphetIndexRow } from "@/types/corpus";
import { useApp } from "@/components/providers/AppProvider";
import { HairlineHeroFigure } from "@/components/ui/HairlineHeroFigure";
import { GeometricDivider } from "@/components/ui/GeometricDivider";

interface ProphetIndexClientProps {
  locale: Locale;
  messages: Messages;
  indexData: MasterIndexData;
  summary: AnalyticsData["summary"];
}

type SortKey = "chronological" | "index" | "mentions" | "storyVerses" | "surahs";

export function ProphetIndexClient({
  locale,
  messages,
  indexData,
  summary,
}: ProphetIndexClientProps) {
  const { state, hydrated } = useApp();
  const [query, setQuery] = useState("");
  const [onlyAzm, setOnlyAzm] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>("chronological");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");

  const isRtl = locale === "ar" || locale === "ur";
  const ForwardArrow = isRtl ? ArrowLeft : ArrowRight;

  const formatNum = (n: number) => n.toLocaleString("en-US");

  const filteredProphets = useMemo(() => {
    const normQ = normalizeArabic(query);
    const lowerQ = query.trim().toLowerCase();

    const list = indexData.prophets.filter((p) => {
      if (onlyAzm && !p.isUluAlAzm) return false;
      if (!normQ && !lowerQ) return true;
      const localizedName =
        messages.prophets[p.slug as keyof typeof messages.prophets] || p.nameAr;
      const haystackAr = normalizeArabic(
        `${p.displayTitle} ${p.nameAr} ${p.surahNames.join(" ")} ${p.explicitDescription}`
      );
      return (
        haystackAr.includes(normQ) ||
        localizedName.toLowerCase().includes(lowerQ) ||
        p.slug.includes(lowerQ)
      );
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case "chronological":
          return a.chronologicalOrder - b.chronologicalOrder;
        case "index":
          return a.indexOrder - b.indexOrder;
        case "mentions":
          return b.mentionCount - a.mentionCount;
        case "storyVerses":
          return b.storyStats.versesCount - a.storyStats.versesCount;
        case "surahs":
          return b.surahCount - a.surahCount;
        default:
          return 0;
      }
    });
  }, [indexData.prophets, onlyAzm, query, sortBy, messages.prophets]);

  function getProgressPct(p: ProphetIndexRow) {
    if (!hydrated) return 0;
    const completed = state.completedStages[p.slug]?.length || 0;
    if (!p.storyStats.stagesCount) return 0;
    return Math.min(100, Math.round((completed / p.storyStats.stagesCount) * 100));
  }

  return (
    <div className="space-y-10">
      {/* Editorial Hero */}
      <section className="editorial-card relative overflow-hidden rounded-3xl px-6 py-8 sm:px-10 sm:py-10">
        <div className="grid items-center gap-8 lg:grid-cols-[1fr_auto]">
          <div className="space-y-4">
            <span className="font-kufi inline-flex items-center gap-2 rounded-full border border-[var(--gold)]/35 bg-[var(--gold-soft)] px-3.5 py-1 text-xs font-semibold text-[var(--gold)]">
              {messages.home.heroEyebrow}
            </span>
            <h1
              className={`py-1 text-3xl text-[var(--ink)] sm:text-4xl lg:text-[2.5rem] ${
                isRtl ? "font-calligraphy" : "font-bold leading-tight tracking-tight"
              }`}
            >
              {messages.home.heroTitle}
            </h1>
            <p
              className={`max-w-2xl text-[var(--ink-muted)] ${
                isRtl ? "arabic-prose" : "text-base leading-relaxed"
              }`}
            >
              {messages.home.heroSubtitle}
            </p>

            {/* Corpus Stat Pills */}
            <div className="flex flex-wrap gap-2.5 pt-2">
              {[
                { val: summary.totalProphets, label: messages.home.statProphets },
                { val: summary.totalStoryVerses, label: messages.home.statVerses },
                { val: summary.totalRelationshipEntries, label: messages.home.statRelationships },
                { val: summary.totalLegislationEntries, label: messages.home.statLegislations },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="flex items-baseline gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2"
                >
                  <span className="text-base font-bold text-[var(--accent)] sm:text-lg">
                    {formatNum(stat.val)}
                  </span>
                  <span className="text-xs text-[var(--ink-muted)]">{stat.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="hidden justify-center lg:flex">
            <HairlineHeroFigure />
          </div>
        </div>
      </section>

      {/* Featured Azkar & Prophets' Duas Reels Spotlight Card */}
      <Link
        href={`/${locale}/azkar`}
        className="editorial-card group flex flex-col items-start justify-between gap-5 overflow-hidden rounded-3xl border-[var(--gold)]/40 bg-gradient-to-l from-[var(--gold-soft)]/50 via-[var(--surface)] to-[var(--accent-soft)]/40 p-5 transition-all hover:-translate-y-0.5 hover:border-[var(--accent)] hover:shadow-md sm:flex-row sm:items-center sm:px-7 sm:py-6"
      >
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <div className="hidden shrink-0 items-center gap-2 sm:flex">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/reels-posters/dua-yunus.webp"
              alt=""
              loading="lazy"
              aria-hidden="true"
              className="h-24 w-[54px] rounded-xl border border-[var(--gold)]/40 object-cover shadow-sm transition-transform duration-300 group-hover:-rotate-2"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/reels-posters/dua-musa.webp"
              alt=""
              loading="lazy"
              aria-hidden="true"
              className="h-24 w-[54px] rounded-xl border border-[var(--gold)]/40 object-cover shadow-sm transition-transform duration-300 group-hover:rotate-2"
            />
          </div>

          <div className="min-w-0 space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--gold)]/35 bg-[var(--gold-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--gold)]">
              <PlayCircle className="h-3.5 w-3.5" />
              {messages.azkar.socialReadyBadge}
            </span>
            <h2 className="text-lg font-bold text-[var(--ink)] group-hover:text-[var(--accent)] sm:text-xl">
              {messages.azkar.pageTitle}
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-[var(--ink-muted)]">
              {messages.home.exploreAzkarDesc}
            </p>
          </div>
        </div>

        <span className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] shadow-sm transition-opacity group-hover:opacity-95">
          <span>{messages.nav.azkar}</span>
          <ForwardArrow className="h-4 w-4" />
        </span>
      </Link>

      {/* Continue Reading Banner */}
      {hydrated && state.lastRead && (
        <section className="editorial-card flex flex-col justify-between gap-4 rounded-2xl border-[var(--accent)]/40 bg-[var(--accent-soft)]/50 px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-ink)]">
              <BookOpen className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold text-[var(--accent)]">
                {messages.home.continueReading}
              </p>
              <p className="text-sm font-bold text-[var(--ink)]">
                {messages.prophets[state.lastRead.prophetSlug as keyof typeof messages.prophets] ||
                  state.lastRead.prophetNameAr}{" "}
                — {state.lastRead.stageTitle}
              </p>
            </div>
          </div>
          <Link
            href={`/${locale}/prophets/${state.lastRead.prophetSlug}${
              state.lastRead.trackId === "explicit-mentions" ? "?track=explicit-mentions" : ""
            }#${state.lastRead.stageId}`}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-ink)] transition-opacity hover:opacity-90"
          >
            <span>{messages.home.continueBtn}</span>
            <ForwardArrow className="h-4 w-4" />
          </Link>
        </section>
      )}

      {/* Filter & Controls Toolbar */}
      <section className="space-y-5">
        <div className="editorial-card flex flex-col gap-3 rounded-2xl p-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Search + Filter Pills */}
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={messages.home.filterPlaceholder}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] py-2 ps-9 pe-3 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setOnlyAzm(false)}
                className={`rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                  !onlyAzm
                    ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                    : "border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                {messages.home.filterAll}
              </button>
              <button
                type="button"
                onClick={() => setOnlyAzm(true)}
                className={`inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                  onlyAzm
                    ? "bg-[var(--gold)] text-white"
                    : "border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                <Award className="h-3.5 w-3.5" />
                <span>{messages.home.filterAzm}</span>
              </button>
            </div>
          </div>

          {/* Sort + View Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
            <label className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
              <span>{messages.home.sortLabel}:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-xs font-medium text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
              >
                <option value="chronological">{messages.home.sortChronological}</option>
                <option value="index">{messages.home.sortIndex}</option>
                <option value="mentions">{messages.home.sortMentions}</option>
                <option value="storyVerses">{messages.home.sortStoryVerses}</option>
                <option value="surahs">{messages.home.sortSurahs}</option>
              </select>
            </label>

            <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--bg)] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                  viewMode === "cards"
                    ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>{messages.home.viewCards}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                  viewMode === "table"
                    ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
                <span>{messages.home.viewTable}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Cards View */}
        {filteredProphets.length === 0 ? (
          <div className="editorial-card flex flex-col items-center justify-center gap-3 rounded-2xl px-6 py-12 text-center">
            <Search className="h-7 w-7 text-[var(--ink-muted)] opacity-60" />
            <p className="text-base font-semibold text-[var(--ink)]">
              {messages.ui.noSearchResultsTitle}
            </p>
            <p className="text-sm text-[var(--ink-muted)]">
              {messages.ui.noSearchResultsHint}
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setOnlyAzm(false);
              }}
              className="mt-1 inline-flex min-h-[40px] items-center justify-center rounded-xl bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-[var(--accent-ink)] transition-opacity hover:opacity-90"
            >
              {messages.ui.clearSearch}
            </button>
          </div>
        ) : viewMode === "cards" ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProphets.map((p) => {
              const localizedName =
                messages.prophets[p.slug as keyof typeof messages.prophets] || p.nameAr;
              const pct = getProgressPct(p);

              return (
                <Link
                  key={p.slug}
                  href={`/${locale}/prophets/${p.slug}`}
                  className="editorial-card group flex flex-col justify-between rounded-2xl p-5 transition-all hover:-translate-y-0.5 hover:border-[var(--accent)]/60"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-xs font-bold text-[var(--ink-muted)]">
                        {formatNum(
                          sortBy === "index" ? p.indexOrder : p.chronologicalOrder
                        )}
                      </span>
                      {p.isUluAlAzm && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--gold-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--gold)]">
                          <Award className="h-3 w-3" />
                          {messages.home.uluAlAzmBadge}
                        </span>
                      )}
                    </div>

                    <div className="mt-3">
                      <h2
                        className={`font-bold text-[var(--ink)] group-hover:text-[var(--accent)] ${
                          locale === "ar"
                            ? "font-calligraphy text-xl sm:text-2xl"
                            : locale === "ur"
                              ? "text-xl leading-loose"
                              : "text-xl"
                        }`}
                      >
                        {locale === "ar" ? p.displayTitle : localizedName}
                      </h2>
                      {!isRtl && (
                        <p lang="ar" dir="rtl" className="font-calligraphy mt-0.5 text-base text-[var(--ink-muted)]">
                          {p.displayTitle}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-xl bg-[var(--bg)] px-2.5 py-2">
                        <span className="text-[var(--ink-muted)]">{messages.home.mentions}: </span>
                        <span className="font-bold text-[var(--ink)]">{formatNum(p.mentionCount)}</span>
                      </div>
                      <div className="rounded-xl bg-[var(--bg)] px-2.5 py-2">
                        <span className="text-[var(--ink-muted)]">{messages.home.surahs}: </span>
                        <span className="font-bold text-[var(--ink)]">{formatNum(p.surahCount)}</span>
                      </div>
                      <div className="rounded-xl bg-[var(--bg)] px-2.5 py-2">
                        <span className="text-[var(--ink-muted)]">{messages.home.stages}: </span>
                        <span className="font-bold text-[var(--ink)]">
                          {formatNum(p.storyStats.stagesCount)}
                        </span>
                      </div>
                      <div className="rounded-xl bg-[var(--bg)] px-2.5 py-2">
                        <span className="text-[var(--ink-muted)]">{messages.home.storyVerses}: </span>
                        <span className="font-bold text-[var(--accent)]">
                          {formatNum(p.storyStats.versesCount)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 border-t border-[var(--border)]/70 pt-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-2 text-[var(--ink-muted)]">
                        <span>
                          {pct > 0 ? `${messages.home.progress}: ${pct}%` : messages.home.openStory}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md bg-[var(--bg)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
                          <Clock className="h-3 w-3 text-[var(--accent)]" />
                          {formatNum(Math.max(1, Math.round(p.storyStats.versesCount / 6)))}{" "}
                          {messages.home.readingTimeUnit}
                        </span>
                      </span>
                      <ForwardArrow className="h-4 w-4 shrink-0 text-[var(--accent)] transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
                    </div>
                    {pct > 0 && (
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                        <div
                          className="h-full rounded-full bg-[var(--accent)]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          /* Table View */
          <div className="editorial-card overflow-x-auto rounded-2xl">
            <table className="w-full min-w-[680px] text-start text-sm">
              <thead className="border-b border-[var(--border)] bg-[var(--bg-subtle)]/70 text-xs text-[var(--ink-muted)]">
                <tr>
                  <th className="px-4 py-3 text-start">#</th>
                  <th className="px-4 py-3 text-start">{messages.home.colProphet}</th>
                  <th className="px-4 py-3 text-start">{messages.home.colMentions}</th>
                  <th className="px-4 py-3 text-start">{messages.home.colSurahs}</th>
                  <th className="px-4 py-3 text-start">{messages.home.colStages}</th>
                  <th className="px-4 py-3 text-start">{messages.home.colVerses}</th>
                  <th className="px-4 py-3 text-start">{messages.home.colExplicit}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]/70">
                {filteredProphets.map((p) => {
                  const localizedName =
                    messages.prophets[p.slug as keyof typeof messages.prophets] || p.nameAr;
                  return (
                    <tr
                      key={p.slug}
                      className="transition-colors hover:bg-[var(--bg-subtle)]/40"
                    >
                      <td className="px-4 py-3 text-xs text-[var(--ink-muted)]">
                        {formatNum(
                          sortBy === "index" ? p.indexOrder : p.chronologicalOrder
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/${locale}/prophets/${p.slug}`}
                          className="inline-flex items-center gap-2 font-bold text-[var(--ink)] hover:text-[var(--accent)]"
                        >
                          <span>{locale === "ar" ? p.displayTitle : localizedName}</span>
                          {p.isUluAlAzm && (
                            <span className="rounded-full bg-[var(--gold-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--gold)]">
                              {messages.home.uluAlAzmBadge}
                            </span>
                          )}
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-medium">{formatNum(p.mentionCount)}</td>
                      <td className="px-4 py-3">{formatNum(p.surahCount)}</td>
                      <td className="px-4 py-3">{formatNum(p.storyStats.stagesCount)}</td>
                      <td className="px-4 py-3 font-semibold text-[var(--accent)]">
                        {formatNum(p.storyStats.versesCount)}
                      </td>
                      <td lang="ar" dir="rtl" className="px-4 py-3 text-xs text-[var(--ink-muted)]">
                        {p.explicitDescription}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <GeometricDivider />

      {/* Exploration Paths */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[var(--ink)]">
          {messages.home.exploreSectionsTitle}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            {
              href: `/${locale}/azkar`,
              title: messages.nav.azkar,
              desc: messages.home.exploreAzkarDesc,
              icon: PlayCircle,
            },
            {
              href: `/${locale}/relationships`,
              title: messages.nav.relationships,
              desc: messages.home.exploreRelDesc,
              icon: GitBranch,
            },
            {
              href: `/${locale}/legislations`,
              title: messages.nav.legislations,
              desc: messages.home.exploreLegDesc,
              icon: Scale,
            },
            {
              href: `/${locale}/explorer`,
              title: messages.nav.explorer,
              desc: messages.home.exploreSurahDesc,
              icon: Compass,
            },
            {
              href: `/${locale}/compare`,
              title: messages.nav.compare,
              desc: messages.home.exploreCompareDesc,
              icon: Sparkles,
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                href={card.href}
                className="editorial-card group flex flex-col justify-between rounded-2xl p-5 transition-colors hover:border-[var(--accent)]/60"
              >
                <div>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-3 text-base font-bold text-[var(--ink)] group-hover:text-[var(--accent)]">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
                    {card.desc}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)]">
                  <span>{messages.home.exploreBtn}</span>
                  <ForwardArrow className="h-3.5 w-3.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
