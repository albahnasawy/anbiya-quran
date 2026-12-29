import React from "react";
import Link from "next/link";
import { BookOpenCheck, ExternalLink, ShieldCheck } from "lucide-react";
import { InstallPwaControl } from "@/components/pwa/InstallPwaControl";
import { BrandLogo, BrandWordmark } from "@/components/ui/BrandLogo";
import type { Messages } from "@/lib/i18n";
import type { Locale } from "@/types/corpus";

export function Footer({ locale, messages }: { locale: Locale; messages: Messages }) {
  const isArabicLike = locale === "ar" || locale === "ur";

  return (
    <footer className="no-print mt-16 border-t border-[var(--border)] bg-[var(--bg-subtle)]/55">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Brand & Offline Badge */}
          <div className="space-y-3">
            <Link
              href={`/${locale}`}
              className="inline-flex items-center gap-3 text-[var(--ink)] transition-opacity hover:opacity-85"
              aria-label={messages.brand.name}
            >
              <BrandLogo size="md" />
              {locale === "ar" ? (
                <BrandWordmark variant="auto" className="h-12 w-auto" decorative />
              ) : (
                <span
                  className={`text-lg font-bold ${isArabicLike ? "font-calligraphy" : ""}`}
                >
                  {messages.brand.name}
                </span>
              )}
            </Link>
            <p className="text-sm font-medium leading-relaxed text-[var(--ink)]/85">
              {messages.brand.tagline}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <InstallPwaControl locale={locale} messages={messages} variant="compact" />
              <a
                href="https://www.facebook.com/AnbiyaInQuran"
                target="_blank"
                rel="noopener noreferrer"
                aria-label={isArabicLike ? "صفحتنا على فيسبوك — الأنبياء في القرآن" : "Facebook Page — Prophets in the Quran"}
                className="inline-flex min-h-[36px] items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[#1877F2] hover:text-[#1877F2]"
              >
                <svg
                  className="h-4 w-4 shrink-0 text-[#1877F2]"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
                <span>{isArabicLike ? "تابعنا على فيسبوك" : "Facebook"}</span>
              </a>
            </div>
          </div>

          {/* Column 2: Encyclopedia Navigation */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold tracking-wide text-[var(--ink)]">
              {messages.footer.navigationHeading}
            </h2>
            <ul className="space-y-0.5 text-sm font-medium text-[var(--ink)]/85">
              <li>
                <Link href={`/${locale}`} className="inline-flex min-h-[36px] items-center py-1 hover:text-[var(--accent)]">
                  {messages.nav.home}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/azkar`} className="inline-flex min-h-[36px] items-center py-1 hover:text-[var(--accent)]">
                  {messages.nav.azkar}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/relationships`} className="inline-flex min-h-[36px] items-center py-1 hover:text-[var(--accent)]">
                  {messages.nav.relationships}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/legislations`} className="inline-flex min-h-[36px] items-center py-1 hover:text-[var(--accent)]">
                  {messages.nav.legislations}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/explorer`} className="inline-flex min-h-[36px] items-center py-1 hover:text-[var(--accent)]">
                  {messages.nav.explorer}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/compare`} className="inline-flex min-h-[36px] items-center py-1 hover:text-[var(--accent)]">
                  {messages.nav.compare}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/library`} className="inline-flex min-h-[36px] items-center py-1 hover:text-[var(--accent)]">
                  {messages.nav.library}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Legal & Governance */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold tracking-wide text-[var(--ink)]">
              {messages.footer.legalHeading}
            </h2>
            <ul className="space-y-0.5 text-sm font-medium text-[var(--ink)]/85">
              <li>
                <Link
                  href={`/${locale}/about`}
                  className="inline-flex min-h-[36px] items-center gap-1.5 py-1 hover:text-[var(--accent)]"
                >
                  <BookOpenCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>{messages.nav.about}</span>
                </Link>
              </li>
              <li>
                <Link
                  href={`/${locale}/privacy`}
                  className="inline-flex min-h-[36px] items-center gap-1.5 py-1 hover:text-[var(--accent)]"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>{messages.footer.privacyLink}</span>
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/terms`} className="inline-flex min-h-[36px] items-center py-1 hover:text-[var(--accent)]">
                  {messages.footer.termsLink}
                </Link>
              </li>
              <li>
                <Link href="/?welcome=1" className="inline-flex min-h-[36px] items-center py-1 hover:text-[var(--accent)]">
                  {messages.footer.welcomeLink}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Verified Sources & Quranic Sanctity Notice */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold tracking-wide text-[var(--ink)]">
              {messages.footer.sourcesHeading}
            </h2>
            <ul className="space-y-2 text-sm font-medium text-[var(--ink)]/85">
              <li>
                <a
                  href="https://quran.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center gap-1 font-semibold text-[var(--ink)] hover:text-[var(--accent)]"
                >
                  <span>{messages.footer.sourceQuran}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>{messages.footer.sourceIbnKathir}</li>
              <li>{messages.footer.sourceDarIfta}</li>
            </ul>
            <p className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-xs font-medium leading-relaxed text-[var(--ink)]/85">
              {messages.footer.quranTextNotice}
            </p>
          </div>
        </div>

        {/* Bottom Rights Signature Bar */}
        <div className="mt-10 flex flex-col gap-3 border-t border-[var(--border)] pt-6 text-sm text-[var(--ink)]/85 sm:pe-14">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-semibold text-[var(--ink)]">{messages.footer.rightsNotice}</p>
            <p className="text-xs font-medium text-[var(--ink)]/80">{messages.brand.sourcesShort}</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[var(--ink)]/80">
            <span>{messages.footer.creditPrefix}</span>
            <a
              href="https://rightadvisorgroup.com/studio"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[36px] items-center gap-1 font-semibold text-[var(--accent)] hover:underline"
            >
              <span>{messages.footer.creditName}</span>
              <span className="text-[var(--ink-muted)]">·</span>
              <span>{messages.footer.studioLabel}</span>
              <ExternalLink className="h-3 w-3 shrink-0" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
