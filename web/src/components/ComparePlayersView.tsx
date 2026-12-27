"use client";

import React from "react";
import Link from "next/link";
import { BidiNum } from "@/components/BidiNum";
import { ClubCrest } from "@/components/ClubCrest";
import { useLanguage } from "@/components/LanguageProvider";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { PlayerLink } from "@/components/PlayerLink";
import { getClubAbbr } from "@/lib/club-branding";
import {
  formatDecimal,
  formatPercent,
  getLocalizedText,
  getPlayerDisplayName,
} from "@/lib/format";
import { resolvePositionGroup } from "@/lib/player-profile";
import type { ClubRef, PlayerCategory, PlayerStat } from "@/lib/types";

function CategoryTag({
  category,
  label,
}: {
  category: PlayerCategory;
  label: string;
}) {
  if (category === "local") {
    return (
      <span className="inline-flex shrink-0 items-center rounded-[2px] border border-[#8A1538] px-1.5 py-px text-[0.6875rem] font-semibold text-[#8A1538]">
        {label}
      </span>
    );
  }
  if (category === "talented") {
    return (
      <span className="inline-flex shrink-0 items-center rounded-[2px] border border-[#B8935A] bg-[#FAF8F5] px-1.5 py-px text-[0.6875rem] font-semibold text-[#181414]">
        {label}
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center rounded-[2px] border border-[var(--border-strong)] px-1.5 py-px text-[0.6875rem] font-medium text-[var(--text-secondary)]">
      {label}
    </span>
  );
}

interface MetricRowSpec {
  key: string;
  label: string;
  valA: number | null | undefined;
  valB: number | null | undefined;
  format: (v: number) => string;
}

function isFiniteNum(v: number | null | undefined): v is number {
  return v !== null && v !== undefined && Number.isFinite(v);
}

export function ComparePlayersView({
  players,
  playerA,
  playerB,
  clubMap,
  onSelectA,
  onSelectB,
}: {
  players: PlayerStat[];
  playerA: PlayerStat | null;
  playerB: PlayerStat | null;
  clubMap: Map<string, ClubRef>;
  onSelectA: (id: string) => void;
  onSelectB: (id: string) => void;
}) {
  const { locale, t } = useLanguage();

  const resolveClubRef = (player: PlayerStat): ClubRef => {
    const found = clubMap.get(player.club_id);
    if (found) return found;
    return {
      id: player.club_id,
      name: player.club_name,
      short_name: null,
      logo_url: `/logos/${player.club_id}.png`,
    };
  };

  if (!playerA || !playerB) {
    return (
      <p className="border-y border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-6 text-sm text-[var(--text-secondary)]">
        {t.compare.playersUnavailable}
      </p>
    );
  }

  const clubA = resolveClubRef(playerA);
  const clubB = resolveClubRef(playerB);
  const abbrA = getClubAbbr(clubA, locale);
  const abbrB = getClubAbbr(clubB, locale);
  const posA = resolvePositionGroup(playerA.position_group);
  const posB = resolvePositionGroup(playerB.position_group);

  const metricRows: MetricRowSpec[] = [
    {
      key: "minutes",
      label: t.player.minutesLabel,
      valA: playerA.minutes_played,
      valB: playerB.minutes_played,
      format: (v) => String(v),
    },
    {
      key: "rating",
      label: t.player.ratingLabel,
      valA: playerA.avg_rating,
      valB: playerB.avg_rating,
      format: (v) => formatDecimal(v, 2),
    },
    {
      key: "goals",
      label: t.players.columns.goals,
      valA: playerA.goals,
      valB: playerB.goals,
      format: (v) => String(v),
    },
    {
      key: "assists",
      label: t.players.columns.assists,
      valA: playerA.assists,
      valB: playerB.assists,
      format: (v) => String(v),
    },
    {
      key: "gi90",
      label: t.players.columns.impact90,
      valA: playerA.gi_per_90,
      valB: playerB.gi_per_90,
      format: (v) => formatDecimal(v, 2),
    },
    {
      key: "npg90",
      label: t.player.detailedStats.npgPer90,
      valA: playerA.npg_per_90,
      valB: playerB.npg_per_90,
      format: (v) => formatDecimal(v, 2),
    },
    {
      key: "shotConv",
      label: t.player.detailedStats.shotConversionPct,
      valA: playerA.shot_conversion_pct,
      valB: playerB.shot_conversion_pct,
      format: (v) => formatPercent(v, 1),
    },
    {
      key: "keyPasses90",
      label: t.players.columns.keyPasses90,
      valA: playerA.key_passes_per_90,
      valB: playerB.key_passes_per_90,
      format: (v) => formatDecimal(v, 2),
    },
    {
      key: "dribbles90",
      label: t.player.detailedStats.dribblesWonPer90,
      valA: playerA.dribbles_won_per_90,
      valB: playerB.dribbles_won_per_90,
      format: (v) => formatDecimal(v, 2),
    },
    {
      key: "tackles90",
      label: t.players.columns.tackles90,
      valA: playerA.tackles_per_90,
      valB: playerB.tackles_per_90,
      format: (v) => formatDecimal(v, 2),
    },
    {
      key: "interceptions90",
      label: t.player.detailedStats.interceptionsPer90,
      valA: playerA.interceptions_per_90,
      valB: playerB.interceptions_per_90,
      format: (v) => formatDecimal(v, 2),
    },
    {
      key: "passAcc",
      label: t.player.detailedStats.passAccuracyPct,
      valA: playerA.avg_pass_accuracy,
      valB: playerB.avg_pass_accuracy,
      format: (v) => formatPercent(v, 1),
    },
  ];

  const renderPlayerCard = (
    player: PlayerStat,
    club: ClubRef,
    abbr: string,
    pos: ReturnType<typeof resolvePositionGroup>,
    accentBorder: string,
  ) => (
    <div
      className={`flex items-center justify-between gap-3 rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] ${accentBorder} bg-[var(--bg-surface)] p-4`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <PlayerAvatar
          name={player.name}
          nameAr={player.name_ar}
          photoUrl={player.photo_url}
          locale={locale}
          size={50}
          category={player.category}
        />
        <div className="min-w-0">
          <PlayerLink
            playerId={player.player_id}
            name={getPlayerDisplayName(
              player.name,
              player.name_ar,
              locale,
              t.common.na,
            )}
            className="font-editorial block truncate text-lg font-semibold text-[var(--text-primary)]"
          />
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <Link
              href={`/club/${club.id}/`}
              className="inline-flex items-center gap-1.5 font-medium hover:text-[var(--accent-maroon)] hover:underline"
            >
              <ClubCrest
                club={club}
                locale={locale}
                size={18}
                framed={false}
                decorative
              />
              <span>{getLocalizedText(club.name, locale)}</span>
            </Link>
            <span className="font-mono text-[0.6875rem] text-[var(--text-secondary)]">
              ({abbr})
            </span>
            {pos ? (
              <span className="font-mono text-[0.6875rem] font-semibold text-[var(--text-primary)]">
                · {t.player.positions[pos]}
              </span>
            ) : null}
            <CategoryTag
              category={player.category}
              label={t.player.categories[player.category]}
            />
          </div>
        </div>
      </div>

      <div className="shrink-0 text-end">
        <p className="text-[0.6875rem] text-[var(--text-secondary)]">
          {t.player.ratingLabel}
        </p>
        <p className="mt-0.5 text-lg font-bold text-[var(--accent-maroon)]">
          {isFiniteNum(player.avg_rating) ? (
            <BidiNum>{formatDecimal(player.avg_rating, 2)}</BidiNum>
          ) : (
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              {t.common.na}
            </span>
          )}
        </p>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Mirrored Player Selectors with Club Logos */}
      <div className="grid grid-cols-1 items-end gap-4 border-b border-[var(--border-subtle)] pb-4 sm:grid-cols-[1fr_auto_1fr]">
        <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
          <span>{t.compare.selectPlayerA}</span>
          <div className="flex items-center gap-2.5">
            <ClubCrest
              club={clubA}
              locale={locale}
              size={34}
              framed
              decorative
            />
            <select
              aria-label={t.compare.selectPlayerA}
              value={playerA.player_id}
              onChange={(e) => onSelectA(e.target.value)}
              className="min-h-10 w-full rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] border-s-[var(--accent-maroon)] bg-[var(--bg-surface)] px-3 text-sm font-semibold text-[var(--text-primary)]"
            >
              {players.map((p) => {
                const c = resolveClubRef(p);
                return (
                  <option
                    key={`pa-${p.player_id}-${p.club_id}`}
                    value={p.player_id}
                    disabled={p.player_id === playerB.player_id}
                  >
                    {getPlayerDisplayName(p.name, p.name_ar, locale, t.common.na)} ·{" "}
                    {getClubAbbr(c, locale)}
                  </option>
                );
              })}
            </select>
          </div>
        </label>

        <span
          aria-hidden="true"
          className="hidden pb-2 text-xs font-semibold text-[var(--text-secondary)] sm:inline"
        >
          {t.common.vs}
        </span>

        <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
          <span>{t.compare.selectPlayerB}</span>
          <div className="flex items-center gap-2.5">
            <select
              aria-label={t.compare.selectPlayerB}
              value={playerB.player_id}
              onChange={(e) => onSelectB(e.target.value)}
              className="min-h-10 w-full rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] border-s-[var(--accent-sand)] bg-[var(--bg-surface)] px-3 text-sm font-semibold text-[var(--text-primary)]"
            >
              {players.map((p) => {
                const c = resolveClubRef(p);
                return (
                  <option
                    key={`pb-${p.player_id}-${p.club_id}`}
                    value={p.player_id}
                    disabled={p.player_id === playerA.player_id}
                  >
                    {getPlayerDisplayName(p.name, p.name_ar, locale, t.common.na)} ·{" "}
                    {getClubAbbr(c, locale)}
                  </option>
                );
              })}
            </select>
            <ClubCrest
              club={clubB}
              locale={locale}
              size={34}
              framed
              decorative
            />
          </div>
        </label>
      </div>

      {/* Selected Player Identity Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {renderPlayerCard(
          playerA,
          clubA,
          abbrA,
          posA,
          "border-s-[var(--accent-maroon)]",
        )}
        {renderPlayerCard(
          playerB,
          clubB,
          abbrB,
          posB,
          "border-s-[var(--accent-sand)]",
        )}
      </div>

      {/* Mirrored Comparison Table with Bars */}
      <section
        aria-labelledby="compare-players-table-heading"
        className="space-y-3"
      >
        <div>
          <h2
            id="compare-players-table-heading"
            className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
          >
            {t.compare.playerSummaryHeading}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {t.compare.playerSummarySubheading}
          </p>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="compare-players-table-heading"
          className="overflow-x-auto border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]"
        >
          <table className="w-full min-w-[24rem] border-collapse text-sm">
            <caption className="sr-only">
              {`${getPlayerDisplayName(playerA.name, playerA.name_ar, locale, t.common.na)} ${t.common.vs} ${getPlayerDisplayName(playerB.name, playerB.name_ar, locale, t.common.na)}`}
            </caption>
            <thead>
              <tr className="border-b border-[var(--text-primary)] bg-[var(--bg-canvas)] text-xs text-[var(--text-secondary)]">
                <th scope="col" className="px-4 py-2.5 text-start font-semibold">
                  <span className="inline-flex items-center gap-2">
                    <ClubCrest
                      club={clubA}
                      locale={locale}
                      size={20}
                      framed={false}
                      abbr="end"
                      abbrSize={11}
                      decorative
                    />
                    <PlayerLink
                      playerId={playerA.player_id}
                      name={getPlayerDisplayName(
                        playerA.name,
                        playerA.name_ar,
                        locale,
                        t.common.na,
                      )}
                      className="text-[var(--accent-maroon)]"
                    />
                  </span>
                </th>
                <th scope="col" className="px-4 py-2.5 text-center font-medium">
                  {t.player.pizza.metricCol}
                </th>
                <th scope="col" className="px-4 py-2.5 text-end font-semibold">
                  <span className="inline-flex items-center justify-end gap-2">
                    <PlayerLink
                      playerId={playerB.player_id}
                      name={getPlayerDisplayName(
                        playerB.name,
                        playerB.name_ar,
                        locale,
                        t.common.na,
                      )}
                      className="text-[var(--text-primary)]"
                    />
                    <ClubCrest
                      club={clubB}
                      locale={locale}
                      size={20}
                      framed={false}
                      abbr="end"
                      abbrSize={11}
                      decorative
                    />
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {metricRows.map((row) => {
                const numA = isFiniteNum(row.valA) ? row.valA : null;
                const numB = isFiniteNum(row.valB) ? row.valB : null;
                const maxVal = Math.max(
                  numA !== null ? Math.abs(numA) : 0,
                  numB !== null ? Math.abs(numB) : 0,
                );
                const pctA =
                  numA !== null && maxVal > 0
                    ? Math.min(100, (numA / maxVal) * 100)
                    : 0;
                const pctB =
                  numB !== null && maxVal > 0
                    ? Math.min(100, (numB / maxVal) * 100)
                    : 0;
                const aHigher = numA !== null && numB !== null && numA > numB;
                const bHigher = numA !== null && numB !== null && numB > numA;

                return (
                  <tr key={row.key}>
                    <td className="w-[36%] px-4 py-2.5 text-start">
                      <div className="space-y-1">
                        {numA !== null ? (
                          <BidiNum
                            className={
                              aHigher
                                ? "font-bold text-[var(--accent-maroon)]"
                                : "font-medium text-[var(--text-primary)]"
                            }
                          >
                            {row.format(numA)}
                          </BidiNum>
                        ) : (
                          <span className="text-xs text-[var(--text-secondary)]">
                            {t.common.na}
                          </span>
                        )}
                        <div
                          dir="ltr"
                          aria-hidden="true"
                          className="h-[3px] w-full bg-[var(--border-subtle)]"
                        >
                          <div
                            className="h-full bg-[var(--accent-maroon)]"
                            style={{ width: `${pctA}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    <th
                      scope="row"
                      className="px-3 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
                    >
                      {row.label}
                    </th>

                    <td className="w-[36%] px-4 py-2.5 text-end">
                      <div className="space-y-1">
                        {numB !== null ? (
                          <BidiNum
                            className={
                              bHigher
                                ? "font-bold text-[var(--text-primary)]"
                                : "font-medium text-[var(--text-primary)]"
                            }
                          >
                            {row.format(numB)}
                          </BidiNum>
                        ) : (
                          <span className="text-xs text-[var(--text-secondary)]">
                            {t.common.na}
                          </span>
                        )}
                        <div
                          dir="ltr"
                          aria-hidden="true"
                          className="flex h-[3px] w-full justify-end bg-[var(--border-subtle)]"
                        >
                          <div
                            className="h-full bg-[var(--accent-sand)]"
                            style={{ width: `${pctB}%` }}
                          />
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
