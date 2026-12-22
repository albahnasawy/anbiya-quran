import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getAllProphetSlugs,
  getMasterIndex,
  getProphetLegislations,
  getProphetRelationships,
  getProphetStory,
} from "@/lib/corpus";
import {
  localizeProphetLegislationEntries,
  localizeProphetRelationshipEntries,
  localizeProphetStory,
} from "@/lib/corpus-i18n";
import { LOCALES, getMessages, isValidLocale } from "@/lib/i18n";
import { ProphetPageClient } from "@/components/prophet/ProphetPageClient";

export const dynamicParams = false;

export function generateStaticParams() {
  const slugs = getAllProphetSlugs();
  return LOCALES.flatMap((locale) => slugs.map((slug) => ({ locale, slug })));
}

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://anbiya-quran.vercel.app";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) return {};
  const story = getProphetStory(slug);
  if (!story) return {};
  const messages = getMessages(locale);
  const localizedName =
    messages.prophets[slug as keyof typeof messages.prophets] || story.prophetNameAr;
  const description = `${story.title} — ${story.subtitle}`;
  const languages = Object.fromEntries(
    LOCALES.map((loc) => [loc, `${SITE_URL}/${loc}/prophets/${slug}`])
  );
  languages["x-default"] = `${SITE_URL}/ar/prophets/${slug}`;

  return {
    title: localizedName,
    description,
    alternates: {
      canonical: `${SITE_URL}/${locale}/prophets/${slug}`,
      languages,
    },
    openGraph: {
      type: "article",
      title: `${localizedName} | ${messages.brand.name}`,
      description,
      url: `${SITE_URL}/${locale}/prophets/${slug}`,
      siteName: messages.brand.name,
      images: [{ url: "/icons/icon-512.png", width: 512, height: 512, alt: localizedName }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${localizedName} | ${messages.brand.name}`,
      description,
      images: ["/icons/icon-512.png"],
    },
  };
}

export default async function ProphetPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) notFound();

  const indexData = getMasterIndex();
  const sortedByChrono = [...indexData.prophets].sort(
    (a, b) => a.chronologicalOrder - b.chronologicalOrder
  );
  const currentPos = sortedByChrono.findIndex((p) => p.slug === slug);
  if (currentPos === -1) notFound();

  const prophetMeta = sortedByChrono[currentPos];
  const rawStory = getProphetStory(slug);
  if (!rawStory) notFound();

  const messages = getMessages(locale);
  const story = localizeProphetStory(rawStory, locale);
  const relationships = localizeProphetRelationshipEntries(
    getProphetRelationships(slug),
    locale
  );
  const legislations = localizeProphetLegislationEntries(
    getProphetLegislations(slug),
    locale
  );
  const prevProphet = currentPos > 0 ? sortedByChrono[currentPos - 1] : null;
  const nextProphet =
    currentPos < sortedByChrono.length - 1 ? sortedByChrono[currentPos + 1] : null;

  return (
    <ProphetPageClient
      locale={locale}
      messages={messages}
      prophetMeta={prophetMeta}
      story={story}
      relationships={relationships}
      legislations={legislations}
      prevProphet={prevProphet}
      nextProphet={nextProphet}
    />
  );
}
