"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookMarked,
  Compass,
  GitBranch,
  Globe,
  Info,
  Menu,
  Moon,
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

  if (isReadingMode) {
    return null;
  }

  const navItems = [
    { href: `/${locale}`, label: messages.nav.home, icon: SwatchBook, exact: true },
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
          {/* Brand -> returns to Welcome Splash gateway */}
          <Link
            href="/"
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
            className="hidden min-w-0 flex-1 items-center justify-center gap-0.5 xl:flex"
            aria-label="Main navigation"
          >
            {navItems.map((item) => {
              const active = isActive(item.href, item.exact);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl px-2 py-1.5 text-xs font-medium transition-colors 2xl:px-2.5 2xl:text-[13px] ${
                    active
                      ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                      : "text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]/70 hover:text-[var(--ink)]"
                  }`}
                >
                  <Icon className="hidden h-3.5 w-3.5 shrink-0 2xl:inline" />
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
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--surface)]/80 px-2.5 py-1.5 text-xs font-medium text-[var(--ink-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
              aria-label={messages.nav.search}
            >
              <Search className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
              <span className="hidden sm:inline">{messages.nav.search}</span>
              <kbd className="hidden rounded border border-[var(--border)] px-1 text-[10px] opacity-75 2xl:inline">
                {messages.nav.searchShortcut}
              </kbd>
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

            {/* Language switcher */}
            <div className="relative flex shrink-0 items-center">
              <Globe className="pointer-events-none absolute start-2.5 h-3.5 w-3.5 text-[var(--accent)]" />
              <select
                aria-label="Language"
                value={locale}
                onChange={(e) => {
                  const target = e.target.value as Locale;
                  window.location.href = buildLocaleHref(target);
                }}
                className="w-[92px] cursor-pointer appearance-none truncate rounded-xl border border-[var(--border)] bg-[var(--surface)]/80 py-1.5 ps-7 pe-2.5 text-xs font-medium text-[var(--ink)] outline-none transition-colors hover:border-[var(--accent)] sm:w-auto sm:min-w-[96px] sm:pe-3"
              >
                {LOCALES.map((loc) => (
                  <option key={loc} value={loc}>
                    {LOCALE_META[loc].nativeName}
                  </option>
                ))}
              </select>
            </div>

            {/* Mobile menu button */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface)]/80 p-1.5 text-[var(--ink)] xl:hidden"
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
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs ${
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
