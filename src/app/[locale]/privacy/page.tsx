import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookMarked, ShieldCheck } from "lucide-react";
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
    segment: "/privacy",
    title: messages.privacy.title,
    description: messages.privacy.subtitle,
    brandName: messages.brand.name,
  });
}

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const messages = getMessages(locale);
  const p = messages.privacy;
  const isArabicLike = locale === "ar" || locale === "ur";
  const proseClass = isArabicLike
    ? "arabic-prose text-[var(--ink-muted)]"
    : "text-[15.5px] leading-relaxed text-[var(--ink-muted)]";

  const sections = [
    { title: p.noTrackingTitle, body: p.noTrackingBody },
    { title: p.localStorageTitle, body: p.localStorageBody },
    { title: p.externalApisTitle, body: p.externalApisBody },
    { title: p.userRightsTitle, body: p.userRightsBody },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <section className="editorial-card rounded-3xl p-6 sm:p-9">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-kufi inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-3.5 py-1 text-xs font-semibold text-[var(--accent)]">
            <ShieldCheck className="h-3.5 w-3.5" />
            {messages.footer.privacyLink}
          </span>
          <span className="text-xs text-[var(--ink-muted)]">{p.lastUpdated}</span>
        </div>

        <h1
          className={`mt-4 text-3xl font-bold text-[var(--ink)] sm:text-4xl ${
            isArabicLike ? "font-calligraphy" : ""
          }`}
        >
          {p.title}
        </h1>
        <p className={`mt-2 ${proseClass}`}>{p.subtitle}</p>
        <p className={`mt-4 border-t border-[var(--border)] pt-4 ${proseClass}`}>{p.intro}</p>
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

      <section className="editorial-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6">
        <p className="text-sm font-medium text-[var(--ink)]">{messages.brand.sourcesShort}</p>
        <Link
          href={`/${locale}/library`}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-ink)] hover:opacity-90"
        >
          <BookMarked className="h-3.5 w-3.5" />
          <span>{p.manageLibraryCta}</span>
        </Link>
      </section>
    </div>
  );
}
