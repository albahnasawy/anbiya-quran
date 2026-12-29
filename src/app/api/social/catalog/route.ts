import { NextRequest, NextResponse } from "next/server";
import { getAzkarReels, getMasterIndex } from "@/lib/corpus";
import { getProphetPassagesSummary } from "@/lib/social-publisher";

export const runtime = "nodejs";

function isAuthorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const authHeader = req.headers.get("authorization") || "";
  return authHeader === `Bearer ${secret}`;
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const prophetSlug = searchParams.get("prophetSlug");

  if (prophetSlug) {
    const passages = getProphetPassagesSummary(prophetSlug).map((p) => ({
      id: p.id,
      stageTitle: p.stageTitle,
      surahName: p.surahName,
      ayahRangeLabel: p.ayahRangeLabel,
      preview: p.verseText.length > 110 ? `${p.verseText.slice(0, 107)}...` : p.verseText,
    }));
    return NextResponse.json({ prophetSlug, passages });
  }

  const reels = getAzkarReels().reels.map((r) => ({
    id: r.id,
    titleAr: r.titleAr,
    sourceAr: r.sourceAr,
    category: r.category,
  }));

  const prophets = getMasterIndex().prophets.map((p) => ({
    slug: p.slug,
    nameAr: p.nameAr,
    displayTitle: p.displayTitle,
  }));

  const configuredPlatforms = {
    facebook: Boolean(process.env.META_FB_PAGE_ID?.trim() && process.env.META_PAGE_ACCESS_TOKEN?.trim()),
    instagram: Boolean(process.env.META_IG_USER_ID?.trim() && process.env.META_PAGE_ACCESS_TOKEN?.trim()),
    telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim() && process.env.TELEGRAM_CHAT_ID?.trim()),
    x: Boolean(process.env.X_OAUTH2_ACCESS_TOKEN?.trim()),
  };

  return NextResponse.json({
    reels,
    prophets,
    configuredPlatforms,
  });
}
