import { normalizeArabic } from './surahs.mjs';

export const PROPHETS_META = [
  {
    slug: 'adam',
    chronologicalOrder: 1,
    nameAr: 'آدم',
    isUluAlAzm: false,
    aliases: ['آدم', 'ادم'],
  },
  {
    slug: 'idris',
    chronologicalOrder: 2,
    nameAr: 'إدريس',
    isUluAlAzm: false,
    aliases: ['إدريس', 'ادريس'],
  },
  {
    slug: 'nuh',
    chronologicalOrder: 3,
    nameAr: 'نوح',
    isUluAlAzm: true,
    aliases: ['نوح', 'نوحا'],
  },
  {
    slug: 'hud',
    chronologicalOrder: 4,
    nameAr: 'هود',
    isUluAlAzm: false,
    aliases: ['هود'],
  },
  {
    slug: 'salih',
    chronologicalOrder: 5,
    nameAr: 'صالح',
    isUluAlAzm: false,
    aliases: ['صالح'],
  },
  {
    slug: 'ibrahim',
    chronologicalOrder: 6,
    nameAr: 'إبراهيم',
    isUluAlAzm: true,
    aliases: ['إبراهيم', 'ابراهيم'],
  },
  {
    slug: 'lut',
    chronologicalOrder: 7,
    nameAr: 'لوط',
    isUluAlAzm: false,
    aliases: ['لوط'],
  },
  {
    slug: 'ismail',
    chronologicalOrder: 8,
    nameAr: 'إسماعيل',
    isUluAlAzm: false,
    aliases: ['إسماعيل', 'اسماعيل'],
  },
  {
    slug: 'ishaq',
    chronologicalOrder: 9,
    nameAr: 'إسحاق',
    isUluAlAzm: false,
    aliases: ['إسحاق', 'اسحاق'],
  },
  {
    slug: 'yaqub',
    chronologicalOrder: 10,
    nameAr: 'يعقوب',
    isUluAlAzm: false,
    aliases: ['يعقوب'],
  },
  {
    slug: 'yusuf',
    chronologicalOrder: 11,
    nameAr: 'يوسف',
    isUluAlAzm: false,
    aliases: ['يوسف'],
  },
  {
    slug: 'ayyub',
    chronologicalOrder: 12,
    nameAr: 'أيوب',
    isUluAlAzm: false,
    aliases: ['أيوب', 'ايوب'],
  },
  {
    slug: 'shuayb',
    chronologicalOrder: 13,
    nameAr: 'شعيب',
    isUluAlAzm: false,
    aliases: ['شعيب'],
  },
  {
    slug: 'musa',
    chronologicalOrder: 14,
    nameAr: 'موسى',
    isUluAlAzm: true,
    aliases: ['موسى', 'موسي'],
  },
  {
    slug: 'harun',
    chronologicalOrder: 15,
    nameAr: 'هارون',
    isUluAlAzm: false,
    aliases: ['هارون'],
  },
  {
    slug: 'dhul-kifl',
    chronologicalOrder: 16,
    nameAr: 'ذو الكفل',
    isUluAlAzm: false,
    aliases: ['ذو الكفل', 'ذي الكفل', 'ذا الكفل'],
  },
  {
    slug: 'dawud',
    chronologicalOrder: 17,
    nameAr: 'داود',
    isUluAlAzm: false,
    aliases: ['داود', 'داوود'],
  },
  {
    slug: 'sulayman',
    chronologicalOrder: 18,
    nameAr: 'سليمان',
    isUluAlAzm: false,
    aliases: ['سليمان'],
  },
  {
    slug: 'ilyas',
    chronologicalOrder: 19,
    nameAr: 'إلياس',
    isUluAlAzm: false,
    aliases: ['إلياس', 'الياس', 'إلياسين'],
  },
  {
    slug: 'al-yasa',
    chronologicalOrder: 20,
    nameAr: 'اليسع',
    isUluAlAzm: false,
    aliases: ['اليسع'],
  },
  {
    slug: 'yunus',
    chronologicalOrder: 21,
    nameAr: 'يونس',
    isUluAlAzm: false,
    aliases: ['يونس'],
  },
  {
    slug: 'zakariya',
    chronologicalOrder: 22,
    nameAr: 'زكريا',
    isUluAlAzm: false,
    aliases: ['زكريا'],
  },
  {
    slug: 'yahya',
    chronologicalOrder: 23,
    nameAr: 'يحيى',
    isUluAlAzm: false,
    aliases: ['يحيى', 'يحيي'],
  },
  {
    slug: 'isa',
    chronologicalOrder: 24,
    nameAr: 'عيسى',
    isUluAlAzm: true,
    aliases: ['عيسى', 'عيسي'],
  },
  {
    slug: 'muhammad',
    chronologicalOrder: 25,
    nameAr: 'محمد',
    isUluAlAzm: true,
    aliases: ['محمد', 'أحمد', 'احمد'],
  },
];

export const PROPHET_BY_SLUG = new Map(PROPHETS_META.map((p) => [p.slug, p]));

const NORMALIZED_ALIAS_LIST = PROPHETS_META.flatMap((p) =>
  p.aliases.map((alias) => ({
    slug: p.slug,
    normAlias: normalizeArabic(alias),
  }))
).sort((a, b) => b.normAlias.length - a.normAlias.length);

export function resolveProphetSlug(text) {
  const norm = normalizeArabic(text);
  for (const { slug, normAlias } of NORMALIZED_ALIAS_LIST) {
    const regex = new RegExp(`(^|\\s)${normAlias}(\\s|$)`);
    if (regex.test(norm)) {
      return slug;
    }
  }
  throw new Error(`Unable to resolve prophet slug from: "${text}"`);
}

export function extractProphetSlugsFromText(text) {
  const cleaned = normalizeArabic(text)
    .replace(/سوره\s+(?:ال\s+عمران|\S+)/g, ' ')
    .replace(/ابن\s+اسحاق/g, ' ');
  const norm = ` ${cleaned} `;
  const found = [];
  for (const p of PROPHETS_META) {
    for (const alias of p.aliases) {
      const normAlias = normalizeArabic(alias);
      const regex = new RegExp(
        `(^|[\\s:،؛.()«»\\-ـ])(?:و|ب|ل)?${normAlias}(?=$|[\\s:،؛.()«»\\-])`
      );
      if (regex.test(norm)) {
        if (!found.includes(p.slug)) {
          found.push(p.slug);
        }
        break;
      }
    }
  }
  return found;
}
