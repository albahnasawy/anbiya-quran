"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Award, Sparkles } from "lucide-react";
import { toArabicIndicDigits } from "@/lib/arabic-normalize";
import { SURAH_NAME_EN } from "@/lib/surah-names-en";
import type { Messages } from "@/lib/i18n";
import type {
  AnalyticsData,
  LegislationsData,
  Locale,
  MasterIndexData,
  RelationshipsData,
} from "@/types/corpus";

interface CompareClientProps {
  locale: Locale;
  messages: Messages;
  indexData: MasterIndexData;
  analytics: AnalyticsData;
  relationships: RelationshipsData;
  legislations: LegislationsData;
}

export function CompareClient({
  locale,
  messages,
  indexData,
  analytics,
  relationships,
  legislations,
}: CompareClientProps) {
  const [firstSlug, setFirstSlug] = useState("musa");
  const [secondSlug, setSecondSlug] = useState("ibrahim");

  const isRtl = locale === "ar" || locale === "ur";
  const formatNum = (n: number) => n.toLocaleString("en-US");

  const statsMap = useMemo(
    () => new Map(analytics.prophetsStats.map((s) => [s.slug, s])),
    [analytics.prophetsStats]
  );
  const indexMap = useMemo(
    () => new Map(indexData.prophets.map((p) => [p.slug, p])),
    [indexData.prophets]
  );

  const firstStat = statsMap.get(firstSlug) || analytics.prophetsStats[0];
  const secondStat = statsMap.get(secondSlug) || analytics.prophetsStats[1];
  const firstMeta = indexMap.get(firstSlug) || indexData.prophets[0];
  const secondMeta = indexMap.get(secondSlug) || indexData.prophets[1];

  const sharedSurahs = useMemo(() => {
    const set2 = new Set(secondMeta.surahNumbers);
    return firstMeta.surahNumbers
      .map((num, idx) => ({ num, name: firstMeta.surahNames[idx] }))
      .filter((item) => set2.has(item.num));
  }, [firstMeta, secondMeta]);

  const directRelationships = useMemo(() => {
    const out = [];
    for (const sec of relationships.sections) {
      for (const entry of sec.entries) {
        if (
          entry.linkedProphets.includes(firstSlug) &&
          entry.linkedProphets.includes(secondSlug)
        ) {
          out.push({ ...entry, sectionTitle: sec.title });
        }
      }
    }
    return out;
  }, [relationships.sections, firstSlug, secondSlug]);

  const firstLegislations = useMemo(() => {
    const out: string[] = [];
    for (const sec of legislations.sections) {
      if (sec.isNoRulingsSection) continue;
      for (const entry of sec.entries) {
        if (entry.linkedProphets.includes(firstSlug)) out.push(entry.title);
      }
    }
    return out;
  }, [legislations.sections, firstSlug]);

  const secondLegislations = useMemo(() => {
    const out: string[] = [];
    for (const sec of legislations.sections) {
      if (sec.isNoRulingsSection) continue;
      for (const entry of sec.entries) {
        if (entry.linkedProphets.includes(secondSlug)) out.push(entry.title);
      }
    }
    return out;
  }, [legislations.sections, secondSlug]);

  const nameOf = (slug: string, fallback: string) =>
    messages.prophets[slug as keyof typeof messages.prophets] || fallback;

  const presets: Array<[string, string]> = [
    ["musa", "isa"],
    ["ibrahim", "nuh"],
    ["dawud", "sulayman"],
    ["musa", "muhammad"],
  ];

  const metricRows = [
    { label: messages.home.mentions, a: firstStat.mentionCount, b: secondStat.mentionCount },
    { label: messages.home.surahs, a: firstStat.indexSurahCount, b: secondStat.indexSurahCount },
    { label: messages.home.stages, a: firstStat.storyStagesCount, b: secondStat.storyStagesCount },
    {
      label: messages.home.storyVerses,
      a: firstStat.storyVersesCount,
      b: secondStat.storyVersesCount,
    },
    {
      label: messages.prophet.tabRelationships,
      a: firstStat.relationshipsCount,
      b: secondStat.relationshipsCount,
    },
    {
      label: messages.prophet.tabLegislations,
      a: firstStat.legislationsCount,
      b: secondStat.legislationsCount,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header + Selectors */}
      <section className="editorial-card rounded-3xl p-6 sm:p-8">
        <span className="font-kufi inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
          <Sparkles className="h-3.5 w-3.5" />
          {messages.nav.compare}
        </span>
        <h1 className="font-calligraphy mt-2 text-3xl font-bold text-[var(--ink)] sm:text-4xl">
          {messages.nav.compare}
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">{messages.home.exploreCompareDesc}</p>

        {/* Presets */}
        <div className="mt-4 flex flex-wrap gap-2">
          {presets.map(([a, b]) => (
            <button
              key={`${a}-${b}`}
              type="button"
              onClick={() => {
                setFirstSlug(a);
                setSecondSlug(b);
              }}
              className={`inline-flex min-h-[36px] items-center rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                firstSlug === a && secondSlug === b
                  ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                  : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              {nameOf(a, a)} × {nameOf(b, b)}
            </button>
          ))}
        </div>

        {/* Selectors */}
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-2 text-xs font-semibold text-[var(--ink-muted)]">
            <span className={locale === "ur" ? "leading-loose" : ""}>
              {messages.phase4.compareFirst}
            </span>
            <select
              value={firstSlug}
              onChange={(e) => setFirstSlug(e.target.value)}
              className={`w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm font-bold text-[var(--ink)] ${
                locale === "ur" ? "leading-loose" : ""
              }`}
            >
              {analytics.prophetsStats.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {nameOf(p.slug, p.nameAr)}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-2 text-xs font-semibold text-[var(--ink-muted)]">
            <span className={locale === "ur" ? "leading-loose" : ""}>
              {messages.phase4.compareSecond}
            </span>
            <select
              value={secondSlug}
              onChange={(e) => setSecondSlug(e.target.value)}
              className={`w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm font-bold text-[var(--ink)] ${
                locale === "ur" ? "leading-loose" : ""
              }`}
            >
              {analytics.prophetsStats.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {nameOf(p.slug, p.nameAr)}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {/* Side-by-Side Metrics */}
      <section className="editorial-card space-y-5 rounded-3xl p-6">
        <div className="grid grid-cols-2 gap-4 border-b border-[var(--border)] pb-4">
          <Link href={`/${locale}/prophets/${firstStat.slug}`} className="group">
            <h2 className="font-calligraphy text-2xl font-bold text-[var(--accent)] group-hover:underline">
              {nameOf(firstStat.slug, firstStat.nameAr)}
            </h2>
            {firstStat.isUluAlAzm && (
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[var(--gold-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--gold)]">
                <Award className="h-3 w-3" />
                {messages.home.uluAlAzmBadge}
              </span>
            )}
          </Link>

          <Link href={`/${locale}/prophets/${secondStat.slug}`} className="group">
            <h2 className="font-calligraphy text-2xl font-bold text-[var(--gold)] group-hover:underline">
              {nameOf(secondStat.slug, secondStat.nameAr)}
            </h2>
            {secondStat.isUluAlAzm && (
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[var(--gold-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--gold)]">
                <Award className="h-3 w-3" />
                {messages.home.uluAlAzmBadge}
              </span>
            )}
          </Link>
        </div>

        <div className="space-y-4">
          {metricRows.map((row) => {
            const max = Math.max(1, row.a, row.b);
            return (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-[var(--accent)]">{formatNum(row.a)}</span>
                  <span className="text-[var(--ink-muted)]">{row.label}</span>
                  <span className="text-[var(--gold)]">{formatNum(row.b)}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex justify-end overflow-hidden rounded-full bg-[var(--bg-subtle)] h-2">
                    <div
                      className="h-full rounded-full bg-[var(--accent)]"
                      style={{ width: `${Math.round((row.a / max) * 100)}%` }}
                    />
                  </div>
                  <div className="overflow-hidden rounded-full bg-[var(--bg-subtle)] h-2">
                    <div
                      className="h-full rounded-full bg-[var(--gold)]"
                      style={{ width: `${Math.round((row.b / max) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Shared Surahs */}
      <section className="editorial-card rounded-2xl p-6">
        <h2 className="text-lg font-bold text-[var(--ink)]">
          {messages.phase4.sharedSurahs} ({formatNum(sharedSurahs.length)})
        </h2>
        {sharedSurahs.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--ink-muted)]">{messages.phase4.noSharedSurahs}</p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {sharedSurahs.map((s) => (
              <Link
                key={s.num}
                href={`/${locale}/explorer?surah=${s.num}`}
                className="inline-flex min-h-[36px] items-center rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                {locale === "ar" || locale === "ur"
                  ? `سورة ${s.name}`
                  : SURAH_NAME_EN[s.num] || s.name}
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Direct Relationships */}
      <section className="editorial-card space-y-4 rounded-2xl p-6">
        <h2 className="text-lg font-bold text-[var(--ink)]">
          {messages.phase4.directRelationships} ({formatNum(directRelationships.length)})
        </h2>
        {directRelationships.length === 0 ? (
          <p className="text-sm text-[var(--ink-muted)]">
            {messages.phase4.noDirectRelationships}
          </p>
        ) : (
          <div className="space-y-3">
            {directRelationships.map((rel) => (
              <Link
                key={rel.id}
                href={`/${locale}/relationships#${rel.id}`}
                className="block rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 transition-colors hover:border-[var(--accent)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-[var(--ink)]">{rel.title}</h3>
                  <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent)]">
                    {rel.basisLabel}
                  </span>
                </div>
                <p
                  className={
                    isRtl
                      ? "arabic-prose mt-1.5 text-[var(--ink-muted)]"
                      : "mt-1.5 text-sm leading-relaxed text-[var(--ink-muted)]"
                  }
                >
                  {rel.summary}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Legislations side-by-side */}
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="editorial-card rounded-2xl p-6">
          <h3 className="text-base font-bold text-[var(--accent)]">
            {nameOf(firstStat.slug, firstStat.nameAr)} — {messages.prophet.tabLegislations} (
            {formatNum(firstLegislations.length)})
          </h3>
          <ul className="mt-3 list-disc space-y-1.5 ps-5 text-sm text-[var(--ink)]">
            {firstLegislations.length === 0 ? (
              <li className="list-none text-[var(--ink-muted)]">
                {messages.prophet.noLegislations}
              </li>
            ) : (
              firstLegislations.map((t) => <li key={t}>{t}</li>)
            )}
          </ul>
        </div>

        <div className="editorial-card rounded-2xl p-6">
          <h3 className="text-base font-bold text-[var(--gold)]">
            {nameOf(secondStat.slug, secondStat.nameAr)} — {messages.prophet.tabLegislations} (
            {formatNum(secondLegislations.length)})
          </h3>
          <ul className="mt-3 list-disc space-y-1.5 ps-5 text-sm text-[var(--ink)]">
            {secondLegislations.length === 0 ? (
              <li className="list-none text-[var(--ink-muted)]">
                {messages.prophet.noLegislations}
              </li>
            ) : (
              secondLegislations.map((t) => <li key={t}>{t}</li>)
            )}
          </ul>
        </div>
      </section>
    </div>
  );
}
