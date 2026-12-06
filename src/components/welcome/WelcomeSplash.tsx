"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, ExternalLink, Moon, Sun, SwatchBook } from "lucide-react";
import { BrandLogo, BrandWordmark } from "@/components/ui/BrandLogo";
import { GeometricDivider } from "@/components/ui/GeometricDivider";
import { InstallPwaControl } from "@/components/pwa/InstallPwaControl";
import { LOCALES, LOCALE_META, getMessages } from "@/lib/i18n";
import type { AppStorageState } from "@/lib/sanitize";
import { DEFAULT_APP_STATE, loadAppState, saveAppState } from "@/lib/storage";
import type { Locale, ThemeMode } from "@/types/corpus";

const GATEWAY_CARDS: Record<
  Locale,
  {
    subtitle: string;
    cta: string;
  }
> = {
  ar: {
    subtitle: "موسوعة تفاعلية بالرسم العثماني",
    cta: "ادخل للموسوعة",
  },
  en: {
    subtitle: "Interactive Encyclopedia • The Noble Quran",
    cta: "Enter Encyclopedia",
  },
  ur: {
    subtitle: "رسمِ عثمانی میں علمی انسائیکلوپیڈیا",
    cta: "انسائیکلوپیڈیا کھولیں",
  },
  id: {
    subtitle: "Ensiklopedia Interaktif Rasm Utsmani",
    cta: "Masuk Ensiklopedia",
  },
  tr: {
    subtitle: "Osmanlı Hattıyla Etkileşimli Ansiklopedi",
    cta: "Ansiklopediye Gir",
  },
  fr: {
    subtitle: "Encyclopédie en graphie othmanienne",
    cta: "Entrer dans l'encyclopédie",
  },
};

export function WelcomeSplash() {
  const [appState, setAppState] = useState<AppStorageState>(DEFAULT_APP_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState<ThemeMode>("paper");

  useEffect(() => {
    const loaded = loadAppState();
    setAppState(loaded);
    setSelectedTheme(loaded.theme);
    document.documentElement.setAttribute("data-theme", loaded.theme);
    setHydrated(true);
  }, []);

  function handleThemeChange(theme: ThemeMode) {
    setSelectedTheme(theme);
    document.documentElement.setAttribute("data-theme", theme);
    const updated: AppStorageState = { ...appState, theme };
    setAppState(updated);
    saveAppState(updated);
  }

  function handleSelectLocale(locale: Locale) {
    document.cookie = `NEXT_LOCALE=${locale}; path=/; max-age=31536000; SameSite=Lax`;
    window.location.href = `/${locale}`;
  }

  const themeOptions: Array<{ id: ThemeMode; label: string; icon: typeof Sun }> = [
    { id: "paper", label: "Paper", icon: Sun },
    { id: "sepia", label: "Sepia", icon: SwatchBook },
    { id: "night", label: "Night", icon: Moon },
  ];

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden px-4 py-6 sm:px-8 sm:py-8">
      {/* Subtle Ambient Islamic Geometric Radial Glow */}
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(circle at 50% 18%, var(--accent-soft) 0%, transparent 52%), radial-gradient(circle at 82% 80%, var(--gold-soft) 0%, transparent 45%)",
        }}
      />

      {/* Top Bar: Theme Toggle & Install App */}
      <div dir="ltr" className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2">
        <span lang="en" dir="ltr" className="text-xs font-medium text-[var(--ink-muted)]">
          25 Prophets • 29 Compilations • PWA Offline
        </span>

        <div className="flex items-center gap-2">
          <div dir="rtl" lang="ar">
            <InstallPwaControl locale="ar" messages={getMessages("ar")} variant="compact" />
          </div>
          <div
            className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface)]/85 p-1 shadow-sm"
            role="group"
            aria-label="Theme"
          >
          {themeOptions.map((opt) => {
            const Icon = opt.icon;
            const active = selectedTheme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleThemeChange(opt.id)}
                title={opt.label}
                aria-label={opt.label}
                aria-pressed={active}
                className={`rounded-lg p-1.5 transition-colors ${
                  active
                    ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Centerpiece */}
      <main className="mx-auto my-auto flex w-full max-w-5xl flex-col items-center py-8 text-center">
        {/* Animated Logo Container with Delicate Orbital Geometry */}
        <div className="relative mb-6 flex items-center justify-center">
          <div
            className="animate-welcome-orbit pointer-events-none absolute -inset-5 rounded-full border border-dashed border-[var(--gold)]/40"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -inset-2 rounded-[28px] border border-[var(--accent)]/20"
            aria-hidden="true"
          />
          <BrandLogo size="hero" animated />
        </div>

        {/* Title Lockup */}
        <div
          className="animate-welcome-up flex flex-col items-center space-y-2.5"
          style={{ animationDelay: "120ms" }}
        >
          <h1 lang="ar" dir="rtl" className="flex flex-col items-center">
            <span className="sr-only">الأنبياء في القرآن</span>
            <BrandWordmark
              variant="auto"
              className="h-24 w-auto sm:h-32"
              decorative
            />
          </h1>
          <p
            lang="en"
            dir="ltr"
            className="text-lg font-bold tracking-tight text-[var(--accent)] sm:text-2xl"
          >
            Prophets in the Noble Quran
          </p>
          <p
            lang="ar"
            dir="rtl"
            className="arabic-prose font-medium mx-auto max-w-2xl text-[var(--ink-muted)]"
          >
            موسوعة قرآنية موثقة بالرسم العثماني — اختر لغتك للدخول
          </p>
        </div>

        {/* Optional Resume Last Read Pill */}
        {hydrated && appState.lastRead && (
          <div
            className="animate-welcome-up mt-5"
            style={{ animationDelay: "200ms" }}
          >
            <Link
              href={`/ar/prophets/${appState.lastRead.prophetSlug}`}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--gold)]/50 bg-[var(--gold-soft)]/70 px-4 py-1.5 text-xs font-semibold text-[var(--ink)] shadow-sm transition-colors hover:border-[var(--accent)]"
            >
              <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span lang="ar" dir="rtl">
                متابعة القراءة: {appState.lastRead.prophetNameAr} — {appState.lastRead.stageTitle}
              </span>
            </Link>
          </div>
        )}

        <div className="my-6 w-full max-w-md">
          <GeometricDivider />
        </div>

        {/* 6-Language Selection Gateway */}
        <section
          aria-label="Language selection"
          className="animate-welcome-up grid w-full max-w-4xl grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
          style={{ animationDelay: "260ms" }}
        >
          {LOCALES.map((loc) => {
            const meta = LOCALE_META[loc];
            const card = GATEWAY_CARDS[loc];
            const isRtl = meta.dir === "rtl";
            return (
              <button
                key={loc}
                type="button"
                dir={meta.dir}
                lang={loc}
                onClick={() => handleSelectLocale(loc)}
                className="editorial-card group flex flex-col justify-between rounded-2xl p-5 text-start transition-all hover:-translate-y-0.5 hover:border-[var(--accent)] hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-lg font-bold text-[var(--ink)] group-hover:text-[var(--accent)]">
                      {meta.nativeName}
                    </span>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                      {card.subtitle}
                    </p>
                  </div>
                  <span className="rounded-lg bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--accent)] uppercase">
                    {loc}
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--border)]/70 pt-3 text-xs font-semibold text-[var(--accent)]">
                  <span>{card.cta}</span>
                  {isRtl ? (
                    <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
                  ) : (
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  )}
                </div>
              </button>
            );
          })}
        </section>
      </main>

      {/* Bottom Legal & Scholarly Attribution Bar */}
      <footer className="mx-auto flex w-full max-w-5xl flex-col gap-2.5 border-t border-[var(--border)]/80 pt-4 text-xs text-[var(--ink-muted)]">
        <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
          <p>Quran.com • تفسير ابن كثير • دار الإفتاء المصرية</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/ar/about" className="hover:text-[var(--accent)]">
              عن المنهج / Methodology
            </Link>
            <Link href="/ar/privacy" className="hover:text-[var(--accent)]">
              الخصوصية / Privacy
            </Link>
            <Link href="/ar/terms" className="hover:text-[var(--accent)]">
              الشروط والحقوق / Terms
            </Link>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-[11.5px] sm:justify-between">
          <span lang="ar" dir="rtl">
            فكرة وتصور الإنشاء والتصميم: أحمد البهنساوي — رايت أدفايزور
          </span>
          <a
            href="https://rightadvisorgroup.com/studio"
            target="_blank"
            rel="noopener noreferrer"
            lang="en"
            dir="ltr"
            className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] hover:underline"
          >
            <span>Ahmed Al-Bahnasawy — Right Advisor Studio</span>
            <ExternalLink className="h-3 w-3 shrink-0" />
          </a>
        </div>
      </footer>
    </div>
  );
}
