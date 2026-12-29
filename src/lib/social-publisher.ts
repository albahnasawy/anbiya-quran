import { getAzkarReels } from "@/lib/corpus";
import type { AzkarReelItem } from "@/types/corpus";

export type SocialPlatform = "facebook" | "instagram" | "telegram" | "x";

export interface PublishPayload {
  reel: AzkarReelItem;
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

/**
 * Picks today's reel deterministically (rotates daily across all reels with zero DB needed),
 * or selects a specific reel when reelId or index is provided.
 */
export function selectReelForPublish(options?: {
  reelId?: string;
  index?: number;
  date?: Date;
}): PublishPayload {
  const data = getAzkarReels();
  const reels = data.reels;
  if (reels.length === 0) {
    throw new Error("No reels available in corpus");
  }

  const now = options?.date ?? new Date();
  const utcDayNumber = Math.floor(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) / 86_400_000
  );

  let reel: AzkarReelItem | undefined;
  let dayIndex = utcDayNumber % reels.length;

  if (options?.reelId) {
    const foundIdx = reels.findIndex((r) => r.id === options.reelId);
    if (foundIdx === -1) {
      throw new Error(`Reel not found: ${options.reelId}`);
    }
    reel = reels[foundIdx];
    dayIndex = foundIdx;
  } else if (typeof options?.index === "number" && Number.isFinite(options.index)) {
    dayIndex = ((Math.trunc(options.index) % reels.length) + reels.length) % reels.length;
    reel = reels[dayIndex];
  } else {
    reel = reels[dayIndex];
  }

  const siteUrl = getSiteUrl();
  const cdnBase = getReelsCdnUrl();
  const pageUrl = `${siteUrl}/ar/azkar#${reel.id}`;
  const hashtags = reel.hashtags.join(" ");
  const caption = `${reel.captionAr}\n\n📖 ${reel.sourceAr}\n🔗 ${pageUrl}\n\n${hashtags}`;
  const shortText = `${reel.captionAr}\n${pageUrl}\n${reel.hashtags.slice(0, 3).join(" ")}`.slice(
    0,
    275
  );

  return {
    reel,
    caption,
    shortText,
    pageUrl,
    videoUrl: cdnBase ? `${cdnBase}/${reel.mediaKey}.mp4` : null,
    posterUrl: cdnBase ? `${cdnBase}/${reel.mediaKey}.webp` : null,
    dayIndex,
  };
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
    return {
      platform: "facebook",
      status: "dry_run",
      reason: payload.videoUrl ? "Would publish Facebook Reel" : "Would publish Facebook Page post",
    };
  }

  try {
    // If MP4 video URL is available on CDN, publish as a Facebook Page Video/Reel
    if (payload.videoUrl) {
      const form = new URLSearchParams({
        file_url: payload.videoUrl,
        description: payload.caption,
        title: payload.reel.titleAr,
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

    // Fallback: text + link post on the Facebook Page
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
  if (!payload.videoUrl) {
    return {
      platform: "instagram",
      status: "skipped",
      reason: "NEXT_PUBLIC_REELS_CDN_URL is required to publish Instagram Reels",
    };
  }
  if (dryRun) {
    return {
      platform: "instagram",
      status: "dry_run",
      reason: "Would publish Instagram Reel from videoUrl",
    };
  }

  try {
    // Step 1: Create Reels media container
    const createParams = new URLSearchParams({
      media_type: "REELS",
      video_url: payload.videoUrl,
      caption: payload.caption,
      share_to_feed: "true",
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

    // Step 2: Poll processing status briefly (up to ~24s)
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

    // Step 3: Publish container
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
      // Fallback for >20MB videos (Telegram Bot API URL limit): send poster photo + caption
      if (payload.posterUrl) {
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
  reelId?: string;
  index?: number;
  platforms?: SocialPlatform[];
  dryRun?: boolean;
}) {
  const payload = selectReelForPublish({
    reelId: options?.reelId,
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
    dayIndex: payload.dayIndex,
    reel: {
      id: payload.reel.id,
      titleAr: payload.reel.titleAr,
      sourceAr: payload.reel.sourceAr,
      pageUrl: payload.pageUrl,
      videoUrl: payload.videoUrl,
    },
    caption: payload.caption,
    results,
  };
}
