"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  BookMarked,
  CheckCircle2,
  Download,
  NotebookPen,
  Trash2,
  Upload,
} from "lucide-react";
import { toArabicIndicDigits } from "@/lib/arabic-normalize";
import { exportBackupJson, importBackupJson } from "@/lib/storage";
import type { Messages } from "@/lib/i18n";
import type { Locale, MasterIndexData } from "@/types/corpus";
import { useApp } from "@/components/providers/AppProvider";
import { InstallPwaControl } from "@/components/pwa/InstallPwaControl";
import { HairlineFolioRiffle } from "@/components/ui/HairlineFolioRiffle";

interface LibraryClientProps {
  locale: Locale;
  messages: Messages;
  indexData: MasterIndexData;
}

export function LibraryClient({ locale, messages, indexData }: LibraryClientProps) {
  const { state, hydrated, toggleBookmark, upsertNote, deleteNote, replaceState } = useApp();
  const [tab, setTab] = useState<"progress" | "bookmarks" | "notes">("progress");
  const [noteTarget, setNoteTarget] = useState("general");
  const [noteBody, setNoteBody] = useState("");
  const [importStatus, setImportStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatNum = (n: number) => n.toLocaleString("en-US");

  const sortedProphets = [...indexData.prophets].sort(
    (a, b) => a.chronologicalOrder - b.chronologicalOrder
  );

  function handleSaveNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteBody.trim()) return;
    const isGeneral = noteTarget === "general";
    const targetTitle = isGeneral
      ? messages.phase4.noteGeneral
      : messages.prophets[noteTarget as keyof typeof messages.prophets] || noteTarget;

    upsertNote({
      id: `note-${Date.now()}`,
      targetId: noteTarget,
      targetTitle,
      href: isGeneral ? "/library" : `/prophets/${noteTarget}`,
      prophetSlug: isGeneral ? undefined : noteTarget,
      body: noteBody.trim(),
    });
    setNoteBody("");
  }

  function handleExport() {
    const json = exportBackupJson(state);
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "anbiya-quran-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = importBackupJson(text);
      if (result.ok) {
        replaceState(result.state);
        setImportStatus({ ok: true, msg: messages.phase4.importSuccess });
      } else {
        setImportStatus({ ok: false, msg: messages.phase4.importError });
      }
    } catch {
      setImportStatus({ ok: false, msg: messages.phase4.importError });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-8">
      <InstallPwaControl locale={locale} messages={messages} variant="card" />

      {/* Header */}
      <section className="editorial-card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0 flex-1 space-y-4">
            <div>
              <span className="font-kufi inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
                <BookMarked className="h-3.5 w-3.5" />
                {messages.nav.library}
              </span>
              <h1 className="font-calligraphy mt-2 text-3xl font-bold text-[var(--ink)] sm:text-4xl">
                {messages.nav.library}
              </h1>
              <p className="mt-1 text-sm text-[var(--ink-muted)]">{messages.about.offlineBody}</p>
            </div>

            <div className="inline-flex flex-wrap rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1">
              {(
                [
                  { id: "progress", label: messages.phase4.tabProgress, icon: CheckCircle2 },
                  {
                    id: "bookmarks",
                    label: `${messages.phase4.tabBookmarks} (${formatNum(
                      hydrated ? state.bookmarks.length : 0
                    )})`,
                    icon: Bookmark,
                  },
                  {
                    id: "notes",
                    label: `${messages.phase4.tabNotes} (${formatNum(
                      hydrated ? state.notes.length : 0
                    )})`,
                    icon: NotebookPen,
                  },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold ${
                      tab === t.id
                        ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                        : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <HairlineFolioRiffle className="hidden shrink-0 md:flex" />
        </div>
      </section>

      {/* TAB 1: READING PROGRESS */}
      {tab === "progress" && (
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sortedProphets.map((p) => {
            const done = hydrated ? (state.completedStages[p.slug]?.length || 0) : 0;
            const total = p.storyStats.stagesCount || 1;
            const pct = Math.min(100, Math.round((done / total) * 100));

            return (
              <Link
                key={p.slug}
                href={`/${locale}/prophets/${p.slug}`}
                className="editorial-card rounded-2xl p-4 transition-colors hover:border-[var(--accent)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[var(--ink)]">
                    {messages.prophets[p.slug as keyof typeof messages.prophets] || p.nameAr}
                  </span>
                  <span className="text-xs font-semibold text-[var(--accent)]">{pct}%</span>
                </div>
                <p className="mt-1 text-xs text-[var(--ink-muted)]">
                  {formatNum(done)} / {formatNum(p.storyStats.stagesCount)} {messages.home.stages}
                </p>
                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent)]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </Link>
            );
          })}
        </section>
      )}

      {/* TAB 2: BOOKMARKS */}
      {tab === "bookmarks" && (
        <section className="space-y-3">
          {!hydrated || state.bookmarks.length === 0 ? (
            <div className="editorial-card rounded-2xl p-8 text-center text-sm text-[var(--ink-muted)]">
              {messages.phase4.noBookmarks}
            </div>
          ) : (
            state.bookmarks.map((bm) => (
              <div
                key={bm.id}
                className="editorial-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4"
              >
                <Link href={`/${locale}${bm.href}`} className="min-w-0 flex-1 hover:text-[var(--accent)]">
                  <p className="font-bold text-[var(--ink)]">{bm.title}</p>
                  {bm.subtitle && (
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">{bm.subtitle}</p>
                  )}
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    toggleBookmark({
                      id: bm.id,
                      kind: bm.kind,
                      title: bm.title,
                      subtitle: bm.subtitle,
                      href: bm.href,
                      prophetSlug: bm.prophetSlug,
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs text-[var(--ink-muted)] hover:border-red-500 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{messages.phase4.delete}</span>
                </button>
              </div>
            ))
          )}
        </section>
      )}

      {/* TAB 3: NOTES & BACKUP */}
      {tab === "notes" && (
        <div className="space-y-6">
          <form onSubmit={handleSaveNote} className="editorial-card space-y-3 rounded-2xl p-6">
            <label className="block text-xs font-semibold text-[var(--ink-muted)]">
              {messages.phase4.noteProphetLabel}
              <select
                value={noteTarget}
                onChange={(e) => setNoteTarget(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              >
                <option value="general">{messages.phase4.noteGeneral}</option>
                {sortedProphets.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {messages.prophets[p.slug as keyof typeof messages.prophets] || p.nameAr}
                  </option>
                ))}
              </select>
            </label>

            <textarea
              rows={3}
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              placeholder={messages.phase4.notePlaceholder}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
            />

            <button
              type="submit"
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-ink)]"
            >
              {messages.phase4.saveNote}
            </button>
          </form>

          {hydrated && state.notes.length > 0 && (
            <div className="space-y-3">
              {state.notes.map((n) => (
                <div key={n.id} className="editorial-card rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/${locale}${n.href}`}
                      className="text-sm font-bold text-[var(--accent)] hover:underline"
                    >
                      {n.targetTitle}
                    </Link>
                    <button
                      type="button"
                      onClick={() => deleteNote(n.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2 py-1 text-xs text-[var(--ink-muted)] hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{messages.phase4.delete}</span>
                    </button>
                  </div>
                  <p className="arabic-prose mt-2 whitespace-pre-wrap text-[var(--ink)]">{n.body}</p>
                </div>
              ))}
            </div>
          )}

          {/* JSON Backup Controls */}
          <div className="editorial-card space-y-3 rounded-2xl p-6">
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-ink)]"
              >
                <Download className="h-4 w-4" />
                <span>{messages.phase4.exportBackup}</span>
              </button>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)]">
                <Upload className="h-4 w-4" />
                <span>{messages.phase4.importBackup}</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImport}
                  className="hidden"
                />
              </label>
            </div>

            {importStatus && (
              <p
                className={`text-xs font-semibold ${
                  importStatus.ok ? "text-[var(--accent)]" : "text-red-600"
                }`}
              >
                {importStatus.msg}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
