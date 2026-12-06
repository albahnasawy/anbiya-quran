export function normalizeArabic(text: string): string {
  if (!text) return "";
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/\u0640/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/[ؤ]/g, "و")
    .replace(/[ئ]/g, "ي")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[۞۝﴿﴾«»]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function toWesternArabicDigits(value: number | string): string {
  return String(value).replace(/[٠-٩۰-۹]/g, (ch) => {
    const code = ch.charCodeAt(0);
    if (code >= 0x0660 && code <= 0x0669) return String(code - 0x0660);
    if (code >= 0x06f0 && code <= 0x06f9) return String(code - 0x06f0);
    return ch;
  });
}

export function toArabicIndicDigits(value: number | string): string {
  return toWesternArabicDigits(value);
}

const EASTERN_ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"] as const;

/**
 * Converts a verse number into Eastern Arabic-Indic digits (٠١٢٣٤٥٦٧٨٩).
 * When rendered with Quran Foundation's UthmanicHafs1Ver18 font, its OpenType
 * ligatures automatically draw the authentic Madinah Mushaf ornate ayah rosette.
 */
export function toQuranicAyahMarker(ayahNumber: number | string): string {
  return toWesternArabicDigits(ayahNumber).replace(
    /[0-9]/g,
    (d) => EASTERN_ARABIC_DIGITS[Number(d)] ?? d
  );
}
