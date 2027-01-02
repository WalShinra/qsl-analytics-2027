"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BidiNum } from "@/components/BidiNum";
import { GlobalSearchModal } from "@/components/GlobalSearchModal";
import { useLanguage } from "@/components/LanguageProvider";
import type { Locale, LocalizedText } from "@/lib/types";

export interface NavClubItem {
  club_id: string;
  name: LocalizedText;
}

const LOCALE_OPTIONS: Array<{
  code: Locale;
  shortLabel: string;
  label: string;
}> = [
  { code: "ar", shortLabel: "AR", label: "العربية" },
  { code: "en", shortLabel: "EN", label: "English" },
  { code: "fr", shortLabel: "FR", label: "Français" },
];

export function SiteHeader({
  // Kept optional for backwards compatibility with layout.tsx and tests.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  clubs = [],
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  firstMatchId = null,
}: {
  clubs?: NavClubItem[];
  firstMatchId?: string | null;
}) {
  const pathname = usePathname() || "/";
  const { locale, setLocale, t } = useLanguage();

  const normalizedPath =
    pathname.endsWith("/") && pathname.length > 1
      ? pathname.slice(0, -1)
      : pathname;

  const navLinks = [
    {
      href: "/",
      label: t.nav.standings,
      active: normalizedPath === "/",
    },
    {
      href: "/clubs/",
      label: t.nav.teams,
      active:
        normalizedPath === "/clubs" ||
        normalizedPath.startsWith("/clubs/") ||
        normalizedPath.startsWith("/club/"),
    },
    {
      href: "/matches/",
      label: t.nav.matches,
      active:
        normalizedPath === "/matches" ||
        normalizedPath.startsWith("/matches/") ||
        normalizedPath.startsWith("/match/"),
    },
    {
      href: "/cups/",
      label: t.nav.cups,
      active:
        normalizedPath === "/cups" || normalizedPath.startsWith("/cups/"),
    },
    {
      href: "/players/",
      label: t.nav.players,
      active:
        normalizedPath === "/players" ||
        normalizedPath.startsWith("/players/") ||
        normalizedPath.startsWith("/player/"),
    },
    {
      href: "/compare/",
      label: t.nav.compare,
      active:
        normalizedPath === "/compare" || normalizedPath.startsWith("/compare/"),
    },
    {
      href: "/methodology/",
      label: t.nav.methodology,
      active: normalizedPath === "/methodology",
    },
  ];

  return (
    <header className="site-header-bar sticky top-0 z-40 bg-[var(--bg-canvas)]">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-1.5 px-4 pt-3 sm:px-6 md:flex-nowrap md:py-3.5 lg:px-8">
        {/* Editorial Brand Masthead */}
        <Link
          href="/"
          className="order-1 flex min-w-0 items-baseline gap-2.5 rounded-[2px]"
        >
          <span className="font-editorial truncate text-base font-semibold tracking-tight text-[var(--text-primary)] sm:text-lg">
            {t.brand.title}
          </span>
          <span className="hidden text-xs text-[var(--text-secondary)] lg:inline-block">
            <BidiNum>{t.brand.seasonBadge}</BidiNum>
          </span>
        </Link>

        {/* Quick search trigger + Plain text language selector: AR · EN · FR */}
        <div className="order-2 flex shrink-0 items-center gap-2.5 md:order-3">
          <GlobalSearchModal />
          <div
            role="group"
            aria-label={t.nav.languageLabel}
            dir="ltr"
            className="inline-flex shrink-0 items-center gap-1.5 text-xs [unicode-bidi:isolate]"
          >
          {LOCALE_OPTIONS.map((opt, idx) => {
            const selected = locale === opt.code;
            return (
              <React.Fragment key={opt.code}>
                {idx > 0 ? (
                  <span
                    aria-hidden="true"
                    className="select-none text-[var(--border-strong)]"
                  >
                    ·
                  </span>
                ) : null}
                <button
                  type="button"
                  onClick={() => setLocale(opt.code)}
                  aria-pressed={selected}
                  aria-label={opt.label}
                  lang={opt.code}
                  className={`min-h-8 rounded-[2px] px-1 font-mono text-xs tracking-wide transition-colors ${
                    selected
                      ? "font-semibold text-[var(--accent-maroon)] underline decoration-[var(--accent-maroon)] decoration-2 underline-offset-4"
                      : "font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {opt.shortLabel}
                </button>
              </React.Fragment>
            );
          })}
          </div>
        </div>

        {/* Strictly 5 single-line links */}
        <nav
          aria-label={t.nav.ariaLabel}
          className="order-3 -mx-4 flex w-[calc(100%+2rem)] items-center gap-3 overflow-x-auto px-4 pb-2 whitespace-nowrap sm:-mx-6 sm:w-[calc(100%+3rem)] sm:gap-5 sm:px-6 md:order-2 md:m-0 md:ms-auto md:w-auto md:gap-6 md:overflow-visible md:p-0"
        >
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className="relative py-1 text-[0.8125rem] font-medium whitespace-nowrap text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] aria-[current=page]:font-semibold aria-[current=page]:text-[var(--accent-maroon)] aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-0 aria-[current=page]:after:-bottom-[2px] aria-[current=page]:after:h-[2px] aria-[current=page]:after:bg-[var(--accent-maroon)] sm:text-sm"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>

      {/* Subtle 2px Al Adaam rule + discrete 4px Qatar serrated-tooth SVG strip */}
      <div
        aria-hidden="true"
        className="w-full border-b-2 border-[var(--accent-maroon)]"
      >
        <div
          className="h-1 w-full bg-[var(--bg-canvas)]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='4' viewBox='0 0 12 4'%3E%3Cpolygon points='0,4 6,0 12,4' fill='%238A1538'/%3E%3C/svg%3E")`,
            backgroundRepeat: "repeat-x",
            backgroundSize: "12px 4px",
            backgroundPosition: "bottom left",
          }}
        />
      </div>
    </header>
  );
}
