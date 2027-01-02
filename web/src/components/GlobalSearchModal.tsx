"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BidiNum } from "@/components/BidiNum";
import { ClubCrest } from "@/components/ClubCrest";
import { useLanguage } from "@/components/LanguageProvider";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { getLocalizedText, getPlayerDisplayName } from "@/lib/format";
import { normalizePlayerQuery } from "@/lib/players";
import type { PlayerCategory, SearchIndexPayload } from "@/lib/types";

interface FlatResult {
  key: string;
  group: "club" | "cup" | "player" | "match";
  href: string;
  title: string;
  rawName?: string;
  nameAr?: string | null;
  category?: PlayerCategory;
  subtitle: string;
  meta: string;
  goals?: number;
  assists?: number;
  clubId?: string;
  logoUrl?: string | null;
  photoUrl?: string | null;
}

export function GlobalSearchModal() {
  const router = useRouter();
  const { locale, t } = useLanguage();
  const qs = t.nav.quickSearch;

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [indexData, setIndexData] = useState<SearchIndexPayload | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const loadingRef = useRef(false);

  const ensureIndexLoaded = useCallback(() => {
    if (indexData || loadingRef.current || typeof window === "undefined") {
      return;
    }
    loadingRef.current = true;
    setIsLoading(true);
    fetch("/search-index.json")
      .then((res) => (res.ok ? (res.json() as Promise<SearchIndexPayload>) : null))
      .then((data) => {
        if (data) setIndexData(data);
      })
      .catch(() => {
        // Keep graceful empty state offline
      })
      .finally(() => {
        loadingRef.current = false;
        setIsLoading(false);
      });
  }, [indexData]);

  const openModal = useCallback(() => {
    setQuery("");
    setActiveIndex(0);
    setIsOpen(true);
    ensureIndexLoaded();
  }, [ensureIndexLoaded]);

  const closeModal = useCallback(() => {
    setIsOpen(false);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (isOpen) {
          closeModal();
        } else {
          openModal();
        }
      } else if (e.key === "Escape" && isOpen) {
        e.preventDefault();
        closeModal();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, openModal, closeModal]);

  useEffect(() => {
    if (isOpen) {
      const id = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 10);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [isOpen]);

  const results = useMemo<FlatResult[]>(() => {
    if (!indexData) return [];
    const norm = normalizePlayerQuery(query);
    const roundMatch = /^(?:r|j|ج)?\s*(\d{1,2})$/i.exec(query.trim());
    const targetRound = roundMatch ? Number.parseInt(roundMatch[1], 10) : null;

    const cupItems: FlatResult[] = [];
    for (const cup of indexData.cups ?? []) {
      const hay = normalizePlayerQuery(
        `${cup.name.en} ${cup.name.ar} ${cup.name.fr} ${cup.short_name.en} ${cup.short_name.ar} ${cup.id}`,
      );
      if (!norm || hay.includes(norm)) {
        cupItems.push({
          key: `cup-${cup.id}`,
          group: "cup",
          href: `/cups/${cup.id}/`,
          title: getLocalizedText(cup.name, locale),
          subtitle: t.cups.statusLabels[cup.status],
          meta: `${cup.matches_finished}/${cup.matches_total}`,
        });
      }
      if (cupItems.length >= 3) break;
    }

    const clubItems: FlatResult[] = [];
    for (const c of indexData.clubs) {
      const hay = normalizePlayerQuery(
        `${c.name.en} ${c.name.ar} ${c.name.fr} ${c.short_name?.en ?? ""} ${c.short_name?.ar ?? ""}`,
      );
      if (!norm || hay.includes(norm)) {
        clubItems.push({
          key: `club-${c.id}`,
          group: "club",
          href: `/club/${c.id}/`,
          title: getLocalizedText(c.name, locale),
          subtitle: `#${c.rank}`,
          meta: `${c.points} ${qs.ptsShort}`,
          clubId: c.id,
          logoUrl: c.logo_url,
        });
      }
      if (clubItems.length >= (norm ? 5 : 4)) break;
    }

    const playerItems: FlatResult[] = [];
    for (const p of indexData.players) {
      const clubLabel = getLocalizedText(p.club_name, locale);
      const hay = normalizePlayerQuery(
        `${p.name} ${p.name_ar ?? ""} ${p.club_name.en} ${p.club_name.ar} ${p.position_group ?? ""}`,
      );
      if (!norm || hay.includes(norm)) {
        const posLabel = p.position_group
          ? t.player.positions[p.position_group]
          : t.common.na;
        playerItems.push({
          key: `player-${p.id}`,
          group: "player",
          href: `/player/${p.id}/`,
          title: getPlayerDisplayName(p.name, p.name_ar, locale, t.common.na),
          rawName: p.name,
          nameAr: p.name_ar ?? null,
          category: p.category,
          subtitle: `${clubLabel} · ${posLabel}`,
          meta: `${p.goals}${qs.goalsShort} · ${p.assists}${qs.assistsShort}`,
          goals: p.goals,
          assists: p.assists,
          photoUrl: p.photo_url ?? null,
        });
      }
      if (playerItems.length >= (norm ? 7 : 5)) break;
    }

    const matchItems: FlatResult[] = [];
    if (norm) {
      for (const m of indexData.matches) {
        const isCup = Boolean(m.competition_id && m.competition_id !== "qsl");
        const matchesRound = !isCup && targetRound !== null && m.round === targetRound;
        const hay = normalizePlayerQuery(
          `r${m.round} j${m.round} ${m.home_name.en} ${m.home_name.ar} ${m.away_name.en} ${m.away_name.ar} ${m.competition_name?.en ?? ""} ${m.competition_name?.ar ?? ""} ${m.stage_name?.en ?? ""}`,
        );
        if (matchesRound || hay.includes(norm)) {
          const h = getLocalizedText(m.home_name, locale);
          const a = getLocalizedText(m.away_name, locale);
          const scoreStr =
            m.status === "finished" &&
            m.score_home !== null &&
            m.score_home !== undefined &&
            m.score_away !== null &&
            m.score_away !== undefined
              ? `${m.score_home}–${m.score_away}`
              : t.common.scheduled;
          const subtitle = isCup
            ? `${m.competition_name ? getLocalizedText(m.competition_name, locale) : t.nav.cups}${m.stage_name ? ` · ${getLocalizedText(m.stage_name, locale)}` : ""}`
            : `${t.common.round} ${m.round}`;
          matchItems.push({
            key: `match-${m.id}`,
            group: "match",
            href: `/match/${m.id}/`,
            title: `${h} ${t.common.vs} ${a}`,
            subtitle,
            meta: scoreStr,
          });
        }
        if (matchItems.length >= 4) break;
      }
    }

    return [...cupItems, ...clubItems, ...playerItems, ...matchItems];
  }, [indexData, query, locale, qs.ptsShort, qs.goalsShort, qs.assistsShort, t]);

  const clampedActive =
    results.length === 0 ? 0 : Math.min(activeIndex, results.length - 1);

  const navigateTo = useCallback(
    (href: string) => {
      closeModal();
      router.push(href);
    },
    [closeModal, router],
  );

  const onInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev + 1) % results.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
      }
    } else if (e.key === "Enter") {
      const chosen = results[clampedActive];
      if (chosen) {
        e.preventDefault();
        navigateTo(chosen.href);
      }
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        onMouseEnter={ensureIndexLoaded}
        onFocus={ensureIndexLoaded}
        data-testid="global-search-trigger"
        aria-label={qs.button}
        className="inline-flex min-h-7 shrink-0 items-center gap-1.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-maroon)] hover:text-[var(--text-primary)]"
      >
        <span>{qs.button}</span>
        <kbd
          dir="ltr"
          className="hidden rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-1 font-mono text-[0.625rem] text-[var(--text-secondary)] sm:inline-block"
        >
          ⌘K
        </kbd>
      </button>

      {isOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={qs.button}
          data-testid="global-search-dialog"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-[#181414]/25 px-4 pt-16 sm:pt-24"
        >
          <div className="w-full max-w-xl rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg-surface)]">
            <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] px-3.5 py-2.5">
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={onInputKeyDown}
                placeholder={qs.placeholder}
                aria-label={qs.placeholder}
                className="min-h-8 w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
              />
              <button
                type="button"
                onClick={closeModal}
                className="shrink-0 rounded-[2px] border border-[var(--border-subtle)] px-2 py-1 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
              >
                {qs.close}
              </button>
            </div>

            <div className="max-h-[62vh] overflow-y-auto divide-y divide-[var(--border-subtle)]">
              {query.trim().length === 0 ? (
                <p
                  data-testid="global-search-welcome"
                  className="bg-[var(--bg-canvas)] px-3.5 py-2 text-xs text-[var(--text-secondary)]"
                >
                  {isLoading && results.length === 0
                    ? qs.loading
                    : qs.emptyPrompt}
                </p>
              ) : null}
              {results.length === 0 ? (
                query.trim().length > 0 && !isLoading ? (
                  <p className="px-4 py-8 text-center text-xs text-[var(--text-secondary)]">
                    {qs.noResults}
                  </p>
                ) : null
              ) : (
                (["cup", "club", "player", "match"] as const).map((grp) => {
                  const items = results
                    .map((item, idx) => ({ item, idx }))
                    .filter(({ item }) => item.group === grp);
                  if (items.length === 0) return null;
                  const heading =
                    grp === "cup"
                      ? qs.cupsGroup
                      : grp === "club"
                        ? qs.clubsGroup
                        : grp === "player"
                          ? qs.playersGroup
                          : qs.matchesGroup;
                  return (
                    <div key={grp} className="py-1.5">
                      <p className="px-3.5 py-1 text-[0.6875rem] font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
                        {heading}
                      </p>
                      <ul>
                        {items.map(({ item, idx }) => {
                          const active = idx === clampedActive;
                          return (
                            <li key={item.key}>
                              <button
                                type="button"
                                onMouseEnter={() => setActiveIndex(idx)}
                                onClick={() => navigateTo(item.href)}
                                className={`flex w-full items-center justify-between gap-3 border-s-[3px] px-3.5 py-2 text-start text-xs transition-colors ${
                                  active
                                    ? "border-s-[var(--accent-maroon)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                                    : "border-s-transparent bg-transparent text-[var(--text-primary)] hover:bg-[var(--bg-canvas)]"
                                }`}
                              >
                                <div className="flex min-w-0 items-center gap-2.5">
                                  {item.group === "club" && item.clubId ? (
                                    <ClubCrest
                                      club={{
                                        id: item.clubId,
                                        name: {
                                          ar: item.title,
                                          en: item.title,
                                          fr: item.title,
                                        },
                                        short_name: null,
                                        logo_url: item.logoUrl ?? null,
                                      }}
                                      locale={locale}
                                      size={22}
                                      framed={false}
                                      decorative
                                    />
                                  ) : item.group === "player" ? (
                                    <PlayerAvatar
                                      name={item.rawName ?? item.title}
                                      nameAr={item.nameAr}
                                      photoUrl={item.photoUrl}
                                      locale={locale}
                                      category={item.category}
                                      size={24}
                                      decorative
                                    />
                                  ) : null}
                                  <div className="min-w-0">
                                    <p className="truncate font-semibold">
                                      {item.title}
                                    </p>
                                    <p className="truncate text-[0.6875rem] text-[var(--text-secondary)]">
                                      {item.subtitle}
                                    </p>
                                  </div>
                                </div>
                                <span className="shrink-0 font-mono text-[0.6875rem] font-semibold text-[var(--accent-maroon)] tabular-nums">
                                  {item.group === "player" &&
                                  item.goals !== undefined &&
                                  item.assists !== undefined ? (
                                    <>
                                      <BidiNum>{item.goals}</BidiNum>
                                      {qs.goalsShort} ·{" "}
                                      <BidiNum>{item.assists}</BidiNum>
                                      {qs.assistsShort}
                                    </>
                                  ) : (
                                    <BidiNum>{item.meta}</BidiNum>
                                  )}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })
              )}
            </div>

            <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-1.5 text-[0.6875rem] text-[var(--text-secondary)]">
              {qs.hint}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
