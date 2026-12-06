"use client";

import React, { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import type { Messages } from "@/lib/i18n";

export function ScrollToTop({ messages }: { messages: Messages }) {
  const { audioSession, isReadingMode } = useApp();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    function onScroll() {
      setVisible(window.scrollY > 420);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  const bottomOffset = audioSession && isReadingMode
    ? "bottom-36"
    : audioSession || isReadingMode
      ? "bottom-24"
      : "bottom-6";

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label={messages.ui.scrollToTop}
      title={messages.ui.scrollToTop}
      className={`no-print fixed end-5 z-40 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)]/95 text-[var(--ink)] shadow-md backdrop-blur transition-all hover:border-[var(--accent)] hover:text-[var(--accent)] ${bottomOffset}`}
    >
      <ArrowUp className="h-4 w-4" />
    </button>
  );
}
