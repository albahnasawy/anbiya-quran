import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExternalLink, Scale } from "lucide-react";
import { LOCALES, getMessages, isValidLocale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";
import { GeometricDivider } from "@/components/ui/GeometricDivider";

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const messages = getMessages(locale);
  return buildPageMetadata({
    locale,
    segment: "/terms",
    title: messages.terms.title,
    description: messages.terms.subtitle,
    brandName: messages.brand.name,
  });
}

export default async function TermsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const messages = getMessages(locale);
  const t = messages.terms;
  const isArabicLike = locale === "ar" || locale === "ur";
  const proseClass = isArabicLike
    ? "arabic-prose text-[var(--ink-muted)]"
    : "text-[15.5px] leading-relaxed text-[var(--ink-muted)]";

  const sections = [
    { title: t.quranSanctityTitle, body: t.quranSanctityBody },
    { title: t.attributionsTitle, body: t.attributionsBody },
    { title: t.permittedUseTitle, body: t.permittedUseBody },
    { title: t.scholarlyDisclaimerTitle, body: t.scholarlyDisclaimerBody },
    { title: t.openAssetsTitle, body: t.openAssetsBody },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <section className="editorial-card rounded-3xl p-6 sm:p-9">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-kufi inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-3.5 py-1 text-xs font-semibold text-[var(--accent)]">
            <Scale className="h-3.5 w-3.5" />
            {messages.footer.termsLink}
          </span>
          <span className="text-xs text-[var(--ink-muted)]">{t.lastUpdated}</span>
        </div>

        <h1
          className={`mt-4 text-3xl font-bold text-[var(--ink)] sm:text-4xl ${
            isArabicLike ? "font-calligraphy" : ""
          }`}
        >
          {t.title}
        </h1>
        <p className={`mt-2 ${proseClass}`}>{t.subtitle}</p>
        <p className={`mt-4 border-t border-[var(--border)] pt-4 ${proseClass}`}>{t.intro}</p>
      </section>

      <GeometricDivider />

      <div className="grid gap-5">
        {sections.map((sec) => (
          <section key={sec.title} className="editorial-card space-y-2 rounded-2xl p-6">
            <h2 className="text-lg font-bold text-[var(--ink)]">{sec.title}</h2>
            <p className={proseClass}>{sec.body}</p>
          </section>
        ))}
      </div>

      <section className="editorial-card space-y-4 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm font-medium text-[var(--ink)]">{messages.footer.rightsNotice}</p>
          <div className="flex items-center gap-3 text-xs font-semibold">
            <Link href={`/${locale}/about`} className="text-[var(--accent)] hover:underline">
              {messages.nav.about}
            </Link>
            <Link href={`/${locale}/privacy`} className="text-[var(--accent)] hover:underline">
              {messages.footer.privacyLink}
            </Link>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-4 text-xs text-[var(--ink-muted)]">
          <span>
            {messages.footer.creditPrefix}:{" "}
            <strong className="text-[var(--ink)]">{messages.footer.creditName}</strong>
          </span>
          <a
            href="https://rightadvisorgroup.com/studio"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] hover:underline"
          >
            <span>{messages.footer.studioLabel}</span>
            <ExternalLink className="h-3 w-3 shrink-0" />
          </a>
        </div>
      </section>
    </div>
  );
}
