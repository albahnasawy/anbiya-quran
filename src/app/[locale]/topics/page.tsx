import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Sparkles } from "lucide-react";
import { getQuranTopics } from "@/lib/corpus";
import { toArabicIndicDigits } from "@/lib/arabic-normalize";
import { getMessages, isValidLocale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";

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
    segment: "/topics",
    title: messages.nav.topics,
    description: messages.brand.tagline,
    brandName: messages.brand.name,
  });
}

export default async function TopicsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const messages = getMessages(locale);
  const data = getQuranTopics();

  const t = messages.topics;
  const isRtl = locale === "ar" || locale === "ur";
  const EnterArrow = isRtl ? ArrowLeft : ArrowRight;
  const formatNum = (n: number) => n.toLocaleString("en-US");

  const getVolTitle = (volId: string, fallback: string) =>
    t.volumes[volId as keyof typeof t.volumes]?.title || fallback;
  const getVolDesc = (volId: string, fallback: string) =>
    t.volumes[volId as keyof typeof t.volumes]?.desc || fallback;
  const getSecTitle = (secId: string, fallback: string) =>
    t.sections[secId as keyof typeof t.sections] || fallback;

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="editorial-card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl space-y-2">
            <span className="font-kufi inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
              <Sparkles className="h-3.5 w-3.5" />
              {messages.nav.topics}
            </span>
            <h1
              className={`text-3xl font-bold text-[var(--ink)] sm:text-4xl ${
                isRtl ? "font-calligraphy" : ""
              }`}
            >
              {t.pageTitle}
            </h1>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-xs font-bold text-[var(--accent)]">
            {formatNum(data.totalVolumes)} {t.volumesLabel} • {formatNum(data.totalVerses)} {t.versesLabel}
          </div>
        </div>
      </section>

      {/* Lightweight Volume Cards Grid (mirrors Prophets index cards — 0 verse fonts loaded here) */}
      <section className="grid gap-5 md:grid-cols-2">
        {data.volumes.map((vol) => (
          <article
            key={vol.id}
            className="editorial-card flex flex-col justify-between gap-5 rounded-3xl p-6 transition-colors hover:border-[var(--accent)]/60"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <Link
                  href={`/${locale}/topics/${vol.id}`}
                  className="group space-y-1"
                >
                  <h2
                    className={`text-2xl font-bold text-[var(--ink)] transition-colors group-hover:text-[var(--accent)] ${
                      isRtl ? "font-calligraphy" : ""
                    }`}
                  >
                    {getVolTitle(vol.id, vol.title)}
                  </h2>
                </Link>
                <span className="shrink-0 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold text-[var(--accent)]">
                  {formatNum(vol.versesCount)} {t.versesLabel}
                </span>
              </div>

              <p
                className={
                  isRtl
                    ? "arabic-prose text-sm text-[var(--ink-muted)]"
                    : "text-sm leading-relaxed text-[var(--ink-muted)]"
                }
              >
                {getVolDesc(vol.id, vol.description)}
              </p>

              {/* Sub-section quick links */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {vol.sections.map((sec) => (
                  <Link
                    key={sec.id}
                    href={`/${locale}/topics/${vol.id}?section=${encodeURIComponent(sec.id)}`}
                    className="inline-flex min-h-[36px] items-center rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-xs font-medium text-[var(--ink-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    {isRtl ? toArabicIndicDigits(sec.order) : sec.order}.{" "}
                    {getSecTitle(sec.id, sec.title)}{" "}
                    <span className="ms-1 opacity-70">({formatNum(sec.versesCount)})</span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border)]/70 pt-4">
              <span className="text-xs font-medium text-[var(--ink-muted)]">
                {formatNum(vol.sectionsCount)}{" "}
                {vol.sectionsCount === 1 ? t.sectionSingular : t.sectionPlural} •{" "}
                {formatNum(vol.surahsCount)} {t.surahsLabel}
              </span>

              <Link
                href={`/${locale}/topics/${vol.id}`}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-ink)] transition-opacity hover:opacity-90"
              >
                <span>{getVolTitle(vol.id, vol.title)}</span>
                <EnterArrow className="h-3.5 w-3.5" />
              </Link>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
