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
import { LOCALES, getMessages, isValidLocale } from "@/lib/i18n";
import { ProphetPageClient } from "@/components/prophet/ProphetPageClient";

export function generateStaticParams() {
  const slugs = getAllProphetSlugs();
  return LOCALES.flatMap((locale) => slugs.map((slug) => ({ locale, slug })));
}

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

  return {
    title: localizedName,
    description: `${story.title} — ${story.subtitle}`,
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
  const story = getProphetStory(slug);
  if (!story) notFound();

  const messages = getMessages(locale);
  const relationships = getProphetRelationships(slug);
  const legislations = getProphetLegislations(slug);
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
