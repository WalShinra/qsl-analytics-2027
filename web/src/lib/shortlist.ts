"use client";

import { useCallback, useSyncExternalStore } from "react";

export const SHORTLIST_STORAGE_KEY = "qsl_scouting_shortlist_v1";
const EMPTY_SHORTLIST: readonly string[] = [];

let cachedRaw: string | null = null;
let cachedParsed: readonly string[] = EMPTY_SHORTLIST;
let urlSeeded = false;
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const fn of listeners) {
    fn();
  }
}

function sanitizeIds(ids: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of ids) {
    const clean = raw.trim();
    if (!clean || seen.has(clean)) continue;
    if (!/^[a-zA-Z0-9_-]{1,32}$/.test(clean)) continue;
    seen.add(clean);
    out.push(clean);
    if (out.length >= 25) break;
  }
  return out;
}

function seedFromUrlOnce() {
  if (urlSeeded || typeof window === "undefined") return;
  urlSeeded = true;
  try {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get("shortlist");
    if (!fromUrl) return;
    const urlIds = sanitizeIds(fromUrl.split(","));
    if (urlIds.length === 0) return;
    const existingRaw = window.localStorage.getItem(SHORTLIST_STORAGE_KEY);
    const existing: string[] = existingRaw ? (JSON.parse(existingRaw) as string[]) : [];
    const merged = sanitizeIds([...urlIds, ...existing]);
    const serialized = JSON.stringify(merged);
    window.localStorage.setItem(SHORTLIST_STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedParsed = merged;
  } catch {
    // Ignore storage/URL parse errors
  }
}

function readSnapshot(): readonly string[] {
  if (typeof window === "undefined") return EMPTY_SHORTLIST;
  seedFromUrlOnce();
  try {
    const raw = window.localStorage.getItem(SHORTLIST_STORAGE_KEY);
    if (!raw) {
      cachedRaw = null;
      cachedParsed = EMPTY_SHORTLIST;
      return EMPTY_SHORTLIST;
    }
    if (raw === cachedRaw) {
      return cachedParsed;
    }
    const parsed = JSON.parse(raw);
    const clean = Array.isArray(parsed)
      ? sanitizeIds(parsed.filter((x): x is string => typeof x === "string"))
      : [];
    cachedRaw = raw;
    cachedParsed = clean;
    return cachedParsed;
  } catch {
    return EMPTY_SHORTLIST;
  }
}

function getServerSnapshot(): readonly string[] {
  return EMPTY_SHORTLIST;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === SHORTLIST_STORAGE_KEY) listener();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

function writeShortlist(nextIds: readonly string[]) {
  if (typeof window === "undefined") return;
  const clean = sanitizeIds(nextIds);
  try {
    if (clean.length === 0) {
      window.localStorage.removeItem(SHORTLIST_STORAGE_KEY);
      cachedRaw = null;
      cachedParsed = EMPTY_SHORTLIST;
    } else {
      const serialized = JSON.stringify(clean);
      window.localStorage.setItem(SHORTLIST_STORAGE_KEY, serialized);
      cachedRaw = serialized;
      cachedParsed = clean;
    }
  } catch {
    // Ignore quota errors
  }
  notifyListeners();
}

export function resetShortlistStoreForTests() {
  cachedRaw = null;
  cachedParsed = EMPTY_SHORTLIST;
  urlSeeded = false;
  notifyListeners();
}

export function useScoutingShortlist() {
  const shortlistIds = useSyncExternalStore(
    subscribe,
    readSnapshot,
    getServerSnapshot,
  );

  const isShortlisted = useCallback(
    (playerId: string) => shortlistIds.includes(playerId),
    [shortlistIds],
  );

  const toggleShortlist = useCallback((playerId: string) => {
    const current = readSnapshot();
    if (current.includes(playerId)) {
      writeShortlist(current.filter((id) => id !== playerId));
    } else {
      writeShortlist([...current, playerId]);
    }
  }, []);

  const removeFromShortlist = useCallback((playerId: string) => {
    const current = readSnapshot();
    writeShortlist(current.filter((id) => id !== playerId));
  }, []);

  const clearShortlist = useCallback(() => {
    writeShortlist([]);
  }, []);

  return {
    shortlistIds,
    isShortlisted,
    toggleShortlist,
    removeFromShortlist,
    clearShortlist,
  };
}
