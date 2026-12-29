import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  publishToSocialPlatforms,
  type SocialPlatform,
} from "@/lib/social-publisher";

export const runtime = "nodejs";
export const maxDuration = 60;

const VALID_PLATFORMS: readonly SocialPlatform[] = [
  "facebook",
  "instagram",
  "telegram",
  "x",
];

const postBodySchema = z.object({
  reelId: z.string().min(1).max(80).optional(),
  index: z.number().int().min(0).optional(),
  dryRun: z.boolean().optional(),
  platforms: z
    .array(z.enum(["facebook", "instagram", "telegram", "x"]))
    .optional(),
});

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
  const dryRun = searchParams.get("dryRun") === "1" || searchParams.get("dryRun") === "true";
  const reelId = searchParams.get("reelId") || undefined;
  const platformsParam = searchParams.get("platforms");
  const platforms = platformsParam
    ? (platformsParam
        .split(",")
        .map((s) => s.trim())
        .filter((s): s is SocialPlatform =>
          (VALID_PLATFORMS as readonly string[]).includes(s)
        ))
    : undefined;

  try {
    const report = await publishToSocialPlatforms({
      reelId,
      platforms,
      dryRun,
    });
    return NextResponse.json(report, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Publish failed" },
      { status: 400 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const raw = await req.json().catch(() => ({}));
    const parsed = postBodySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const report = await publishToSocialPlatforms(parsed.data);
    return NextResponse.json(report, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Publish failed" },
      { status: 400 }
    );
  }
}
