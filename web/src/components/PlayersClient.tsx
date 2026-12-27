"use client";

import React, { useMemo, useState } from "react";
import { BidiNum } from "@/components/BidiNum";
import { useLanguage } from "@/components/LanguageProvider";
import { PlayersTable } from "@/components/PlayersTable";
import { SuperSubsAside } from "@/components/SuperSubsAside";
import { getLocalizedText } from "@/lib/format";
import {
  ADVANCED_SORT_KEYS,
  DEFAULT_PLAYERS_QUERY,
  filterAndSortPlayers,
  MIN_MINUTES_OPTIONS,
  selectSuperSubs,
  type AgeBandFilter,
  type CategoryFilter,
  type PlayersTableView,
  type SortKey,
} from "@/lib/players";
import type { LocalizedText, PlayerStat } from "@/lib/types";

export interface PlayerClubOption {
  club_id: string;
  name: LocalizedText;
}

const INITIAL_VISIBLE = 50;
const PAGE_STEP = 50;

export function PlayersClient({
  players,
  clubs,
}: {
  players: PlayerStat[];
  clubs: PlayerClubOption[];
}) {
  const { locale, t } = useLanguage();
  const [category, setCategory] = useState<CategoryFilter>(
    DEFAULT_PLAYERS_QUERY.category,
  );
  const [ageBand, setAgeBand] = useState<AgeBandFilter>(
    DEFAULT_PLAYERS_QUERY.ageBand ?? "all",
  );
  const [clubId, setClubId] = useState<string>(DEFAULT_PLAYERS_QUERY.clubId);
  const [minMinutes, setMinMinutes] = useState<number>(
    DEFAULT_PLAYERS_QUERY.minMinutes,
  );
  const [sort, setSort] = useState<SortKey>(DEFAULT_PLAYERS_QUERY.sort);
  const [tableView, setTableView] = useState<PlayersTableView>("summary");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [visibleLimit, setVisibleLimit] = useState<number>(INITIAL_VISIBLE);

  const filteredPlayers = useMemo(
    () =>
      filterAndSortPlayers(players, {
        category,
        ageBand,
        clubId,
        minMinutes,
        sort,
        search: searchQuery,
      }),
    [players, category, ageBand, clubId, minMinutes, sort, searchQuery],
  );

  const superSubs = useMemo(
    () => selectSuperSubs(players, 5, clubId),
    [players, clubId],
  );

  const sortedClubs = useMemo(
    () =>
      [...clubs].sort((a, b) =>
        getLocalizedText(a.name, locale).localeCompare(
          getLocalizedText(b.name, locale),
          locale,
        ),
      ),
    [clubs, locale],
  );

  const visiblePlayers = filteredPlayers.slice(0, visibleLimit);
  const remaining = Math.max(0, filteredPlayers.length - visiblePlayers.length);

  const resetFilters = () => {
    setCategory(DEFAULT_PLAYERS_QUERY.category);
    setAgeBand(DEFAULT_PLAYERS_QUERY.ageBand ?? "all");
    setClubId(DEFAULT_PLAYERS_QUERY.clubId);
    setMinMinutes(DEFAULT_PLAYERS_QUERY.minMinutes);
    setSort(DEFAULT_PLAYERS_QUERY.sort);
    setTableView("summary");
    setSearchQuery("");
    setVisibleLimit(INITIAL_VISIBLE);
  };

  const handleSortChange = (next: SortKey) => {
    setSort(next);
    if (ADVANCED_SORT_KEYS.has(next)) {
      setTableView("advanced");
    }
    setVisibleLimit(INITIAL_VISIBLE);
  };

  const categoryOptions: Array<{ id: CategoryFilter; label: string }> = [
    { id: "all", label: t.players.filters.all },
    { id: "local", label: t.players.filters.localQat },
    { id: "talented", label: t.players.filters.talentedU21 },
    { id: "foreign", label: t.players.filters.foreign },
  ];

  return (
    <div className="space-y-6">
      <header className="space-y-1.5 border-b border-[var(--border-subtle)] pb-5">
        <p className="text-xs font-semibold text-[var(--accent-maroon)]">
          {t.players.eyebrow} · <BidiNum>{t.brand.seasonBadge}</BidiNum>
        </p>
        <h1
          className="font-editorial font-semibold text-[var(--text-primary)]"
          style={{
            fontSize: "clamp(1.6rem, 1.2rem + 1.4vw, 2.25rem)",
            lineHeight: 1.15,
          }}
        >
          {t.players.title}
        </h1>
        <p className="max-w-[66ch] text-sm text-[var(--text-secondary)]">
          {t.players.subtitle}
        </p>
      </header>

      {/* Single-row editorial filter bar */}
      <div role="search">
        <form
          onSubmit={(e) => e.preventDefault()}
          className="flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-3 xl:flex-row xl:items-end xl:justify-between xl:gap-5"
        >
          <div
            role="radiogroup"
            aria-label={t.players.filters.categoryLabel}
            className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm"
          >
            {categoryOptions.map((opt) => {
              const active = category === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setCategory(opt.id);
                    setVisibleLimit(INITIAL_VISIBLE);
                  }}
                  className={`min-h-10 border-b-2 pb-1 whitespace-nowrap transition-colors ${
                    active
                      ? "border-[var(--accent-maroon)] font-semibold text-[var(--text-primary)]"
                      : "border-transparent font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
            <div className="relative flex items-center gap-2">
              <label htmlFor="player-search" className="sr-only">
                {t.players.filters.searchLabel}
              </label>
              <input
                id="player-search"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setVisibleLimit(INITIAL_VISIBLE);
                }}
                placeholder={t.players.filters.searchPlaceholder}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="search"
                className="min-h-10 w-full min-w-[12rem] rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 pe-7 text-base font-medium text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/75 sm:w-52 sm:text-sm [&::-webkit-search-cancel-button]:hidden"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setVisibleLimit(INITIAL_VISIBLE);
                  }}
                  aria-label={t.players.filters.clearSearch}
                  className="absolute end-1.5 inline-flex h-6 w-6 items-center justify-center rounded-[2px] text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-maroon)]"
                >
                  ×
                </button>
              ) : null}
            </div>

            <label className="flex items-center gap-2">
              <span className="shrink-0 font-medium">{t.players.filters.club}</span>
              <select
                value={clubId}
                onChange={(e) => {
                  setClubId(e.target.value);
                  setVisibleLimit(INITIAL_VISIBLE);
                }}
                className="min-h-10 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-sm font-medium text-[var(--text-primary)]"
              >
                <option value="all">{t.players.filters.allClubs}</option>
                {sortedClubs.map((c) => (
                  <option key={c.club_id} value={c.club_id}>
                    {getLocalizedText(c.name, locale)}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-2">
              <span className="shrink-0 font-medium">
                {t.players.filters.ageBandLabel}
              </span>
              <select
                aria-label={t.players.filters.ageBandLabel}
                value={ageBand}
                onChange={(e) => {
                  setAgeBand(e.target.value as AgeBandFilter);
                  setVisibleLimit(INITIAL_VISIBLE);
                }}
                className="min-h-10 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-sm font-medium text-[var(--text-primary)]"
              >
                <option value="all">{t.players.filters.allAges}</option>
                <option value="u23">{t.players.filters.u23Only}</option>
                <option value="u21">{t.players.filters.u21Only}</option>
              </select>
            </label>

            <label className="flex items-center gap-2">
              <span className="shrink-0 font-medium">
                {t.players.filters.minMinutes}
              </span>
              <select
                value={minMinutes}
                onChange={(e) => {
                  setMinMinutes(Number(e.target.value));
                  setVisibleLimit(INITIAL_VISIBLE);
                }}
                className="min-h-10 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-sm font-medium text-[var(--text-primary)] tabular-nums"
              >
                {MIN_MINUTES_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {`≥ ${m}`}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-2">
              <span className="shrink-0 font-medium">{t.players.filters.sort}</span>
              <select
                value={sort}
                onChange={(e) => handleSortChange(e.target.value as SortKey)}
                className="min-h-10 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-sm font-medium text-[var(--text-primary)]"
              >
                <option value="impact90">{t.players.sort.impact90}</option>
                <option value="rating">{t.players.sort.rating}</option>
                <option value="keyPasses90">{t.players.sort.keyPasses90}</option>
                <option value="tackles90">{t.players.sort.tackles90}</option>
                <option value="goals">{t.players.sort.goals}</option>
                <option value="assists">{t.players.sort.assists}</option>
                <option value="bench">{t.players.sort.bench}</option>
                <option value="npg90">{t.players.sort.npg90}</option>
                <option value="shotConversion">{t.players.sort.shotConversion}</option>
                <option value="dribbles90">{t.players.sort.dribbles90}</option>
                <option value="interceptions90">{t.players.sort.interceptions90}</option>
                <option value="passAccuracy">{t.players.sort.passAccuracy}</option>
              </select>
            </label>
          </div>
        </form>
      </div>

      {/* Asymmetric 12-col layout: 8 (table) / 4 (Top Super-Subs aside) */}
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-0">
        <section className="min-w-0 lg:col-span-8 lg:border-e lg:border-[var(--border-subtle)] lg:pe-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
            <div className="flex flex-wrap items-center gap-3">
              <p role="status" aria-live="polite">
                <BidiNum className="font-semibold text-[var(--text-primary)]">
                  {filteredPlayers.length}
                </BidiNum>{" "}
                {filteredPlayers.length === 1
                  ? t.players.countLabelOne
                  : t.players.countLabel}
              </p>
              {(category !== "all" ||
                ageBand !== "all" ||
                clubId !== "all" ||
                minMinutes !== DEFAULT_PLAYERS_QUERY.minMinutes ||
                sort !== DEFAULT_PLAYERS_QUERY.sort ||
                searchQuery.trim() !== "") && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="font-semibold text-[var(--accent-maroon)] underline-offset-4 hover:underline"
                >
                  {t.players.resetFilters}
                </button>
              )}
            </div>

            {/* Compact Overview / Advanced view switcher */}
            <div
              role="radiogroup"
              aria-label={t.players.views.label}
              className="inline-flex items-center rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-xs"
            >
              {(
                [
                  { id: "summary", label: t.players.views.summary },
                  { id: "advanced", label: t.players.views.advanced },
                ] as const
              ).map((opt) => {
                const active = tableView === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setTableView(opt.id)}
                    className={`min-h-7 rounded-[2px] px-2.5 py-1 whitespace-nowrap transition-colors ${
                      active
                        ? "bg-[var(--accent-maroon)] font-semibold text-white"
                        : "font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <PlayersTable
            players={visiblePlayers}
            view={tableView}
            sort={sort}
            onSortChange={handleSortChange}
            onReset={resetFilters}
          />

          {remaining > 0 ? (
            <div className="mt-4 flex justify-start">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + PAGE_STEP)}
                className="min-h-10 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--accent-maroon)] transition-colors hover:border-[var(--accent-maroon)]"
              >
                {t.players.loadMore} ({t.players.remainingLabel}{" "}
                <BidiNum>{remaining}</BidiNum>)
              </button>
            </div>
          ) : null}
        </section>

        <aside
          aria-labelledby="supersubs-heading"
          className="min-w-0 lg:col-span-4 lg:ps-8"
        >
          <SuperSubsAside players={superSubs} />
        </aside>
      </div>
    </div>
  );
}
