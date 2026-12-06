"use client";

import { useEffect } from "react";
import type { Locale, TextDirection } from "@/types/corpus";

export function LocaleAttributesSync({ locale, dir }: { locale: Locale; dir: TextDirection }) {
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
  }, [locale, dir]);

  return null;
}
