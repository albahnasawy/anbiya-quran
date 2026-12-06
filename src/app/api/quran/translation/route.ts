import { NextResponse, type NextRequest } from "next/server";
import { fetchQuranFoundationContent } from "@/lib/quran-foundation-server";

const ALLOWED_EDITION_IDS = new Set([20, 234, 33, 77, 31]);
const VERSE_KEY_RE = /^\d{1,3}:\d{1,3}$/;

function sanitizeServerHtml(dirty: string): string {
  if (!dirty) return "";
  return dirty
    .replace(/<(script|style|iframe|object|embed|form)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|style|iframe|object|embed|form)\b[^>]*\/?>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\sstyle\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const editionId = Number(searchParams.get("editionId"));
  const verseKey = (searchParams.get("verseKey") ?? "").trim();

  if (!ALLOWED_EDITION_IDS.has(editionId) || !VERSE_KEY_RE.test(verseKey)) {
    return NextResponse.json(
      { error: "Invalid editionId or verseKey parameter." },
      { status: 400 }
    );
  }

  try {
    const { data, provider } = await fetchQuranFoundationContent<{
      verse?: { translations?: Array<{ text?: string }> };
    }>(
      `/verses/by_key/${encodeURIComponent(verseKey)}?translations=${editionId}`,
      "content.translations.read"
    );

    const rawText = data.verse?.translations?.[0]?.text ?? "";
    const withoutFootnotes = rawText.replace(/<sup\b[^>]*>.*?<\/sup>/gi, "");
    const text = sanitizeServerHtml(withoutFootnotes).trim();

    return NextResponse.json(
      {
        verseKey,
        editionId,
        text,
        provider,
        attribution: "Quran data provided by Quran Foundation.",
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to fetch translation from Quran Foundation Content API." },
      { status: 502 }
    );
  }
}
