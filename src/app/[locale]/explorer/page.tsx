import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAnalytics, getSurahIndex } from "@/lib/corpus";
import { getMessages, isValidLocale } from "@/lib/i18n";
import { ExplorerClient } from "@/components/explorer/ExplorerClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const messages = getMessages(locale);
  return {
    title: messages.nav.explorer,
    description: messages.home.exploreSurahDesc,
  };
}

export default async function ExplorerPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const messages = getMessages(locale);
  const surahIndex = getSurahIndex();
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
