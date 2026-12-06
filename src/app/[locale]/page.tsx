import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAnalytics, getMasterIndex } from "@/lib/corpus";
import { getMessages, isValidLocale } from "@/lib/i18n";
import { ProphetIndexClient } from "@/components/home/ProphetIndexClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const messages = getMessages(locale);
  return {
    title: {
      absolute: messages.brand.name,
    },
    description: messages.brand.tagline,
  };
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const messages = getMessages(locale);
  const indexData = getMasterIndex();
  const analytics = getAnalytics();

  return (
    <ProphetIndexClient
      locale={locale}
      messages={messages}
      indexData={indexData}
      summary={analytics.summary}
    />
  );
}
