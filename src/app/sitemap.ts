import type { MetadataRoute } from "next";
import { getAllProphetSlugs } from "@/lib/corpus";
import { LOCALES } from "@/lib/i18n";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://anbiya-quran.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const slugs = getAllProphetSlugs();
  const staticSegments = [
    "",
    "/topics",
    "/relationships",
    "/legislations",
    "/explorer",
    "/compare",
    "/library",
    "/about",
    "/privacy",
    "/terms",
  ];

  const entries: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 1,
    },
  ];

  for (const locale of LOCALES) {
    for (const seg of staticSegments) {
      const languages = Object.fromEntries(
        LOCALES.map((loc) => [loc, `${SITE_URL}/${loc}${seg}`])
      );
      languages["x-default"] = `${SITE_URL}/ar${seg}`;
      entries.push({
        url: `${SITE_URL}/${locale}${seg}`,
        lastModified: now,
        changeFrequency: "monthly",
        priority: seg === "" ? 0.95 : 0.75,
        alternates: { languages },
      });
    }

    for (const slug of slugs) {
      const languages = Object.fromEntries(
        LOCALES.map((loc) => [loc, `${SITE_URL}/${loc}/prophets/${slug}`])
      );
      languages["x-default"] = `${SITE_URL}/ar/prophets/${slug}`;
      entries.push({
        url: `${SITE_URL}/${locale}/prophets/${slug}`,
        lastModified: now,
        changeFrequency: "monthly",
        priority: 0.85,
        alternates: { languages },
      });
    }
  }

  return entries;
}
