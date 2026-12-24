import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getAnalytics,
  getLegislations,
  getMasterIndex,
  getRelationships,
} from "@/lib/corpus";
import {
  localizeLegislationsData,
  localizeRelationshipsData,
} from "@/lib/corpus-i18n";
import { getMessages, isValidLocale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";
import { CompareClient } from "@/components/compare/CompareClient";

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
    segment: "/compare",
    title: messages.nav.compare,
    description: messages.home.exploreCompareDesc,
    brandName: messages.brand.name,
  });
}

export default async function ComparePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const messages = getMessages(locale);
  const indexData = getMasterIndex();
  const analytics = getAnalytics();
  const relationships = localizeRelationshipsData(getRelationships(), locale);
  const legislations = localizeLegislationsData(getLegislations(), locale);

  return (
    <CompareClient
      locale={locale}
      messages={messages}
      indexData={indexData}
      analytics={analytics}
      relationships={relationships}
      legislations={legislations}
    />
  );
}
