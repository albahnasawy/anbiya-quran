import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAnalytics, getRelationships } from "@/lib/corpus";
import { localizeRelationshipsData } from "@/lib/corpus-i18n";
import { getMessages, isValidLocale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";
import { RelationshipsClient } from "@/components/relationships/RelationshipsClient";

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
    segment: "/relationships",
    title: messages.nav.relationships,
    description: messages.home.exploreRelDesc,
    brandName: messages.brand.name,
  });
}

export default async function RelationshipsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const messages = getMessages(locale);
  const data = localizeRelationshipsData(getRelationships(), locale);
  const analytics = getAnalytics();

  return (
    <RelationshipsClient
      locale={locale}
      messages={messages}
      data={data}
      graph={analytics.relationshipGraph}
    />
  );
}
