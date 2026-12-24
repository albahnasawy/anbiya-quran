import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getQuranTopics } from "@/lib/corpus";
import { getMessages, isValidLocale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";
import { TopicsClient } from "@/components/topics/TopicsClient";

import type { QuranTopicVolume } from "@/types/corpus";

const INITIAL_TOPICS_PASSAGES = 24;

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

function sliceInitialVolume(vol: QuranTopicVolume, maxPassages: number): QuranTopicVolume {
  let remaining = maxPassages;
  const sections = vol.sections.map((sec) => {
    if (remaining <= 0) {
      return { ...sec, passages: [] };
    }
    const take = sec.passages.slice(0, remaining);
    remaining -= take.length;
    return { ...sec, passages: take };
  });
  return { ...vol, sections };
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

  const volumeMetas = data.volumes.map((vol) => ({
    id: vol.id,
    order: vol.order,
    title: vol.title,
    description: vol.description,
    versesCount: vol.versesCount,
    surahsCount: vol.surahsCount,
    sectionsCount: vol.sectionsCount,
    sections: vol.sections.map((sec) => ({
      id: sec.id,
      order: sec.order,
      title: sec.title,
      versesCount: sec.versesCount,
      surahsCount: sec.surahsCount,
    })),
  }));

  const initialVolume = data.volumes[0]
    ? sliceInitialVolume(data.volumes[0], INITIAL_TOPICS_PASSAGES)
    : null;

  return (
    <TopicsClient
      locale={locale}
      messages={messages}
      totalVolumes={data.totalVolumes}
      totalVerses={data.totalVerses}
      volumeMetas={volumeMetas}
      initialVolume={initialVolume}
    />
  );
}
