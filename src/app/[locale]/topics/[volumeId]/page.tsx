import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getQuranTopics } from "@/lib/corpus";
import { LOCALES, getMessages, isValidLocale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";
import { TopicVolumeClient } from "@/components/topics/TopicVolumeClient";

export const dynamicParams = false;

export function generateStaticParams() {
  const data = getQuranTopics();
  return LOCALES.flatMap((locale) =>
    data.volumes.map((vol) => ({ locale, volumeId: vol.id }))
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; volumeId: string }>;
}): Promise<Metadata> {
  const { locale, volumeId } = await params;
  if (!isValidLocale(locale)) return {};
  const data = getQuranTopics();
  const vol = data.volumes.find((v) => v.id === volumeId);
  if (!vol) return {};
  const messages = getMessages(locale);
  const volTitle =
    messages.topics.volumes[vol.id as keyof typeof messages.topics.volumes]?.title ||
    vol.title;
  const volDesc =
    messages.topics.volumes[vol.id as keyof typeof messages.topics.volumes]?.desc ||
    vol.description;

  return buildPageMetadata({
    locale,
    segment: `/topics/${vol.id}`,
    title: `${volTitle} — ${messages.nav.topics}`,
    description: volDesc,
    brandName: messages.brand.name,
  });
}

export default async function TopicVolumePage({
  params,
}: {
  params: Promise<{ locale: string; volumeId: string }>;
}) {
  const { locale, volumeId } = await params;
  if (!isValidLocale(locale)) notFound();
  const data = getQuranTopics();
  const volume = data.volumes.find((v) => v.id === volumeId);
  if (!volume) notFound();

  const messages = getMessages(locale);
  return (
    <TopicVolumeClient locale={locale} messages={messages} volume={volume} />
  );
}
