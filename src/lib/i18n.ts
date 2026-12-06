import ar from "../../messages/ar.json";
import en from "../../messages/en.json";
import ur from "../../messages/ur.json";
import id from "../../messages/id.json";
import tr from "../../messages/tr.json";
import fr from "../../messages/fr.json";
import type { Locale, TextDirection } from "@/types/corpus";

export const LOCALES: readonly Locale[] = ["ar", "en", "ur", "id", "tr", "fr"] as const;
export const DEFAULT_LOCALE: Locale = "ar";

export const LOCALE_META: Record<Locale, { label: string; nativeName: string; dir: TextDirection }> = {
  ar: { label: "Arabic", nativeName: "العربية", dir: "rtl" },
  en: { label: "English", nativeName: "English", dir: "ltr" },
  ur: { label: "Urdu", nativeName: "اردو", dir: "rtl" },
  id: { label: "Indonesian", nativeName: "Bahasa Indonesia", dir: "ltr" },
  tr: { label: "Turkish", nativeName: "Türkçe", dir: "ltr" },
  fr: { label: "French", nativeName: "Français", dir: "ltr" },
};

export type Messages = typeof ar;

const MESSAGES_MAP: Record<Locale, Messages> = {
  ar,
  en,
  ur,
  id,
  tr,
  fr,
};

export function isValidLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

export function getDirection(locale: Locale): TextDirection {
  return LOCALE_META[locale].dir;
}

export function getMessages(locale: Locale): Messages {
  return MESSAGES_MAP[locale] ?? MESSAGES_MAP[DEFAULT_LOCALE];
}
