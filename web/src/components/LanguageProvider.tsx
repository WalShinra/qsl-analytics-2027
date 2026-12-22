"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { DICTIONARIES, type Dictionary } from "@/lib/i18n";
import { getDirection, isLocale } from "@/lib/format";
import type { Locale } from "@/lib/types";

export const LOCALE_STORAGE_KEY = "qsl-analytics-locale";

interface LanguageContextValue {
  locale: Locale;
  dir: "rtl" | "ltr";
  setLocale: (next: Locale) => void;
  t: Dictionary;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function applyDocumentLocale(locale: Locale): void {
  if (typeof document === "undefined") return;
  document.documentElement.lang = locale;
  document.documentElement.dir = getDirection(locale);
}

export function LanguageProvider({
  children,
  initialLocale = "en",
}: {
  children: React.ReactNode;
  initialLocale?: Locale;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const fromUrl = params.get("lang");
      if (isLocale(fromUrl)) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setLocaleState(fromUrl);
        window.localStorage.setItem(LOCALE_STORAGE_KEY, fromUrl);
        applyDocumentLocale(fromUrl);
        return;
      }
      const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
      if (isLocale(stored)) {
        setLocaleState(stored);
        applyDocumentLocale(stored);
        return;
      }
    } catch {
      // Ignore storage access errors in restricted browsers.
    }
    applyDocumentLocale(initialLocale);
  }, [initialLocale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    applyDocumentLocale(next);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // Ignore storage access errors.
    }
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      locale,
      dir: getDirection(locale),
      setLocale,
      t: DICTIONARIES[locale],
    }),
    [locale, setLocale],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return ctx;
}
