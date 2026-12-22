import type { Metadata } from "next";
import { LOCALES } from "@/lib/i18n";
import type { Locale } from "@/types/corpus";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://anbiya-quran.vercel.app";

export function buildHreflangAlternates(locale: Locale, segment = "") {
  const normalizedSegment = segment
    ? segment.startsWith("/")
      ? segment
      : `/${segment}`
    : "";
  const languages = Object.fromEntries(
    LOCALES.map((loc) => [loc, `${SITE_URL}/${loc}${normalizedSegment}`])
  ) as Record<string, string>;
  languages["x-default"] = `${SITE_URL}/ar${normalizedSegment}`;
  return {
    canonical: `${SITE_URL}/${locale}${normalizedSegment}`,
    languages,
  };
}

export function buildPageMetadata({
  locale,
  segment = "",
  title,
  description,
  brandName,
}: {
  locale: Locale;
  segment?: string;
  title: string;
  description?: string;
  brandName?: string;
}): Metadata {
  const alternates = buildHreflangAlternates(locale, segment);
  return {
    title,
    ...(description ? { description } : {}),
    alternates,
    openGraph: {
      type: "website",
      title,
      ...(description ? { description } : {}),
      url: alternates.canonical,
      ...(brandName ? { siteName: brandName } : {}),
      images: [{ url: "/icons/icon-512.png", width: 512, height: 512, alt: brandName || title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      ...(description ? { description } : {}),
      images: ["/icons/icon-512.png"],
    },
  };
}
