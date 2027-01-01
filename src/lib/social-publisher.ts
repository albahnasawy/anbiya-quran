import { toArabicIndicDigits } from "@/lib/arabic-normalize";
import { getAzkarReels, getMasterIndex, getProphetStory } from "@/lib/corpus";
import type { AzkarReelItem } from "@/types/corpus";

export type SocialPlatform = "facebook" | "instagram" | "telegram" | "x";
export type PublishContentType = "auto" | "reel" | "verse";

export interface ProphetVerseCandidate {
  id: string;
  prophetSlug: string;
  prophetNameAr: string;
  prophetDisplayTitle: string;
  stageTitle: string;
  surahName: string;
  ayahRangeLabel: string;
  verseText: string;
  versesCount: number;
}

export interface PublishPayload {
  contentType: "reel" | "verse";
  itemId: string;
  titleAr: string;
  sourceAr: string;
  caption: string;
  shortText: string;
  pageUrl: string;
  videoUrl: string | null;
  posterUrl: string | null;
  dayIndex: number;
}

export interface PlatformPublishResult {
  platform: SocialPlatform;
  status: "published" | "skipped" | "dry_run" | "error";
  postId?: string;
  reason?: string;
}

const META_GRAPH_VERSION = "v22.0";

function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://anbiya-quran.vercel.app").replace(
    /\/+$/,
    ""
  );
}

function getReelsCdnUrl(): string {
  return (process.env.NEXT_PUBLIC_REELS_CDN_URL || "").replace(/\/+$/, "");
}

let cachedVersePool: ProphetVerseCandidate[] | null = null;

/**
 * Collects readable passages (1 to 5 verses, <= 520 chars) from all 25 Prophets' stories
 * for crisp, high-impact daily social posts.
 */
export function getProphetVersePool(): ProphetVerseCandidate[] {
  if (cachedVersePool) return cachedVersePool;
  const master = getMasterIndex();
  const pool: ProphetVerseCandidate[] = [];

  for (const p of master.prophets) {
    const story = getProphetStory(p.slug);
    if (!story) continue;
    for (const stage of story.stages) {
      for (const passage of stage.passages) {
        if (passage.verses.length === 0 || passage.verses.length > 5) continue;
        const verseText = passage.verses
          .map((v) => `${v.textUthmani} ﴿${toArabicIndicDigits(v.ayahNumber)}﴾`)
          .join(" ");
        if (verseText.length > 560) continue;
        pool.push({
          id: passage.id,
          prophetSlug: p.slug,
          prophetNameAr: p.nameAr,
          prophetDisplayTitle: p.displayTitle,
          stageTitle: stage.title,
          surahName: passage.surahName,
          ayahRangeLabel: passage.ayahRangeLabel,
          verseText,
          versesCount: passage.verses.length,
        });
      }
    }
  }

  cachedVersePool = pool;
  return pool;
}

export function getProphetPassagesSummary(prophetSlug: string): ProphetVerseCandidate[] {
  const master = getMasterIndex();
  const row = master.prophets.find((p) => p.slug === prophetSlug);
  const story = getProphetStory(prophetSlug);
  if (!row || !story) return [];

  const list: ProphetVerseCandidate[] = [];
  for (const stage of story.stages) {
    for (const passage of stage.passages) {
      if (passage.verses.length === 0) continue;
      const verseText = passage.verses
        .map((v) => `${v.textUthmani} ﴿${toArabicIndicDigits(v.ayahNumber)}﴾`)
        .join(" ");
      list.push({
        id: passage.id,
        prophetSlug: row.slug,
        prophetNameAr: row.nameAr,
        prophetDisplayTitle: row.displayTitle,
        stageTitle: stage.title,
        surahName: passage.surahName,
        ayahRangeLabel: passage.ayahRangeLabel,
        verseText,
        versesCount: passage.verses.length,
      });
    }
  }
  return list;
}

function buildReelPayload(reel: AzkarReelItem, dayIndex: number): PublishPayload {
  const siteUrl = getSiteUrl();
  const cdnBase = getReelsCdnUrl();
  const pageUrl = `${siteUrl}/ar/azkar/${reel.id}`;
  const hashtags = reel.hashtags.join(" ");
  const caption = `${reel.captionAr}\n\n📖 ${reel.sourceAr}\n🔗 ${pageUrl}\n\n${hashtags}`;
  const shortText = `${reel.captionAr}\n${pageUrl}\n${reel.hashtags.slice(0, 3).join(" ")}`.slice(
    0,
    275
  );

  return {
    contentType: "reel",
    itemId: reel.id,
    titleAr: reel.titleAr,
    sourceAr: reel.sourceAr,
    caption,
    shortText,
    pageUrl,
    videoUrl: cdnBase ? `${cdnBase}/${reel.mediaKey}.mp4` : null,
    posterUrl: cdnBase ? `${cdnBase}/${reel.mediaKey}.webp` : null,
    dayIndex,
  };
}

function buildVersePayload(item: ProphetVerseCandidate, dayIndex: number): PublishPayload {
  const siteUrl = getSiteUrl();
  const cdnBase = getReelsCdnUrl();
  const pageUrl = `${siteUrl}/ar/prophets/${item.prophetSlug}#${item.id}`;
  const prophetTag = `#نبي_الله_${item.prophetNameAr.replace(/\s+/g, "_")}`;
  const hashtags = `#الأنبياء_في_القرآن ${prophetTag} #قرآن #تدبر`;
  const sourceAr = `سورة ${item.surahName} — ${item.ayahRangeLabel}`;
  const titleAr = `${item.prophetDisplayTitle} — ${item.stageTitle}`;

  const caption = `✨ من قصة ${item.prophetDisplayTitle}\n«${item.stageTitle}»\n\n﴿ ${item.verseText} ﴾\n\n📖 ${sourceAr}\n🔗 اقرأ القصة كاملة بالترتيب الزمني:\n${pageUrl}\n\n${hashtags}`;
  const shortVerse =
    item.verseText.length > 165 ? `${item.verseText.slice(0, 162)}...` : item.verseText;
  const shortText = `﴿ ${shortVerse} ﴾\n${sourceAr}\n${pageUrl}\n#الأنبياء_في_القرآن`.slice(0, 275);

  return {
    contentType: "verse",
    itemId: `${item.prophetSlug}:${item.id}`,
    titleAr,
    sourceAr,
    caption,
    shortText,
    pageUrl,
    videoUrl: null,
    posterUrl: cdnBase ? `${cdnBase}/verse-cards/${item.prophetSlug}/${item.id}.jpg` : null,
    dayIndex,
  };
}

async function urlExists(url: string | null): Promise<boolean> {
  if (!url) return false;
  try {
    const res = await fetch(url, {
      method: "HEAD",
      signal: AbortSignal.timeout(2500),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Picks today's content deterministically:
 * - Auto mode alternates daily between a Reel (even days) and a Prophet Story Verse (odd days).
 * - Manual mode allows picking a specific reelId or prophetSlug + passageId.
 */
export function selectContentForPublish(options?: {
  type?: PublishContentType;
  reelId?: string;
  prophetSlug?: string;
  passageId?: string;
  index?: number;
  date?: Date;
}): PublishPayload {
  const reels = getAzkarReels().reels;
  const now = options?.date ?? new Date();
  const utcDayNumber = Math.floor(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) / 86_400_000
  );

  // Explicit reel selection
  if (options?.reelId || options?.type === "reel") {
    if (reels.length === 0) throw new Error("No reels available in corpus");
    if (options?.reelId) {
      const idx = reels.findIndex((r) => r.id === options.reelId);
      if (idx === -1) throw new Error(`Reel not found: ${options.reelId}`);
      return buildReelPayload(reels[idx], idx);
    }
    const idx =
      typeof options?.index === "number" && Number.isFinite(options.index)
        ? ((Math.trunc(options.index) % reels.length) + reels.length) % reels.length
        : utcDayNumber % reels.length;
    return buildReelPayload(reels[idx], idx);
  }

  // Explicit prophet verse selection
  if (options?.prophetSlug || options?.passageId || options?.type === "verse") {
    if (options?.prophetSlug) {
      const passages = getProphetPassagesSummary(options.prophetSlug);
      if (passages.length === 0) {
        throw new Error(`Prophet not found or has no passages: ${options.prophetSlug}`);
      }
      if (options.passageId) {
        const idx = passages.findIndex((p) => p.id === options.passageId);
        if (idx === -1) throw new Error(`Passage not found: ${options.passageId}`);
        return buildVersePayload(passages[idx], idx);
      }
      const idx =
        typeof options.index === "number" && Number.isFinite(options.index)
          ? ((Math.trunc(options.index) % passages.length) + passages.length) % passages.length
          : utcDayNumber % passages.length;
      return buildVersePayload(passages[idx], idx);
    }

    const pool = getProphetVersePool();
    if (pool.length === 0) throw new Error("No prophet passages available");
    const idx =
      typeof options?.index === "number" && Number.isFinite(options.index)
        ? ((Math.trunc(options.index) % pool.length) + pool.length) % pool.length
        : utcDayNumber % pool.length;
    return buildVersePayload(pool[idx], idx);
  }

  // Default "auto" mode optimized for reach (2x daily with ZERO duplicates):
  // - Morning (< 12:00 UTC, ~8:00 AM Cairo): 1080×1080 Prophet Story Verse Card
  // - Evening (>= 12:00 UTC, ~7:30 PM Cairo peak): 9:16 Video Reel
  const isEvening = now.getUTCHours() >= 12;
  if (isEvening && reels.length > 0) {
    const idx = utcDayNumber % reels.length;
    return buildReelPayload(reels[idx], idx);
  }

  const pool = getProphetVersePool();
  if (pool.length > 0) {
    const idx = utcDayNumber % pool.length;
    return buildVersePayload(pool[idx], idx);
  }

  if (reels.length === 0) throw new Error("No publishable content found");
  return buildReelPayload(reels[utcDayNumber % reels.length], utcDayNumber % reels.length);
}

async function publishToFacebook(
  payload: PublishPayload,
  dryRun: boolean
): Promise<PlatformPublishResult> {
  const pageId = process.env.META_FB_PAGE_ID?.trim();
  const accessToken = process.env.META_PAGE_ACCESS_TOKEN?.trim();

  if (!pageId || !accessToken) {
    return {
      platform: "facebook",
      status: "skipped",
      reason: "META_FB_PAGE_ID or META_PAGE_ACCESS_TOKEN not configured",
    };
  }
  if (dryRun) {
    const hasPoster = payload.videoUrl ? false : await urlExists(payload.posterUrl);
    return {
      platform: "facebook",
      status: "dry_run",
      reason: payload.videoUrl
        ? "Would publish Facebook Video/Reel"
        : hasPoster
          ? "Would publish Facebook 1080×1080 Verse Card Photo"
          : "Would publish Facebook Page text+link post (no card uploaded yet)",
    };
  }

  try {
    if (payload.videoUrl) {
      const form = new URLSearchParams({
        file_url: payload.videoUrl,
        description: payload.caption,
        title: payload.titleAr,
        access_token: accessToken,
      });
      const res = await fetch(
        `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(pageId)}/videos`,
        {
          method: "POST",
          body: form,
          signal: AbortSignal.timeout(25000),
        }
      );
      const json = (await res.json()) as { id?: string; error?: { message?: string } };
      if (!res.ok || !json.id) {
        return {
          platform: "facebook",
          status: "error",
          reason: json.error?.message || `HTTP ${res.status}`,
        };
      }
      return { platform: "facebook", status: "published", postId: json.id };
    }

    // For Prophet Verse posts: publish 1080×1080 Quran Verse Card if available on CDN
    if (payload.posterUrl && (await urlExists(payload.posterUrl))) {
      const form = new URLSearchParams({
        url: payload.posterUrl,
        caption: payload.caption,
        access_token: accessToken,
      });
      const res = await fetch(
        `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(pageId)}/photos`,
        {
          method: "POST",
          body: form,
          signal: AbortSignal.timeout(20000),
        }
      );
      const json = (await res.json()) as {
        id?: string;
        post_id?: string;
        error?: { message?: string };
      };
      if (res.ok && (json.post_id || json.id)) {
        return {
          platform: "facebook",
          status: "published",
          postId: json.post_id || json.id,
          reason: "Published with 1080×1080 Quran Verse Card",
        };
      }
    }

    const form = new URLSearchParams({
      message: payload.caption,
      link: payload.pageUrl,
      access_token: accessToken,
    });
    const res = await fetch(
      `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(pageId)}/feed`,
      {
        method: "POST",
        body: form,
        signal: AbortSignal.timeout(15000),
      }
    );
    const json = (await res.json()) as { id?: string; error?: { message?: string } };
    if (!res.ok || !json.id) {
      return {
        platform: "facebook",
        status: "error",
        reason: json.error?.message || `HTTP ${res.status}`,
      };
    }
    return { platform: "facebook", status: "published", postId: json.id };
  } catch (err) {
    return {
      platform: "facebook",
      status: "error",
      reason: err instanceof Error ? err.message : "Unknown error",
    };
  }
}

async function publishToInstagram(
  payload: PublishPayload,
  dryRun: boolean
): Promise<PlatformPublishResult> {
  const igUserId = process.env.META_IG_USER_ID?.trim();
  const accessToken = process.env.META_PAGE_ACCESS_TOKEN?.trim();

  if (!igUserId || !accessToken) {
    return {
      platform: "instagram",
      status: "skipped",
      reason: "META_IG_USER_ID or META_PAGE_ACCESS_TOKEN not configured",
    };
  }
  const hasImagePost = !payload.videoUrl && payload.posterUrl && (await urlExists(payload.posterUrl));
  if (!payload.videoUrl && !hasImagePost) {
    return {
      platform: "instagram",
      status: "skipped",
      reason: "Instagram requires video/image media (no verse card uploaded yet)",
    };
  }
  if (dryRun) {
    return {
      platform: "instagram",
      status: "dry_run",
      reason: payload.videoUrl
        ? "Would publish Instagram Reel from videoUrl"
        : "Would publish Instagram 1080×1080 Verse Card image",
    };
  }

  try {
    const createParams = payload.videoUrl
      ? new URLSearchParams({
          media_type: "REELS",
          video_url: payload.videoUrl,
          caption: payload.caption,
          share_to_feed: "true",
          access_token: accessToken,
        })
      : new URLSearchParams({
          image_url: payload.posterUrl!,
          caption: payload.caption,
          access_token: accessToken,
        });
    const createRes = await fetch(
      `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(igUserId)}/media`,
      {
        method: "POST",
        body: createParams,
        signal: AbortSignal.timeout(20000),
      }
    );
    const createJson = (await createRes.json()) as {
      id?: string;
      error?: { message?: string };
    };
    if (!createRes.ok || !createJson.id) {
      return {
        platform: "instagram",
        status: "error",
        reason: createJson.error?.message || `Container HTTP ${createRes.status}`,
      };
    }

    const creationId = createJson.id;

    for (let attempt = 0; attempt < 6; attempt++) {
      await new Promise((r) => setTimeout(r, 4000));
      const statusRes = await fetch(
        `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(
          creationId
        )}?fields=status_code&access_token=${encodeURIComponent(accessToken)}`,
        { signal: AbortSignal.timeout(10000) }
      );
      const statusJson = (await statusRes.json()) as { status_code?: string };
      if (statusJson.status_code === "FINISHED") break;
      if (statusJson.status_code === "ERROR") {
        return {
          platform: "instagram",
          status: "error",
          reason: "Instagram media container failed processing",
        };
      }
    }

    const publishParams = new URLSearchParams({
      creation_id: creationId,
      access_token: accessToken,
    });
    const publishRes = await fetch(
      `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(
        igUserId
      )}/media_publish`,
      {
        method: "POST",
        body: publishParams,
        signal: AbortSignal.timeout(15000),
      }
    );
    const publishJson = (await publishRes.json()) as {
      id?: string;
      error?: { message?: string };
    };
    if (!publishRes.ok || !publishJson.id) {
      return {
        platform: "instagram",
        status: "error",
        reason: publishJson.error?.message || `Publish HTTP ${publishRes.status}`,
      };
    }

    return { platform: "instagram", status: "published", postId: publishJson.id };
  } catch (err) {
    return {
      platform: "instagram",
      status: "error",
      reason: err instanceof Error ? err.message : "Unknown error",
    };
  }
}

async function publishToTelegram(
  payload: PublishPayload,
  dryRun: boolean
): Promise<PlatformPublishResult> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();

  if (!botToken || !chatId) {
    return {
      platform: "telegram",
      status: "skipped",
      reason: "TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not configured",
    };
  }
  if (dryRun) {
    return {
      platform: "telegram",
      status: "dry_run",
      reason: payload.videoUrl
        ? "Would send Telegram video reel"
        : "Would send Telegram text message",
    };
  }

  try {
    if (payload.videoUrl) {
      const videoRes = await fetch(`https://api.telegram.org/bot${botToken}/sendVideo`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          video: payload.videoUrl,
          caption: payload.caption,
        }),
        signal: AbortSignal.timeout(20000),
      });
      const videoJson = (await videoRes.json()) as {
        ok?: boolean;
        result?: { message_id?: number };
        description?: string;
      };
      if (videoRes.ok && videoJson.ok) {
        return {
          platform: "telegram",
          status: "published",
          postId: String(videoJson.result?.message_id ?? ""),
        };
      }
      if (payload.posterUrl && (await urlExists(payload.posterUrl))) {
        const photoRes = await fetch(`https://api.telegram.org/bot${botToken}/sendPhoto`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            photo: payload.posterUrl,
            caption: payload.caption,
          }),
          signal: AbortSignal.timeout(15000),
        });
        const photoJson = (await photoRes.json()) as {
          ok?: boolean;
          result?: { message_id?: number };
          description?: string;
        };
        if (photoRes.ok && photoJson.ok) {
          return {
            platform: "telegram",
            status: "published",
            postId: String(photoJson.result?.message_id ?? ""),
            reason: "Published as poster photo (video exceeded Telegram URL size limit)",
          };
        }
      }
    } else if (payload.posterUrl && (await urlExists(payload.posterUrl))) {
      const photoRes = await fetch(`https://api.telegram.org/bot${botToken}/sendPhoto`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          photo: payload.posterUrl,
          caption: payload.caption,
        }),
        signal: AbortSignal.timeout(15000),
      });
      const photoJson = (await photoRes.json()) as {
        ok?: boolean;
        result?: { message_id?: number };
        description?: string;
      };
      if (photoRes.ok && photoJson.ok) {
        return {
          platform: "telegram",
          status: "published",
          postId: String(photoJson.result?.message_id ?? ""),
          reason: "Published with 1080×1080 Quran Verse Card",
        };
      }
    }

    const msgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: payload.caption }),
      signal: AbortSignal.timeout(15000),
    });
    const msgJson = (await msgRes.json()) as {
      ok?: boolean;
      result?: { message_id?: number };
      description?: string;
    };
    if (!msgRes.ok || !msgJson.ok) {
      return {
        platform: "telegram",
        status: "error",
        reason: msgJson.description || `HTTP ${msgRes.status}`,
      };
    }
    return {
      platform: "telegram",
      status: "published",
      postId: String(msgJson.result?.message_id ?? ""),
    };
  } catch (err) {
    return {
      platform: "telegram",
      status: "error",
      reason: err instanceof Error ? err.message : "Unknown error",
    };
  }
}

async function publishToX(
  payload: PublishPayload,
  dryRun: boolean
): Promise<PlatformPublishResult> {
  const accessToken = process.env.X_OAUTH2_ACCESS_TOKEN?.trim();

  if (!accessToken) {
    return {
      platform: "x",
      status: "skipped",
      reason: "X_OAUTH2_ACCESS_TOKEN not configured",
    };
  }
  if (dryRun) {
    return {
      platform: "x",
      status: "dry_run",
      reason: "Would publish post to X",
    };
  }

  try {
    const res = await fetch("https://api.x.com/2/tweets", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text: payload.shortText }),
      signal: AbortSignal.timeout(15000),
    });
    const json = (await res.json()) as {
      data?: { id?: string };
      detail?: string;
      title?: string;
    };
    if (!res.ok || !json.data?.id) {
      return {
        platform: "x",
        status: "error",
        reason: json.detail || json.title || `HTTP ${res.status}`,
      };
    }
    return { platform: "x", status: "published", postId: json.data.id };
  } catch (err) {
    return {
      platform: "x",
      status: "error",
      reason: err instanceof Error ? err.message : "Unknown error",
    };
  }
}

export async function publishToSocialPlatforms(options?: {
  type?: PublishContentType;
  reelId?: string;
  prophetSlug?: string;
  passageId?: string;
  index?: number;
  platforms?: SocialPlatform[];
  dryRun?: boolean;
}) {
  const payload = selectContentForPublish({
    type: options?.type,
    reelId: options?.reelId,
    prophetSlug: options?.prophetSlug,
    passageId: options?.passageId,
    index: options?.index,
  });
  const dryRun = options?.dryRun === true;
  const targets: SocialPlatform[] =
    options?.platforms && options.platforms.length > 0
      ? options.platforms
      : ["facebook", "instagram", "telegram", "x"];

  const runners: Record<SocialPlatform, () => Promise<PlatformPublishResult>> = {
    facebook: () => publishToFacebook(payload, dryRun),
    instagram: () => publishToInstagram(payload, dryRun),
    telegram: () => publishToTelegram(payload, dryRun),
    x: () => publishToX(payload, dryRun),
  };

  const results = await Promise.all(targets.map((p) => runners[p]()));

  return {
    dryRun,
    contentType: payload.contentType,
    dayIndex: payload.dayIndex,
    item: {
      id: payload.itemId,
      titleAr: payload.titleAr,
      sourceAr: payload.sourceAr,
      pageUrl: payload.pageUrl,
      videoUrl: payload.videoUrl,
      posterUrl: payload.posterUrl,
    },
    caption: payload.caption,
    results,
  };
}
