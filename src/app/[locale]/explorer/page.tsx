import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAnalytics, getSurahIndex } from "@/lib/corpus";
import { getCorpusTranslations } from "@/lib/corpus-i18n";
import { getMessages, isValidLocale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";
import { ExplorerClient } from "@/components/explorer/ExplorerClient";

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
    segment: "/explorer",
    title: messages.nav.explorer,
    description: messages.home.exploreSurahDesc,
    brandName: messages.brand.name,
  });
}

export default async function ExplorerPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const messages = getMessages(locale);
  const rawSurahIndex = getSurahIndex();
  const bundle = getCorpusTranslations(locale);

  const surahIndex = bundle
    ? rawSurahIndex.map((surah) => ({
        ...surah,
        storyAppearances: surah.storyAppearances.map((app) => {
          const pTr = bundle.prophets?.[app.slug];
          const trTitle =
            app.trackId === "explicit-mentions"
              ? pTr?.companion?.[app.trackId]?.stages?.[app.stageId]
              : pTr?.stages?.[app.stageId];
          return {
            ...app,
            stageTitle: trTitle || app.stageTitle,
          };
        }),
        relationshipEntries: surah.relationshipEntries.map((r) => ({
          ...r,
          title: bundle.relationships?.entries?.[r.id]?.title || r.title,
        })),
        legislationEntries: surah.legislationEntries.map((l) => ({
          ...l,
          title: bundle.legislations?.entries?.[l.id]?.title || l.title,
        })),
      }))
    : rawSurahIndex;

  const analytics = getAnalytics();

  return (
    <ExplorerClient
      locale={locale}
      messages={messages}
      surahIndex={surahIndex}
      analytics={analytics}
    />
  );
}
