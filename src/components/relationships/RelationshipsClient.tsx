"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, GitBranch, ListFilter, Network, Search } from "lucide-react";
import { normalizeArabic, toArabicIndicDigits } from "@/lib/arabic-normalize";
import type { Messages } from "@/lib/i18n";
import type { AnalyticsData, Locale, RelationshipsData } from "@/types/corpus";
import { useApp } from "@/components/providers/AppProvider";
import { PassageCard } from "@/components/reading/PassageCard";

interface RelationshipsClientProps {
  locale: Locale;
  messages: Messages;
  data: RelationshipsData;
  graph: AnalyticsData["relationshipGraph"];
}

export function RelationshipsClient({
  locale,
  messages,
  data,
  graph,
}: RelationshipsClientProps) {
  const { hydrated, isBookmarked, toggleBookmark } = useApp();
  const [viewMode, setViewMode] = useState<"graph" | "list">("graph");
  const [selectedSlug, setSelectedSlug] = useState<string>("");
  const [basisFilter, setBasisFilter] = useState<"all" | "quran" | "tafsir">("all");
  const [query, setQuery] = useState("");
  const [mapZoom, setMapZoom] = useState(1);
  const [openSectionIds, setOpenSectionIds] = useState<Set<string>>(() => {
    const first = data.sections[0]?.id;
    return first ? new Set([first]) : new Set();
  });

  const isFiltering =
    selectedSlug.length > 0 || basisFilter !== "all" || query.trim().length > 0;

  function toggleSection(id: string) {
    setOpenSectionIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function openSectionAndJump(sectionId: string) {
    setOpenSectionIds((prev) => {
      const next = new Set(prev);
      next.add(sectionId);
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

  // Position 25 nodes in a balanced 5x5 chronological grid
  const positionedNodes = useMemo(() => {
    const sorted = [...graph.nodes].sort((a, b) => a.chronologicalOrder - b.chronologicalOrder);
    return sorted.map((node, idx) => {
      const row = Math.floor(idx / 5);
      const col = idx % 5;
      const x = 100 + col * 200;
      const y = 55 + row * 84;
      return { ...node, x, y };
    });
  }, [graph.nodes]);

  const nodeById = useMemo(
    () => new Map(positionedNodes.map((n) => [n.id, n])),
    [positionedNodes]
  );

  const connectedToSelected = useMemo(() => {
    if (!selectedSlug) return new Set<string>();
    const set = new Set<string>([selectedSlug]);
    for (const edge of graph.edges) {
      if (basisFilter !== "all" && edge.basis !== basisFilter) continue;
      if (edge.source === selectedSlug) set.add(edge.target);
      if (edge.target === selectedSlug) set.add(edge.source);
    }
    return set;
  }, [graph.edges, selectedSlug, basisFilter]);

  const filteredSections = useMemo(() => {
    const normQ = normalizeArabic(query);
    return data.sections
      .map((sec) => {
        const entries = sec.entries.filter((entry) => {
          if (selectedSlug && !entry.linkedProphets.includes(selectedSlug)) return false;
          if (basisFilter !== "all" && entry.basis !== basisFilter) return false;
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
  }, [data.sections, selectedSlug, basisFilter, query]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="editorial-card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl space-y-2">
            <span className="font-kufi inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
              <GitBranch className="h-3.5 w-3.5" />
              {messages.nav.relationships}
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
              {data.intro}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {locale === "ar" ? (
              <span
                lang="ar"
                dir="rtl"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-bold text-[var(--accent)] tabular-nums"
              >
                {formatNum(data.declaredStats.sectionsCount)} أقسام •{" "}
                {formatNum(data.declaredStats.entriesCount)} بنداً •{" "}
                {formatNum(data.declaredStats.versesCount)} آية
              </span>
            ) : (
              <span className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-bold text-[var(--accent)] tabular-nums">
                {formatNum(data.declaredStats.sectionsCount)} {messages.topics.sectionPlural} •{" "}
                {formatNum(data.declaredStats.versesCount)} {messages.ui.versesCount}
              </span>
            )}
          </div>
        </div>

        {/* Mode & Filters */}
        <div className="mt-6 flex flex-col gap-3 border-t border-[var(--border)] pt-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="inline-flex w-fit rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1">
            <button
              type="button"
              onClick={() => setViewMode("graph")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                viewMode === "graph"
                  ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              <Network className="h-3.5 w-3.5" />
              <span>{messages.phase4.viewGraph}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                viewMode === "list"
                  ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              <ListFilter className="h-3.5 w-3.5" />
              <span>{messages.phase4.viewList}</span>
            </button>
          </div>

          <div className="flex flex-1 flex-wrap items-center gap-2 lg:justify-end">
            <div className="relative min-w-[210px] flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={messages.phase4.searchPlaceholder}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] py-1.5 ps-9 pe-3 text-xs text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none sm:text-sm"
              />
            </div>

            <select
              value={selectedSlug}
              onChange={(e) => setSelectedSlug(e.target.value)}
              className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-medium text-[var(--ink)]"
            >
              <option value="">{messages.phase4.allProphets}</option>
              {graph.nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {messages.prophets[n.id as keyof typeof messages.prophets] || n.nameAr}
                </option>
              ))}
            </select>

            <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--bg)] p-0.5 text-xs">
              {(
                [
                  { id: "all", label: messages.phase4.allBasis },
                  { id: "quran", label: messages.phase4.basisQuran },
                  { id: "tafsir", label: messages.phase4.basisTafsir },
                ] as const
              ).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBasisFilter(b.id)}
                  className={`rounded-lg px-2.5 py-1.5 font-medium ${
                    basisFilter === b.id
                      ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Lineage Graph */}
      {viewMode === "graph" && (
        <section className="editorial-card rounded-3xl p-4 sm:p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
            <span>{messages.phase4.selectProphetPrompt}</span>
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-5 bg-[var(--accent)]" />
                {messages.phase4.basisQuran}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-5 border-t-2 border-dashed border-[var(--gold)]" />
                {messages.phase4.basisTafsir}
              </span>
              {selectedSlug && (
                <button
                  type="button"
                  onClick={() => setSelectedSlug("")}
                  className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 font-semibold text-[var(--accent)]"
                >
                  {messages.phase4.clearFilter}
                </button>
              )}
            </div>
          </div>

          <div className="mb-2 flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setMapZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
              aria-label="Zoom out"
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 text-sm font-bold text-[var(--ink)] hover:border-[var(--accent)]"
            >
              −
            </button>
            <button
              type="button"
              onClick={() => setMapZoom(1)}
              className="inline-flex min-h-[36px] items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 text-xs font-semibold text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
            >
              {Math.round(mapZoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setMapZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
              aria-label="Zoom in"
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 text-sm font-bold text-[var(--ink)] hover:border-[var(--accent)]"
            >
              +
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-2">
            <svg
              viewBox="0 0 1000 448"
              className="w-full origin-top-left transition-all duration-150"
              style={{ minWidth: `${Math.round(780 * mapZoom)}px` }}
            >
              {/* Edges */}
              {graph.edges.map((edge) => {
                if (basisFilter !== "all" && edge.basis !== basisFilter) return null;
                const sNode = nodeById.get(edge.source);
                const tNode = nodeById.get(edge.target);
                if (!sNode || !tNode) return null;

                const isHighlighted =
                  selectedSlug &&
                  (edge.source === selectedSlug || edge.target === selectedSlug);
                const opacity = selectedSlug ? (isHighlighted ? 0.85 : 0.06) : 0.22;

                const midX = (sNode.x + tNode.x) / 2;
                const midY = (sNode.y + tNode.y) / 2 - 22;

                return (
                  <path
                    key={edge.id}
                    d={`M ${sNode.x} ${sNode.y} Q ${midX} ${midY} ${tNode.x} ${tNode.y}`}
                    fill="none"
                    stroke={edge.basis === "tafsir" ? "var(--gold)" : "var(--accent)"}
                    strokeWidth={isHighlighted ? 2 : 1.15}
                    strokeDasharray={edge.basis === "tafsir" ? "5 4" : undefined}
                    opacity={opacity}
                  />
                );
              })}

              {/* Prophet Nodes */}
              {positionedNodes.map((node) => {
                const isSelected = selectedSlug === node.id;
                const isConnected = !selectedSlug || connectedToSelected.has(node.id);
                const label =
                  messages.prophets[node.id as keyof typeof messages.prophets] || node.nameAr;

                return (
                  <g
                    key={node.id}
                    onClick={() => setSelectedSlug(isSelected ? "" : node.id)}
                    style={{
                      cursor: "pointer",
                      opacity: isConnected ? 1 : 0.28,
                      transition: "opacity 160ms ease",
                    }}
                  >
                    <rect
                      x={node.x - 84}
                      y={node.y - 21}
                      width="168"
                      height="42"
                      rx="14"
                      fill={
                        isSelected
                          ? "var(--accent)"
                          : node.isUluAlAzm
                            ? "var(--gold-soft)"
                            : "var(--surface)"
                      }
                      stroke={
                        isSelected
                          ? "var(--accent)"
                          : node.isUluAlAzm
                            ? "var(--gold)"
                            : "var(--border)"
                      }
                      strokeWidth={isSelected ? 2 : 1.25}
                    />
                    <text
                      x={node.x}
                      y={node.y + 4}
                      textAnchor="middle"
                      fontSize={label.length > 16 ? "10.5" : label.length > 12 ? "11.5" : "12.5"}
                      fontWeight="700"
                      fill={isSelected ? "var(--accent-ink)" : "var(--ink)"}
                    >
                      {label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </section>
      )}

      {/* Quick-jump index for all relationships grouped by section/type */}
      <section className="editorial-card rounded-2xl p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[var(--ink)]">
            {messages.phase4.jumpTitle} ({formatNum(data.declaredStats.entriesCount)})
          </h2>
          {(selectedSlug || basisFilter !== "all" || query) && (
            <button
              type="button"
              onClick={() => {
                setSelectedSlug("");
                setBasisFilter("all");
                setQuery("");
              }}
              className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent)]"
            >
              {messages.phase4.jumpAll}
            </button>
          )}
        </div>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {data.sections.map((sec) => (
            <div
              key={`jump-${sec.id}`}
              className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3"
            >
              <p className="mb-2 text-xs font-bold text-[var(--accent)]">
                {toArabicIndicDigits(sec.order)}. {sec.title} ({formatNum(sec.entries.length)})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {sec.entries.map((entry) => (
                  <a
                    key={`jump-link-${entry.id}`}
                    href={`#${entry.id}`}
                    onClick={() => openSectionAndJump(sec.id)}
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[11px] font-medium text-[var(--ink-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    {entry.title}
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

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

      {/* Filtered Sections & Evidence Cards */}
      <section className="space-y-4">
        {filteredSections.map((sec) => {
          const isOpen = isFiltering || openSectionIds.has(sec.id);
          return (
            <div key={sec.id} className="space-y-4">
              <button
                type="button"
                onClick={() => toggleSection(sec.id)}
                aria-expanded={isOpen}
                className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-start transition-colors hover:border-[var(--accent)]/60"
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
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              entry.basis === "tafsir"
                                ? "bg-[var(--gold-soft)] text-[var(--gold)]"
                                : "bg-[var(--accent-soft)] text-[var(--accent)]"
                            }`}
                          >
                            {entry.basisLabel}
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
                        {entry.tafsirCitation && (
                          <p className="text-xs font-semibold text-[var(--gold)]">
                            {entry.tafsirCitation}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {entry.linkedProphets.map((slug) => (
                            <Link
                              key={slug}
                              href={`/${locale}/prophets/${slug}`}
                              className="inline-flex min-h-[36px] items-center rounded-lg bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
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
