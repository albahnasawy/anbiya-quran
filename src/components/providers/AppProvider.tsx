"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { AppStorageState, BookmarkItem, ReflectionNote } from "@/lib/sanitize";
import { DEFAULT_APP_STATE, loadAppState, saveAppState } from "@/lib/storage";
import type { QuranPassage, QuranVerse, ThemeMode } from "@/types/corpus";

export interface AudioSession {
  passageId: string;
  surahName: string;
  ayahRangeLabel: string;
  verses: QuranVerse[];
  currentIndex: number;
  isPlaying: boolean;
  playbackRate: number;
}

export interface TafsirTarget {
  passage: QuranPassage;
  activeVerseIndex: number;
}

interface AppContextValue {
  state: AppStorageState;
  hydrated: boolean;
  isOnline: boolean;
  isSearchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  isReadingMode: boolean;
  setReadingMode: (active: boolean) => void;
  setTheme: (theme: ThemeMode) => void;
  setQuranFontScale: (scale: number) => void;
  setReciterId: (reciterId: number) => void;
  toggleShowTranslation: () => void;
  toggleStageCompleted: (prophetSlug: string, stageId: string) => void;
  setLastRead: (payload: AppStorageState["lastRead"]) => void;
  toggleBookmark: (item: Omit<BookmarkItem, "createdAt">) => void;
  isBookmarked: (id: string) => boolean;
  upsertNote: (note: Omit<ReflectionNote, "updatedAt">) => void;
  deleteNote: (id: string) => void;
  replaceState: (nextState: AppStorageState) => void;
  audioSession: AudioSession | null;
  playPassage: (passage: QuranPassage, startIndex?: number) => void;
  toggleAudioPlay: () => void;
  setAudioPlaying: (playing: boolean) => void;
  nextAudioVerse: () => void;
  prevAudioVerse: () => void;
  setAudioPlaybackRate: (rate: number) => void;
  stopAudio: () => void;
  tafsirTarget: TafsirTarget | null;
  openTafsir: (passage: QuranPassage, verseIndex?: number) => void;
  setTafsirVerseIndex: (index: number) => void;
  closeTafsir: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppStorageState>(DEFAULT_APP_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [isSearchOpen, setSearchOpen] = useState(false);
  const [isReadingMode, setReadingMode] = useState(false);
  const [audioSession, setAudioSession] = useState<AudioSession | null>(null);
  const [tafsirTarget, setTafsirTarget] = useState<TafsirTarget | null>(null);

  useEffect(() => {
    const loaded = loadAppState();
    setState(loaded);
    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    setHydrated(true);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", state.theme);
    document.documentElement.style.setProperty("--quran-font-scale", String(state.quranFontScale));
    if (hydrated) {
      saveAppState(state);
    }
  }, [state, hydrated]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setTafsirTarget(null);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const setTheme = useCallback((theme: ThemeMode) => {
    setState((prev) => ({ ...prev, theme }));
  }, []);

  const setQuranFontScale = useCallback((quranFontScale: number) => {
    const clamped = Math.min(1.6, Math.max(0.8, Number(quranFontScale.toFixed(2))));
    setState((prev) => ({ ...prev, quranFontScale: clamped }));
  }, []);

  const setReciterId = useCallback((reciterId: number) => {
    setState((prev) => ({ ...prev, reciterId }));
  }, []);

  const toggleShowTranslation = useCallback(() => {
    setState((prev) => ({ ...prev, showTranslation: !prev.showTranslation }));
  }, []);

  const toggleStageCompleted = useCallback((prophetSlug: string, stageId: string) => {
    setState((prev) => {
      const current = prev.completedStages[prophetSlug] || [];
      const exists = current.includes(stageId);
      const nextList = exists ? current.filter((id) => id !== stageId) : [...current, stageId];
      return {
        ...prev,
        completedStages: {
          ...prev.completedStages,
          [prophetSlug]: nextList,
        },
      };
    });
  }, []);

  const setLastRead = useCallback((lastRead: AppStorageState["lastRead"]) => {
    setState((prev) => ({ ...prev, lastRead }));
  }, []);

  const toggleBookmark = useCallback((item: Omit<BookmarkItem, "createdAt">) => {
    setState((prev) => {
      const exists = prev.bookmarks.some((b) => b.id === item.id);
      const nextBookmarks = exists
        ? prev.bookmarks.filter((b) => b.id !== item.id)
        : [{ ...item, createdAt: new Date().toISOString() }, ...prev.bookmarks];
      return { ...prev, bookmarks: nextBookmarks };
    });
  }, []);

  const isBookmarked = useCallback(
    (id: string) => state.bookmarks.some((b) => b.id === id),
    [state.bookmarks]
  );

  const upsertNote = useCallback((note: Omit<ReflectionNote, "updatedAt">) => {
    setState((prev) => {
      const filtered = prev.notes.filter((n) => n.id !== note.id);
      return {
        ...prev,
        notes: [{ ...note, updatedAt: new Date().toISOString() }, ...filtered],
      };
    });
  }, []);

  const deleteNote = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
    }));
  }, []);

  const replaceState = useCallback((nextState: AppStorageState) => {
    setState(nextState);
  }, []);

  const playPassage = useCallback((passage: QuranPassage, startIndex = 0) => {
    if (!passage.verses.length) return;
    const bounded = Math.min(Math.max(0, startIndex), passage.verses.length - 1);
    setAudioSession((prev) => ({
      passageId: passage.id,
      surahName: passage.surahName,
      ayahRangeLabel: passage.ayahRangeLabel,
      verses: passage.verses,
      currentIndex: bounded,
      isPlaying: true,
      playbackRate: prev?.playbackRate ?? 1,
    }));
  }, []);

  const toggleAudioPlay = useCallback(() => {
    setAudioSession((prev) => (prev ? { ...prev, isPlaying: !prev.isPlaying } : null));
  }, []);

  const setAudioPlaying = useCallback((isPlaying: boolean) => {
    setAudioSession((prev) => (prev ? { ...prev, isPlaying } : null));
  }, []);

  const nextAudioVerse = useCallback(() => {
    setAudioSession((prev) => {
      if (!prev) return null;
      if (prev.currentIndex >= prev.verses.length - 1) {
        return { ...prev, isPlaying: false };
      }
      return { ...prev, currentIndex: prev.currentIndex + 1, isPlaying: true };
    });
  }, []);

  const prevAudioVerse = useCallback(() => {
    setAudioSession((prev) => {
      if (!prev) return null;
      const nextIndex = Math.max(0, prev.currentIndex - 1);
      return { ...prev, currentIndex: nextIndex, isPlaying: true };
    });
  }, []);

  const setAudioPlaybackRate = useCallback((playbackRate: number) => {
    setAudioSession((prev) => (prev ? { ...prev, playbackRate } : null));
  }, []);

  const stopAudio = useCallback(() => {
    setAudioSession(null);
  }, []);

  const openTafsir = useCallback((passage: QuranPassage, verseIndex = 0) => {
    if (!passage.verses.length) return;
    const bounded = Math.min(Math.max(0, verseIndex), passage.verses.length - 1);
    setTafsirTarget({ passage, activeVerseIndex: bounded });
  }, []);

  const setTafsirVerseIndex = useCallback((index: number) => {
    setTafsirTarget((prev) => {
      if (!prev) return null;
      const bounded = Math.min(Math.max(0, index), prev.passage.verses.length - 1);
      return { ...prev, activeVerseIndex: bounded };
    });
  }, []);

  const closeTafsir = useCallback(() => {
    setTafsirTarget(null);
  }, []);

  return (
    <AppContext.Provider
      value={{
        state,
        hydrated,
        isOnline,
        isSearchOpen,
        setSearchOpen,
        isReadingMode,
        setReadingMode,
        setTheme,
        setQuranFontScale,
        setReciterId,
        toggleShowTranslation,
        toggleStageCompleted,
        setLastRead,
        toggleBookmark,
        isBookmarked,
        upsertNote,
        deleteNote,
        replaceState,
        audioSession,
        playPassage,
        toggleAudioPlay,
        setAudioPlaying,
        nextAudioVerse,
        prevAudioVerse,
        setAudioPlaybackRate,
        stopAudio,
        tafsirTarget,
        openTafsir,
        setTafsirVerseIndex,
        closeTafsir,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
