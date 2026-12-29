"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { BidiNum } from "@/components/BidiNum";
import { useLanguage } from "@/components/LanguageProvider";
import { PlayersTable } from "@/components/PlayersTable";
import { ScoutingShortlistPanel } from "@/components/ScoutingShortlistPanel";
import { SuperSubsAside } from "@/components/SuperSubsAside";
import { TeamOfSeasonSection } from "@/components/TeamOfSeasonSection";
import { getLocalizedText } from "@/lib/format";
import { useScoutingShortlist } from "@/lib/shortlist";
import {
  ADVANCED_SORT_KEYS,
  buildPlayersCsv,
  DEFAULT_PLAYERS_QUERY,
  filterAndSortPlayers,
  MIN_MINUTES_OPTIONS,
  selectSuperSubs,
  type AgeBandFilter,
  type CategoryFilter,
  type PlayersTableView,
  type PositionFilter,
  type SortKey,
} from "@/lib/players";
import type { ClubRef, LocalizedText, PlayerStat } from "@/lib/types";

export interface PlayerClubOption {
  club_id: string;
  name: LocalizedText;
  short_name?: LocalizedText | null;
  logo_url?: string | null;
}

const INITIAL_VISIBLE = 50;
const PAGE_STEP = 50;

const VALID_CATEGORIES = new Set<CategoryFilter>([
  "all",
  "local",
  "talented",
  "foreign",
]);
const VALID_POSITIONS = new Set<PositionFilter>([
  "all",
  "FWD",
  "MID",
  "DEF",
  "GK",
]);
const VALID_AGE_BANDS = new Set<AgeBandFilter>(["all", "u23", "u21"]);
const VALID_SORTS = new Set<SortKey>([
  "impact90",
  "goals",
  "assists",
  "bench",
  "rating",
  "keyPasses90",
  "tackles90",
  "npg90",
  "shotConversion",
  "dribbles90",
  "interceptions90",
  "passAccuracy",
]);

function parseUrlFilters(clubs: readonly PlayerClubOption[]) {
  const defaults = {
    category: DEFAULT_PLAYERS_QUERY.category,
    position: (DEFAULT_PLAYERS_QUERY.position ?? "all") as PositionFilter,
    ageBand: (DEFAULT_PLAYERS_QUERY.ageBand ?? "all") as AgeBandFilter,
    clubId: DEFAULT_PLAYERS_QUERY.clubId,
    minMinutes: DEFAULT_PLAYERS_QUERY.minMinutes,
    sort: DEFAULT_PLAYERS_QUERY.sort,
    tableView: "summary" as PlayersTableView,
    searchQuery: "",
  };
  if (typeof window === "undefined") return defaults;
  const params = new URLSearchParams(window.location.search);
  const cat = params.get("cat") as CategoryFilter | null;
  if (cat && VALID_CATEGORIES.has(cat)) defaults.category = cat;
  const pos = params.get("pos") as PositionFilter | null;
  if (pos && VALID_POSITIONS.has(pos)) defaults.position = pos;
  const age = params.get("age") as AgeBandFilter | null;
  if (age && VALID_AGE_BANDS.has(age)) defaults.ageBand = age;
  const club = params.get("club");
  if (club && (club === "all" || clubs.some((c) => c.club_id === club))) {
    defaults.clubId = club;
  }
  const minRaw = params.get("min");
  if (minRaw !== null && minRaw !== "") {
    const parsedMin = Number(minRaw);
    if ((MIN_MINUTES_OPTIONS as readonly number[]).includes(parsedMin)) {
      defaults.minMinutes = parsedMin;
    }
  }
  const srt = params.get("sort") as SortKey | null;
  if (srt && VALID_SORTS.has(srt)) {
    defaults.sort = srt;
    if (ADVANCED_SORT_KEYS.has(srt)) defaults.tableView = "advanced";
  }
  const vw = params.get("view");
  if (vw === "summary" || vw === "advanced") defaults.tableView = vw;
  const q = params.get("q");
  if (q) defaults.searchQuery = q;
  return defaults;
}

export function PlayersClient({
  players,
  clubs,
  roundsCompleted,
}: {
  players: PlayerStat[];
  clubs: PlayerClubOption[];
  roundsCompleted?: number | null;
}) {
  const { locale, t } = useLanguage();
  const clubRefs = useMemo<ClubRef[]>(
    () =>
      clubs.map((c) => ({
        id: c.club_id,
        name: c.name,
        short_name: c.short_name ?? null,
        logo_url: c.logo_url ?? `/logos/${c.club_id}.png`,
      })),
    [clubs],
  );
  const [initialUrl] = useState(() => parseUrlFilters(clubs));
  const [category, setCategory] = useState<CategoryFilter>(initialUrl.category);
  const [position, setPosition] = useState<PositionFilter>(initialUrl.position);
  const [ageBand, setAgeBand] = useState<AgeBandFilter>(initialUrl.ageBand);
  const [clubId, setClubId] = useState<string>(initialUrl.clubId);
  const [minMinutes, setMinMinutes] = useState<number>(initialUrl.minMinutes);
  const [sort, setSort] = useState<SortKey>(initialUrl.sort);
  const [tableView, setTableView] = useState<PlayersTableView>(
    initialUrl.tableView,
  );
  const [searchQuery, setSearchQuery] = useState<string>(
    initialUrl.searchQuery,
  );
  const [visibleLimit, setVisibleLimit] = useState<number>(INITIAL_VISIBLE);
  const isFirstRenderRef = useRef(true);
  const {
    shortlistIds,
    toggleShortlist,
    removeFromShortlist,
    clearShortlist,
  } = useScoutingShortlist();

  const shortlistSet = useMemo(() => new Set(shortlistIds), [shortlistIds]);
  const shortlistedPlayers = useMemo(() => {
    if (shortlistIds.length === 0) return [];
    const byId = new Map(players.map((p) => [p.player_id, p]));
    return shortlistIds
      .map((id) => byId.get(id))
      .filter((p): p is PlayerStat => Boolean(p));
  }, [players, shortlistIds]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onPopState = () => {
      const next = parseUrlFilters(clubs);
      setCategory(next.category);
      setPosition(next.position);
      setAgeBand(next.ageBand);
      setClubId(next.clubId);
      setMinMinutes(next.minMinutes);
      setSort(next.sort);
      setTableView(next.tableView);
      setSearchQuery(next.searchQuery);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [clubs]);

  // Keep URL query parameters synchronized for shareable scouting shortlists
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const setOrDel = (k: string, val: string, def: string) => {
      if (val && val !== def) params.set(k, val);
      else params.delete(k);
    };
    setOrDel("cat", category, "all");
    setOrDel("pos", position, "all");
    setOrDel("age", ageBand, "all");
    setOrDel("club", clubId, "all");
    setOrDel("min", String(minMinutes), String(DEFAULT_PLAYERS_QUERY.minMinutes));
    setOrDel("sort", sort, DEFAULT_PLAYERS_QUERY.sort);
    setOrDel("view", tableView, "summary");
    setOrDel("q", searchQuery.trim(), "");
    const qs = params.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ""}`;
    window.history.replaceState(window.history.state, "", nextUrl);
  }, [category, position, ageBand, clubId, minMinutes, sort, tableView, searchQuery]);

  const filteredPlayers = useMemo(
    () =>
      filterAndSortPlayers(players, {
        category,
        position,
        ageBand,
        clubId,
        minMinutes,
        sort,
        search: searchQuery,
      }),
    [players, category, position, ageBand, clubId, minMinutes, sort, searchQuery],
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
    setPosition(DEFAULT_PLAYERS_QUERY.position ?? "all");
    setAgeBand(DEFAULT_PLAYERS_QUERY.ageBand ?? "all");
    setClubId(DEFAULT_PLAYERS_QUERY.clubId);
    setMinMinutes(DEFAULT_PLAYERS_QUERY.minMinutes);
    setSort(DEFAULT_PLAYERS_QUERY.sort);
    setTableView("summary");
    setSearchQuery("");
    setVisibleLimit(INITIAL_VISIBLE);
  };

  const handleExportCsv = () => {
    if (typeof window === "undefined" || filteredPlayers.length === 0) return;
    const csv = buildPlayersCsv(filteredPlayers, locale, t.common.na);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `qsl-2026-27-scouting-${category}-${position}-${locale}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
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

      <ScoutingShortlistPanel
        shortlistedPlayers={shortlistedPlayers}
        onRemove={removeFromShortlist}
        onClear={clearShortlist}
      />

      {/* Editorial filter bar: category tabs on single line on desktop + controls below */}
      <div role="search">
        <form
          onSubmit={(e) => e.preventDefault()}
          className="flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-3"
        >
          <div
            role="radiogroup"
            aria-label={t.players.filters.categoryLabel}
            className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 text-sm sm:flex-nowrap sm:gap-x-5"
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
                {t.players.filters.positionLabel}
              </span>
              <select
                aria-label={t.players.filters.positionLabel}
                value={position}
                onChange={(e) => {
                  setPosition(e.target.value as PositionFilter);
                  setVisibleLimit(INITIAL_VISIBLE);
                }}
                className="min-h-10 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-sm font-medium text-[var(--text-primary)]"
              >
                <option value="all">{t.players.filters.allPositions}</option>
                <option value="FWD">{t.player.positions.FWD}</option>
                <option value="MID">{t.player.positions.MID}</option>
                <option value="DEF">{t.player.positions.DEF}</option>
                <option value="GK">{t.player.positions.GK}</option>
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
                position !== "all" ||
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

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={filteredPlayers.length === 0}
                onClick={handleExportCsv}
                className="min-h-8 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-[var(--text-primary)] transition-colors hover:border-[var(--accent-maroon)] hover:text-[var(--accent-maroon)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {t.players.exportCsv}
              </button>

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
          </div>

          <PlayersTable
            players={visiblePlayers}
            view={tableView}
            sort={sort}
            onSortChange={handleSortChange}
            onReset={resetFilters}
            shortlistSet={shortlistSet}
            onToggleShortlist={toggleShortlist}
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

      <TeamOfSeasonSection
        players={players}
        clubs={clubRefs}
        roundsCompleted={roundsCompleted}
      />
    </div>
  );
}
