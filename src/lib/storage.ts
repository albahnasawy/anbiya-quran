import { AppStorageSchema, type AppStorageState } from "./sanitize";

export const STORAGE_KEY = "anbiya_quran_state_v1";

export const DEFAULT_APP_STATE: AppStorageState = {
  version: 1,
  theme: "paper",
  quranFontScale: 1,
  showTranslation: true,
  reciterId: 7, // Mishary Rashid Alafasy on Quran.com API v4
  lastRead: null,
  completedStages: {},
  bookmarks: [],
  notes: [],
};

export function loadAppState(): AppStorageState {
  if (typeof window === "undefined") return DEFAULT_APP_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APP_STATE;
    const parsed = AppStorageSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : DEFAULT_APP_STATE;
  } catch {
    return DEFAULT_APP_STATE;
  }
}

export function saveAppState(state: AppStorageState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function exportBackupJson(state: AppStorageState): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      app: "الأنبياء في القرآن",
      state,
    },
    null,
    2
  );
}

export function importBackupJson(rawText: string): { ok: true; state: AppStorageState } | { ok: false; error: string } {
  try {
    const raw = JSON.parse(rawText);
    const candidate = raw && typeof raw === "object" && "state" in raw ? raw.state : raw;
    const parsed = AppStorageSchema.safeParse(candidate);
    if (!parsed.success) {
      return { ok: false, error: "Invalid backup schema" };
    }
    return { ok: true, state: parsed.data };
  } catch {
    return { ok: false, error: "Malformed JSON file" };
  }
}
