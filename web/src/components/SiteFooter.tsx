"use client";

import Link from "next/link";
import { useLanguage } from "@/components/LanguageProvider";

export function SiteFooter() {
  const { t } = useLanguage();

  return (
    <footer className="mt-14 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-[var(--text-secondary)] sm:px-6 lg:px-8">
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-medium text-[var(--text-primary)]">{t.footer.line}</p>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span>{t.footer.credit}</span>
            <span aria-hidden="true" className="no-print text-[var(--border-strong)]">
              ·
            </span>
            <Link
              href="/methodology/"
              className="no-print font-semibold text-[var(--accent-maroon)] underline-offset-4 hover:underline"
            >
              {t.footer.methodologyCta}
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-[var(--border-subtle)]/70 pt-2 text-[0.71875rem]">
          <span className="font-semibold text-[var(--text-primary)]">
            {t.footer.authorName}
          </span>
          <span aria-hidden="true" className="text-[var(--border-strong)]">
            ·
          </span>
          <a
            href="mailto:benzinebwal@gmail.com"
            dir="ltr"
            className="font-mono text-[var(--text-secondary)] underline-offset-4 hover:text-[var(--accent-maroon)] hover:underline"
          >
            benzinebwal@gmail.com
          </a>
          <span aria-hidden="true" className="text-[var(--border-strong)]">
            ·
          </span>
          <a
            href="https://qsl-analytics-2027.pages.dev/"
            target="_blank"
            rel="noopener noreferrer"
            dir="ltr"
            className="font-mono text-[var(--text-secondary)] underline-offset-4 hover:text-[var(--accent-maroon)] hover:underline"
          >
            qsl-analytics-2027.pages.dev
          </a>
        </div>
      </div>
    </footer>
  );
}
