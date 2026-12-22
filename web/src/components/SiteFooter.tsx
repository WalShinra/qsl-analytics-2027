"use client";

import { useLanguage } from "@/components/LanguageProvider";

export function SiteFooter() {
  const { t } = useLanguage();

  return (
    <footer className="mt-14 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <p className="text-xs text-[var(--text-secondary)]">{t.footer.line}</p>
      </div>
    </footer>
  );
}
