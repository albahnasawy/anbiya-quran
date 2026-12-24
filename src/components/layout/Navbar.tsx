"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookMarked,
  Check,
  ChevronDown,
  Compass,
  GitBranch,
  Globe,
  Info,
  Menu,
  Moon,
  PlayCircle,
  Scale,
  Search,
  Sparkles,
  Sun,
  SwatchBook,
  X,
} from "lucide-react";
import { LOCALES, LOCALE_META, type Messages } from "@/lib/i18n";
import type { Locale, ThemeMode } from "@/types/corpus";
import { useApp } from "@/components/providers/AppProvider";
import { BrandLogo, BrandWordmark } from "@/components/ui/BrandLogo";
import { LiquidGlassBar } from "@/components/ui/LiquidGlassBar";

interface NavbarProps {
  locale: Locale;
  messages: Messages;
}

export function Navbar({ locale, messages }: NavbarProps) {
  const pathname = usePathname() || `/${locale}`;
  const { state, setTheme, setSearchOpen, isReadingMode } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!langOpen) return;
    function handleOutside(e: MouseEvent) {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setLangOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [langOpen]);

  if (isReadingMode) {
    return null;
  }

  const navItems = [
    { href: `/${locale}`, label: messages.nav.home, icon: SwatchBook, exact: true },
    { href: `/${locale}/topics`, label: messages.nav.topics, icon: Sparkles },
    { href: `/${locale}/azkar`, label: messages.nav.azkar, icon: PlayCircle },
    { href: `/${locale}/relationships`, label: messages.nav.relationships, icon: GitBranch },
    { href: `/${locale}/legislations`, label: messages.nav.legislations, icon: Scale },
    { href: `/${locale}/explorer`, label: messages.nav.explorer, icon: Compass },
    { href: `/${locale}/compare`, label: messages.nav.compare, icon: Sparkles },
    { href: `/${locale}/library`, label: messages.nav.library, icon: BookMarked },
    { href: `/${locale}/about`, label: messages.nav.about, icon: Info },
  ];

  function buildLocaleHref(targetLocale: Locale) {
    const parts = pathname.split("/");
    if (parts.length > 1) {
      parts[1] = targetLocale;
      return parts.join("/") || `/${targetLocale}`;
    }
    return `/${targetLocale}`;
  }

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  const themeOptions: Array<{ id: ThemeMode; label: string; icon: typeof Sun }> = [
    { id: "paper", label: messages.themes.paper, icon: Sun },
    { id: "sepia", label: messages.themes.sepia, icon: SwatchBook },
    { id: "night", label: messages.themes.night, icon: Moon },
  ];

  return (
    <header className="no-print sticky top-3 z-40 mx-auto w-full max-w-7xl px-3 sm:px-6">
      <LiquidGlassBar radius={22} blur={16} scale={-22}>
        <div className="flex w-full min-w-0 items-center justify-between gap-2 px-3 py-2 sm:px-4 sm:py-2.5">
          {/* Brand -> returns to localized encyclopedia index */}
          <Link
            href={`/${locale}`}
            className="flex shrink-0 items-center gap-2 text-[var(--ink)] transition-opacity hover:opacity-85 sm:gap-2.5"
            aria-label={messages.brand.name}
          >
            <BrandLogo size="sm" />
            {locale === "ar" ? (
              <BrandWordmark
                variant="auto"
                className="h-9 w-auto shrink-0 sm:h-10"
                decorative
              />
            ) : (
              <span
                className={`max-w-[160px] truncate text-sm font-bold tracking-tight sm:max-w-[200px] sm:text-base xl:hidden ${
                  locale === "ur" ? "leading-loose" : ""
                }`}
              >
                {messages.brand.name}
              </span>
            )}
          </Link>

          {/* Desktop Navigation */}
          <nav
            className="hidden min-w-0 flex-1 items-center justify-center gap-0.5 overflow-x-auto xl:flex"
            aria-label="Main navigation"
          >
            {navItems.map((item) => {
              const active = isActive(item.href, item.exact);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl px-2 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                      : "text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]/70 hover:text-[var(--ink)]"
                  }`}
                >
                  {locale !== "fr" && (
                    <Icon className="hidden h-3.5 w-3.5 shrink-0 2xl:inline" />
                  )}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Controls */}
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--surface)]/80 px-2.5 py-1.5 text-xs font-medium text-[var(--ink-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] sm:min-h-0 sm:min-w-0"
              aria-label={messages.nav.search}
            >
              <Search className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
              <span className="hidden sm:inline">{messages.nav.search}</span>
            </button>

            {/* Theme switcher */}
            <div
              className="hidden shrink-0 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)]/75 p-0.5 sm:inline-flex"
              role="group"
              aria-label={messages.themes.label}
            >
              {themeOptions.map((opt) => {
                const Icon = opt.icon;
                const active = state.theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTheme(opt.id)}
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

            {/* Custom Language Dropdown */}
            <div ref={langMenuRef} className="relative flex shrink-0 items-center">
              <button
                type="button"
                aria-label="Language"
                aria-haspopup="listbox"
                aria-expanded={langOpen}
                onClick={() => setLangOpen((prev) => !prev)}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)]/85 px-2.5 py-1.5 text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)] sm:min-h-[34px] sm:px-3"
                style={{ fontFamily: "var(--font-arabic), var(--font-latin), system-ui, sans-serif" }}
              >
                <Globe className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                <span className="max-w-[74px] truncate sm:max-w-none">
                  {LOCALE_META[locale].nativeName}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)] transition-transform duration-150 ${
                    langOpen ? "rotate-180 text-[var(--accent)]" : ""
                  }`}
                />
              </button>

              {langOpen && (
                <div
                  role="listbox"
                  aria-label="Select language"
                  className="editorial-card absolute end-0 top-full z-50 mt-2 w-48 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-xl"
                  style={{ fontFamily: "var(--font-arabic), var(--font-latin), system-ui, sans-serif" }}
                >
                  {LOCALES.map((loc) => {
                    const active = loc === locale;
                    return (
                      <button
                        key={loc}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => {
                          setLangOpen(false);
                          if (loc !== locale) {
                            window.location.href = buildLocaleHref(loc);
                          }
                        }}
                        className={`flex min-h-[38px] w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-start text-xs font-semibold transition-colors ${
                          active
                            ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "text-[var(--ink)] hover:bg-[var(--bg-subtle)]"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className={`inline-flex h-5 w-7 items-center justify-center rounded-md text-[10px] font-bold uppercase ${
                              active
                                ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                                : "bg-[var(--bg)] text-[var(--ink-muted)]"
                            }`}
                          >
                            {loc}
                          </span>
                          <span>{LOCALE_META[loc].nativeName}</span>
                        </span>
                        {active && <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Mobile menu button */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)]/80 p-2 text-[var(--ink)] xl:hidden"
              aria-label="Toggle Menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="w-full min-w-0 border-t border-[var(--border)]/70 px-3 py-3 xl:hidden">
            <div className="grid grid-cols-2 gap-1.5">
              {navItems.map((item) => {
                const active = isActive(item.href, item.exact);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex min-w-0 items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium sm:px-3 sm:text-sm ${
                      active
                        ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                        : "bg-[var(--surface)]/70 text-[var(--ink)]"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)]/60 pt-2.5 sm:hidden">
              <span className="text-xs text-[var(--ink-muted)]">{messages.themes.label}</span>
              <div className="flex flex-wrap gap-1">
                {themeOptions.map((opt) => {
                  const Icon = opt.icon;
                  const active = state.theme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTheme(opt.id)}
                      className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs ${
                        active
                          ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                          : "bg-[var(--surface)] text-[var(--ink-muted)]"
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </LiquidGlassBar>
    </header>
  );
}
