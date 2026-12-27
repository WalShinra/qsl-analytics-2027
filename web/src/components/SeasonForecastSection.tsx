"use client";

import React from "react";
import Link from "next/link";
import { BidiNum } from "@/components/BidiNum";
import { ClubCrest } from "@/components/ClubCrest";
import { useLanguage } from "@/components/LanguageProvider";
import {
  formatDecimal,
  formatPercent,
  getLocalizedText,
} from "@/lib/format";
import type { ClubRef, ClubStanding, SeasonForecast } from "@/lib/types";

function fdrPillClass(tier: 1 | 2 | 3 | 4 | 5): string {
  if (tier >= 5) {
    return "border-[#8A1538] bg-[#FAF8F5] text-[#8A1538] font-semibold";
  }
  if (tier === 4) {
    return "border-[#B8935A] bg-[#FAF8F5] text-[#181414] font-semibold";
  }
  if (tier === 3) {
    return "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]";
  }
  return "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]";
}

export function SeasonForecastSection({
  forecast,
  standings,
}: {
  forecast?: SeasonForecast | null;
  standings: ClubStanding[];
}) {
  const { locale, t } = useLanguage();
  const fc = t.dashboard.forecast;

  if (!forecast || forecast.clubs.length === 0) {
    return null;
  }

  const clubMap = new Map<string, ClubRef>();
  for (const s of standings) {
    clubMap.set(s.club_id, {
      id: s.club_id,
      name: s.name,
      short_name: s.short_name,
      logo_url: s.logo_url ?? `/logos/${s.club_id}.png`,
    });
  }

  return (
    <section
      aria-labelledby="season-forecast-heading"
      data-testid="season-forecast-section"
      className="min-w-0 space-y-4 border-t border-[var(--border-subtle)] pt-8"
    >
      <div className="space-y-1">
        <h2
          id="season-forecast-heading"
          className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
        >
          {fc.heading}
        </h2>
        <p className="max-w-[76ch] text-xs leading-relaxed text-[var(--text-secondary)]">
          {fc.subheading}
        </p>
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-labelledby="season-forecast-heading"
        className="standings-wrapper border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]"
      >
        <table className="standings-table text-xs sm:text-[0.8125rem]">
          <thead>
            <tr className="border-b border-[var(--text-primary)] bg-[var(--bg-canvas)] text-[0.7rem] font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
              <th scope="col" className="w-8 px-2 py-2.5 text-end">
                #
              </th>
              <th
                scope="col"
                className="sticky-club-cell px-2.5 py-2.5 text-start"
              >
                {fc.colClub}
              </th>
              <th scope="col" className="px-2 py-2.5 text-end whitespace-nowrap">
                {fc.colCurrentPts}
              </th>
              <th scope="col" className="px-2.5 py-2.5 text-end whitespace-nowrap">
                {fc.colProjPts}
              </th>
              <th scope="col" className="px-2 py-2.5 text-end whitespace-nowrap">
                {fc.colRange}
              </th>
              <th scope="col" className="px-2.5 py-2.5 text-end whitespace-nowrap">
                {fc.colTitle}
              </th>
              <th scope="col" className="px-2.5 py-2.5 text-end whitespace-nowrap">
                {fc.colTop3}
              </th>
              <th scope="col" className="px-2.5 py-2.5 text-end whitespace-nowrap">
                {fc.colBottom2}
              </th>
              <th scope="col" className="px-2 py-2.5 text-end whitespace-nowrap">
                {fc.colFdr}
              </th>
              <th scope="col" className="px-2.5 py-2.5 text-start whitespace-nowrap">
                {fc.colUpcoming}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {forecast.clubs.map((row, idx) => {
              const ref: ClubRef = clubMap.get(row.club_id) ?? {
                id: row.club_id,
                name: { ar: row.club_id, en: row.club_id, fr: row.club_id },
                short_name: null,
                logo_url: `/logos/${row.club_id}.png`,
              };
              const titleW = Math.max(0, Math.min(100, row.title_prob_pct));
              const top3W = Math.max(0, Math.min(100, row.top3_prob_pct));
              const bot2W = Math.max(0, Math.min(100, row.bottom2_prob_pct));

              return (
                <tr key={`fc-${row.club_id}`}>
                  <td className="px-2 py-2.5 text-end text-xs text-[var(--text-secondary)]">
                    <BidiNum>{idx + 1}</BidiNum>
                  </td>
                  <th
                    scope="row"
                    className="sticky-club-cell px-2.5 py-2.5 text-start font-normal"
                  >
                    <Link
                      href={`/club/${row.club_id}/`}
                      className="inline-flex items-center gap-2 font-semibold text-[var(--text-primary)] hover:text-[#8A1538] hover:underline"
                    >
                      <ClubCrest
                        club={ref}
                        locale={locale}
                        size={20}
                        framed={false}
                        decorative
                      />
                      <span className="truncate">
                        {getLocalizedText(ref.name, locale)}
                      </span>
                    </Link>
                  </th>
                  <td className="px-2 py-2.5 text-end text-[var(--text-secondary)]">
                    <BidiNum>{row.current_points}</BidiNum>
                  </td>
                  <td className="px-2.5 py-2.5 text-end font-bold text-[var(--text-primary)]">
                    <BidiNum>{formatDecimal(row.projected_points_mean, 1)}</BidiNum>
                  </td>
                  <td className="px-2 py-2.5 text-end text-xs whitespace-nowrap text-[var(--text-secondary)]">
                    <BidiNum>
                      {`${row.projected_points_p10}–${row.projected_points_p90}`}
                    </BidiNum>
                  </td>
                  <td className="px-2.5 py-2.5 text-end">
                    <div className="inline-flex min-w-[3.75rem] flex-col items-end gap-1">
                      <BidiNum
                        className={
                          row.title_prob_pct >= 5
                            ? "font-bold text-[var(--accent-maroon)]"
                            : "text-[var(--text-secondary)]"
                        }
                      >
                        {formatPercent(row.title_prob_pct, 1)}
                      </BidiNum>
                      <div
                        dir="ltr"
                        aria-hidden="true"
                        className="h-[3px] w-full bg-[var(--border-subtle)]"
                      >
                        <div
                          className="h-full bg-[var(--accent-maroon)]"
                          style={{ width: `${titleW}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-2.5 py-2.5 text-end">
                    <div className="inline-flex min-w-[3.75rem] flex-col items-end gap-1">
                      <BidiNum className="font-semibold text-[var(--text-primary)]">
                        {formatPercent(row.top3_prob_pct, 1)}
                      </BidiNum>
                      <div
                        dir="ltr"
                        aria-hidden="true"
                        className="h-[3px] w-full bg-[var(--border-subtle)]"
                      >
                        <div
                          className="h-full bg-[var(--accent-sand)]"
                          style={{ width: `${top3W}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-2.5 py-2.5 text-end">
                    <div className="inline-flex min-w-[3.75rem] flex-col items-end gap-1">
                      <BidiNum
                        className={
                          row.bottom2_prob_pct >= 15
                            ? "font-semibold text-[var(--data-negative)]"
                            : "text-[var(--text-secondary)]"
                        }
                      >
                        {formatPercent(row.bottom2_prob_pct, 1)}
                      </BidiNum>
                      <div
                        dir="ltr"
                        aria-hidden="true"
                        className="h-[3px] w-full bg-[var(--border-subtle)]"
                      >
                        <div
                          className="h-full bg-[var(--data-negative)]"
                          style={{ width: `${bot2W}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-2 py-2.5 text-end font-semibold text-[var(--text-primary)]">
                    {row.fdr_next_5 !== null && row.fdr_next_5 !== undefined ? (
                      <BidiNum>{formatDecimal(row.fdr_next_5, 2)}</BidiNum>
                    ) : (
                      <span className="text-xs text-[var(--text-secondary)]">
                        {t.common.na}
                      </span>
                    )}
                  </td>
                  <td className="px-2.5 py-2.5 text-start">
                    <div className="flex flex-nowrap items-center gap-1">
                      {row.upcoming.map((up) => {
                        const oppLabel = getLocalizedText(
                          up.opponent_short_name ?? up.opponent_name,
                          locale,
                        );
                        const venueBadge = up.is_home
                          ? fc.homeBadge
                          : fc.awayBadge;
                        return (
                          <Link
                            key={up.match_id}
                            href={`/match/${up.match_id}/`}
                            title={`R${up.round_number} · ${getLocalizedText(up.opponent_name, locale)}`}
                            className={`inline-flex shrink-0 items-center gap-1 rounded-[2px] border px-1.5 py-0.5 text-[0.65rem] whitespace-nowrap transition-colors hover:border-[#8A1538] ${fdrPillClass(up.difficulty_tier)}`}
                          >
                            <span className="opacity-75">{venueBadge}</span>
                            <span>{oppLabel}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="text-[0.6875rem] text-[var(--text-secondary)]">
        {fc.fdrLegend}
      </p>
    </section>
  );
}
