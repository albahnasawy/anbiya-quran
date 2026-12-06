import { NextResponse, type NextRequest } from "next/server";
import { fetchQuranFoundationContent } from "@/lib/quran-foundation-server";
import { sanitizeHtml } from "@/lib/sanitize";

const ALLOWED_TAFSIR_IDS = new Set([14, 16, 169]);
const VERSE_KEY_RE = /^\d{1,3}:\d{1,3}$/;

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const rawId = Number(searchParams.get("tafsirId"));
  const verseKey = (searchParams.get("verseKey") ?? "").trim();

  if (!ALLOWED_TAFSIR_IDS.has(rawId) || !VERSE_KEY_RE.test(verseKey)) {
    return NextResponse.json(
      { error: "Invalid tafsirId or verseKey parameter." },
      { status: 400 }
    );
  }

  try {
    const { data, provider } = await fetchQuranFoundationContent<{
      tafsir?: { text?: string; resource_name?: string };
    }>(`/tafsirs/${rawId}/by_ayah/${encodeURIComponent(verseKey)}`, "content.tafsirs.read");

    const html = sanitizeHtml(data.tafsir?.text ?? "");
    const resourceName = data.tafsir?.resource_name ?? "";

    return NextResponse.json(
      {
        html,
        resourceName,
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
      { error: "Unable to fetch tafsir from Quran Foundation Content API." },
      { status: 502 }
    );
  }
}
