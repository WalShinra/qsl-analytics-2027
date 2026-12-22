"use client";

import React from "react";
import Link from "next/link";
import { BidiNum } from "@/components/BidiNum";
import { useLanguage } from "@/components/LanguageProvider";
import { TacticalPitch } from "@/components/TacticalPitch";
import {
  formatDateTime,
  formatDecimal,
  formatPercent,
  getLocalizedText,
} from "@/lib/format";
import type { MatchCard } from "@/lib/types";

export function MatchLineups({ match }: { match: MatchCard }) {
  const { locale, t } = useLanguage();
  const titleText = `${getLocalizedText(match.home_team.name, locale)} ${t.common.vs} ${getLocalizedText(match.away_team.name, locale)}`;

  const formatShotsWithSot = (
    shots: number | null | undefined,
    sot: number | null | undefined,
  ) => {
    if (shots === null || shots === undefined) return t.common.na;
    if (sot === null || sot === undefined) return String(shots);
    return `${shots} (${sot})`;
  };

  const formatQuotaMinutes = (
    q: NonNullable<MatchCard["qfa_quota_match"]["home"]> | null,
  ) => {
    if (!q) return t.common.na;
    return `${q.foreign_minutes}' / ${q.talented_minutes}' / ${q.local_minutes}'`;
  };

  const renderOptionalInt = (val: number | null | undefined) =>
    val !== null && val !== undefined ? (
      <BidiNum className="text-[var(--text-primary)]">{val}</BidiNum>
    ) : (
      <span className="text-[var(--text-secondary)]">{t.common.na}</span>
    );

  return (
    <section
      aria-labelledby="match-lineups-heading"
      className="border-t border-[var(--border-subtle)] pt-8"
    >
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-0">
        {/* Tactical Pitch 11v11 (7 cols) */}
        <div className="min-w-0 space-y-4 lg:col-span-7 lg:border-e lg:border-[var(--border-subtle)] lg:pe-8">
          <div>
            <h2
              id="match-lineups-heading"
              className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
            >
              {t.matchStudio.lineups.heading}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {t.matchStudio.lineups.subheading}
            </p>
          </div>

          <div className="mx-auto max-w-[34rem] lg:mx-0">
            <TacticalPitch
              homeTeam={match.home_team}
              awayTeam={match.away_team}
              lineups={match.lineups}
              locale={locale}
            />
          </div>
        </div>

        {/* Enriched Match Key Stats Summary (5 cols) */}
        <div className="min-w-0 space-y-4 border-t border-[var(--border-subtle)] pt-8 lg:col-span-5 lg:border-t-0 lg:ps-8 lg:pt-0">
          <div className="flex flex-col gap-2">
            <div>
              <h2
                id="match-summary-heading"
                className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
              >
                {t.matchStudio.dataSummaryHeading}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {t.matchStudio.dataSummarySubheading}
              </p>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
              <Link
                href={`/club/${match.home_team.id}/`}
                className="font-semibold text-[var(--accent-maroon)] underline-offset-4 hover:underline"
              >
                {getLocalizedText(match.home_team.name, locale)} ·{" "}
                {t.matchStudio.viewClubProfile}
              </Link>
              <Link
                href={`/club/${match.away_team.id}/`}
                className="font-semibold text-[var(--accent-maroon)] underline-offset-4 hover:underline"
              >
                {getLocalizedText(match.away_team.name, locale)} ·{" "}
                {t.matchStudio.viewClubProfile}
              </Link>
            </div>
          </div>

          <div className="overflow-x-auto border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <table className="w-full min-w-[18rem] border-collapse text-sm">
              <caption className="sr-only">{titleText}</caption>
              <thead>
                <tr className="border-b border-[var(--text-primary)] bg-[var(--bg-canvas)] text-xs text-[var(--text-secondary)]">
                  <th scope="col" className="px-3 py-2.5 text-start font-semibold">
                    {getLocalizedText(match.home_team.name, locale)}
                  </th>
                  <th scope="col" className="px-2 py-2.5 text-center font-medium">
                    <BidiNum>
                      {formatDateTime(match.kickoff_utc, locale)}
                    </BidiNum>
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-end font-semibold">
                    {getLocalizedText(match.away_team.name, locale)}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                <tr>
                  <td className="px-3 py-2.5 text-start font-bold text-[var(--text-primary)]">
                    {match.score.home !== null ? (
                      <BidiNum>{match.score.home}</BidiNum>
                    ) : (
                      <span className="font-normal text-[var(--text-secondary)]">
                        {t.common.na}
                      </span>
                    )}
                  </td>
                  <th
                    scope="row"
                    className="px-2 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {t.dashboard.matches.scoreLabel}
                  </th>
                  <td className="px-3 py-2.5 text-end font-bold text-[var(--text-primary)]">
                    {match.score.away !== null ? (
                      <BidiNum>{match.score.away}</BidiNum>
                    ) : (
                      <span className="font-normal text-[var(--text-secondary)]">
                        {t.common.na}
                      </span>
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-2.5 text-start">
                    {match.xg.available ? (
                      <BidiNum className="font-semibold text-[var(--text-primary)]">
                        {formatDecimal(match.xg.home, 2)}
                      </BidiNum>
                    ) : (
                      <span className="text-[var(--text-secondary)]">
                        {t.common.na}
                      </span>
                    )}
                  </td>
                  <th
                    scope="row"
                    className="px-2 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {t.matchStudio.card.xg}
                  </th>
                  <td className="px-3 py-2.5 text-end">
                    {match.xg.available ? (
                      <BidiNum className="font-semibold text-[var(--text-primary)]">
                        {formatDecimal(match.xg.away, 2)}
                      </BidiNum>
                    ) : (
                      <span className="text-[var(--text-secondary)]">
                        {t.common.na}
                      </span>
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-2.5 text-start">
                    {match.stats?.shots_home !== null &&
                    match.stats?.shots_home !== undefined ? (
                      <BidiNum className="text-[var(--text-primary)]">
                        {formatShotsWithSot(
                          match.stats.shots_home,
                          match.stats.shots_on_target_home,
                        )}
                      </BidiNum>
                    ) : (
                      <span className="text-[var(--text-secondary)]">
                        {t.common.na}
                      </span>
                    )}
                  </td>
                  <th
                    scope="row"
                    className="px-2 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {t.matchStudio.card.shots} ({t.matchStudio.card.shotsOnTarget})
                  </th>
                  <td className="px-3 py-2.5 text-end">
                    {match.stats?.shots_away !== null &&
                    match.stats?.shots_away !== undefined ? (
                      <BidiNum className="text-[var(--text-primary)]">
                        {formatShotsWithSot(
                          match.stats.shots_away,
                          match.stats.shots_on_target_away,
                        )}
                      </BidiNum>
                    ) : (
                      <span className="text-[var(--text-secondary)]">
                        {t.common.na}
                      </span>
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-2.5 text-start">
                    {renderOptionalInt(match.stats?.big_chances_home)}
                  </td>
                  <th
                    scope="row"
                    className="px-2 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {t.matchStudio.card.bigChances}
                  </th>
                  <td className="px-3 py-2.5 text-end">
                    {renderOptionalInt(match.stats?.big_chances_away)}
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-2.5 text-start">
                    {renderOptionalInt(match.stats?.shots_inside_box_home)}
                  </td>
                  <th
                    scope="row"
                    className="px-2 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {t.matchStudio.card.shotsInsideBox}
                  </th>
                  <td className="px-3 py-2.5 text-end">
                    {renderOptionalInt(match.stats?.shots_inside_box_away)}
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-2.5 text-start">
                    {renderOptionalInt(match.stats?.passes_final_third_home)}
                  </td>
                  <th
                    scope="row"
                    className="px-2 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {t.matchStudio.card.passesFinalThird}
                  </th>
                  <td className="px-3 py-2.5 text-end">
                    {renderOptionalInt(match.stats?.passes_final_third_away)}
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-2.5 text-start">
                    {match.stats?.possession_home !== null &&
                    match.stats?.possession_home !== undefined ? (
                      <BidiNum className="text-[var(--text-primary)]">
                        {formatPercent(match.stats.possession_home, 1)}
                      </BidiNum>
                    ) : (
                      <span className="text-[var(--text-secondary)]">
                        {t.common.na}
                      </span>
                    )}
                  </td>
                  <th
                    scope="row"
                    className="px-2 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {t.matchStudio.card.possession}
                  </th>
                  <td className="px-3 py-2.5 text-end">
                    {match.stats?.possession_away !== null &&
                    match.stats?.possession_away !== undefined ? (
                      <BidiNum className="text-[var(--text-primary)]">
                        {formatPercent(match.stats.possession_away, 1)}
                      </BidiNum>
                    ) : (
                      <span className="text-[var(--text-secondary)]">
                        {t.common.na}
                      </span>
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-2.5 text-start">
                    {match.expected_outcome ? (
                      <BidiNum className="text-xs font-semibold text-[var(--text-primary)]">
                        {`${formatDecimal(match.expected_outcome.xpts_home, 2)} (${formatPercent(match.expected_outcome.win_prob_home * 100, 1)})`}
                      </BidiNum>
                    ) : (
                      <span className="text-[var(--text-secondary)]">
                        {t.common.na}
                      </span>
                    )}
                  </td>
                  <th
                    scope="row"
                    className="px-2 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {t.matchStudio.card.xpts} / {t.matchStudio.card.winProb}
                  </th>
                  <td className="px-3 py-2.5 text-end">
                    {match.expected_outcome ? (
                      <BidiNum className="text-xs font-semibold text-[var(--text-primary)]">
                        {`${formatDecimal(match.expected_outcome.xpts_away, 2)} (${formatPercent(match.expected_outcome.win_prob_away * 100, 1)})`}
                      </BidiNum>
                    ) : (
                      <span className="text-[var(--text-secondary)]">
                        {t.common.na}
                      </span>
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-2.5 text-start">
                    {match.qfa_quota_match.available ? (
                      <BidiNum className="text-xs text-[var(--text-primary)]">
                        {formatQuotaMinutes(match.qfa_quota_match.home)}
                      </BidiNum>
                    ) : (
                      <span className="text-xs text-[var(--text-secondary)]">
                        {t.common.na}
                      </span>
                    )}
                  </td>
                  <th
                    scope="row"
                    className="px-2 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {`${t.matchStudio.card.quotaForeign} / ${t.matchStudio.card.quotaTalented} / ${t.matchStudio.card.quotaLocal}`}
                  </th>
                  <td className="px-3 py-2.5 text-end">
                    {match.qfa_quota_match.available ? (
                      <BidiNum className="text-xs text-[var(--text-primary)]">
                        {formatQuotaMinutes(match.qfa_quota_match.away)}
                      </BidiNum>
                    ) : (
                      <span className="text-xs text-[var(--text-secondary)]">
                        {t.common.na}
                      </span>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
