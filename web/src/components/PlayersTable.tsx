"use client";

import React from "react";
import Link from "next/link";
import { BidiNum } from "@/components/BidiNum";
import { ClubCrest } from "@/components/ClubCrest";
import { useLanguage } from "@/components/LanguageProvider";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { PlayerLink } from "@/components/PlayerLink";
import {
  formatDecimal,
  formatPercent,
  getLocalizedText,
  getPlayerDisplayName,
} from "@/lib/format";
import type { PlayersTableView, SortKey } from "@/lib/players";
import type { PlayerCategory, PlayerStat } from "@/lib/types";

function CategoryBadge({
  category,
  qatLabel,
  u21Label,
}: {
  category: PlayerCategory;
  qatLabel: string;
  u21Label: string;
}) {
  if (category === "local") {
    return (
      <span className="inline-flex shrink-0 items-center rounded-[2px] border border-[#8A1538] px-1.5 py-px font-mono text-[0.6875rem] leading-4 font-semibold text-[#8A1538]">
        {qatLabel}
      </span>
    );
  }
  if (category === "talented") {
    // High-contrast AA: #B8935A border with dark #181414 ink on #FAF8F5 surface.
    return (
      <span className="inline-flex shrink-0 items-center rounded-[2px] border border-[#B8935A] bg-[#FAF8F5] px-1.5 py-px font-mono text-[0.6875rem] leading-4 font-semibold text-[#181414]">
        {u21Label}
      </span>
    );
  }
  return null;
}

export function PlayersTable({
  players,
  view = "summary",
  sort,
  onSortChange,
  onReset,
  shortlistSet,
  onToggleShortlist,
}: {
  players: PlayerStat[];
  view?: PlayersTableView;
  sort: SortKey;
  onSortChange: (next: SortKey) => void;
  onReset: () => void;
  shortlistSet?: ReadonlySet<string>;
  onToggleShortlist?: (playerId: string) => void;
}) {
  const { locale, t } = useLanguage();

  if (players.length === 0) {
    return (
      <div className="border-y border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-8 text-center">
        <p className="text-sm text-[var(--text-secondary)]">
          {t.players.empty}
        </p>
        <button
          type="button"
          onClick={onReset}
          className="mt-3 text-xs font-semibold text-[var(--accent-maroon)] underline-offset-4 hover:underline"
        >
          {t.players.resetFilters}
        </button>
      </div>
    );
  }

  const sortableHeader = (
    key: SortKey,
    label: string,
    extraClassName = "",
  ) => {
    const active = sort === key;
    return (
      <th
        scope="col"
        aria-sort={active ? "descending" : undefined}
        className={`px-3 py-2.5 text-end text-xs font-semibold whitespace-nowrap ${extraClassName}`}
      >
        <button
          type="button"
          onClick={() => onSortChange(key)}
          className={`transition-colors ${
            active
              ? "font-semibold text-[var(--accent-maroon)] underline decoration-[var(--accent-maroon)] decoration-2 underline-offset-4"
              : "font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          {label}
        </button>
      </th>
    );
  };

  return (
    <div
      tabIndex={0}
      role="region"
      aria-label={t.players.title}
      className="standings-wrapper border-y border-[var(--border-subtle)]"
    >
      <table className="standings-table text-sm">
        <caption className="sr-only">{t.players.title}</caption>
        <thead>
          <tr className="text-xs text-[var(--text-secondary)]">
            <th
              scope="col"
              className="w-9 px-2 py-2.5 text-end font-semibold"
            >
              {t.players.columns.rank}
            </th>
            <th
              scope="col"
              className="sticky-club-cell px-2.5 py-2.5 text-start font-semibold"
            >
              {t.players.columns.player}
            </th>
            <th
              scope="col"
              className="px-2 py-2.5 text-end font-semibold whitespace-nowrap"
            >
              {t.players.columns.age}
            </th>
            <th
              scope="col"
              className="px-2 py-2.5 text-end font-semibold whitespace-nowrap"
            >
              {t.players.columns.minutes}
            </th>
            {view === "summary" ? (
              <>
                {sortableHeader("rating", t.players.columns.rating, "px-2")}
                {sortableHeader("keyPasses90", t.players.columns.keyPasses90, "px-2")}
                {sortableHeader("tackles90", t.players.columns.tackles90, "px-2")}
                {sortableHeader("goals", t.players.columns.goals, "px-2")}
                {sortableHeader("assists", t.players.columns.assists, "px-2")}
                {sortableHeader("impact90", t.players.columns.impact90, "px-2")}
                {sortableHeader("bench", t.players.columns.bench, "px-2")}
              </>
            ) : (
              <>
                {sortableHeader("npg90", t.players.columns.npg90, "px-2")}
                {sortableHeader(
                  "shotConversion",
                  t.players.columns.shotConversion,
                  "px-2",
                )}
                {sortableHeader("dribbles90", t.players.columns.dribbles90, "px-2")}
                {sortableHeader(
                  "interceptions90",
                  t.players.columns.interceptions90,
                  "px-2",
                )}
                {sortableHeader(
                  "passAccuracy",
                  t.players.columns.passAccuracy,
                  "px-2",
                )}
              </>
            )}
            {onToggleShortlist ? (
              <th scope="col" className="w-10 px-2 py-2.5 text-center">
                <span className="sr-only">{t.players.shortlist.addButton}</span>
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-subtle)]">
          {players.map((player, idx) => (
            <tr key={`${player.player_id}-${player.club_id}`}>
              <td className="px-2 py-2.5 text-end text-xs text-[var(--text-secondary)]">
                <BidiNum>{idx + 1}</BidiNum>
              </td>
              <th
                scope="row"
                className="sticky-club-cell max-w-[15rem] px-2.5 py-2.5 text-start font-normal"
              >
                <div className="flex items-center gap-2.5">
                  <PlayerAvatar
                    name={player.name}
                    nameAr={player.name_ar}
                    photoUrl={player.photo_url}
                    locale={locale}
                    size={34}
                    category={player.category}
                    decorative
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <PlayerLink
                        playerId={player.player_id}
                        name={getPlayerDisplayName(
                          player.name,
                          player.name_ar,
                          locale,
                          t.common.na,
                        )}
                        className="truncate text-sm font-semibold text-[var(--text-primary)]"
                      />
                      <CategoryBadge
                        category={player.category}
                        qatLabel={t.players.badge.qat}
                        u21Label={t.players.badge.u21}
                      />
                    </div>
                    <Link
                      href={`/club/${player.club_id}/`}
                      className="mt-0.5 inline-flex max-w-full items-center gap-1.5 text-xs text-[var(--text-secondary)] underline decoration-[var(--border-subtle)] underline-offset-4 transition-colors hover:text-[#8A1538] hover:decoration-[#8A1538]"
                    >
                      <ClubCrest
                        club={{
                          id: player.club_id,
                          name: player.club_name,
                          short_name: null,
                          logo_url: `/logos/${player.club_id}.png`,
                        }}
                        locale={locale}
                        size={15}
                        framed={false}
                        decorative
                      />
                      <span className="truncate">
                        {getLocalizedText(player.club_name, locale)}
                      </span>
                    </Link>
                  </div>
                </div>
              </th>
              <td className="px-2 py-2.5 text-end text-[0.8125rem] whitespace-nowrap text-[var(--text-secondary)]">
                {player.age !== null && player.age !== undefined ? (
                  <BidiNum
                    className={
                      player.age <= 23
                        ? "font-semibold text-[var(--accent-maroon)]"
                        : "text-[var(--text-secondary)]"
                    }
                  >
                    {player.age}
                  </BidiNum>
                ) : (
                  <span className="text-xs text-[var(--text-secondary)]">
                    {t.common.na}
                  </span>
                )}
              </td>
              <td className="px-2 py-2.5 text-end text-[0.8125rem] whitespace-nowrap text-[var(--text-primary)]">
                <div className="flex flex-col items-end leading-tight">
                  <BidiNum>{player.minutes_played}</BidiNum>
                  <span className="text-[0.6875rem] text-[var(--text-secondary)]">
                    <BidiNum>{player.matches_played}</BidiNum>{" "}
                    {t.players.columns.appsShort}
                  </span>
                </div>
              </td>
              {view === "summary" ? (
                <>
                  <td className="px-2 py-2.5 text-end text-[0.8125rem] text-[var(--text-primary)]">
                    {player.avg_rating !== null &&
                    player.avg_rating !== undefined ? (
                      <BidiNum className="font-semibold text-[var(--text-primary)]">
                        {formatDecimal(player.avg_rating, 2)}
                      </BidiNum>
                    ) : (
                      <span className="text-xs text-[var(--text-secondary)]">
                        {t.common.na}
                      </span>
                    )}
                  </td>
                  <td className="px-2 py-2.5 text-end text-[0.8125rem] text-[var(--text-primary)]">
                    {player.key_passes_per_90 !== null &&
                    player.key_passes_per_90 !== undefined ? (
                      <BidiNum>
                        {formatDecimal(player.key_passes_per_90, 2)}
                      </BidiNum>
                    ) : (
                      <span className="text-xs text-[var(--text-secondary)]">
                        {t.common.na}
                      </span>
                    )}
                  </td>
                  <td className="px-2 py-2.5 text-end text-[0.8125rem] text-[var(--text-primary)]">
                    {player.tackles_per_90 !== null &&
                    player.tackles_per_90 !== undefined ? (
                      <BidiNum>
                        {formatDecimal(player.tackles_per_90, 2)}
                      </BidiNum>
                    ) : (
                      <span className="text-xs text-[var(--text-secondary)]">
                        {t.common.na}
                      </span>
                    )}
                  </td>
                  <td className="px-2 py-2.5 text-end text-[0.8125rem] text-[var(--text-primary)]">
                    <BidiNum>{player.goals}</BidiNum>
                  </td>
                  <td className="px-2 py-2.5 text-end text-[0.8125rem] text-[var(--text-primary)]">
                    <BidiNum>{player.assists}</BidiNum>
                  </td>
                  <td className="px-2 py-2.5 text-end text-[0.8125rem] font-semibold text-[var(--text-primary)]">
                    {player.gi_per_90 !== null &&
                    player.gi_per_90 !== undefined ? (
                      <BidiNum className="font-semibold text-[var(--accent-maroon)]">
                        {formatDecimal(player.gi_per_90, 2)}
                      </BidiNum>
                    ) : (
                      <span className="text-xs font-normal text-[var(--text-secondary)]">
                        {t.common.na}
                      </span>
                    )}
                  </td>
                  <td className="px-2 py-2.5 text-end text-[0.8125rem] whitespace-nowrap text-[var(--text-primary)]">
                    <BidiNum className="font-medium">
                      {player.sub_goal_involvements}
                    </BidiNum>{" "}
                    <BidiNum className="text-xs text-[var(--text-secondary)]">
                      {`(${player.sub_appearances})`}
                    </BidiNum>
                  </td>
                </>
              ) : (
                <>
                  <td className="px-2 py-2.5 text-end text-[0.8125rem] text-[var(--text-primary)]">
                    {player.npg_per_90 !== null &&
                    player.npg_per_90 !== undefined ? (
                      <BidiNum className="font-semibold text-[var(--accent-maroon)]">
                        {formatDecimal(player.npg_per_90, 2)}
                      </BidiNum>
                    ) : (
                      <span className="text-xs text-[var(--text-secondary)]">
                        {t.common.na}
                      </span>
                    )}
                  </td>
                  <td className="px-2 py-2.5 text-end text-[0.8125rem] text-[var(--text-primary)]">
                    {player.shot_conversion_pct !== null &&
                    player.shot_conversion_pct !== undefined ? (
                      <BidiNum>
                        {formatPercent(player.shot_conversion_pct, 1)}
                      </BidiNum>
                    ) : (
                      <span className="text-xs text-[var(--text-secondary)]">
                        {t.common.na}
                      </span>
                    )}
                  </td>
                  <td className="px-2 py-2.5 text-end text-[0.8125rem] text-[var(--text-primary)]">
                    {player.dribbles_won_per_90 !== null &&
                    player.dribbles_won_per_90 !== undefined ? (
                      <BidiNum>
                        {formatDecimal(player.dribbles_won_per_90, 2)}
                      </BidiNum>
                    ) : (
                      <span className="text-xs text-[var(--text-secondary)]">
                        {t.common.na}
                      </span>
                    )}
                  </td>
                  <td className="px-2 py-2.5 text-end text-[0.8125rem] text-[var(--text-primary)]">
                    {player.interceptions_per_90 !== null &&
                    player.interceptions_per_90 !== undefined ? (
                      <BidiNum>
                        {formatDecimal(player.interceptions_per_90, 2)}
                      </BidiNum>
                    ) : (
                      <span className="text-xs text-[var(--text-secondary)]">
                        {t.common.na}
                      </span>
                    )}
                  </td>
                  <td className="px-2 py-2.5 text-end text-[0.8125rem] text-[var(--text-primary)]">
                    {player.avg_pass_accuracy !== null &&
                    player.avg_pass_accuracy !== undefined ? (
                      <BidiNum>
                        {formatPercent(player.avg_pass_accuracy, 1)}
                      </BidiNum>
                    ) : (
                      <span className="text-xs text-[var(--text-secondary)]">
                        {t.common.na}
                      </span>
                    )}
                  </td>
                </>
              )}
              {onToggleShortlist ? (
                <td className="px-2 py-2.5 text-center">
                  <button
                    type="button"
                    aria-pressed={shortlistSet?.has(player.player_id) ?? false}
                    aria-label={`${
                      shortlistSet?.has(player.player_id)
                        ? t.players.shortlist.savedButton
                        : t.players.shortlist.addButton
                    }: ${getPlayerDisplayName(
                      player.name,
                      player.name_ar,
                      locale,
                      t.common.na,
                    )}`}
                    onClick={() => onToggleShortlist(player.player_id)}
                    className={`min-h-7 rounded-[2px] border px-2 py-0.5 text-[0.6875rem] font-semibold whitespace-nowrap transition-colors ${
                      shortlistSet?.has(player.player_id)
                        ? "border-[var(--accent-maroon)] bg-[var(--accent-maroon)] text-white"
                        : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent-maroon)] hover:text-[var(--accent-maroon)]"
                    }`}
                  >
                    {shortlistSet?.has(player.player_id)
                      ? t.players.shortlist.savedButton
                      : t.players.shortlist.addButton}
                  </button>
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
