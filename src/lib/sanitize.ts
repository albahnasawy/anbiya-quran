import DOMPurify from "isomorphic-dompurify";
import { z } from "zod";

const ALLOWED_EXTERNAL_HOSTS = new Set([
  "quran.com",
  "www.quran.com",
  "api.quran.com",
  "apis.quran.foundation",
  "apis-prelive.quran.foundation",
  "verses.quran.foundation",
  "audio.qurancdn.com",
  "everyayah.com",
  "rightadvisorgroup.com",
  "www.rightadvisorgroup.com",
]);

export function isAllowedExternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "https:" && ALLOWED_EXTERNAL_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

export function sanitizeHtml(dirty: string): string {
  if (!dirty) return "";
  return DOMPurify.sanitize(dirty, {
    ALLOWED_TAGS: ["p", "br", "b", "strong", "em", "i", "span", "sup", "ul", "ol", "li", "a"],
    ALLOWED_ATTR: ["href", "target", "rel", "class", "dir", "lang"],
    FORBID_TAGS: ["script", "style", "iframe", "object", "embed", "form"],
    FORBID_ATTR: ["onerror", "onload", "onclick", "style"],
  });
}

export const BookmarkItemSchema = z.object({
  id: z.string().min(1).max(160),
  kind: z.enum(["stage", "passage", "relationship", "legislation", "topic"]),
  title: z.string().min(1).max(300),
  subtitle: z.string().max(300).optional().default(""),
  href: z.string().min(1).max(400),
  prophetSlug: z.string().max(64).optional(),
  createdAt: z.string().min(1).max(64),
});

export const ReflectionNoteSchema = z.object({
  id: z.string().min(1).max(160),
  targetId: z.string().min(1).max(160),
  targetTitle: z.string().min(1).max(300),
  href: z.string().min(1).max(400),
  prophetSlug: z.string().max(64).optional(),
  body: z.string().min(1).max(5000),
  updatedAt: z.string().min(1).max(64),
});

export const AppStorageSchema = z.object({
  version: z.literal(1),
  theme: z.enum(["paper", "sepia", "night"]),
  quranFontScale: z.number().min(0.8).max(1.6),
  showTranslation: z.boolean(),
  reciterId: z.number().int().positive(),
  lastRead: z
    .object({
      prophetSlug: z.string().min(1).max(64),
      prophetNameAr: z.string().min(1).max(120),
      trackId: z.string().min(1).max(64),
      stageId: z.string().min(1).max(120),
      stageTitle: z.string().min(1).max(300),
      updatedAt: z.string().min(1).max(64),
    })
    .nullable(),
  completedStages: z.record(z.string(), z.array(z.string())),
  bookmarks: z.array(BookmarkItemSchema).max(1000),
  notes: z.array(ReflectionNoteSchema).max(1000),
});

export type BookmarkItem = z.infer<typeof BookmarkItemSchema>;
export type ReflectionNote = z.infer<typeof ReflectionNoteSchema>;
export type AppStorageState = z.infer<typeof AppStorageSchema>;
