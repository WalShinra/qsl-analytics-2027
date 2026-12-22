"use client";

import React from "react";
import Link from "next/link";
import { BidiNum } from "@/components/BidiNum";
import { useLanguage } from "@/components/LanguageProvider";
import { formatDecimal, getLocalizedText } from "@/lib/format";
import type { SortKey } from "@/lib/players";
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
  sort,
  onSortChange,
  onReset,
}: {
  players: PlayerStat[];
  sort: SortKey;
  onSortChange: (next: SortKey) => void;
  onReset: () => void;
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
    <div className="standings-wrapper border-y border-[var(--border-subtle)]">
      <table className="standings-table text-sm">
        <caption className="sr-only">{t.players.title}</caption>
        <thead>
          <tr className="text-xs text-[var(--text-secondary)]">
            <th
              scope="col"
              className="w-10 px-2.5 py-2.5 text-end font-semibold"
            >
              {t.players.columns.rank}
            </th>
            <th
              scope="col"
              className="sticky-club-cell px-3 py-2.5 text-start font-semibold"
            >
              {t.players.columns.player}
            </th>
            <th
              scope="col"
              className="px-3 py-2.5 text-end font-semibold whitespace-nowrap"
            >
              {t.players.columns.played}
            </th>
            <th
              scope="col"
              className="px-3 py-2.5 text-end font-semibold whitespace-nowrap"
            >
              {t.players.columns.minutes}
            </th>
            {sortableHeader("goals", t.players.columns.goals)}
            {sortableHeader("assists", t.players.columns.assists)}
            {sortableHeader("impact90", t.players.columns.impact90)}
            {sortableHeader("bench", t.players.columns.bench)}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-subtle)]">
          {players.map((player, idx) => (
            <tr key={`${player.player_id}-${player.club_id}`}>
              <td className="px-2.5 py-2.5 text-end text-xs text-[var(--text-secondary)]">
                <BidiNum>{idx + 1}</BidiNum>
              </td>
              <th
                scope="row"
                className="sticky-club-cell max-w-[14rem] px-3 py-2.5 text-start font-normal"
              >
                <div className="flex items-center gap-2">
                  <bdi className="truncate text-sm font-semibold text-[var(--text-primary)]">
                    {player.name}
                  </bdi>
                  <CategoryBadge
                    category={player.category}
                    qatLabel={t.players.badge.qat}
                    u21Label={t.players.badge.u21}
                  />
                </div>
                <Link
                  href={`/club/${player.club_id}/`}
                  className="block truncate text-xs text-[var(--text-secondary)] hover:text-[var(--accent-maroon)] hover:underline"
                >
                  {getLocalizedText(player.club_name, locale)}
                </Link>
              </th>
              <td className="px-3 py-2.5 text-end text-[0.8125rem] text-[var(--text-primary)]">
                <BidiNum>{player.matches_played}</BidiNum>
              </td>
              <td className="px-3 py-2.5 text-end text-[0.8125rem] text-[var(--text-primary)]">
                <BidiNum>{player.minutes_played}</BidiNum>
              </td>
              <td className="px-3 py-2.5 text-end text-[0.8125rem] text-[var(--text-primary)]">
                <BidiNum>{player.goals}</BidiNum>
              </td>
              <td className="px-3 py-2.5 text-end text-[0.8125rem] text-[var(--text-primary)]">
                <BidiNum>{player.assists}</BidiNum>
              </td>
              <td className="px-3 py-2.5 text-end text-[0.8125rem] font-semibold text-[var(--text-primary)]">
                <BidiNum className="font-semibold text-[var(--accent-maroon)]">
                  {formatDecimal(player.gi_per_90, 2)}
                </BidiNum>
              </td>
              <td className="px-3 py-2.5 text-end text-[0.8125rem] text-[var(--text-primary)]">
                <BidiNum className="font-medium">
                  {player.sub_goal_involvements}
                </BidiNum>{" "}
                <BidiNum className="text-xs text-[var(--text-secondary)]">
                  {`(${player.sub_appearances})`}
                </BidiNum>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
