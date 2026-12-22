import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getQuranTopics } from "@/lib/corpus";
import { getMessages, isValidLocale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";
import { TopicsClient } from "@/components/topics/TopicsClient";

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
  return <TopicsClient locale={locale} messages={messages} data={data} />;
}
