"use client";

import React from "react";
import { WifiOff } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import type { Messages } from "@/lib/i18n";

export function OfflineBanner({ messages }: { messages: Messages }) {
  const { hydrated, isOnline } = useApp();

  if (!hydrated || isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      className="no-print mx-auto mt-3 max-w-7xl px-3 sm:px-6"
    >
      <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--gold)]/45 bg-[var(--gold-soft)] px-4 py-2.5 text-xs text-[var(--ink)] shadow-sm sm:items-center">
        <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-[var(--gold)] sm:mt-0" />
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <strong className="font-bold">{messages.ui.offlineBannerTitle}:</strong>
          <span className="text-[var(--ink-muted)]">{messages.ui.offlineBannerBody}</span>
        </div>
      </div>
    </div>
  );
}
