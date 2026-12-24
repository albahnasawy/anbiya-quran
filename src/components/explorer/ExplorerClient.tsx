"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BarChart3, Compass, Search } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { normalizeArabic, toArabicIndicDigits } from "@/lib/arabic-normalize";
import { HairlineChronicleDial } from "@/components/ui/HairlineChronicleDial";
import type { Messages } from "@/lib/i18n";
import type { AnalyticsData, Locale, SurahIndexItem } from "@/types/corpus";

interface ExplorerClientProps {
  locale: Locale;
  messages: Messages;
  surahIndex: SurahIndexItem[];
  analytics: AnalyticsData;
}

export function ExplorerClient({
  locale,
  messages,
  surahIndex,
  analytics,
}: ExplorerClientProps) {
  const [tab, setTab] = useState<"surahs" | "analytics">("surahs");
  const [surahFilter, setSurahFilter] = useState<"all" | "withProphets" | "makki" | "madani">(
    "withProphets"
  );
  const [query, setQuery] = useState("");
  const [selectedSurahNum, setSelectedSurahNum] = useState<number>(7); // الأعراف default
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const params = new URLSearchParams(window.location.search);
    const s = Number(params.get("surah"));
    if (s >= 1 && s <= 114) {
      setSelectedSurahNum(s);
      setSurahFilter("all");
      setTab("surahs");
    }
  }, []);

  const formatNum = (n: number) => n.toLocaleString("en-US");

  const filteredSurahs = useMemo(() => {
    const normQ = normalizeArabic(query);
    const lowerQ = query.trim().toLowerCase();

    return surahIndex.filter((s) => {
      if (surahFilter === "withProphets" && s.distinctProphetSlugs.length === 0) return false;
      if (surahFilter === "makki" && s.revelationType !== "makki") return false;
      if (surahFilter === "madani" && s.revelationType !== "madani") return false;
      if (normQ || lowerQ) {
        return (
          normalizeArabic(s.nameAr).includes(normQ) ||
          s.nameEn.toLowerCase().includes(lowerQ) ||
          String(s.surahNumber) === query.trim()
        );
      }
      return true;
    });
  }, [surahIndex, surahFilter, query]);

  const activeSurah =
    surahIndex.find((s) => s.surahNumber === selectedSurahNum) || surahIndex[0];

  const topProphetsChart = useMemo(
    () =>
      [...analytics.prophetsStats]
        .sort((a, b) => b.storyVersesCount - a.storyVersesCount)
        .slice(0, 12)
        .map((p) => ({
          name: messages.prophets[p.slug as keyof typeof messages.prophets] || p.nameAr,
          mentions: p.mentionCount,
          storyVerses: p.storyVersesCount,
        })),
    [analytics.prophetsStats, messages.prophets]
  );

  const formatAyahRef = (surahNum: number, label: string) => {
    if (locale === "ar" || locale === "ur") return label;
    const nums = label.match(/\d+/g);
    if (!nums || nums.length === 0) return label;
    if (nums.length === 1) return `${surahNum}:${nums[0]}`;
    return `${surahNum}:${nums[0]}–${nums[1]}`;
  };

  const isArabicLike = locale === "ar" || locale === "ur";

  const topSurahsChart = useMemo(
    () =>
      analytics.topSurahsByProphets.slice(0, 12).map((s) => ({
        name: isArabicLike ? s.nameAr : (s as { nameEn?: string }).nameEn || s.nameAr,
        prophetsCount: s.prophetsCount,
      })),
    [analytics.topSurahsByProphets, isArabicLike]
  );

  return (
    <div className="space-y-8">
      {/* Header & Tabs */}
      <section className="editorial-card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-calligraphy text-3xl font-bold text-[var(--ink)] sm:text-4xl">
              {messages.nav.explorer}
            </h1>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">{messages.home.exploreSurahDesc}</p>
          </div>

          <HairlineChronicleDial
            locale={locale}
            prophetNames={messages.prophets}
            className="hidden sm:flex"
          />

          <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1">
            <button
              type="button"
              onClick={() => setTab("surahs")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold sm:text-sm ${
                tab === "surahs"
                  ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              <Compass className="h-4 w-4" />
              <span>{messages.phase4.tabSurahExplorer}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("analytics")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold sm:text-sm ${
                tab === "analytics"
                  ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              <span>{messages.phase4.tabAnalytics}</span>
            </button>
          </div>
        </div>
      </section>

      {/* TAB 1: SURAH EXPLORER */}
      {tab === "surahs" && (
        <div className="grid items-start gap-6 lg:grid-cols-[340px_1fr]">
          {/* Surah Picker List */}
          <aside className="editorial-card space-y-3 rounded-2xl p-4">
            <div className="relative">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={messages.home.filterPlaceholder}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] py-2 ps-9 pe-3 text-xs text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {(
                [
                  { id: "withProphets", label: messages.phase4.surahFilterWithProphets },
                  { id: "all", label: messages.phase4.surahFilterAll },
                  { id: "makki", label: messages.phase4.makki },
                  { id: "madani", label: messages.phase4.madani },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSurahFilter(f.id)}
                  className={`inline-flex min-h-[36px] items-center rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                    surahFilter === f.id
                      ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                      : "bg-[var(--bg)] text-[var(--ink-muted)]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="max-h-[60vh] space-y-1 overflow-y-auto pe-1">
              {filteredSurahs.map((s) => {
                const active = s.surahNumber === activeSurah.surahNumber;
                return (
                  <button
                    key={s.surahNumber}
                    type="button"
                    onClick={() => setSelectedSurahNum(s.surahNumber)}
                    className={`flex min-h-[36px] w-full items-center justify-between rounded-xl px-3 py-2 text-start text-xs transition-colors ${
                      active
                        ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                        : "hover:bg-[var(--bg-subtle)]"
                    }`}
                  >
                    <span className="font-semibold">
                      {formatNum(s.surahNumber)}. {isArabicLike ? s.nameAr : s.nameEn}
                    </span>
                    <span className="opacity-80">
                      {s.distinctProphetSlugs.length > 0
                        ? `${formatNum(s.distinctProphetSlugs.length)} • `
                        : ""}
                      {s.revelationType === "makki" ? messages.phase4.makki : messages.phase4.madani}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Active Surah Detail */}
          <section className="editorial-card space-y-6 rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-4">
              <div>
                {locale === "ar" || locale === "ur" ? (
                  <h2 className="font-calligraphy text-2xl font-bold text-[var(--ink)] sm:text-3xl">
                    سورة {activeSurah.nameAr}
                  </h2>
                ) : (
                  <h2 className="flex flex-wrap items-baseline gap-2.5 text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
                    <span>Surah {activeSurah.nameEn}</span>
                    <span
                      lang="ar"
                      dir="rtl"
                      className="text-lg font-semibold text-[var(--ink-muted)] sm:text-xl"
                    >
                      ({activeSurah.nameAr})
                    </span>
                  </h2>
                )}
                <p className="mt-1 text-xs font-medium text-[var(--ink-muted)]">
                  {activeSurah.revelationType === "makki"
                    ? messages.phase4.makki
                    : messages.phase4.madani}{" "}
                  • {formatNum(activeSurah.ayahCount)} {messages.phase4.versesWord}
                </p>
              </div>
              <a
                href={`https://quran.com/${activeSurah.surahNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--accent)] hover:border-[var(--accent)]"
              >
                {messages.prophet.openQuranCom}
              </a>
            </div>

            {activeSurah.distinctProphetSlugs.length === 0 ? (
              <p className="py-6 text-center text-sm text-[var(--ink-muted)]">
                {messages.phase4.noProphetsInSurah}
              </p>
            ) : (
              <>
                {activeSurah.indexProphets.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="text-sm font-bold text-[var(--ink)]">
                      {messages.phase4.explicitMentionsInSurah}
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {activeSurah.indexProphets.map((p) => (
                        <Link
                          key={p.slug}
                          href={`/${locale}/prophets/${p.slug}`}
                          className="inline-flex min-h-[36px] items-center rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                        >
                          {messages.prophets[p.slug as keyof typeof messages.prophets] || p.nameAr}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {activeSurah.storyAppearances.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="text-sm font-bold text-[var(--ink)]">
                      {messages.phase4.storyPassagesInSurah} (
                      {formatNum(activeSurah.storyAppearances.length)})
                    </h3>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {activeSurah.storyAppearances.map((app, idx) => (
                        <Link
                          key={`${app.passageId}-${idx}`}
                          href={`/${locale}/prophets/${app.slug}${
                            app.trackId === "explicit-mentions" ? "?track=explicit-mentions" : ""
                          }#${app.stageId}`}
                          className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs transition-colors hover:border-[var(--accent)]"
                        >
                          <p className="font-bold text-[var(--accent)]">
                            {messages.prophets[app.slug as keyof typeof messages.prophets] ||
                              app.prophetNameAr}
                          </p>
                          <p className="mt-1 font-medium text-[var(--ink)]">
                            {app.stageTitle}
                          </p>
                          <p
                            dir={isArabicLike ? "rtl" : "ltr"}
                            className="mt-0.5 text-[var(--ink-muted)] tabular-nums"
                          >
                            {formatAyahRef(activeSurah.surahNumber, app.ayahRangeLabel)}
                          </p>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {activeSurah.relationshipEntries.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-[var(--ink)]">
                  {messages.phase4.relInSurah}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {activeSurah.relationshipEntries.map((r, i) => (
                    <Link
                      key={`${r.id}-${i}`}
                      href={`/${locale}/relationships#${r.id}`}
                      className="rounded-xl bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-medium text-[var(--accent)] hover:underline"
                    >
                      {r.title} ({formatAyahRef(activeSurah.surahNumber, r.ayahRangeLabel)})
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {activeSurah.legislationEntries.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-[var(--ink)]">
                  {messages.phase4.legInSurah}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {activeSurah.legislationEntries.map((l, i) => (
                    <Link
                      key={`${l.id}-${i}`}
                      href={`/${locale}/legislations#${l.id}`}
                      className="rounded-xl bg-[var(--gold-soft)] px-3 py-1.5 text-xs font-medium text-[var(--gold)] hover:underline"
                    >
                      {l.title} ({formatAyahRef(activeSurah.surahNumber, l.ayahRangeLabel)})
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: ANALYTICS & RECHARTS */}
      {tab === "analytics" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="editorial-card rounded-2xl p-5">
              <p className="text-xs text-[var(--ink-muted)]">{messages.phase4.makki}</p>
              <p className="mt-1 text-2xl font-bold text-[var(--accent)]">
                {formatNum(analytics.revelationBreakdown.makkiSurahsWithProphets)}
              </p>
            </div>
            <div className="editorial-card rounded-2xl p-5">
              <p className="text-xs text-[var(--ink-muted)]">{messages.phase4.madani}</p>
              <p className="mt-1 text-2xl font-bold text-[var(--gold)]">
                {formatNum(analytics.revelationBreakdown.madaniSurahsWithProphets)}
              </p>
            </div>
            <div className="editorial-card rounded-2xl p-5">
              <p className="text-xs text-[var(--ink-muted)]">{messages.home.statVerses}</p>
              <p className="mt-1 text-2xl font-bold text-[var(--ink)]">
                {formatNum(analytics.summary.totalStoryVerses)}
              </p>
            </div>
          </div>

          <div className="editorial-card rounded-2xl p-6">
            <h2 className="mb-4 text-base font-bold text-[var(--ink)]">
              {messages.phase4.chartMentionsVsVerses}
            </h2>
            <div className="h-80 w-full" dir="ltr">
              {mounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topProphetsChart}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="storyVerses" name={messages.home.storyVerses} fill="#0F5132" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="mentions" name={messages.home.mentions} fill="#A98142" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full animate-pulse rounded-xl bg-[var(--bg-subtle)]" />
              )}
            </div>
          </div>

          <div className="editorial-card rounded-2xl p-6">
            <h2 className="mb-4 text-base font-bold text-[var(--ink)]">
              {messages.phase4.chartTopSurahs}
            </h2>
            <div className="h-80 w-full" dir="ltr">
              {mounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topSurahsChart}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar
                      dataKey="prophetsCount"
                      name={messages.home.statProphets}
                      fill="#145A3E"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full animate-pulse rounded-xl bg-[var(--bg-subtle)]" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
