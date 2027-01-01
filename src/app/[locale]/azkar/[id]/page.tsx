import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAzkarReels } from "@/lib/corpus";
import { getMessages, isValidLocale, LOCALES } from "@/lib/i18n";
import { AzkarReelsClient } from "@/components/azkar/AzkarReelsClient";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://anbiya-quran.vercel.app").replace(
  /\/+$/,
  ""
);

export function generateStaticParams() {
  const { reels } = getAzkarReels();
  const params: Array<{ locale: string; id: string }> = [];
  for (const locale of LOCALES) {
    for (const reel of reels) {
      params.push({ locale, id: reel.id });
    }
  }
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale, id } = await params;
  if (!isValidLocale(locale)) return {};
  const data = getAzkarReels();
  const reel = data.reels.find((r) => r.id === id);
  if (!reel) return {};

  const messages = getMessages(locale);
  const isRtl = locale === "ar" || locale === "ur";
  const cdnBase = (process.env.NEXT_PUBLIC_REELS_CDN_URL || "").replace(/\/+$/, "");

  const title = isRtl ? `${reel.titleAr} — ${messages.brand.name}` : `${reel.titleEn} — ${messages.brand.name}`;
  const description = isRtl ? reel.captionAr : reel.captionEn;
  const canonicalUrl = `${SITE_URL}/${locale}/azkar/${reel.id}`;
  const posterUrl = cdnBase
    ? `${cdnBase}/${reel.mediaKey}.webp`
    : `${SITE_URL}/reels-posters/${reel.mediaKey}.webp`;
  const videoUrl = cdnBase ? `${cdnBase}/${reel.mediaKey}.mp4` : undefined;

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      type: videoUrl ? "video.other" : "website",
      url: canonicalUrl,
      title,
      description,
      siteName: messages.brand.name,
      images: [
        {
          url: posterUrl,
          width: 1080,
          height: 1920,
          alt: isRtl ? reel.titleAr : reel.titleEn,
        },
      ],
      ...(videoUrl
        ? {
            videos: [
              {
                url: videoUrl,
                secureUrl: videoUrl,
                type: "video/mp4",
                width: 1080,
                height: 1920,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [posterUrl],
    },
  };
}

export default async function AzkarReelDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  if (!isValidLocale(locale)) notFound();

  const data = getAzkarReels();
  const reel = data.reels.find((r) => r.id === id);
  if (!reel) notFound();

  const messages = getMessages(locale);
  const cdnBaseUrl = (process.env.NEXT_PUBLIC_REELS_CDN_URL || "").replace(/\/+$/, "");

  return (
    <AzkarReelsClient
      locale={locale}
      messages={messages}
      data={data}
      cdnBaseUrl={cdnBaseUrl}
      initialReelId={reel.id}
    />
  );
}
