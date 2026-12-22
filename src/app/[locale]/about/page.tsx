import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookOpenCheck, ExternalLink, ShieldCheck } from "lucide-react";
import { getAnalytics } from "@/lib/corpus";
import { getMessages, isValidLocale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";
import { GeometricDivider } from "@/components/ui/GeometricDivider";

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
    segment: "/about",
    title: messages.about.title,
    description: messages.about.subtitle,
    brandName: messages.brand.name,
  });
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const messages = getMessages(locale);
  const { summary } = getAnalytics();
  const isArabicLike = locale === "ar" || locale === "ur";
  const proseClass = isArabicLike
    ? "arabic-prose text-[var(--ink)]"
    : "text-[15.5px] leading-relaxed text-[var(--ink)]";
  const mutedProseClass = isArabicLike
    ? "arabic-prose text-[var(--ink-muted)]"
    : "text-[15.5px] leading-relaxed text-[var(--ink-muted)]";

  const formatNum = (n: number) => n.toLocaleString("en-US");

  const md = messages.about.methodologyDetails;

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <section className="editorial-card rounded-3xl p-6 sm:p-9">
        <span className="font-kufi inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-3.5 py-1 text-xs font-semibold text-[var(--accent)]">
          <BookOpenCheck className="h-3.5 w-3.5" />
          {messages.nav.about}
        </span>
        <h1
          className={`mt-3 text-3xl font-bold text-[var(--ink)] sm:text-4xl ${
            isArabicLike ? "font-calligraphy" : ""
          }`}
        >
          {messages.about.title}
        </h1>
        <p className={`mt-2 ${mutedProseClass}`}>{messages.about.subtitle}</p>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-5">
            <h2 className="text-base font-bold text-[var(--accent)]">
              {messages.about.corpusHeading}
            </h2>
            <p className="mt-2 text-sm leading-7 text-[var(--ink-muted)]">
              {messages.about.corpusBody}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-5">
            <h2 className="text-base font-bold text-[var(--accent)]">
              {messages.about.translationHeading}
            </h2>
            <p className="mt-2 text-sm leading-7 text-[var(--ink-muted)]">
              {messages.about.translationBody}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-5">
            <h2 className="inline-flex items-center gap-1.5 text-base font-bold text-[var(--accent)]">
              <ShieldCheck className="h-4 w-4" />
              {messages.about.offlineHeading}
            </h2>
            <p className="mt-2 text-sm leading-7 text-[var(--ink-muted)]">
              {messages.about.offlineBody}
            </p>
          </div>
        </div>
      </section>

      <GeometricDivider />

      {/* Localized Scholarly Methodology Details */}
      <section className="space-y-5">
        <div className="editorial-card rounded-2xl p-6 sm:p-7">
          <h2 className="text-xl font-bold text-[var(--ink)]">{md.indexTitle}</h2>
          <p className={`mt-2 ${mutedProseClass}`}>{md.indexIntro}</p>

          <dl className="mt-5 space-y-4 border-t border-[var(--border)] pt-5">
            {[
              { label: md.sourceLabel, value: md.sourceValue },
              { label: md.azmLabel, value: md.azmValue },
              { label: md.countingLabel, value: md.countingValue },
            ].map((row) => (
              <div key={row.label} className="grid gap-1.5 sm:grid-cols-[150px_1fr]">
                <dt className="text-sm font-bold text-[var(--accent)]">{row.label}</dt>
                <dd className={proseClass}>{row.value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-5 rounded-xl border border-[var(--gold)]/30 bg-[var(--gold-soft)]/50 p-5">
            <p className="text-base font-bold text-[var(--gold)]">{md.honorificTitle}</p>
            <p className={`mt-1.5 ${proseClass}`}>{md.honorificText}</p>
          </div>

          <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-5">
            <p className="text-base font-bold text-[var(--ink)]">{md.caveatsTitle}</p>
            <p className={`mt-1.5 ${mutedProseClass}`}>{md.caveatsText}</p>
          </div>
        </div>

        <div className="editorial-card rounded-2xl p-6 sm:p-7">
          <h2 className="text-xl font-bold text-[var(--ink)]">
            {md.relTitle} ({formatNum(summary.totalRelationshipEntries)} •{" "}
            {formatNum(summary.totalRelationshipVerses)})
          </h2>
          <p className={`mt-2.5 ${proseClass}`}>{md.relText}</p>
        </div>

        <div className="editorial-card rounded-2xl p-6 sm:p-7">
          <h2 className="text-xl font-bold text-[var(--ink)]">
            {md.legTitle} ({formatNum(summary.totalLegislationEntries)} •{" "}
            {formatNum(summary.totalLegislationVerses)})
          </h2>
          <p className={`mt-2.5 ${proseClass}`}>{md.legText}</p>
        </div>

        <div className="editorial-card flex flex-col gap-2 rounded-2xl p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold text-[var(--ink-muted)]">
              {messages.footer.creditPrefix}
            </p>
            <p className="mt-0.5 text-base font-bold text-[var(--ink)]">
              {messages.footer.creditName}
            </p>
          </div>
          <a
            href="https://rightadvisorgroup.com/studio"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-xs font-semibold text-[var(--accent)] hover:border-[var(--accent)]"
          >
            <span>{messages.footer.studioLabel}</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          </a>
        </div>
      </section>
    </div>
  );
}
