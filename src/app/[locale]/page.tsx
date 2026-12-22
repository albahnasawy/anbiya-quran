import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAnalytics, getMasterIndex } from "@/lib/corpus";
import { LOCALES, getMessages, isValidLocale } from "@/lib/i18n";
import { ProphetIndexClient } from "@/components/home/ProphetIndexClient";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://anbiya-quran.vercel.app";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const messages = getMessages(locale);
  const languages = Object.fromEntries(LOCALES.map((loc) => [loc, `${SITE_URL}/${loc}`]));
  languages["x-default"] = `${SITE_URL}/ar`;
  return {
    title: {
      absolute: messages.brand.name,
    },
    description: messages.brand.tagline,
    alternates: {
      canonical: `${SITE_URL}/${locale}`,
      languages,
    },
    openGraph: {
      type: "website",
      title: messages.brand.name,
      description: messages.brand.tagline,
      url: `${SITE_URL}/${locale}`,
      siteName: messages.brand.name,
      images: [{ url: "/icons/icon-512.png", width: 512, height: 512, alt: messages.brand.name }],
    },
    twitter: {
      card: "summary_large_image",
      title: messages.brand.name,
      description: messages.brand.tagline,
      images: ["/icons/icon-512.png"],
    },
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
