import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAzkarReels } from "@/lib/corpus";
import { getMessages, isValidLocale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";
import { AzkarReelsClient } from "@/components/azkar/AzkarReelsClient";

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
    segment: "/azkar",
    title: messages.azkar.pageTitle,
    description: messages.azkar.pageSubtitle,
    brandName: messages.brand.name,
  });
}

export default async function AzkarPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const messages = getMessages(locale);
  const data = getAzkarReels();
  const cdnBaseUrl = (process.env.NEXT_PUBLIC_REELS_CDN_URL || "").replace(/\/+$/, "");

  return (
    <AzkarReelsClient
      locale={locale}
      messages={messages}
      data={data}
      cdnBaseUrl={cdnBaseUrl}
    />
  );
}
