import React from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-16">
      <div className="editorial-card max-w-lg space-y-5 rounded-3xl p-8 text-center sm:p-10">
        <div className="flex justify-center">
          <BrandLogo size="lg" />
        </div>
        <p className="text-xs font-bold tracking-widest text-[var(--gold)] uppercase">404</p>
        <h1 className="font-calligraphy text-2xl font-bold text-[var(--ink)] sm:text-3xl" lang="ar" dir="rtl">
          الصفحة غير موجودة
        </h1>
        <p className="text-sm text-[var(--ink-muted)]" lang="ar" dir="rtl">
          عذراً، لم نتمكن من العثور على الصفحة المطلوبة في موسوعة الأنبياء في القرآن.
        </p>
        <p className="text-xs text-[var(--ink-muted)]" lang="en" dir="ltr">
          The requested page could not be found in the Prophets in the Quran Encyclopedia.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] hover:opacity-90"
          >
            صفحة الترحيب / Welcome
          </Link>
          <Link
            href="/ar"
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-5 py-2.5 text-sm font-semibold text-[var(--ink)] hover:border-[var(--accent)]"
          >
            الفهرس العربي
          </Link>
        </div>
      </div>
    </div>
  );
}
