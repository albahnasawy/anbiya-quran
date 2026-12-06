"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Download,
  HardDriveDownload,
  Loader2,
  Monitor,
  Share,
  Smartphone,
  X,
} from "lucide-react";
import {
  downloadEncyclopediaOffline,
  getDeferredInstallPrompt,
  isOfflineDownloaded,
  setDeferredInstallPrompt,
  type BeforeInstallPromptEvent,
} from "@/lib/pwa-offline";
import type { Messages } from "@/lib/i18n";
import type { Locale } from "@/types/corpus";

type PlatformKind = "desktop" | "android" | "ios";

function detectPlatform(): PlatformKind {
  if (typeof navigator === "undefined") return "desktop";
  const ua = navigator.userAgent || "";
  const isIOS =
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (isIOS) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}

function detectStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    Boolean(nav.standalone)
  );
}

export function InstallPwaControl({
  locale,
  messages,
  variant = "compact",
}: {
  locale: Locale;
  messages: Messages;
  variant?: "compact" | "card";
}) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [platform, setPlatform] = useState<PlatformKind>("desktop");
  const [modalOpen, setModalOpen] = useState(false);

  const [offlineReady, setOfflineReady] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [offlineErr, setOfflineErr] = useState(false);

  useEffect(() => {
    setPlatform(detectPlatform());
    setInstalled(detectStandalone());
    setDeferredPrompt(getDeferredInstallPrompt());
    setOfflineReady(isOfflineDownloaded(locale));

    const onAvailable = () => setDeferredPrompt(getDeferredInstallPrompt());
    const onInstalled = () => {
      setDeferredPrompt(null);
      setInstalled(true);
    };

    window.addEventListener("pwa-install-available", onAvailable);
    window.addEventListener("pwa-installed", onInstalled);
    return () => {
      window.removeEventListener("pwa-install-available", onAvailable);
      window.removeEventListener("pwa-installed", onInstalled);
    };
  }, [locale]);

  useEffect(() => {
    if (!modalOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setModalOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen]);

  async function handleNativeInstall() {
    if (!deferredPrompt) {
      setModalOpen(true);
      return;
    }
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setInstalled(true);
      }
      setDeferredInstallPrompt(null);
      setDeferredPrompt(null);
    } catch {
      setModalOpen(true);
    }
  }

  async function handleDownloadOffline() {
    if (downloading) return;
    setDownloading(true);
    setOfflineErr(false);
    setProgress({ done: 0, total: 37 });
    try {
      const res = await downloadEncyclopediaOffline(locale, (done, total) => {
        setProgress({ done, total });
      });
      if (res.cachedCount > 0) {
        setOfflineReady(true);
      } else {
        setOfflineErr(true);
      }
    } catch {
      setOfflineErr(true);
    } finally {
      setDownloading(false);
    }
  }

  const pwa = messages.pwa;
  const pct =
    progress && progress.total > 0
      ? Math.round((progress.done / progress.total) * 100)
      : 0;

  const progressText = progress
    ? pwa.downloadingProgress
        .replace("{done}", String(progress.done))
        .replace("{total}", String(progress.total))
    : "";

  const platforms: Array<{
    id: PlatformKind;
    title: string;
    steps: string;
    icon: typeof Monitor;
  }> = [
    { id: "desktop", title: pwa.desktopTitle, steps: pwa.desktopSteps, icon: Monitor },
    { id: "android", title: pwa.androidTitle, steps: pwa.androidSteps, icon: Smartphone },
    { id: "ios", title: pwa.iosTitle, steps: pwa.iosSteps, icon: Share },
  ];

  return (
    <>
      {variant === "compact" ? (
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/40 bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--accent)] shadow-xs transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-ink)]"
        >
          {installed ? (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <Download className="h-3.5 w-3.5 shrink-0" />
          )}
          <span>{installed ? pwa.installedBadge : pwa.installBtn}</span>
        </button>
      ) : (
        <section className="editorial-card rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-[var(--ink)]">{pwa.modalTitle}</h2>
              <p className="text-xs leading-relaxed text-[var(--ink-muted)]">{pwa.modalSubtitle}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {installed ? (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--accent)]">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{pwa.installedBadge}</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => (deferredPrompt ? handleNativeInstall() : setModalOpen(true))}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-ink)] shadow-xs hover:opacity-90"
                >
                  <Download className="h-4 w-4" />
                  <span>{deferredPrompt ? pwa.installNowBtn : pwa.installBtn}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleDownloadOffline}
                disabled={downloading}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  offlineReady
                    ? "border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] hover:border-[var(--accent)]"
                }`}
              >
                {downloading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
                ) : offlineReady ? (
                  <CheckCircle2 className="h-4 w-4 text-[var(--accent)]" />
                ) : (
                  <HardDriveDownload className="h-4 w-4 text-[var(--accent)]" />
                )}
                <span>
                  {downloading
                    ? `${pct}%`
                    : offlineReady
                      ? pwa.offlineReadyBtn
                      : pwa.downloadOfflineBtn}
                </span>
              </button>
            </div>
          </div>

          {downloading && progress && (
            <div className="mt-4 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
                <span>{progressText}</span>
                <span className="font-semibold text-[var(--accent)]">{pct}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                <div
                  className="h-full rounded-full bg-[var(--accent)] transition-all duration-200"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          )}

          {offlineErr && (
            <p className="mt-3 text-xs text-[var(--gold)]">{pwa.offlineError}</p>
          )}
        </section>
      )}

      {/* Cross-Platform Install + Offline Download Modal */}
      {modalOpen && (
        <div
          className="no-print fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={pwa.modalTitle}
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl">
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-[var(--ink)] sm:text-lg">
                  {pwa.modalTitle}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                  {pwa.modalSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label={pwa.close}
                className="shrink-0 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2 text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Content */}
            <div className="space-y-4 overflow-y-auto px-5 py-5">
              {/* Native 1-Click Install CTA when supported */}
              {deferredPrompt && !installed && (
                <button
                  type="button"
                  onClick={handleNativeInstall}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-4 py-3 text-sm font-bold text-[var(--accent-ink)] shadow-sm hover:opacity-90"
                >
                  <Download className="h-4 w-4" />
                  <span>{pwa.installNowBtn}</span>
                </button>
              )}

              {installed && (
                <div className="flex items-center gap-2 rounded-2xl border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-4 py-3 text-xs font-semibold text-[var(--accent)]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{pwa.installedBadge}</span>
                </div>
              )}

              {/* Platform Cards: Desktop, Android, iPhone */}
              <div className="grid gap-3">
                {platforms.map((item) => {
                  const Icon = item.icon;
                  const isCurrent = platform === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`rounded-2xl border p-4 ${
                        isCurrent
                          ? "border-[var(--accent)]/50 bg-[var(--accent-soft)]/45"
                          : "border-[var(--border)] bg-[var(--bg)]/60"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--surface)] text-[var(--accent)] shadow-xs">
                          <Icon className="h-4 w-4" />
                        </span>
                        <h3 className="text-sm font-bold text-[var(--ink)]">{item.title}</h3>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-[var(--ink-muted)]">
                        {item.steps}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* 1-Click Full Offline Download Section */}
              <div className="rounded-2xl border border-[var(--gold)]/35 bg-[var(--gold-soft)]/40 p-4">
                <div className="flex items-start gap-2.5">
                  <HardDriveDownload className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <h3 className="text-sm font-bold text-[var(--ink)]">
                      {pwa.offlineSectionTitle}
                    </h3>
                    <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                      {pwa.offlineSectionDesc}
                    </p>

                    <button
                      type="button"
                      onClick={handleDownloadOffline}
                      disabled={downloading}
                      className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-ink)] hover:opacity-90 disabled:opacity-70"
                    >
                      {downloading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : offlineReady ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <HardDriveDownload className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {downloading
                          ? progressText
                          : offlineReady
                            ? pwa.offlineReadyBtn
                            : pwa.downloadOfflineBtn}
                      </span>
                    </button>

                    {downloading && progress && (
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface)]">
                        <div
                          className="h-full rounded-full bg-[var(--accent)] transition-all duration-200"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    )}

                    {offlineErr && (
                      <p className="text-xs text-[var(--ink)]">{pwa.offlineError}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
