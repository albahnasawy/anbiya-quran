"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { BookOpen, GitBranch, Layers, Scale, Search, User, X } from "lucide-react";
import { normalizeArabic } from "@/lib/arabic-normalize";
import type { Messages } from "@/lib/i18n";
import type { Locale, SearchRecord } from "@/types/corpus";
import { useApp } from "@/components/providers/AppProvider";

interface CommandSearchProps {
  locale: Locale;
  messages: Messages;
}

export function CommandSearch({ locale, messages }: CommandSearchProps) {
  const { isSearchOpen, setSearchOpen } = useApp();
  const [query, setQuery] = useState("");
  const [records, setRecords] = useState<SearchRecord[] | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isSearchOpen) return;
    setTimeout(() => inputRef.current?.focus(), 40);

    if (records === null && !loading) {
      setLoading(true);
      fetch("/data/search-index.json")
        .then((res) => res.json())
        .then((data: SearchRecord[]) => setRecords(data))
        .catch(() => setRecords([]))
        .finally(() => setLoading(false));
    }
  }, [isSearchOpen, records, loading]);

  const results = useMemo(() => {
    if (!records) return [];
    const normQuery = normalizeArabic(query);
    if (!normQuery) return records.filter((r) => r.type === "prophet").slice(0, 8);
    const terms = normQuery.split(" ").filter(Boolean);
    const matched = records.filter((rec) =>
      terms.every((t) => rec.searchText.includes(t))
    );
    return matched.slice(0, 32);
  }, [records, query]);

  if (!isSearchOpen) return null;

  const typeMeta: Record<SearchRecord["type"], { label: string; icon: typeof BookOpen }> = {
    prophet: { label: messages.search.typeProphet, icon: User },
    stage: { label: messages.search.typeStage, icon: Layers },
    passage: { label: messages.search.typePassage, icon: BookOpen },
    relationship: { label: messages.search.typeRelationship, icon: GitBranch },
    legislation: { label: messages.search.typeLegislation, icon: Scale },
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-3 pt-16 backdrop-blur-xs sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label={messages.search.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) setSearchOpen(false);
      }}
    >
      <div className="editorial-card w-full max-w-2xl overflow-hidden rounded-2xl">
        {/* Search Input Header */}
        <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3">
          <Search className="h-5 w-5 shrink-0 text-[var(--accent)]" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={messages.search.placeholder}
            className="w-full bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none sm:text-base"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)]"
            aria-label={messages.search.close}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[65vh] overflow-y-auto p-3">
          {loading ? (
            <p className="py-10 text-center text-sm text-[var(--ink-muted)]">
              {messages.search.loading}
            </p>
          ) : results.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--ink-muted)]">
              {query.trim() ? messages.search.noResults : messages.search.emptyPrompt}
            </p>
          ) : (
            <ul className="space-y-1.5">
              {results.map((item) => {
                const meta = typeMeta[item.type];
                const Icon = meta.icon;
                return (
                  <li key={item.id}>
                    <Link
                      href={`/${locale}${item.href}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-start gap-3 rounded-xl border border-transparent px-3 py-2.5 transition-colors hover:border-[var(--border)] hover:bg-[var(--bg-subtle)]/65"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[var(--ink)]">
                            {item.title}
                          </span>
                          <span className="rounded-md bg-[var(--gold-soft)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--gold)]">
                            {meta.label}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[var(--ink-muted)]">{item.subtitle}</p>
                        {item.textPreview && (
                          <p
                            lang="ar"
                            dir="rtl"
                            className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--ink)]/85"
                          >
                            {item.textPreview}
                          </p>
                        )}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
