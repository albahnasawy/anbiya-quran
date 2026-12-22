import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getMasterIndex } from "@/lib/corpus";
import { getMessages, isValidLocale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";
import { LibraryClient } from "@/components/library/LibraryClient";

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
    segment: "/library",
    title: messages.nav.library,
    description: messages.about.offlineBody,
    brandName: messages.brand.name,
  });
}

export default async function LibraryPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const messages = getMessages(locale);
  const indexData = getMasterIndex();

  return <LibraryClient locale={locale} messages={messages} indexData={indexData} />;
}
