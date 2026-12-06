import { NextResponse } from "next/server";
import {
  fetchQuranFoundationContent,
  getQuranFoundationConfig,
} from "@/lib/quran-foundation-server";

export const dynamic = "force-dynamic";

export async function GET() {
  const cfg = getQuranFoundationConfig();

  try {
    const { data, provider } = await fetchQuranFoundationContent<{
      chapter?: { id?: number; name_simple?: string; name_arabic?: string };
    }>("/chapters/1", "content.quran.read");

    return NextResponse.json(
      {
        ok: true,
        configured: cfg.configured,
        env: cfg.env,
        scopeMode: cfg.scopeMode,
        provider,
        verifiedChapter: data.chapter?.name_simple ?? null,
      },
      {
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        configured: cfg.configured,
        env: cfg.env,
        scopeMode: cfg.scopeMode,
        error: "Failed to verify Quran Foundation Content API connectivity.",
      },
      {
        status: 502,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }
}
