"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  GitBranch,
  Minus,
  Moon,
  Plus,
  Printer,
  Scale,
  ScrollText,
  Sun,
  SwatchBook,
} from "lucide-react";
import { toArabicIndicDigits } from "@/lib/arabic-normalize";
import { SURAH_NAME_EN } from "@/lib/surah-names-en";
import type { Messages } from "@/lib/i18n";
import type {
  LegislationEntry,
  Locale,
  ProphetIndexRow,
  ProphetStoryData,
  RelationshipEntry,
  ThemeMode,
} from "@/types/corpus";
import { useApp } from "@/components/providers/AppProvider";
import { LiquidGlassBar } from "@/components/ui/LiquidGlassBar";
import { GeometricDivider } from "@/components/ui/GeometricDivider";
import { PassageCard } from "@/components/reading/PassageCard";

interface ProphetPageClientProps {
  locale: Locale;
  messages: Messages;
  prophetMeta: ProphetIndexRow;
  story: ProphetStoryData;
  relationships: Array<RelationshipEntry & { sectionTitle: string }>;
  legislations: Array<
    LegislationEntry & { sectionTitle: string; isNoRulingsSection: boolean }
  >;
  prevProphet: ProphetIndexRow | null;
  nextProphet: ProphetIndexRow | null;
}

type TabKey = "story" | "relationships" | "legislations" | "methodology";

export function ProphetPageClient({
  locale,
  messages,
  prophetMeta,
  story,
  relationships,
  legislations,
  prevProphet,
  nextProphet,
}: ProphetPageClientProps) {
  const {
    state,
    hydrated,
    isReadingMode,
    setReadingMode,
    setTheme,
    setQuranFontScale,
    toggleStageCompleted,
    setLastRead,
    toggleBookmark,
    isBookmarked,
  } = useApp();

  const [activeTab, setActiveTab] = useState<TabKey>("story");
  const [activeTrackId, setActiveTrackId] = useState<string>(story.trackId);
  const [mobileTimelineOpen, setMobileTimelineOpen] = useState(false);
  const [openStageIds, setOpenStageIds] = useState<Set<string>>(() => {
    const first = story.stages[0]?.id;
    return first ? new Set([first]) : new Set();
  });

  const isRtl = locale === "ar" || locale === "ur";
  const BackArrow = isRtl ? ArrowRight : ArrowLeft;
  const NextArrow = isRtl ? ArrowLeft : ArrowRight;

  const activeDoc = useMemo(() => {
    if (activeTrackId === story.trackId) return story;
    return story.companionTracks?.find((t) => t.trackId === activeTrackId) || story;
  }, [activeTrackId, story]);

  const formatNum = (n: number) => n.toLocaleString("en-US");

  const localizedProphetName =
    messages.prophets[prophetMeta.slug as keyof typeof messages.prophets] ||
    prophetMeta.nameAr;

  const completedList = hydrated ? state.completedStages[prophetMeta.slug] || [] : [];
  const completedCount = activeDoc.stages.filter((s) => completedList.includes(s.id)).length;
  const progressPct = activeDoc.stages.length
    ? Math.round((completedCount / activeDoc.stages.length) * 100)
    : 0;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reqTrack = params.get("track");
    if (
      reqTrack &&
      story.companionTracks?.some((t) => t.trackId === reqTrack)
    ) {
      setActiveTrackId(reqTrack);
    }
    const first = activeDoc.stages[0]?.id;
    const hashId = window.location.hash.replace(/^#/, "");
    if (hashId) {
      const matchedStage = activeDoc.stages.find(
        (s) => s.id === hashId || s.passages.some((p) => p.id === hashId)
      );
      if (matchedStage) {
        setOpenStageIds(new Set([matchedStage.id]));
      } else if (first) {
        setOpenStageIds(new Set([first]));
      }
    } else if (first) {
      setOpenStageIds((prev) => (prev.size === 0 ? new Set([first]) : prev));
    }
    return () => {
      setReadingMode(false);
    };
  }, [story.companionTracks, activeDoc.stages, setReadingMode]);

  function toggleStageOpen(stageId: string) {
    setOpenStageIds((prev) => {
      const next = new Set(prev);
      if (next.has(stageId)) {
        next.delete(stageId);
      } else {
        next.add(stageId);
      }
      return next;
    });
  }

  function handleSelectStage(stageId: string, stageTitle: string) {
    setOpenStageIds((prev) => {
      if (prev.has(stageId)) return prev;
      const next = new Set(prev);
      next.add(stageId);
      return next;
    });
    setLastRead({
      prophetSlug: prophetMeta.slug,
      prophetNameAr: prophetMeta.nameAr,
      trackId: activeDoc.trackId,
      stageId,
      stageTitle,
      updatedAt: new Date().toISOString(),
    });
    setMobileTimelineOpen(false);
    requestAnimationFrame(() => {
      const el = document.getElementById(stageId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  }

  const themeOptions: Array<{ id: ThemeMode; label: string; icon: typeof Sun }> = [
    { id: "paper", label: messages.themes.paper, icon: Sun },
    { id: "sepia", label: messages.themes.sepia, icon: SwatchBook },
    { id: "night", label: messages.themes.night, icon: Moon },
  ];

  return (
    <div className={isReadingMode ? "mx-auto max-w-3xl space-y-8 pb-24" : "space-y-8"}>
      {/* Header Card (hidden in distraction-free mode) */}
      {!isReadingMode && (
        <section className="editorial-card rounded-3xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href={`/${locale}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              <BackArrow className="h-3.5 w-3.5" />
              <span>{messages.prophet.backToIndex}</span>
            </Link>

            {/* Quick Reading Controls */}
            <div className="no-print flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 py-1">
                <button
                  type="button"
                  onClick={() => setQuranFontScale(state.quranFontScale - 0.1)}
                  className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  aria-label="Decrease font size"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="px-1 text-xs font-semibold text-[var(--ink)]">
                  {Math.round(state.quranFontScale * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setQuranFontScale(state.quranFontScale + 0.1)}
                  className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  aria-label="Increase font size"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
              >
                <Printer className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{messages.prophet.print}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab("story");
                  setReadingMode(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-ink)] transition-opacity hover:opacity-90"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>{messages.prophet.readingModeEnter}</span>
              </button>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                {prophetMeta.isUluAlAzm && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--gold-soft)] px-3 py-1 text-xs font-semibold text-[var(--gold)]">
                    <Award className="h-3.5 w-3.5" />
                    {messages.home.uluAlAzmBadge}
                  </span>
                )}
                <span className="rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-medium text-[var(--ink-muted)]">
                  #{formatNum(prophetMeta.chronologicalOrder)}
                </span>
              </div>

              <h1
                className={`mt-3 text-3xl font-bold text-[var(--ink)] sm:text-4xl ${
                  isRtl ? "font-calligraphy" : ""
                }`}
              >
                {localizedProphetName}
              </h1>
              <p lang="ar" dir="rtl" className="mt-1 text-sm font-medium text-[var(--ink-muted)]">
                {activeDoc.title} — {activeDoc.subtitle}
              </p>
            </div>
          </div>

          {/* Stats Strip */}
          <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: messages.home.mentions, val: prophetMeta.mentionCount },
              { label: messages.home.surahs, val: prophetMeta.surahCount },
              { label: messages.home.stages, val: activeDoc.declaredStats.stagesCount },
              { label: messages.home.storyVerses, val: activeDoc.declaredStats.versesCount },
              { label: messages.prophet.tabRelationships, val: relationships.length },
              { label: messages.prophet.tabLegislations, val: legislations.length },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5"
              >
                <p className="text-[11px] text-[var(--ink-muted)]">{s.label}</p>
                <p className="mt-0.5 text-lg font-bold text-[var(--accent)]">
                  {formatNum(s.val)}
                </p>
              </div>
            ))}
          </div>

          {/* Reading Progress */}
          <div className="mt-5">
            <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
              <span>{messages.home.progress}</span>
              <span className="font-semibold text-[var(--accent)]">{progressPct}%</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* 4 Integrated Tabs */}
          <div className="no-print mt-6 flex flex-wrap gap-2 border-t border-[var(--border)] pt-4">
            {(
              [
                { id: "story", label: messages.prophet.tabStory, icon: BookOpen },
                {
                  id: "relationships",
                  label: `${messages.prophet.tabRelationships} (${formatNum(relationships.length)})`,
                  icon: GitBranch,
                },
                {
                  id: "legislations",
                  label: `${messages.prophet.tabLegislations} (${formatNum(legislations.length)})`,
                  icon: Scale,
                },
                { id: "methodology", label: messages.prophet.tabMethodology, icon: ScrollText },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                    active
                      ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                      : "border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Non-Arabic scholarly preservation banner */}
      {!isRtl && (
        <div className="rounded-xl border border-[var(--gold)]/35 bg-[var(--gold-soft)]/50 px-4 py-2.5 text-xs text-[var(--ink)]">
          {messages.prophet.arabicSourceNote}
        </div>
      )}

      {/* TAB 1: CHRONOLOGICAL STORY */}
      {activeTab === "story" && (
        <div className="space-y-6">
          {/* Dual-Track Switcher for Prophet Muhammad ﷺ */}
          {story.companionTracks && story.companionTracks.length > 0 && !isReadingMode && (
            <div className="editorial-card flex flex-wrap items-center gap-2 rounded-2xl p-3">
              <button
                type="button"
                onClick={() => setActiveTrackId(story.trackId)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold sm:text-sm ${
                  activeTrackId === story.trackId
                    ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                    : "bg-[var(--bg)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                {messages.prophet.trackMissionEvents}
              </button>
              {story.companionTracks.map((track) => (
                <button
                  key={track.trackId}
                  type="button"
                  onClick={() => setActiveTrackId(track.trackId)}
                  className={`rounded-xl px-4 py-2 text-xs font-semibold sm:text-sm ${
                    activeTrackId === track.trackId
                      ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                      : "bg-[var(--bg)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {messages.prophet.trackExplicitMentions}
                </button>
              ))}
            </div>
          )}

          {/* Mobile Timeline Drawer Button */}
          {!isReadingMode && (
            <div className="no-print lg:hidden">
              <button
                type="button"
                onClick={() => setMobileTimelineOpen((prev) => !prev)}
                className="editorial-card flex w-full items-center justify-between rounded-2xl px-4 py-3 text-sm font-bold text-[var(--ink)]"
              >
                <span>
                  {messages.prophet.timelineTitle} ({formatNum(activeDoc.stages.length)})
                </span>
                <span className="text-xs text-[var(--accent)]">
                  {mobileTimelineOpen ? "▲" : "▼"}
                </span>
              </button>
              {mobileTimelineOpen && (
                <div className="editorial-card mt-2 space-y-1 rounded-2xl p-3">
                  {activeDoc.stages.map((st) => {
                    const done = completedList.includes(st.id);
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => handleSelectStage(st.id, st.title)}
                        className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-start text-xs hover:bg-[var(--bg-subtle)]"
                      >
                        <span className="flex min-w-0 flex-1 items-start gap-1.5 font-medium text-[var(--ink)]">
                          <span className="shrink-0 font-bold text-[var(--accent)] tabular-nums">
                            {toArabicIndicDigits(st.order)}.
                          </span>
                          <span className="min-w-0 flex-1 text-start leading-snug">
                            {st.title}
                          </span>
                        </span>
                        {done && <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--accent)]" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Two-Column Story + Sticky Timeline */}
          <div
            className={
              isReadingMode
                ? "space-y-8"
                : "grid items-start gap-6 lg:grid-cols-[280px_1fr]"
            }
          >
            {!isReadingMode && (
              <aside className="no-print sticky top-24 hidden max-h-[75vh] overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm lg:block">
                <h2 className="mb-3 text-sm font-bold text-[var(--ink)]">
                  {messages.prophet.timelineTitle}
                </h2>
                <nav className="space-y-1" aria-label={messages.prophet.timelineTitle}>
                  {activeDoc.stages.map((st) => {
                    const done = completedList.includes(st.id);
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => handleSelectStage(st.id, st.title)}
                        className="flex min-h-[36px] w-full items-start justify-between gap-2 rounded-xl px-2.5 py-2 text-start text-[13px] font-medium transition-colors hover:bg-[var(--bg-subtle)]"
                      >
                        <span className="flex min-w-0 flex-1 items-start gap-1.5 leading-snug text-[var(--ink)]">
                          <span className="shrink-0 font-bold text-[var(--accent)] tabular-nums">
                            {toArabicIndicDigits(st.order)}.
                          </span>
                          <span className="min-w-0 flex-1 text-start">
                            {st.title}
                          </span>
                        </span>
                        <span className="shrink-0 pt-0.5 text-xs font-semibold text-[var(--ink-muted)] tabular-nums">
                          {done ? (
                            <CheckCircle2 className="h-4 w-4 text-[var(--accent)]" />
                          ) : (
                            `${toArabicIndicDigits(st.versesCount)}`
                          )}
                        </span>
                      </button>
                    );
                  })}
                </nav>
              </aside>
            )}

            {/* Stages & Passages (Accordion) */}
            <div className="space-y-3.5">
              {/* Expand / Collapse All controls */}
              <div className="no-print flex flex-wrap items-center justify-between gap-2 pb-1">
                <p className="text-xs font-medium text-[var(--ink-muted)]">
                  {messages.ui.openStagesStatus
                    .replace("{open}", String(openStageIds.size))
                    .replace("{total}", String(activeDoc.stages.length))}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setOpenStageIds(new Set(activeDoc.stages.map((s) => s.id)))}
                    className="inline-flex min-h-[36px] items-center justify-center rounded-xl bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-ink)] transition-opacity hover:opacity-90"
                  >
                    {messages.ui.expandAll}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenStageIds(new Set())}
                    className="inline-flex min-h-[36px] items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    {messages.ui.collapseAll}
                  </button>
                </div>
              </div>

              {activeDoc.stages.map((st) => {
                const isDone = completedList.includes(st.id);
                const isOpen = openStageIds.has(st.id);
                const verseCount = st.passages.reduce((sum, p) => sum + p.verses.length, 0);
                const uniqueSurahs = Array.from(new Set(st.passages.map((p) => p.surahName)));

                return (
                  <section
                    key={st.id}
                    id={st.id}
                    className={`editorial-card scroll-mt-24 overflow-hidden rounded-2xl transition-colors ${
                      isOpen ? "border-[var(--accent)]" : ""
                    }`}
                  >
                    {/* Green Stage Header Bar */}
                    <button
                      type="button"
                      onClick={() => toggleStageOpen(st.id)}
                      aria-expanded={isOpen}
                      className={`flex w-full items-center justify-between gap-3 px-4 py-3.5 text-start transition-colors sm:px-5 sm:py-4 ${
                        isOpen
                          ? "border-b border-[var(--border)] bg-[var(--accent-soft)]"
                          : "hover:bg-[var(--bg-subtle)]/60"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold transition-colors ${
                            isOpen
                              ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                              : "border border-[var(--border)] bg-[var(--bg)] text-[var(--accent)]"
                          }`}
                        >
                          {toArabicIndicDigits(st.order)}
                        </span>
                        <div className="min-w-0">
                          <h2 className="text-base font-bold text-[var(--ink)] sm:text-lg">
                            {st.title}
                          </h2>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[var(--ink)]/80">
                            <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5">
                              {formatNum(verseCount)} {messages.ui.versesCount}
                            </span>
                            {uniqueSurahs.length > 0 && (
                              <span
                                lang={isRtl ? "ar" : undefined}
                                dir={isRtl ? "rtl" : undefined}
                                className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5"
                              >
                                {isRtl
                                  ? uniqueSurahs.slice(0, 3).map((s) => `سورة ${s}`).join(" • ")
                                  : Array.from(
                                      new Set(
                                        st.passages.map(
                                          (p) => SURAH_NAME_EN[p.surahNumber] || p.surahName
                                        )
                                      )
                                    )
                                      .slice(0, 3)
                                      .join(" • ")}
                                {uniqueSurahs.length > 3 ? " …" : ""}
                              </span>
                            )}
                            {isDone && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--accent)] bg-[var(--surface)] px-2.5 py-0.5 font-semibold text-[var(--accent)]">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                {messages.prophet.markedRead}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] transition-transform duration-200 ${
                          isOpen ? "rotate-180 text-[var(--accent)]" : ""
                        }`}
                      >
                        <ChevronDown className="h-4 w-4" />
                      </span>
                    </button>

                    {/* Stage Body (only mounted when open for instant performance) */}
                    {isOpen && (
                      <div className="space-y-4 p-4 sm:p-5">
                        {st.passages.map((ps) => {
                          const bmId = `passage:${ps.id}`;
                          return (
                            <PassageCard
                              key={ps.id}
                              passage={ps}
                              locale={locale}
                              messages={messages}
                              bookmarked={hydrated && isBookmarked(bmId)}
                              onToggleBookmark={() =>
                                toggleBookmark({
                                  id: bmId,
                                  kind: "passage",
                                  title: `${prophetMeta.nameAr} — سورة ${ps.surahName} (${ps.ayahRangeLabel})`,
                                  subtitle: st.title,
                                  href: `/prophets/${prophetMeta.slug}${
                                    activeDoc.trackId === "explicit-mentions"
                                      ? "?track=explicit-mentions"
                                      : ""
                                  }#${ps.id}`,
                                  prophetSlug: prophetMeta.slug,
                                })
                              }
                            />
                          );
                        })}

                        <div className="no-print flex items-center justify-end border-t border-dashed border-[var(--border)] pt-3">
                          <button
                            type="button"
                            onClick={() => {
                              toggleStageCompleted(prophetMeta.slug, st.id);
                              setLastRead({
                                prophetSlug: prophetMeta.slug,
                                prophetNameAr: prophetMeta.nameAr,
                                trackId: activeDoc.trackId,
                                stageId: st.id,
                                stageTitle: st.title,
                                updatedAt: new Date().toISOString(),
                              });
                            }}
                            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                              isDone
                                ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                                : "border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                            }`}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>
                              {isDone ? messages.prophet.markedRead : messages.prophet.markRead}
                            </span>
                          </button>
                        </div>
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: RELATIONSHIPS & LINEAGES */}
      {activeTab === "relationships" && (
        <section className="space-y-4">
          {relationships.length === 0 ? (
            <div className="editorial-card rounded-2xl p-8 text-center text-sm text-[var(--ink-muted)]">
              {messages.prophet.noRelationships}
            </div>
          ) : (
            relationships.map((entry) => (
              <article key={entry.id} className="editorial-card space-y-4 rounded-2xl p-6">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[var(--ink-muted)]">
                      {entry.sectionTitle}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        entry.basis === "tafsir"
                          ? "bg-[var(--gold-soft)] text-[var(--gold)]"
                          : "bg-[var(--accent-soft)] text-[var(--accent)]"
                      }`}
                    >
                      {entry.basisLabel}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-[var(--ink)]">{entry.title}</h3>
                  <p className="arabic-prose text-[var(--ink-muted)]">{entry.summary}</p>
                  {entry.tafsirCitation && (
                    <p className="text-xs font-medium text-[var(--gold)]">{entry.tafsirCitation}</p>
                  )}

                  {/* Linked Prophets */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {entry.linkedProphets.map((slug) => (
                      <Link
                        key={slug}
                        href={`/${locale}/prophets/${slug}`}
                        className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                          slug === prophetMeta.slug
                            ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                            : "bg-[var(--bg-subtle)] text-[var(--ink)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                        }`}
                      >
                        {messages.prophets[slug as keyof typeof messages.prophets] || slug}
                      </Link>
                    ))}
                  </div>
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
                          kind: "relationship",
                          title: entry.title,
                          subtitle: `سورة ${ps.surahName} (${ps.ayahRangeLabel})`,
                          href: `/relationships#${entry.id}`,
                          prophetSlug: prophetMeta.slug,
                        })
                      }
                    />
                  ))}
                </div>
              </article>
            ))
          )}
        </section>
      )}

      {/* TAB 3: LEGISLATIONS */}
      {activeTab === "legislations" && (
        <section className="space-y-4">
          {legislations.length === 0 ? (
            <div className="editorial-card rounded-2xl p-8 text-center text-sm text-[var(--ink-muted)]">
              {messages.prophet.noLegislations}
            </div>
          ) : (
            legislations.map((entry) => (
              <article key={entry.id} className="editorial-card space-y-4 rounded-2xl p-6">
                {entry.isNoRulingsSection && (
                  <div className="rounded-xl border border-[var(--gold)]/35 bg-[var(--gold-soft)]/50 px-4 py-2.5 text-xs text-[var(--ink)]">
                    {messages.prophet.noRulingsNotice}
                  </div>
                )}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent)]">
                      {entry.topicCategory}
                    </span>
                    <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs text-[var(--ink-muted)]">
                      {entry.basisLabel}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-[var(--ink)]">{entry.title}</h3>
                  <p className="arabic-prose text-[var(--ink-muted)]">{entry.summary}</p>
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
                          prophetSlug: prophetMeta.slug,
                        })
                      }
                    />
                  ))}
                </div>
              </article>
            ))
          )}
        </section>
      )}

      {/* TAB 4: SURAHS & METHODOLOGY */}
      {activeTab === "methodology" && (
        <section lang="ar" dir="rtl" className="space-y-5">
          <div className="editorial-card rounded-2xl p-6">
            <h2 className="text-base font-bold text-[var(--ink)]">
              {messages.prophet.surahListHeading} ({toArabicIndicDigits(prophetMeta.surahCount)})
            </h2>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              الوصف الصريح في آية الاسم: {prophetMeta.explicitDescription}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {prophetMeta.surahNames.map((name, idx) => (
                <Link
                  key={`${name}-${idx}`}
                  href={`/${locale}/explorer?surah=${prophetMeta.surahNumbers[idx]}`}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  سورة {name}
                </Link>
              ))}
            </div>
          </div>

          <div className="editorial-card rounded-2xl p-6">
            <h2 className="text-base font-bold text-[var(--ink)]">ما في الملف</h2>
            <dl className="mt-3 space-y-2.5">
              {activeDoc.declaredStats.rows.map((r) => (
                <div
                  key={r.label}
                  className="flex flex-wrap justify-between gap-2 border-b border-[var(--border)]/60 pb-2 text-sm"
                >
                  <dt className="font-semibold text-[var(--ink-muted)]">{r.label}</dt>
                  <dd className="font-medium text-[var(--ink)]">{r.value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-5">
              <p className="text-base font-bold text-[var(--accent)]">{activeDoc.methodologyHeading}</p>
              <p className="arabic-prose mt-2 text-[var(--ink)]">{activeDoc.methodologyText}</p>
            </div>
            {activeDoc.closingNote && (
              <p className="mt-3 text-xs text-[var(--ink-muted)]">{activeDoc.closingNote}</p>
            )}
          </div>
        </section>
      )}

      {/* Chronological Previous / Next Prophet Footer Nav */}
      {!isReadingMode && (
        <>
          <GeometricDivider />
          <nav className="no-print grid gap-3 sm:grid-cols-2" aria-label="Prophet navigation">
            {prevProphet ? (
              <Link
                href={`/${locale}/prophets/${prevProphet.slug}`}
                className="editorial-card flex items-center gap-3 rounded-2xl p-4 transition-colors hover:border-[var(--accent)]"
              >
                <BackArrow className="h-5 w-5 text-[var(--accent)]" />
                <div>
                  <p className="text-xs text-[var(--ink-muted)]">{messages.prophet.prevProphet}</p>
                  <p className="font-bold text-[var(--ink)]">
                    {messages.prophets[prevProphet.slug as keyof typeof messages.prophets] ||
                      prevProphet.nameAr}
                  </p>
                </div>
              </Link>
            ) : (
              <div />
            )}
            {nextProphet && (
              <Link
                href={`/${locale}/prophets/${nextProphet.slug}`}
                className="editorial-card flex items-center justify-end gap-3 rounded-2xl p-4 text-end transition-colors hover:border-[var(--accent)]"
              >
                <div>
                  <p className="text-xs text-[var(--ink-muted)]">{messages.prophet.nextProphet}</p>
                  <p className="font-bold text-[var(--ink)]">
                    {messages.prophets[nextProphet.slug as keyof typeof messages.prophets] ||
                      nextProphet.nameAr}
                  </p>
                </div>
                <NextArrow className="h-5 w-5 text-[var(--accent)]" />
              </Link>
            )}
          </nav>
        </>
      )}

      {/* Floating Liquid Glass Reading Mode Control Pill */}
      {isReadingMode && (
        <div className="no-print fixed inset-x-0 bottom-4 z-50 mx-auto w-fit max-w-[95vw] px-3">
          <LiquidGlassBar radius={999} blur={16} scale={-20}>
            <div className="flex flex-wrap items-center gap-2 px-3 py-2">
              <div className="flex items-center gap-1 border-e border-[var(--border)]/70 pe-2">
                <button
                  type="button"
                  onClick={() => setQuranFontScale(state.quranFontScale - 0.1)}
                  className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[var(--ink)] hover:bg-[var(--bg-subtle)]"
                  aria-label="Decrease font size"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="text-xs font-semibold text-[var(--ink)]">
                  {Math.round(state.quranFontScale * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setQuranFontScale(state.quranFontScale + 0.1)}
                  className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[var(--ink)] hover:bg-[var(--bg-subtle)]"
                  aria-label="Increase font size"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1 border-e border-[var(--border)]/70 pe-2">
                {themeOptions.map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTheme(opt.id)}
                      title={opt.label}
                      className={`rounded-lg p-1.5 ${
                        state.theme === opt.id
                          ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                          : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setReadingMode(false)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-ink)]"
              >
                <EyeOff className="h-3.5 w-3.5" />
                <span>{messages.prophet.readingModeExit}</span>
              </button>
            </div>
          </LiquidGlassBar>
        </div>
      )}
    </div>
  );
}
