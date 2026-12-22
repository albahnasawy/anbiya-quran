import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLegislations } from "@/lib/corpus";
import { localizeLegislationsData } from "@/lib/corpus-i18n";
import { getMessages, isValidLocale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";
import { LegislationsClient } from "@/components/legislations/LegislationsClient";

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
    segment: "/legislations",
    title: messages.nav.legislations,
    description: messages.home.exploreLegDesc,
    brandName: messages.brand.name,
  });
}

export default async function LegislationsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const messages = getMessages(locale);
  const data = localizeLegislationsData(getLegislations(), locale);

  return <LegislationsClient locale={locale} messages={messages} data={data} />;
}
