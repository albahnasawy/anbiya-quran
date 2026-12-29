"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Eye,
  KeyRound,
  Loader2,
  LogOut,
  Send,
  Sparkles,
  XCircle,
} from "lucide-react";

type Platform = "facebook" | "instagram" | "telegram" | "x";
type ContentMode = "auto" | "reel" | "verse";

interface CatalogReel {
  id: string;
  titleAr: string;
  sourceAr: string;
  category: string;
}

interface CatalogProphet {
  slug: string;
  nameAr: string;
  displayTitle: string;
}

interface CatalogPassage {
  id: string;
  stageTitle: string;
  surahName: string;
  ayahRangeLabel: string;
  preview: string;
}

interface PublishReport {
  dryRun: boolean;
  contentType: "reel" | "verse";
  item: {
    id: string;
    titleAr: string;
    sourceAr: string;
    pageUrl: string;
    videoUrl: string | null;
    posterUrl: string | null;
  };
  caption: string;
  results: Array<{
    platform: Platform;
    status: "published" | "skipped" | "dry_run" | "error";
    postId?: string;
    reason?: string;
  }>;
}

const SESSION_KEY = "anbiya_admin_cron_secret";

const PLATFORM_LABELS: Record<Platform, string> = {
  facebook: "فيسبوك (الصفحة)",
  instagram: "إنستجرام (ريلز)",
  telegram: "تيليجرام (القناة)",
  x: "منصة X",
};

export function AdminPublishClient() {
  const [secretInput, setSecretInput] = useState("");
  const [secret, setSecret] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(false);

  const [reels, setReels] = useState<CatalogReel[]>([]);
  const [prophets, setProphets] = useState<CatalogProphet[]>([]);
  const [configured, setConfigured] = useState<Record<Platform, boolean>>({
    facebook: false,
    instagram: false,
    telegram: false,
    x: false,
  });

  const [mode, setMode] = useState<ContentMode>("auto");
  const [selectedReelId, setSelectedReelId] = useState("");
  const [selectedProphetSlug, setSelectedProphetSlug] = useState("");
  const [passages, setPassages] = useState<CatalogPassage[]>([]);
  const [loadingPassages, setLoadingPassages] = useState(false);
  const [selectedPassageId, setSelectedPassageId] = useState("");

  const [selectedPlatforms, setSelectedPlatforms] = useState<Platform[]>([
    "facebook",
    "instagram",
    "telegram",
  ]);
  const [submitting, setSubmitting] = useState<"preview" | "publish" | null>(null);
  const [report, setReport] = useState<PublishReport | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function loadCatalog(token: string) {
    setLoadingCatalog(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/social/catalog", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        setAuthError("كلمة السر (CRON_SECRET) غير صحيحة أو غير مضافة بعد على Vercel.");
        setSecret(null);
        sessionStorage.removeItem(SESSION_KEY);
        return;
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as {
        reels: CatalogReel[];
        prophets: CatalogProphet[];
        configuredPlatforms: Record<Platform, boolean>;
      };
      setSecret(token);
      sessionStorage.setItem(SESSION_KEY, token);
      setReels(data.reels);
      setProphets(data.prophets);
      setConfigured(data.configuredPlatforms);
      if (data.reels.length > 0) setSelectedReelId(data.reels[0].id);
      if (data.prophets.length > 0) setSelectedProphetSlug(data.prophets[0].slug);
    } catch {
      setAuthError("تعذر الاتصال بالخادم. تأكد من الاتصال بالإنترنت وحاول مرة أخرى.");
    } finally {
      setLoadingCatalog(false);
    }
  }

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_KEY);
      if (saved) {
        setSecretInput(saved);
        void loadCatalog(saved);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!secret || mode !== "verse" || !selectedProphetSlug) return;
    let cancelled = false;
    setLoadingPassages(true);
    fetch(`/api/social/catalog?prophetSlug=${encodeURIComponent(selectedProphetSlug)}`, {
      headers: { Authorization: `Bearer ${secret}` },
    })
      .then((r) => r.json())
      .then((data: { passages?: CatalogPassage[] }) => {
        if (cancelled) return;
        const list = data.passages || [];
        setPassages(list);
        setSelectedPassageId(list[0]?.id || "");
      })
      .catch(() => {
        if (!cancelled) setPassages([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingPassages(false);
      });
    return () => {
      cancelled = true;
    };
  }, [secret, mode, selectedProphetSlug]);

  function togglePlatform(p: Platform) {
    setSelectedPlatforms((prev) =>
      prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
    );
  }

  async function runAction(dryRun: boolean) {
    if (!secret) return;
    if (!dryRun) {
      const confirmed = window.confirm(
        "هل أنت متأكد من النشر الآن على المنصات المحددة؟"
      );
      if (!confirmed) return;
    }

    setSubmitting(dryRun ? "preview" : "publish");
    setActionError(null);
    try {
      const body: Record<string, unknown> = {
        type: mode,
        dryRun,
        platforms: selectedPlatforms,
      };
      if (mode === "reel" && selectedReelId) {
        body.reelId = selectedReelId;
      } else if (mode === "verse" && selectedProphetSlug) {
        body.prophetSlug = selectedProphetSlug;
        if (selectedPassageId) body.passageId = selectedPassageId;
      }

      const res = await fetch("/api/social/publish", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${secret}`,
        },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || "تعذر تنفيذ العملية");
        return;
      }
      setReport(data as PublishReport);
    } catch {
      setActionError("حدث خطأ في الاتصال أثناء التنفيذ.");
    } finally {
      setSubmitting(null);
    }
  }

  function handleLogout() {
    setSecret(null);
    setSecretInput("");
    setReport(null);
    sessionStorage.removeItem(SESSION_KEY);
  }

  if (!secret) {
    return (
      <section className="editorial-card mx-auto max-w-md rounded-3xl p-6 sm:p-8">
        <div className="mb-6 space-y-2 text-center">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <KeyRound className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-[var(--ink)]">لوحة النشر الرسمية</h1>
          <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
            أدخل كلمة سر النشر (CRON_SECRET) لمعاينة البوستات ونشر الريلز أو آيات الأنبياء
            يدويًا على صفحات المشروع.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (secretInput.trim()) void loadCatalog(secretInput.trim());
          }}
          className="space-y-4"
        >
          <input
            type="password"
            value={secretInput}
            onChange={(e) => setSecretInput(e.target.value)}
            placeholder="CRON_SECRET"
            dir="ltr"
            required
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          />

          {authError && (
            <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400">
              {authError}
            </p>
          )}

          <button
            type="submit"
            disabled={loadingCatalog}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-ink)] transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {loadingCatalog ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <KeyRound className="h-4 w-4" />
            )}
            <span>دخول للوحة النشر</span>
          </button>
        </form>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <header className="editorial-card flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
            <Sparkles className="h-3.5 w-3.5" />
            النشر التلقائي واليدوي
          </span>
          <h1 className="text-2xl font-bold text-[var(--ink)]">
            استوديو النشر — الأنبياء في القرآن
          </h1>
          <p className="text-xs text-[var(--ink-muted)]">
            التلقائي ينشر يوميًا الساعة 8 صباحًا بتوقيت القاهرة (يوم ريل ويوم آية من قصص
            الأنبياء)، ويمكنك النشر يدويًا من هنا في أي وقت.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--ink-muted)] hover:border-red-500 hover:text-red-500"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>خروج</span>
        </button>
      </header>

      {/* Content Picker */}
      <section className="editorial-card space-y-5 rounded-3xl p-6">
        <div className="space-y-2">
          <label className="text-xs font-bold text-[var(--ink)]">1. اختر نوع المحتوى</label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {(
              [
                { id: "auto", label: "محتوى اليوم التلقائي" },
                { id: "reel", label: `ريل جاهز (${reels.length})` },
                { id: "verse", label: `آية من قصص الأنبياء (${prophets.length} نبي)` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setMode(opt.id);
                  setReport(null);
                }}
                className={`min-h-[42px] rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  mode === opt.id
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:border-[var(--accent)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {mode === "reel" && (
          <div className="space-y-2">
            <label className="text-xs font-bold text-[var(--ink)]">اختر الريل</label>
            <select
              value={selectedReelId}
              onChange={(e) => setSelectedReelId(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
            >
              {reels.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.titleAr} — {r.sourceAr}
                </option>
              ))}
            </select>
          </div>
        )}

        {mode === "verse" && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-xs font-bold text-[var(--ink)]">اختر النبي</label>
              <select
                value={selectedProphetSlug}
                onChange={(e) => setSelectedProphetSlug(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
              >
                {prophets.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.displayTitle}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-[var(--ink)]">
                اختر الموضع القرآني ({passages.length})
              </label>
              <select
                value={selectedPassageId}
                onChange={(e) => setSelectedPassageId(e.target.value)}
                disabled={loadingPassages}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)] disabled:opacity-60"
              >
                {passages.map((p) => (
                  <option key={p.id} value={p.id}>
                    سورة {p.surahName} ({p.ayahRangeLabel}) — {p.stageTitle}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Platforms */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-[var(--ink)]">
            2. المنصات (الأخضر = مربوط وجاهز على Vercel)
          </label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(["facebook", "instagram", "telegram", "x"] as Platform[]).map((p) => {
              const active = selectedPlatforms.includes(p);
              const isReady = configured[p];
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => togglePlatform(p)}
                  className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-start transition-colors ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                      : "border-[var(--border)] bg-[var(--bg)] opacity-70"
                  }`}
                >
                  <span className="text-xs font-bold text-[var(--ink)]">
                    {PLATFORM_LABELS[p]}
                  </span>
                  <span
                    className={`text-[10px] font-semibold ${
                      isReady ? "text-emerald-600 dark:text-emerald-400" : "text-[var(--ink-muted)]"
                    }`}
                  >
                    {isReady ? "● مربوط وجاهز" : "○ غير مربوط بعد"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {actionError && (
          <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400">
            {actionError}
          </p>
        )}

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            disabled={submitting !== null || selectedPlatforms.length === 0}
            onClick={() => void runAction(true)}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--accent)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)] disabled:opacity-50"
          >
            {submitting === "preview" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
            <span>معاينة البوست (بدون نشر)</span>
          </button>

          <button
            type="button"
            disabled={submitting !== null || selectedPlatforms.length === 0}
            onClick={() => void runAction(false)}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-ink)] hover:opacity-90 disabled:opacity-50"
          >
            {submitting === "publish" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span>انشر الآن على الصفحات</span>
          </button>
        </div>
      </section>

      {/* Preview / Publish Report */}
      {report && (
        <section className="editorial-card space-y-4 rounded-3xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[var(--ink)]">
              {report.dryRun ? "معاينة البوست قبل النشر" : "نتيجة النشر"}
            </h2>
            <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
              {report.contentType === "reel" ? "ريل فيديو 9:16" : "آية من قصص الأنبياء"}
            </span>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
            <p className="whitespace-pre-wrap text-sm leading-7 text-[var(--ink)]">
              {report.caption}
            </p>
            {report.item.videoUrl && (
              <p dir="ltr" className="mt-3 truncate text-xs text-[var(--ink-muted)]">
                MP4: {report.item.videoUrl}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {report.results.map((r) => (
              <div
                key={r.platform}
                className="flex items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3"
              >
                {r.status === "published" || r.status === "dry_run" ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                ) : r.status === "error" ? (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                ) : (
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
                )}
                <div className="min-w-0 text-xs">
                  <p className="font-bold text-[var(--ink)]">
                    {PLATFORM_LABELS[r.platform]} —{" "}
                    <span className="font-normal text-[var(--ink-muted)]">{r.status}</span>
                  </p>
                  {r.postId && (
                    <p dir="ltr" className="truncate text-[11px] text-emerald-600">
                      ID: {r.postId}
                    </p>
                  )}
                  {r.reason && (
                    <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">{r.reason}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
