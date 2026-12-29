"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { BidiNum, ScorePair } from "@/components/BidiNum";
import { ClubCrest } from "@/components/ClubCrest";
import { DeltaBadge } from "@/components/DeltaBadge";
import { useLanguage } from "@/components/LanguageProvider";
import { FormPips } from "@/components/studio/primitives";
import { SeasonForecastSection } from "@/components/SeasonForecastSection";
import { TacticalMatrix } from "@/components/TacticalMatrix";
import { YouthObservatorySection } from "@/components/YouthObservatorySection";
import {
  formatDecimal,
  formatSignedDecimal,
  formatSignedInt,
  getLocalizedText,
} from "@/lib/format";
import type {
  ClubRef,
  ClubsOutput,
  ClubStanding,
  MatchesOutput,
  StandingsOutput,
} from "@/lib/types";

type SortKey =
  | "rank"
  | "expected_rank"
  | "club"
  | "played"
  | "goal_difference"
  | "points"
  | "xpts"
  | "points_minus_xpts"
  | "attack_goals_minus_xg"
  | "defense_goals_minus_xg";

type SortDirection = "asc" | "desc";

function compareNullableNumber(
  a: number | null,
  b: number | null,
  dir: SortDirection,
): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1; // Always push missing N/A values to the bottom.
  if (b === null) return -1;
  return dir === "asc" ? a - b : b - a;
}

function SortGlyph({
  active,
  direction,
}: {
  active: boolean;
  direction: SortDirection;
}) {
  if (!active) {
    return (
      <span
        aria-hidden="true"
        className="sort-indicator ms-0.5 font-mono text-[0.65rem] text-[var(--border-strong)]"
      >
        ↕
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className="sort-indicator ms-0.5 font-mono text-[0.65rem] text-[var(--accent-maroon)]"
    >
      {direction === "asc" ? "↑" : "↓"}
    </span>
  );
}

export function DashboardClient({
  standingsData,
  matchesData,
  clubsData,
}: {
  standingsData: StandingsOutput;
  matchesData: MatchesOutput;
  clubsData?: ClubsOutput;
}) {
  const { locale, t } = useLanguage();
  const [sortKey, setSortKey] = useState<SortKey>("rank");
  const [sortDir, setSortDir] = useState<SortDirection>("asc");
  const [announcement, setAnnouncement] = useState("");
  const hasXgData = standingsData.matches_with_xg > 0;

  const availableRounds = useMemo(() => {
    const set = new Set<number>();
    for (const m of matchesData.matches) {
      set.add(m.round_number);
    }
    return [...set].sort((a, b) => a - b);
  }, [matchesData.matches]);

  const completedRounds = useMemo(() => {
    const set = new Set<number>();
    for (const m of matchesData.matches) {
      if (m.status === "finished") {
        set.add(m.round_number);
      }
    }
    return [...set].sort((a, b) => a - b);
  }, [matchesData.matches]);

  const scheduledRounds = useMemo(() => {
    const set = new Set<number>();
    for (const m of matchesData.matches) {
      if (m.status !== "finished") {
        set.add(m.round_number);
      }
    }
    return [...set].sort((a, b) => a - b);
  }, [matchesData.matches]);

  const latestRound =
    completedRounds.length > 0
      ? completedRounds[completedRounds.length - 1]
      : availableRounds.length > 0
        ? availableRounds[0]
        : null;

  const nextScheduledRound =
    scheduledRounds.find((r) => latestRound === null || r > latestRound) ??
    (scheduledRounds.length > 0 ? scheduledRounds[0] : null);

  const displayedCompletedRounds =
    standingsData.rounds_completed !== undefined &&
    standingsData.rounds_completed > 0
      ? standingsData.rounds_completed
      : completedRounds.length > 0
        ? completedRounds.length
        : standingsData.rounds_processed;

  const [selectedRound, setSelectedRound] = useState<string>(
    latestRound !== null ? String(latestRound) : "all",
  );

  const handleSort = (
    key: SortKey,
    label: string,
    defaultDir: SortDirection = "asc",
  ) => {
    const nextDir: SortDirection =
      sortKey === key ? (sortDir === "asc" ? "desc" : "asc") : defaultDir;
    setSortKey(key);
    setSortDir(nextDir);
    const dirLabel =
      nextDir === "asc" ? t.common.ascending : t.common.descending;
    setAnnouncement(
      `${t.common.sortedBy} ${label}, ${dirLabel}, ${standingsData.standings.length} ${t.common.rows}`,
    );
  };

  const applyPreset = (key: SortKey, dir: SortDirection, label: string) => {
    setSortKey(key);
    setSortDir(dir);
    const dirLabel = dir === "asc" ? t.common.ascending : t.common.descending;
    setAnnouncement(
      `${t.common.sortedBy} ${label}, ${dirLabel}, ${standingsData.standings.length} ${t.common.rows}`,
    );
  };

  const sortedRows = useMemo(() => {
    const collator = new Intl.Collator(locale, {
      numeric: true,
      sensitivity: "base",
    });
    return [...standingsData.standings].sort(
      (a: ClubStanding, b: ClubStanding) => {
        switch (sortKey) {
          case "rank":
            return sortDir === "asc" ? a.rank - b.rank : b.rank - a.rank;
          case "expected_rank":
            return compareNullableNumber(
              a.expected_rank,
              b.expected_rank,
              sortDir,
            );
          case "club": {
            const cmp = collator.compare(
              getLocalizedText(a.name, locale),
              getLocalizedText(b.name, locale),
            );
            return sortDir === "asc" ? cmp : -cmp;
          }
          case "played":
            return sortDir === "asc" ? a.played - b.played : b.played - a.played;
          case "goal_difference":
            return sortDir === "asc"
              ? a.goal_difference - b.goal_difference
              : b.goal_difference - a.goal_difference;
          case "points":
            return sortDir === "asc" ? a.points - b.points : b.points - a.points;
          case "xpts":
            return compareNullableNumber(a.xpts, b.xpts, sortDir);
          case "points_minus_xpts":
            return compareNullableNumber(
              a.points_minus_xpts,
              b.points_minus_xpts,
              sortDir,
            );
          case "attack_goals_minus_xg":
            return compareNullableNumber(
              a.attack_goals_minus_xg,
              b.attack_goals_minus_xg,
              sortDir,
            );
          case "defense_goals_minus_xg":
            return compareNullableNumber(
              a.defense_goals_minus_xg,
              b.defense_goals_minus_xg,
              sortDir,
            );
        }
      },
    );
  }, [locale, sortDir, sortKey, standingsData.standings]);

  // Scale factors for inline horizontal bars inside the financial-style table.
  const barScales = useMemo(() => {
    let maxXpts = 1;
    let maxAbsAttackDelta = 0.5;
    for (const row of standingsData.standings) {
      if (row.xpts !== null && row.xpts > maxXpts) {
        maxXpts = row.xpts;
      }
      if (row.attack_goals_minus_xg !== null) {
        maxAbsAttackDelta = Math.max(
          maxAbsAttackDelta,
          Math.abs(row.attack_goals_minus_xg),
        );
      }
    }
    return { maxXpts, maxAbsAttackDelta };
  }, [standingsData.standings]);

  // Compute exactly 1 factual headline metric from real data (no fabricated numbers).
  const headlineFact = useMemo(() => {
    const withAttackDelta = standingsData.standings.filter(
      (r): r is ClubStanding & { attack_goals_minus_xg: number } =>
        r.attack_goals_minus_xg !== null,
    );
    if (withAttackDelta.length > 0) {
      const standout = withAttackDelta.reduce((best, cur) =>
        Math.abs(cur.attack_goals_minus_xg) >
        Math.abs(best.attack_goals_minus_xg)
          ? cur
          : best,
      );
      const clubRef: ClubRef = {
        id: standout.club_id,
        name: standout.name,
        short_name: standout.short_name,
        logo_url: standout.logo_url ?? null,
      };
      return {
        kind: "attack_delta" as const,
        label: `${t.dashboard.headlineFactLabel} · ${t.dashboard.table.colAttackDelta}`,
        value: formatSignedDecimal(standout.attack_goals_minus_xg),
        isPositive: standout.attack_goals_minus_xg >= 0,
        clubId: standout.club_id,
        clubRef,
        clubName: getLocalizedText(standout.name, locale),
        metaLabel: t.dashboard.kpi.xgCoverage,
        metaValue: `${standingsData.matches_with_xg}/${standingsData.matches_finished}`,
        metaIsMono: true,
      };
    }

    if (standingsData.standings.length > 0) {
      const leader =
        standingsData.standings.find((r) => r.rank === 1) ??
        standingsData.standings[0];
      const clubRef: ClubRef = {
        id: leader.club_id,
        name: leader.name,
        short_name: leader.short_name,
        logo_url: leader.logo_url ?? null,
      };
      return {
        kind: "leader" as const,
        label: `${t.dashboard.leaderLabel} · ${t.dashboard.table.colPts}`,
        value: String(leader.points),
        isPositive: true,
        clubId: leader.club_id,
        clubRef,
        clubName: getLocalizedText(leader.name, locale),
        metaLabel: t.dashboard.matches.xgLabel,
        metaValue: t.common.na,
        metaIsMono: locale !== "ar",
      };
    }

    return {
      kind: "empty" as const,
      label: t.dashboard.kpi.finishedMatches,
      value: String(standingsData.matches_finished),
      isPositive: false,
      clubId: null,
      clubRef: null,
      clubName: null,
      metaLabel: t.dashboard.matches.xgLabel,
      metaValue: t.common.na,
      metaIsMono: locale !== "ar",
    };
  }, [
    locale,
    standingsData.matches_finished,
    standingsData.matches_with_xg,
    standingsData.standings,
    t.common.na,
    t.dashboard.headlineFactLabel,
    t.dashboard.kpi.finishedMatches,
    t.dashboard.kpi.xgCoverage,
    t.dashboard.leaderLabel,
    t.dashboard.matches.xgLabel,
    t.dashboard.table.colAttackDelta,
    t.dashboard.table.colPts,
  ]);

  const filteredMatches = useMemo(() => {
    if (selectedRound === "all") return matchesData.matches;
    const roundNum = Number(selectedRound);
    return matchesData.matches.filter((m) => m.round_number === roundNum);
  }, [matchesData.matches, selectedRound]);

  const getAriaSort = (
    key: SortKey,
  ): "ascending" | "descending" | undefined =>
    sortKey === key ? (sortDir === "asc" ? "ascending" : "descending") : undefined;

  const activeRoundHeading =
    selectedRound === "all"
      ? t.common.allRounds
      : nextScheduledRound !== null && Number(selectedRound) >= nextScheduledRound
        ? `${t.dashboard.nextRoundBanner} · ${t.common.round} ${selectedRound}`
        : `${t.dashboard.latestRoundHeading} · ${t.common.round} ${selectedRound}`;

  const latestRoundMatchCount = useMemo(() => {
    if (latestRound === null) return 0;
    return matchesData.matches.filter((m) => m.round_number === latestRound)
      .length;
  }, [latestRound, matchesData.matches]);

  const arrowGlyph = locale === "ar" ? "←" : "→";

  return (
    <div className="space-y-6">
      {/* Compact Editorial Masthead + 1 Major Factual Metric */}
      <section className="grid grid-cols-1 gap-6 border-b border-[var(--border-subtle)] pb-6 lg:grid-cols-12 lg:items-end lg:gap-0">
        <div className="space-y-2 lg:col-span-8 lg:pe-8">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[var(--text-secondary)]">
            <span className="font-semibold text-[var(--accent-maroon)]">
              {t.dashboard.eyebrow}
            </span>
            <span aria-hidden="true" className="text-[var(--border-strong)]">
              /
            </span>
            <span>
              {displayedCompletedRounds > 0 ? (
                <>
                  {t.common.round}{" "}
                  <BidiNum className="font-semibold text-[var(--text-primary)]">
                    {displayedCompletedRounds}
                  </BidiNum>
                </>
              ) : (
                t.dashboard.noRoundYet
              )}
            </span>
            {standingsData.xg_source === "model" ? (
              <>
                <span aria-hidden="true" className="text-[var(--border-strong)]">
                  /
                </span>
                <Link
                  href="/methodology/"
                  className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[0.6875rem] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-maroon)] hover:text-[var(--accent-maroon)]"
                >
                  {t.common.xgModelBadge}
                </Link>
              </>
            ) : null}
          </div>

          <h1
            className="font-editorial font-semibold text-[var(--text-primary)]"
            style={{ fontSize: "clamp(1.65rem, 1.25rem + 1.5vw, 2.35rem)", lineHeight: 1.15 }}
          >
            {t.dashboard.title}
          </h1>

          <p className="max-w-[66ch] text-sm leading-relaxed text-[var(--text-secondary)]">
            {t.dashboard.description}
          </p>
        </div>

        <aside
          aria-label={t.dashboard.headlineFactLabel}
          className="border-s-[3px] border-[var(--accent-maroon)] ps-4 lg:col-span-4 lg:ms-8"
        >
          <p className="text-xs font-medium text-[var(--text-secondary)]">
            {headlineFact.label}
          </p>
          <div className="mt-1 flex items-baseline gap-2.5">
            <BidiNum
              className={`text-2xl font-semibold sm:text-3xl ${
                headlineFact.kind === "attack_delta"
                  ? headlineFact.isPositive
                    ? "text-[var(--data-positive)]"
                    : "text-[var(--data-negative)]"
                  : "text-[var(--text-primary)]"
              }`}
            >
              {headlineFact.value}
            </BidiNum>
            {headlineFact.clubId && headlineFact.clubName && headlineFact.clubRef ? (
              <Link
                href={`/club/${headlineFact.clubId}/`}
                className="inline-flex min-w-0 items-center gap-2 text-sm font-semibold text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4 hover:text-[var(--accent-maroon)] hover:decoration-[var(--accent-maroon)]"
              >
                <ClubCrest
                  club={headlineFact.clubRef}
                  locale={locale}
                  size={22}
                  framed={false}
                  decorative
                />
                <span className="truncate">{headlineFact.clubName}</span>
              </Link>
            ) : null}
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {headlineFact.metaLabel}:{" "}
            {headlineFact.metaIsMono ? (
              <BidiNum className="font-medium text-[var(--text-primary)]">
                {headlineFact.metaValue}
              </BidiNum>
            ) : (
              <span className="font-medium text-[var(--text-secondary)]">
                {headlineFact.metaValue}
              </span>
            )}
          </p>
        </aside>
      </section>

      {/* Compact direct-access banner to Latest Round / All Matches */}
      {matchesData.matches.length > 0 && latestRound !== null ? (
        <div>
          <Link
            href="/matches/"
            className="group flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] border-s-[var(--accent-maroon)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs transition-colors hover:border-[#8A1538] hover:bg-white cursor-pointer"
          >
            <div className="flex flex-wrap items-center gap-2 text-[var(--text-secondary)]">
              <span className="font-semibold text-[var(--text-primary)]">
                {t.dashboard.latestRoundBanner} (
                {t.matchStudio.roundShortPrefix}
                <BidiNum>{latestRound}</BidiNum>)
              </span>
              <span aria-hidden="true" className="text-[var(--border-strong)]">
                ·
              </span>
              <span>
                <BidiNum className="font-semibold text-[var(--text-primary)]">
                  {latestRoundMatchCount}
                </BidiNum>{" "}
                {t.dashboard.matchesCountSuffix}
              </span>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[var(--accent-maroon)] underline-offset-4 group-hover:underline">
              <span>{t.dashboard.viewAllMatches}</span>
              <span aria-hidden="true">{arrowGlyph}</span>
            </span>
          </Link>
        </div>
      ) : null}

      {/* Full-width Standings Table + Latest Round Matches below */}
      <div className="space-y-10">
        {/* Standings Table (full 12 cols so all xG columns + Form never truncate) */}
        <section
          aria-labelledby="standings-heading"
          className="min-w-0 space-y-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="standings-heading"
                className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
              >
                {t.dashboard.table.heading}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {t.dashboard.table.subheading}
              </p>
            </div>

            {standingsData.standings.length > 0 && hasXgData ? (
              <div
                role="group"
                aria-label={t.dashboard.table.quickSortLabel}
                className="flex flex-wrap items-center gap-1.5"
              >
                {[
                  {
                    key: "rank" as SortKey,
                    dir: "asc" as SortDirection,
                    label: t.dashboard.table.presetRealRank,
                  },
                  {
                    key: "xpts" as SortKey,
                    dir: "desc" as SortDirection,
                    label: t.dashboard.table.presetXpts,
                  },
                  {
                    key: "points_minus_xpts" as SortKey,
                    dir: "desc" as SortDirection,
                    label: t.dashboard.table.presetPtsDelta,
                  },
                  {
                    key: "attack_goals_minus_xg" as SortKey,
                    dir: "desc" as SortDirection,
                    label: t.dashboard.table.presetAttackDelta,
                  },
                ].map((preset) => {
                  const active = sortKey === preset.key;
                  return (
                    <button
                      key={preset.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        applyPreset(preset.key, preset.dir, preset.label)
                      }
                      className={`min-h-8 rounded-[2px] border px-2.5 py-1 text-xs font-medium transition-colors ${
                        active
                          ? "border-[var(--accent-maroon)] bg-[var(--bg-surface)] font-semibold text-[var(--accent-maroon)]"
                          : "border-[var(--border-subtle)] bg-transparent text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          {standingsData.standings.length === 0 ? (
            <div className="editorial-panel rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] border-s-[var(--accent-maroon)] bg-[var(--bg-surface)] p-6">
              <h3 className="font-editorial text-lg font-semibold text-[var(--text-primary)]">
                {t.dashboard.emptyState.title}
              </h3>
              <p className="mt-2 max-w-[64ch] text-sm leading-relaxed text-[var(--text-secondary)]">
                {t.dashboard.emptyState.body}
              </p>
              <p className="mt-2 max-w-[64ch] text-xs text-[var(--text-secondary)]">
                {t.dashboard.emptyState.hint}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs">
                <span className="text-[var(--text-secondary)]">
                  {t.dashboard.kpi.xgCoverage}:{" "}
                  <span
                    className={`font-semibold text-[var(--text-primary)] ${
                      locale !== "ar" ? "font-mono tabular-nums" : ""
                    }`}
                  >
                    {t.common.na}
                  </span>
                </span>
                <Link
                  href="/methodology/"
                  className="font-semibold text-[var(--accent-maroon)] underline decoration-[var(--accent-maroon)]/50 underline-offset-4 hover:text-[var(--accent-maroon-hover)]"
                >
                  {t.dashboard.emptyState.action}
                </Link>
              </div>
            </div>
          ) : (
            <div className="editorial-panel rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <div role="status" aria-live="polite" className="sr-only-live">
                {announcement}
              </div>
              <span id="standings-sort-hint" className="sr-only">
                {t.dashboard.table.sortHint}
              </span>

              {!hasXgData ? (
                <p
                  role="note"
                  className="border-b border-[var(--border-subtle)] border-s-[3px] border-s-[var(--accent-sand)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs text-[var(--text-secondary)]"
                >
                  {t.dashboard.table.xgPendingNotice}
                </p>
              ) : null}

              <div
                tabIndex={0}
                role="region"
                aria-labelledby="standings-table-caption"
                className="standings-wrapper"
              >
                <table
                  className={`standings-table text-xs sm:text-[0.8125rem] ${
                    !hasXgData ? "standings-table--compact" : ""
                  }`}
                >
                  <caption id="standings-table-caption" className="sr-only">
                    {t.dashboard.table.caption}
                  </caption>
                  <thead>
                    <tr className="text-[0.7rem] font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
                      <th
                        scope="col"
                        aria-sort={getAriaSort("rank")}
                        className="p-0 text-start"
                      >
                        <button
                          type="button"
                          aria-describedby="standings-sort-hint"
                          onClick={() =>
                            handleSort("rank", t.dashboard.table.colRank, "asc")
                          }
                          className="flex min-h-9 w-full items-center px-2.5 py-2 text-start hover:text-[var(--text-primary)]"
                        >
                          <span>{t.dashboard.table.colRank}</span>
                          <SortGlyph
                            active={sortKey === "rank"}
                            direction={sortDir}
                          />
                        </button>
                      </th>
                      {hasXgData ? (
                        <th
                          scope="col"
                          aria-sort={getAriaSort("expected_rank")}
                          className="p-0 text-start"
                        >
                          <button
                            type="button"
                            aria-describedby="standings-sort-hint"
                            onClick={() =>
                              handleSort(
                                "expected_rank",
                                t.dashboard.table.colExpectedRank,
                                "asc",
                              )
                            }
                            className="flex min-h-9 w-full items-center px-2 py-2 text-start hover:text-[var(--text-primary)]"
                          >
                            <span>{t.dashboard.table.colExpectedRank}</span>
                            <SortGlyph
                              active={sortKey === "expected_rank"}
                              direction={sortDir}
                            />
                          </button>
                        </th>
                      ) : null}
                      <th
                        scope="col"
                        aria-sort={getAriaSort("club")}
                        className="sticky-club-cell p-0 text-start"
                      >
                        <button
                          type="button"
                          aria-describedby="standings-sort-hint"
                          onClick={() =>
                            handleSort("club", t.dashboard.table.colClub, "asc")
                          }
                          className="flex min-h-9 w-full min-w-[9rem] items-center px-2.5 py-2 text-start hover:text-[var(--text-primary)]"
                        >
                          <span>{t.dashboard.table.colClub}</span>
                          <SortGlyph
                            active={sortKey === "club"}
                            direction={sortDir}
                          />
                        </button>
                      </th>
                      <th
                        scope="col"
                        aria-sort={getAriaSort("played")}
                        className="p-0 text-end"
                      >
                        <button
                          type="button"
                          aria-describedby="standings-sort-hint"
                          onClick={() =>
                            handleSort(
                              "played",
                              t.dashboard.table.colPlayed,
                              "desc",
                            )
                          }
                          className="flex min-h-9 w-full items-center justify-end px-2 py-2 hover:text-[var(--text-primary)]"
                        >
                          <span>{t.dashboard.table.colPlayed}</span>
                          <SortGlyph
                            active={sortKey === "played"}
                            direction={sortDir}
                          />
                        </button>
                      </th>
                      <th
                        scope="col"
                        aria-sort={getAriaSort("goal_difference")}
                        className="p-0 text-end"
                      >
                        <button
                          type="button"
                          aria-describedby="standings-sort-hint"
                          onClick={() =>
                            handleSort(
                              "goal_difference",
                              t.dashboard.table.colGd,
                              "desc",
                            )
                          }
                          className="flex min-h-9 w-full items-center justify-end px-2 py-2 hover:text-[var(--text-primary)]"
                        >
                          <span>{t.dashboard.table.colGd}</span>
                          <SortGlyph
                            active={sortKey === "goal_difference"}
                            direction={sortDir}
                          />
                        </button>
                      </th>
                      <th
                        scope="col"
                        aria-sort={getAriaSort("points")}
                        className="p-0 text-end"
                      >
                        <button
                          type="button"
                          aria-describedby="standings-sort-hint"
                          onClick={() =>
                            handleSort(
                              "points",
                              t.dashboard.table.colPts,
                              "desc",
                            )
                          }
                          className="flex min-h-9 w-full items-center justify-end px-2.5 py-2 text-[var(--text-primary)] hover:text-[var(--accent-maroon)]"
                        >
                          <span>{t.dashboard.table.colPts}</span>
                          <SortGlyph
                            active={sortKey === "points"}
                            direction={sortDir}
                          />
                        </button>
                      </th>
                      {hasXgData ? (
                        <>
                          <th
                            scope="col"
                            aria-sort={getAriaSort("xpts")}
                            className="p-0 text-end"
                          >
                            <button
                              type="button"
                              aria-describedby="standings-sort-hint"
                              onClick={() =>
                                handleSort("xpts", t.dashboard.table.colXpts, "desc")
                              }
                              className="flex min-h-9 w-full items-center justify-end px-2.5 py-2 hover:text-[var(--accent-maroon)]"
                            >
                              <span>{t.dashboard.table.colXpts}</span>
                              <SortGlyph
                                active={sortKey === "xpts"}
                                direction={sortDir}
                              />
                            </button>
                          </th>
                          <th
                            scope="col"
                            aria-sort={getAriaSort("points_minus_xpts")}
                            className="p-0 text-end"
                          >
                            <button
                              type="button"
                              aria-describedby="standings-sort-hint"
                              onClick={() =>
                                handleSort(
                                  "points_minus_xpts",
                                  t.dashboard.table.colPtsDelta,
                                  "desc",
                                )
                              }
                              className="flex min-h-9 w-full items-center justify-end px-2 py-2 whitespace-nowrap hover:text-[var(--text-primary)]"
                            >
                              <span>{t.dashboard.table.colPtsDelta}</span>
                              <SortGlyph
                                active={sortKey === "points_minus_xpts"}
                                direction={sortDir}
                              />
                            </button>
                          </th>
                          <th
                            scope="col"
                            aria-sort={getAriaSort("attack_goals_minus_xg")}
                            className="p-0 text-end"
                          >
                            <button
                              type="button"
                              aria-describedby="standings-sort-hint"
                              onClick={() =>
                                handleSort(
                                  "attack_goals_minus_xg",
                                  t.dashboard.table.colAttackDelta,
                                  "desc",
                                )
                              }
                              className="flex min-h-9 w-full items-center justify-end px-2.5 py-2 whitespace-nowrap hover:text-[var(--text-primary)]"
                            >
                              <span>{t.dashboard.table.colAttackDelta}</span>
                              <SortGlyph
                                active={sortKey === "attack_goals_minus_xg"}
                                direction={sortDir}
                              />
                            </button>
                          </th>
                          <th
                            scope="col"
                            aria-sort={getAriaSort("defense_goals_minus_xg")}
                            className="p-0 text-end"
                          >
                            <button
                              type="button"
                              aria-describedby="standings-sort-hint"
                              onClick={() =>
                                handleSort(
                                  "defense_goals_minus_xg",
                                  t.dashboard.table.colDefenseDelta,
                                  "asc",
                                )
                              }
                              className="flex min-h-9 w-full items-center justify-end px-2 py-2 whitespace-nowrap hover:text-[var(--text-primary)]"
                            >
                              <span>{t.dashboard.table.colDefenseDelta}</span>
                              <SortGlyph
                                active={sortKey === "defense_goals_minus_xg"}
                                direction={sortDir}
                              />
                            </button>
                          </th>
                        </>
                      ) : null}
                      <th
                        scope="col"
                        className="min-w-[8.75rem] px-3 py-2 text-center whitespace-nowrap"
                      >
                        {t.dashboard.table.colForm}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {sortedRows.map((row) => {
                      const xptsWidthPct =
                        row.xpts !== null
                          ? Math.min(100, (row.xpts / barScales.maxXpts) * 100)
                          : 0;
                      const atkVal = row.attack_goals_minus_xg;
                      const atkHalfPct =
                        atkVal !== null
                          ? Math.min(
                              50,
                              (Math.abs(atkVal) / barScales.maxAbsAttackDelta) *
                                50,
                            )
                          : 0;
                      const atkPos = atkVal !== null && atkVal >= 0;

                      return (
                        <tr key={row.club_id} className="transition-colors">
                          <td className="px-2.5 py-3 text-start font-semibold text-[var(--text-primary)]">
                            <BidiNum>{row.rank}</BidiNum>
                          </td>
                          {hasXgData ? (
                            <td className="px-2 py-3 text-start text-[var(--text-secondary)]">
                              {row.expected_rank !== null ? (
                                <BidiNum>{row.expected_rank}</BidiNum>
                              ) : (
                                <span
                                  className={
                                    locale !== "ar"
                                      ? "font-mono tabular-nums"
                                      : ""
                                  }
                                >
                                  {t.common.na}
                                </span>
                              )}
                            </td>
                          ) : null}
                          <th
                            scope="row"
                            className="sticky-club-cell px-2.5 py-3 text-start font-semibold"
                          >
                            <div className="flex flex-col gap-0.5">
                              <Link
                                href={`/club/${row.club_id}/`}
                                className="inline-flex items-center gap-2 text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors hover:text-[#8A1538] hover:decoration-[#8A1538]"
                              >
                                <ClubCrest
                                  club={{
                                    id: row.club_id,
                                    name: row.name,
                                    short_name: row.short_name,
                                    logo_url: row.logo_url ?? null,
                                  }}
                                  locale={locale}
                                  size={20}
                                  framed={false}
                                  decorative
                                />
                                <span className="truncate">
                                  {getLocalizedText(row.name, locale)}
                                </span>
                              </Link>
                              {hasXgData &&
                              !row.xg_coverage_complete &&
                              row.played > 0 ? (
                                <span
                                  title={t.common.partialXg}
                                  className="inline-flex w-fit rounded-[2px] border border-[var(--accent-sand)]/60 px-1 py-0 text-[0.625rem] font-medium text-[var(--text-secondary)]"
                                >
                                  <BidiNum>
                                    xG {row.xg_matches_played}/{row.played}
                                  </BidiNum>
                                </span>
                              ) : null}
                            </div>
                          </th>
                          <td className="px-2 py-3 text-end text-[var(--text-secondary)]">
                            <BidiNum>{row.played}</BidiNum>
                          </td>
                          <td className="px-2 py-3 text-end text-[var(--text-secondary)]">
                            <BidiNum>
                              {formatSignedInt(row.goal_difference)}
                            </BidiNum>
                          </td>
                          <td className="px-2.5 py-3 text-end font-bold text-[var(--text-primary)]">
                            <BidiNum>{row.points}</BidiNum>
                          </td>
                          {hasXgData ? (
                            <>
                              <td className="px-2.5 py-3 text-end">
                                <div className="flex flex-col items-end gap-1">
                                  {row.xpts !== null ? (
                                    <BidiNum className="font-semibold text-[var(--text-primary)]">
                                      {formatDecimal(row.xpts)}
                                    </BidiNum>
                                  ) : (
                                    <span
                                      className={`text-xs text-[var(--text-secondary)] ${
                                        locale !== "ar"
                                          ? "font-mono tabular-nums"
                                          : ""
                                      }`}
                                    >
                                      {t.common.na}
                                    </span>
                                  )}
                                  <div
                                    dir="ltr"
                                    aria-hidden="true"
                                    className="h-[3px] w-14 bg-[var(--border-subtle)]"
                                  >
                                    {row.xpts !== null ? (
                                      <div
                                        className="h-full bg-[var(--accent-sand)]"
                                        style={{ width: `${xptsWidthPct}%` }}
                                      />
                                    ) : null}
                                  </div>
                                </div>
                              </td>
                              <td className="px-2 py-3 text-end">
                                <DeltaBadge value={row.points_minus_xpts} />
                              </td>
                              <td className="px-2.5 py-3 text-end">
                                <div className="flex flex-col items-end gap-1">
                                  <DeltaBadge value={atkVal} />
                                  <div
                                    dir="ltr"
                                    aria-hidden="true"
                                    className="relative h-[3px] w-16 bg-[var(--border-subtle)]"
                                  >
                                    <span className="absolute inset-y-[-1px] left-1/2 w-px bg-[var(--border-strong)]" />
                                    {atkVal !== null ? (
                                      <div
                                        className={`absolute inset-y-0 ${
                                          atkPos
                                            ? "bg-[var(--data-positive)]"
                                            : "bg-[var(--data-negative)]"
                                        }`}
                                        style={
                                          atkPos
                                            ? {
                                                left: "50%",
                                                width: `${atkHalfPct}%`,
                                              }
                                            : {
                                                right: "50%",
                                                width: `${atkHalfPct}%`,
                                              }
                                        }
                                      />
                                    ) : null}
                                  </div>
                                </div>
                              </td>
                              <td className="px-2 py-3 text-end">
                                <DeltaBadge
                                  value={row.defense_goals_minus_xg}
                                  invertPolarity
                                />
                              </td>
                            </>
                          ) : null}
                          <td className="min-w-[8.75rem] px-3 py-3 text-center whitespace-nowrap">
                            {row.form.length > 0 ? (
                              <div className="inline-flex shrink-0 items-center justify-center whitespace-nowrap">
                                <FormPips
                                  form={row.form}
                                  locale={locale}
                                  size={20}
                                  fontSize={11}
                                  gap={3}
                                />
                              </div>
                            ) : (
                              <span className="text-xs text-[var(--text-secondary)]">
                                {t.common.na}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {hasXgData ? (
                <div className="flex flex-col gap-1 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-[0.7rem] text-[var(--text-secondary)] sm:flex-row sm:items-center sm:justify-between">
                  <span>{t.dashboard.table.partialNote}</span>
                  <span>{t.dashboard.table.defenseHint}</span>
                </div>
              ) : null}
            </div>
          )}
        </section>

        {clubsData ? (
          <TacticalMatrix
            clubs={clubsData.clubs}
            leagueAverages={clubsData.league_averages ?? null}
            roundsProcessed={displayedCompletedRounds}
          />
        ) : null}

        {standingsData.forecast ? (
          <SeasonForecastSection
            forecast={standingsData.forecast}
            standings={standingsData.standings}
          />
        ) : null}

        {clubsData ? (
          <YouthObservatorySection
            clubs={clubsData.clubs}
            summary={clubsData.youth_summary ?? null}
            roundsCompleted={displayedCompletedRounds}
          />
        ) : null}

        {/* Latest Round Matches (below table, 3-col editorial hairline grid) */}
        <aside
          aria-labelledby="matches-heading"
          className="min-w-0 space-y-4 border-t border-[var(--border-subtle)] pt-8"
        >
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2
                id="matches-heading"
                className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
              >
                {activeRoundHeading}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {t.dashboard.matches.subheading}
              </p>
            </div>

            {availableRounds.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                {latestRound !== null && nextScheduledRound !== null ? (
                  <div className="inline-flex items-center rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
                    <button
                      type="button"
                      onClick={() => setSelectedRound(String(latestRound))}
                      className={`min-h-7 rounded-[2px] px-2.5 py-0.5 font-medium transition-colors ${
                        Number(selectedRound) === latestRound
                          ? "bg-[var(--accent-maroon)] font-semibold text-white"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {t.matchStudio.roundShortPrefix}
                      {latestRound}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedRound(String(nextScheduledRound))
                      }
                      className={`min-h-7 rounded-[2px] px-2.5 py-0.5 font-medium transition-colors ${
                        Number(selectedRound) === nextScheduledRound
                          ? "bg-[var(--accent-maroon)] font-semibold text-white"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {t.dashboard.nextRoundBanner} ({t.matchStudio.roundShortPrefix}
                      {nextScheduledRound})
                    </button>
                  </div>
                ) : null}

                <label className="flex items-center gap-1.5">
                  <span className="sr-only">
                    {t.dashboard.matches.roundFilterLabel}
                  </span>
                  <select
                    aria-label={t.dashboard.matches.roundFilterLabel}
                    value={selectedRound}
                    onChange={(e) => setSelectedRound(e.target.value)}
                    className="min-h-8 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs text-[var(--text-primary)] tabular-nums"
                  >
                    <option value="all">{t.common.allRounds}</option>
                    {availableRounds.map((r) => (
                      <option key={r} value={String(r)}>
                        {t.common.round} {r}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            ) : null}
          </div>

          {filteredMatches.length === 0 ? (
            <div className="rounded-[2px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-8 text-center text-xs text-[var(--text-secondary)]">
              {t.dashboard.matches.empty}
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {filteredMatches.map((match) => {
                const statusLabel =
                  match.status === "finished"
                    ? t.common.finished
                    : match.status === "postponed"
                      ? t.common.postponed
                      : t.common.scheduled;
                const xgHome =
                  match.xg.available && match.xg.home !== null
                    ? formatDecimal(match.xg.home)
                    : null;
                const xgAway =
                  match.xg.available && match.xg.away !== null
                    ? formatDecimal(match.xg.away)
                    : null;

                return (
                  <li key={match.match_id}>
                    <Link
                      href={`/match/${match.match_id}/`}
                      className="group flex h-full cursor-pointer flex-col justify-between rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 transition-colors hover:border-[#8A1538] hover:bg-white focus-visible:border-[#8A1538]"
                    >
                      <div className="flex items-center justify-between gap-2 text-[0.6875rem] text-[var(--text-secondary)]">
                        <span>
                          {t.common.round}{" "}
                          <BidiNum className="font-medium text-[var(--text-primary)]">
                            {match.round_number}
                          </BidiNum>
                        </span>
                        <span
                          className={
                            match.status === "finished"
                              ? "font-medium text-[var(--text-primary)]"
                              : "font-medium text-[var(--accent-sand)]"
                          }
                        >
                          {statusLabel}
                        </span>
                      </div>

                      <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-sm">
                        <span
                          className={`inline-flex min-w-0 items-center gap-1.5 text-start ${
                            match.score.winner === "home"
                              ? "font-semibold text-[var(--text-primary)]"
                              : "font-medium text-[var(--text-secondary)]"
                          }`}
                        >
                          <ClubCrest
                            club={match.home_team}
                            locale={locale}
                            size={20}
                            framed={false}
                            fallbackSide="home"
                            decorative
                          />
                          <span className="truncate">
                            {getLocalizedText(match.home_team.name, locale)}
                          </span>
                        </span>

                        <ScorePair
                          home={match.score.home}
                          away={match.score.away}
                          naLabel={t.common.na}
                          className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-0.5 text-sm font-bold text-[var(--text-primary)] transition-colors group-hover:border-[#8A1538]/40"
                        />

                        <span
                          className={`inline-flex min-w-0 items-center justify-end gap-1.5 text-end ${
                            match.score.winner === "away"
                              ? "font-semibold text-[var(--text-primary)]"
                              : "font-medium text-[var(--text-secondary)]"
                          }`}
                        >
                          <span className="truncate">
                            {getLocalizedText(match.away_team.name, locale)}
                          </span>
                          <ClubCrest
                            club={match.away_team}
                            locale={locale}
                            size={20}
                            framed={false}
                            fallbackSide="away"
                            decorative
                          />
                        </span>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                        {match.status !== "finished" &&
                        match.pre_match_prediction ? (
                          <span className="inline-flex items-center gap-1.5">
                            <span>{t.matchStudio.preMatch.projXgLabel}</span>
                            <ScorePair
                              home={formatDecimal(
                                match.pre_match_prediction.projected_xg_home,
                              )}
                              away={formatDecimal(
                                match.pre_match_prediction.projected_xg_away,
                              )}
                              naLabel={t.common.na}
                              className="font-semibold text-[var(--accent-sand)]"
                            />
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <span>{t.dashboard.matches.xgLabel}</span>
                            <ScorePair
                              home={xgHome}
                              away={xgAway}
                              naLabel={t.common.na}
                              className={
                                match.xg.available
                                  ? "font-medium text-[var(--text-primary)]"
                                  : "text-[var(--text-secondary)]"
                              }
                            />
                          </span>
                        )}

                        <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[var(--accent-maroon)] underline-offset-4 group-hover:underline">
                          <span>{t.dashboard.matchCardLink}</span>
                          <span aria-hidden="true">{arrowGlyph}</span>
                        </span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
