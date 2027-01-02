"use client";

import React from "react";
import Link from "next/link";
import { BidiNum, ScorePair } from "@/components/BidiNum";
import { ClubCrest } from "@/components/ClubCrest";
import { useLanguage } from "@/components/LanguageProvider";
import { TacticalPitch } from "@/components/TacticalPitch";
import {
  formatDecimal,
  formatPercent,
  getLocalizedText,
  getPlayerDisplayName,
} from "@/lib/format";
import type {
  ClubRef,
  EnrichedGoalEvent,
  Locale,
  MatchCard,
  MatchTeamQuotaSummary,
} from "@/lib/types";

function CompactQuotaRow({
  club,
  locale,
  teamLabel,
  summary,
  foreignLabel,
  talentedLabel,
  localLabel,
}: {
  club: ClubRef;
  locale: Locale;
  teamLabel: string;
  summary: MatchTeamQuotaSummary;
  foreignLabel: string;
  talentedLabel: string;
  localLabel: string;
}) {
  const total =
    summary.foreign_minutes + summary.talented_minutes + summary.local_minutes;
  const fPct = total > 0 ? (summary.foreign_minutes / total) * 100 : 0;
  const tPct = total > 0 ? (summary.talented_minutes / total) * 100 : 0;
  const lPct = total > 0 ? (summary.local_minutes / total) * 100 : 0;

  return (
    <div className="grid grid-cols-[minmax(5.5rem,auto)_1fr_auto] items-center gap-3 text-xs">
      <span className="inline-flex min-w-0 items-center gap-1.5 font-semibold text-[var(--text-primary)]">
        <ClubCrest club={club} locale={locale} size={16} framed={false} decorative />
        <span className="truncate">{teamLabel}</span>
      </span>

      <div
        dir="ltr"
        className="flex h-1.5 w-full overflow-hidden bg-[var(--border-subtle)]"
        aria-label={`${teamLabel}: ${foreignLabel} ${summary.foreign_minutes}', ${talentedLabel} ${summary.talented_minutes}', ${localLabel} ${summary.local_minutes}'`}
      >
        {fPct > 0 ? (
          <div
            className="h-full bg-[var(--text-primary)]"
            style={{ width: `${fPct}%` }}
          />
        ) : null}
        {tPct > 0 ? (
          <div
            className="h-full bg-[var(--accent-sand)]"
            style={{ width: `${tPct}%` }}
          />
        ) : null}
        {lPct > 0 ? (
          <div
            className="h-full bg-[var(--accent-maroon)]"
            style={{ width: `${lPct}%` }}
          />
        ) : null}
      </div>

      <BidiNum className="shrink-0 whitespace-nowrap text-[0.7rem] text-[var(--text-secondary)]">
        {`${summary.foreign_minutes}' / ${summary.talented_minutes}' / ${summary.local_minutes}'`}
      </BidiNum>
    </div>
  );
}

export function MatchLineups({
  match,
  qslClubIds,
}: {
  match: MatchCard;
  qslClubIds?: string[];
}) {
  const { locale, t } = useLanguage();
  const c = t.matchStudio.card;
  const qslClubSet = qslClubIds ? new Set(qslClubIds) : null;
  const canLinkClub = (clubId: string) =>
    qslClubSet ? qslClubSet.has(clubId) : true;
  const hasPenalties =
    match.score.penalties_home !== null &&
    match.score.penalties_home !== undefined &&
    match.score.penalties_away !== null &&
    match.score.penalties_away !== undefined;
  const homeName = getLocalizedText(match.home_team.name, locale);
  const awayName = getLocalizedText(match.away_team.name, locale);
  const homeShort = getLocalizedText(
    match.home_team.short_name ?? match.home_team.name,
    locale,
  );
  const awayShort = getLocalizedText(
    match.away_team.short_name ?? match.away_team.name,
    locale,
  );
  const titleText = `${homeName} ${t.common.vs} ${awayName}`;

  const homeGoals = match.goals.filter((g) => g.team_id === match.home_team.id);
  const awayGoals = match.goals.filter((g) => g.team_id === match.away_team.id);
  const hasAnyScore = (match.score.home ?? 0) + (match.score.away ?? 0) > 0;

  const formatShotsWithSot = (
    shots: number | null | undefined,
    sot: number | null | undefined,
  ) => {
    if (shots === null || shots === undefined) return t.common.na;
    if (sot === null || sot === undefined) return String(shots);
    return `${shots} (${sot})`;
  };

  const renderOptionalInt = (val: number | null | undefined) =>
    val !== null && val !== undefined ? (
      <BidiNum className="text-[var(--text-primary)]">{val}</BidiNum>
    ) : (
      <span className="text-[var(--text-secondary)]">{t.common.na}</span>
    );

  const renderGoalItem = (g: EnrichedGoalEvent, idx: number, dotColor: string) => (
    <li
      key={`${g.team_id}-${g.minute}-${idx}`}
      className="flex flex-wrap items-center gap-1.5 text-xs"
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 shrink-0 ${dotColor}`}
      />
      <BidiNum className="shrink-0 font-semibold text-[var(--accent-maroon)]">
        {g.display_minute}
      </BidiNum>
      <bdi className="font-medium text-[var(--text-primary)]">
        {getPlayerDisplayName(
          g.scorer_name,
          g.scorer_name_ar,
          locale,
          t.common.na,
        )}
      </bdi>
      {g.is_penalty ? (
        <span className="rounded-[2px] border border-[var(--accent-sand)] px-1 py-0 font-mono text-[0.625rem] font-semibold text-[var(--text-primary)]">
          {c.penaltyTag}
        </span>
      ) : null}
      {g.is_own_goal ? (
        <span className="rounded-[2px] border border-[var(--data-negative)] px-1 py-0 font-mono text-[0.625rem] font-semibold text-[var(--data-negative)]">
          {c.ownGoalTag}
        </span>
      ) : null}
    </li>
  );

  const outcome = match.expected_outcome;
  const quota = match.qfa_quota_match;
  const xgHome =
    match.xg.available && match.xg.home !== null
      ? formatDecimal(match.xg.home, 2)
      : null;
  const xgAway =
    match.xg.available && match.xg.away !== null
      ? formatDecimal(match.xg.away, 2)
      : null;

  return (
    <section
      aria-labelledby="match-summary-heading"
      className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-0"
    >
      {/* LEFT (7 cols): Compact Score/xG, Poisson/xPTS, Advanced Stats, Goal Timeline, QFA 5+2 */}
      <div className="min-w-0 space-y-5 lg:col-span-7 lg:border-e lg:border-[var(--border-subtle)] lg:pe-8">
        {/* Compact Score & xG Header Strip */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5 text-start">
            <ClubCrest
              club={match.home_team}
              locale={locale}
              size={32}
              framed={false}
              fallbackSide="home"
              decorative
            />
            <div className="min-w-0">
              {canLinkClub(match.home_team.id) ? (
                <Link
                  href={`/club/${match.home_team.id}/`}
                  className="block truncate text-sm font-semibold text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors hover:text-[#8A1538] hover:decoration-[#8A1538]"
                >
                  {homeName}
                </Link>
              ) : (
                <span className="block truncate text-sm font-semibold text-[var(--text-primary)]">
                  {homeName}
                </span>
              )}
              <p className="mt-0.5 text-[0.6875rem] text-[var(--text-secondary)]">
                {c.homeTag}
                {match.formation_home ? (
                  <>
                    {" "}
                    · <BidiNum>{match.formation_home}</BidiNum>
                  </>
                ) : null}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-center gap-1">
            <ScorePair
              home={match.score.home}
              away={match.score.away}
              naLabel={t.common.na}
              className="text-2xl font-bold text-[var(--text-primary)]"
            />
            {hasPenalties ? (
              <div className="flex items-center gap-1 text-[0.6875rem] font-semibold text-[var(--accent-maroon)]">
                <span>{t.cups.bracket.penTag}</span>
                <ScorePair
                  home={match.score.penalties_home ?? null}
                  away={match.score.penalties_away ?? null}
                  naLabel={t.common.na}
                />
              </div>
            ) : match.score.went_to_extra_time ? (
              <span className="font-mono text-[0.6875rem] font-semibold text-[var(--text-secondary)]">
                {t.cups.bracket.aetTag}
              </span>
            ) : null}
            <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
              <span className="font-medium">{c.xg}</span>
              <ScorePair
                home={xgHome}
                away={xgAway}
                naLabel={t.common.na}
                className={
                  match.xg.available
                    ? "font-semibold text-[var(--accent-maroon)]"
                    : "text-[var(--text-secondary)]"
                }
              />
            </div>
          </div>

          <div className="flex min-w-0 items-center justify-end gap-2.5 text-end">
            <div className="min-w-0">
              {canLinkClub(match.away_team.id) ? (
                <Link
                  href={`/club/${match.away_team.id}/`}
                  className="block truncate text-sm font-semibold text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors hover:text-[#8A1538] hover:decoration-[#8A1538]"
                >
                  {awayName}
                </Link>
              ) : (
                <span className="block truncate text-sm font-semibold text-[var(--text-primary)]">
                  {awayName}
                </span>
              )}
              <p className="mt-0.5 text-[0.6875rem] text-[var(--text-secondary)]">
                {match.formation_away ? (
                  <>
                    <BidiNum>{match.formation_away}</BidiNum> ·{" "}
                  </>
                ) : null}
                {c.awayTag}
              </p>
            </div>
            <ClubCrest
              club={match.away_team}
              locale={locale}
              size={32}
              framed={false}
              fallbackSide="away"
              decorative
            />
          </div>
        </div>

        {/* Poisson Probabilities & xPTS */}
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <h2
              id="match-summary-heading"
              className="text-xs font-semibold tracking-wide text-[var(--text-primary)] uppercase"
            >
              {c.probabilitiesTitle}
            </h2>
            <span className="text-[0.6875rem] text-[var(--text-secondary)]">
              {c.probabilitiesNote}
              {match.xg.xg_source === "model"
                ? ` · ${t.common.xgModelBadge}`
                : null}
            </span>
          </div>

          {outcome ? (
            <div className="space-y-3 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5">
              <div dir="ltr" className="flex h-2 w-full gap-0.5 bg-[var(--border-subtle)]">
                <div
                  className="h-full bg-[var(--accent-maroon)]"
                  style={{ width: `${Math.max(0, outcome.win_prob_home * 100)}%` }}
                />
                <div
                  className="h-full bg-[var(--border-strong)]"
                  style={{ width: `${Math.max(0, outcome.draw_prob * 100)}%` }}
                />
                <div
                  className="h-full bg-[var(--accent-sand)]"
                  style={{ width: `${Math.max(0, outcome.win_prob_away * 100)}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-4 text-xs">
                <div className="text-start">
                  <p className="text-[0.6875rem] text-[var(--text-secondary)]">
                    {c.winProb} ({c.homeTag})
                  </p>
                  <div className="mt-1 flex flex-col items-start gap-0.5">
                    <BidiNum className="text-sm font-bold text-[var(--accent-maroon)]">
                      {formatPercent(outcome.win_prob_home * 100, 1)}
                    </BidiNum>
                    <span className="text-[0.6875rem] text-[var(--text-secondary)]">
                      {c.xpts}{" "}
                      <BidiNum className="font-semibold text-[var(--text-primary)]">
                        {formatDecimal(outcome.xpts_home, 2)}
                      </BidiNum>
                    </span>
                  </div>
                </div>

                <div className="text-center">
                  <p className="text-[0.6875rem] text-[var(--text-secondary)]">
                    {c.drawProb}
                  </p>
                  <BidiNum className="mt-1 inline-block text-sm font-bold text-[var(--text-primary)]">
                    {formatPercent(outcome.draw_prob * 100, 1)}
                  </BidiNum>
                </div>

                <div className="text-end">
                  <p className="text-[0.6875rem] text-[var(--text-secondary)]">
                    {c.winProb} ({c.awayTag})
                  </p>
                  <div className="mt-1 flex flex-col items-end gap-0.5">
                    <BidiNum className="text-sm font-bold text-[var(--text-primary)]">
                      {formatPercent(outcome.win_prob_away * 100, 1)}
                    </BidiNum>
                    <span className="text-[0.6875rem] text-[var(--text-secondary)]">
                      {c.xpts}{" "}
                      <BidiNum className="font-semibold text-[var(--text-primary)]">
                        {formatDecimal(outcome.xpts_away, 2)}
                      </BidiNum>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-[2px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 text-center text-xs text-[var(--text-secondary)]">
              {c.probabilitiesUnavailable} · {t.common.na}
            </div>
          )}
        </div>

        {/* Advanced Stats Table */}
        <div className="overflow-x-auto border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <table className="w-full min-w-[18rem] border-collapse text-xs sm:text-[0.8125rem]">
            <caption className="sr-only">{titleText}</caption>
            <thead>
              <tr className="border-b border-[var(--text-primary)] bg-[var(--bg-canvas)] text-[0.7rem] text-[var(--text-secondary)]">
                <th scope="col" className="px-3 py-2 text-start font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <ClubCrest
                      club={match.home_team}
                      locale={locale}
                      size={16}
                      framed={false}
                      fallbackSide="home"
                      decorative
                    />
                    <span>{homeShort}</span>
                  </span>
                </th>
                <th scope="col" className="px-2 py-2 text-center font-medium">
                  {t.matchStudio.dataSummaryHeading}
                </th>
                <th scope="col" className="px-3 py-2 text-end font-semibold">
                  <span className="inline-flex items-center justify-end gap-1.5">
                    <span>{awayShort}</span>
                    <ClubCrest
                      club={match.away_team}
                      locale={locale}
                      size={16}
                      framed={false}
                      fallbackSide="away"
                      decorative
                    />
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              <tr>
                <td className="px-3 py-2 text-start">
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
                  className="px-2 py-2 text-center text-xs font-medium text-[var(--text-secondary)]"
                >
                  {c.shots} ({c.shotsOnTarget})
                </th>
                <td className="px-3 py-2 text-end">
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
                <td className="px-3 py-2 text-start">
                  {renderOptionalInt(match.stats?.big_chances_home)}
                </td>
                <th
                  scope="row"
                  className="px-2 py-2 text-center text-xs font-medium text-[var(--text-secondary)]"
                >
                  {c.bigChances}
                </th>
                <td className="px-3 py-2 text-end">
                  {renderOptionalInt(match.stats?.big_chances_away)}
                </td>
              </tr>
              <tr>
                <td className="px-3 py-2 text-start">
                  {renderOptionalInt(match.stats?.shots_inside_box_home)}
                </td>
                <th
                  scope="row"
                  className="px-2 py-2 text-center text-xs font-medium text-[var(--text-secondary)]"
                >
                  {c.shotsInsideBox}
                </th>
                <td className="px-3 py-2 text-end">
                  {renderOptionalInt(match.stats?.shots_inside_box_away)}
                </td>
              </tr>
              <tr>
                <td className="px-3 py-2 text-start">
                  {renderOptionalInt(match.stats?.passes_final_third_home)}
                </td>
                <th
                  scope="row"
                  className="px-2 py-2 text-center text-xs font-medium text-[var(--text-secondary)]"
                >
                  {c.passesFinalThird}
                </th>
                <td className="px-3 py-2 text-end">
                  {renderOptionalInt(match.stats?.passes_final_third_away)}
                </td>
              </tr>
              <tr>
                <td className="px-3 py-2 text-start">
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
                  className="px-2 py-2 text-center text-xs font-medium text-[var(--text-secondary)]"
                >
                  {c.possession}
                </th>
                <td className="px-3 py-2 text-end">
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
            </tbody>
          </table>
        </div>

        {/* Goal Timeline */}
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-xs font-semibold tracking-wide text-[var(--text-primary)] uppercase">
              {c.goalTimeline}
            </h2>
            <span
              dir="ltr"
              className="font-mono text-[0.6875rem] text-[var(--text-secondary)]"
            >
              0&apos; · 45&apos; · 90&apos;+
            </span>
          </div>

          {match.goals.length === 0 ? (
            <div className="rounded-[2px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 text-center text-xs text-[var(--text-secondary)]">
              {hasAnyScore ? c.goalsUnavailable : c.noGoals}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 sm:grid-cols-2">
              <ul className="space-y-1.5">
                {homeGoals.length > 0 ? (
                  homeGoals.map((g, i) =>
                    renderGoalItem(g, i, "bg-[var(--accent-maroon)]"),
                  )
                ) : (
                  <li className="text-xs text-[var(--text-secondary)]">–</li>
                )}
              </ul>
              <ul className="space-y-1.5 sm:border-s sm:border-[var(--border-subtle)] sm:ps-3">
                {awayGoals.length > 0 ? (
                  awayGoals.map((g, i) =>
                    renderGoalItem(g, i, "bg-[var(--accent-sand)]"),
                  )
                ) : (
                  <li className="text-xs text-[var(--text-secondary)]">–</li>
                )}
              </ul>
            </div>
          )}
        </div>

        {/* QFA 5+2 Match Quota */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xs font-semibold tracking-wide text-[var(--text-primary)] uppercase">
              {c.quotaBandTitle}
            </h2>
            <div className="flex items-center gap-3 text-[0.6875rem] text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 bg-[var(--text-primary)]"
                />
                {c.quotaForeign}
              </span>
              <span className="inline-flex items-center gap-1">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 bg-[var(--accent-sand)]"
                />
                {c.quotaTalented}
              </span>
              <span className="inline-flex items-center gap-1">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 bg-[var(--accent-maroon)]"
                />
                {c.quotaLocal}
              </span>
            </div>
          </div>

          {quota.available && quota.home && quota.away ? (
            <div className="space-y-2.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
              <CompactQuotaRow
                club={match.home_team}
                locale={locale}
                teamLabel={homeShort}
                summary={quota.home}
                foreignLabel={c.quotaForeign}
                talentedLabel={c.quotaTalented}
                localLabel={c.quotaLocal}
              />
              <CompactQuotaRow
                club={match.away_team}
                locale={locale}
                teamLabel={awayShort}
                summary={quota.away}
                foreignLabel={c.quotaForeign}
                talentedLabel={c.quotaTalented}
                localLabel={c.quotaLocal}
              />
            </div>
          ) : (
            <div className="rounded-[2px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 text-center text-xs text-[var(--text-secondary)]">
              {c.quotaUnavailable} · {t.common.na}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT (5 cols): Tactical Pitch 11v11 immediately visible without clicking */}
      <div className="min-w-0 space-y-3 border-t border-[var(--border-subtle)] pt-6 lg:col-span-5 lg:border-t-0 lg:ps-8 lg:pt-0">
        <div>
          <h2
            id="match-lineups-heading"
            className="font-editorial text-lg font-semibold text-[var(--text-primary)]"
          >
            {t.matchStudio.lineups.heading}
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            {t.matchStudio.lineups.subheading}
          </p>
        </div>

        <div className="mx-auto max-w-[29rem]">
          <TacticalPitch
            homeTeam={match.home_team}
            awayTeam={match.away_team}
            lineups={match.lineups}
            locale={locale}
          />
        </div>
      </div>
    </section>
  );
}
