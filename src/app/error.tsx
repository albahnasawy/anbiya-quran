"use client";

import React from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";

export default function GlobalErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-16">
      <div className="editorial-card max-w-lg space-y-5 rounded-3xl p-8 text-center sm:p-10">
        <div className="flex justify-center">
          <BrandLogo size="lg" />
        </div>
        <h1 className="font-calligraphy text-2xl font-bold text-[var(--ink)] sm:text-3xl" lang="ar" dir="rtl">
          حدث خطأ غير متوقع
        </h1>
        <p className="text-sm text-[var(--ink-muted)]" lang="ar" dir="rtl">
          نعتذر عن هذا الخلل العارض. يمكنك إعادة المحاولة أو العودة إلى بوابة الموسوعة.
        </p>
        <p className="text-xs text-[var(--ink-muted)]" lang="en" dir="ltr">
          An unexpected error occurred. Please retry or return to the encyclopedia home.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] hover:opacity-90"
          >
            إعادة المحاولة / Retry
          </button>
          <Link
            href="/"
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-5 py-2.5 text-sm font-semibold text-[var(--ink)] hover:border-[var(--accent)]"
          >
            بوابة اللغات / Home
          </Link>
        </div>
      </div>
    </div>
  );
}
