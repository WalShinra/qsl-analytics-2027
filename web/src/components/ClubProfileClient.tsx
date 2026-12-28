"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { BidiNum } from "@/components/BidiNum";
import { ClubCrest } from "@/components/ClubCrest";
import { ClubTacticalBlueprintSection } from "@/components/ClubTacticalBlueprintSection";
import { ClubXgTrendChart } from "@/components/ClubXgTrendChart";
import { DeltaBadge } from "@/components/DeltaBadge";
import { GoalIntervalsChart } from "@/components/GoalIntervalsChart";
import { useLanguage } from "@/components/LanguageProvider";
import { MatchCardView } from "@/components/MatchCardView";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { PlayerLink } from "@/components/PlayerLink";
import { QfaQuotaSection } from "@/components/QfaQuotaSection";
import {
  formatDecimal,
  formatPercent,
  getLocalizedText,
  getPlayerDisplayName,
} from "@/lib/format";
import type {
  ClubForecastRow,
  ClubProfile,
  LocalizedText,
  MatchCard,
  PlayerStat,
  QfaQuotaRule,
} from "@/lib/types";

export interface ClubNavOption {
  club_id: string;
  name: LocalizedText;
}

export function ClubProfileClient({
  club,
  allClubs,
  qfaRule,
  clubMatches,
  clubPlayers = [],
  clubForecast = null,
}: {
  club: ClubProfile | null;
  allClubs: ClubNavOption[];
  qfaRule: QfaQuotaRule;
  clubMatches: MatchCard[];
  clubPlayers?: PlayerStat[];
  clubForecast?: ClubForecastRow | null;
}) {
  const { locale, t } = useLanguage();
  const router = useRouter();

  if (!club) {
    return (
      <div className="mx-auto max-w-2xl space-y-8">
        <nav aria-label="Breadcrumb" className="text-xs text-[var(--text-secondary)]">
          <Link
            href="/"
            className="font-medium text-[var(--accent-maroon)] underline-offset-4 hover:underline"
          >
            {t.common.backToDashboard}
          </Link>
        </nav>

        <section className="editorial-panel rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] border-s-[var(--accent-maroon)] bg-[var(--bg-surface)] p-6 sm:p-8">
          <h1 className="font-editorial text-2xl font-semibold text-[var(--text-primary)]">
            {t.club.unavailable.title}
          </h1>
          <p className="mt-3 max-w-[64ch] text-sm leading-relaxed text-[var(--text-secondary)]">
            {t.club.unavailable.body}
          </p>
          <p className="mt-2 max-w-[64ch] text-xs text-[var(--text-secondary)]">
            {t.club.unavailable.emptyHint}
          </p>

          {/* Clean single-line typographic N/A summary (no KPI card grid) */}
          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-[var(--border-subtle)] pt-5 sm:grid-cols-4">
            {[
              t.club.rankLabel,
              t.club.xRankLabel,
              t.club.pointsLabel,
              t.club.xptsLabel,
            ].map((label) => (
              <div key={label}>
                <dt className="text-[0.7rem] font-medium text-[var(--text-secondary)] uppercase tracking-wide">
                  {label}
                </dt>
                <dd className="mt-1 text-lg font-semibold text-[var(--text-secondary)]">
                  <span>{t.common.na}</span>
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-[var(--border-subtle)] pt-4 text-xs">
            <Link
              href="/"
              className="font-semibold text-[var(--accent-maroon)] underline decoration-[var(--accent-maroon)]/50 underline-offset-4 hover:text-[var(--accent-maroon-hover)]"
            >
              {t.common.backToDashboard}
            </Link>
            <Link
              href="/methodology/"
              className="font-medium text-[var(--text-secondary)] underline-offset-4 hover:text-[var(--text-primary)] hover:underline"
            >
              {t.common.readMethodology}
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const bench = club.bench_impact;
  const gameState = club.game_state;
  const split = club.home_away_split ?? null;
  const tacSummary = club.tactical_summary ?? null;
  const totalCleanSheets =
    tacSummary?.clean_sheets ??
    (split ? split.home.clean_sheets + split.away.clean_sheets : null);
  const bigChancesPerMatch =
    tacSummary?.big_chances_per_match ?? club.big_chances_per_match ?? null;
  const passesFinalThirdPerMatch =
    tacSummary?.passes_final_third_per_match ??
    club.passes_final_third_per_match ??
    null;
  const benchRatio =
    bench && bench.bench_appearances > 0
      ? bench.bench_goal_involvements / bench.bench_appearances
      : null;
  const ppmScoredFirst =
    gameState && gameState.matches_scored_first > 0
      ? gameState.points_after_scoring_first / gameState.matches_scored_first
      : null;
  const ppmConcededFirst =
    gameState && gameState.matches_conceded_first > 0
      ? gameState.points_after_conceding_first /
        gameState.matches_conceded_first
      : null;

  return (
    <div className="space-y-8">
      {/* Breadcrumb + Club Switcher + A4 Tactical Brief Print */}
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]"
        >
          <Link
            href="/"
            className="hover:text-[var(--accent-maroon)] hover:underline"
          >
            {t.nav.dashboard}
          </Link>
          <span aria-hidden="true" className="text-[var(--border-strong)]">
            /
          </span>
          <Link
            href="/clubs/"
            className="hover:text-[var(--accent-maroon)] hover:underline"
          >
            {t.club.breadcrumb}
          </Link>
          <span aria-hidden="true" className="text-[var(--border-strong)]">
            /
          </span>
          <span className="font-semibold text-[var(--text-primary)]">
            {getLocalizedText(club.name, locale)}
          </span>
        </nav>

        <div className="flex flex-wrap items-center gap-3">
          {allClubs.length > 1 ? (
            <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <span>{t.club.switcherLabel}</span>
              <select
                value={club.club_id}
                onChange={(e) => router.push(`/club/${e.target.value}/`)}
                className="min-h-8 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]"
              >
                {allClubs.map((c) => (
                  <option key={c.club_id} value={c.club_id}>
                    {getLocalizedText(c.name, locale)}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined" && typeof window.print === "function") {
                window.print();
              }
            }}
            className="min-h-8 rounded-[2px] border border-[var(--accent-maroon)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-maroon)] transition-colors hover:bg-[var(--accent-maroon)] hover:text-white"
          >
            {t.club.printBrief}
          </button>
        </div>
      </div>

      {/* Editorial Club Masthead + Horizontal Ledger Summary */}
      <section className="space-y-5 border-b border-[var(--border-subtle)] pb-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-center gap-3">
            <ClubCrest
              club={{
                id: club.club_id,
                name: club.name,
                short_name: club.short_name,
                logo_url: club.logo_url ?? null,
              }}
              locale={locale}
              size={48}
            />
            <div>
              <p className="text-xs font-semibold text-[var(--accent-maroon)]">
                {t.brand.title} · <BidiNum>{t.brand.seasonBadge}</BidiNum>
              </p>
              <h1
                className="font-editorial mt-0.5 font-semibold text-[var(--text-primary)]"
                style={{
                  fontSize: "clamp(1.75rem, 1.3rem + 1.6vw, 2.5rem)",
                  lineHeight: 1.12,
                }}
              >
                {getLocalizedText(club.name, locale)}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
            {club.summary.xg_source === "model" ? (
              <Link
                href="/methodology/"
                className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[0.6875rem] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-maroon)] hover:text-[var(--accent-maroon)]"
              >
                {t.common.xgModelBadge}
              </Link>
            ) : null}
            <p>
              {t.dashboard.table.colPlayed}:{" "}
              <BidiNum className="font-semibold text-[var(--text-primary)]">
                {club.summary.played}
              </BidiNum>
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-4">
          <div>
            <dt className="text-[0.6875rem] font-medium tracking-wide text-[var(--text-secondary)] uppercase">
              {t.club.rankLabel} / {t.club.xRankLabel}
            </dt>
            <dd className="mt-1 flex items-baseline gap-2 text-xl font-bold text-[var(--text-primary)]">
              <BidiNum>#{club.summary.rank}</BidiNum>
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                (
                {club.summary.expected_rank !== null ? (
                  <BidiNum>{`#${club.summary.expected_rank}`}</BidiNum>
                ) : (
                  <span>{t.common.na}</span>
                )}
                )
              </span>
            </dd>
          </div>

          <div>
            <dt className="text-[0.6875rem] font-medium tracking-wide text-[var(--text-secondary)] uppercase">
              {t.club.pointsLabel} / {t.club.xptsLabel}
            </dt>
            <dd className="mt-1 flex items-baseline gap-1.5 text-xl font-bold text-[var(--text-primary)]">
              <BidiNum>{club.summary.points}</BidiNum>
              <span className="text-sm font-medium text-[var(--accent-sand)]">
                /{" "}
                {club.summary.xpts !== null ? (
                  <BidiNum>{formatDecimal(club.summary.xpts)}</BidiNum>
                ) : (
                  <span>{t.common.na}</span>
                )}
              </span>
            </dd>
          </div>

          <div>
            <dt className="text-[0.6875rem] font-medium tracking-wide text-[var(--text-secondary)] uppercase">
              {t.club.goalsForLabel} / {t.club.xgForLabel}
            </dt>
            <dd className="mt-1 flex flex-wrap items-baseline gap-2">
              <span className="inline-flex items-baseline gap-1 text-lg font-bold text-[var(--text-primary)]">
                <BidiNum>{club.summary.goals_for}</BidiNum>
                <span className="font-normal text-[var(--text-secondary)]">/</span>
                {club.summary.xg_for !== null ? (
                  <BidiNum>{formatDecimal(club.summary.xg_for)}</BidiNum>
                ) : (
                  <span className="text-sm font-medium text-[var(--text-secondary)]">
                    {t.common.na}
                  </span>
                )}
              </span>
              <DeltaBadge value={club.summary.attack_goals_minus_xg} />
            </dd>
            {club.own_goals_for && club.own_goals_for > 0 ? (
              <p className="mt-1 text-[0.6875rem] text-[var(--text-secondary)]">
                {club.own_goals_for === 1
                  ? t.club.ownGoalsNoteOne
                  : t.club.ownGoalsNote.replace(
                      "{count}",
                      String(club.own_goals_for),
                    )}
              </p>
            ) : null}
          </div>

          <div>
            <dt className="text-[0.6875rem] font-medium tracking-wide text-[var(--text-secondary)] uppercase">
              {t.club.goalsAgainstLabel} / {t.club.xgAgainstLabel}
            </dt>
            <dd className="mt-1 flex flex-wrap items-baseline gap-2">
              <span className="inline-flex items-baseline gap-1 text-lg font-bold text-[var(--text-primary)]">
                <BidiNum>{club.summary.goals_against}</BidiNum>
                <span className="font-normal text-[var(--text-secondary)]">/</span>
                {club.summary.xg_against !== null ? (
                  <BidiNum>{formatDecimal(club.summary.xg_against)}</BidiNum>
                ) : (
                  <span className="text-sm font-medium text-[var(--text-secondary)]">
                    {t.common.na}
                  </span>
                )}
              </span>
              <DeltaBadge
                value={club.summary.defense_goals_minus_xg}
                invertPolarity
              />
            </dd>
          </div>
        </dl>
      </section>

      {/* Asymmetric 7/5 Section: Round-by-round xG vs xGA Trend | Home vs Away + Key Indicators */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-0">
        <div className="min-w-0 lg:col-span-7 lg:border-e lg:border-[var(--border-subtle)] lg:pe-8">
          <ClubXgTrendChart trend={club.match_trend ?? []} />
        </div>

        <section
          aria-labelledby="club-homeaway-heading"
          className="min-w-0 space-y-4 border-t border-[var(--border-subtle)] pt-8 lg:col-span-5 lg:border-t-0 lg:ps-8 lg:pt-0"
        >
          <div>
            <h2
              id="club-homeaway-heading"
              className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
            >
              {t.club.homeAway.heading}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {t.club.homeAway.subheading}
            </p>
          </div>

          {!split ? (
            <div className="rounded-[2px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-6 text-center text-xs text-[var(--text-secondary)]">
              {t.club.homeAway.empty} · {t.common.na}
            </div>
          ) : (
            <div className="overflow-x-auto border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <table className="w-full min-w-[20rem] border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--text-primary)] bg-[var(--bg-canvas)] text-[0.6875rem] font-semibold text-[var(--text-secondary)]">
                    <th scope="col" className="px-2.5 py-2 text-start">
                      {t.club.homeAway.colVenue}
                    </th>
                    <th scope="col" className="px-2 py-2 text-end whitespace-nowrap">
                      {t.club.homeAway.colPlayed}
                    </th>
                    <th scope="col" className="px-2 py-2 text-end whitespace-nowrap">
                      {t.club.homeAway.colPpg}
                    </th>
                    <th scope="col" className="px-2 py-2 text-end whitespace-nowrap">
                      {t.club.homeAway.colGoals}
                    </th>
                    <th scope="col" className="px-2 py-2 text-end whitespace-nowrap">
                      {t.club.homeAway.colXg}
                    </th>
                    <th scope="col" className="px-2 py-2 text-end whitespace-nowrap">
                      {t.club.homeAway.colXga}
                    </th>
                    <th scope="col" className="px-2.5 py-2 text-end whitespace-nowrap">
                      {t.club.homeAway.colCleanSheets}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {[
                    { key: "home", label: t.club.homeAway.home, stats: split.home },
                    { key: "away", label: t.club.homeAway.away, stats: split.away },
                  ].map(({ key, label, stats }) => (
                    <tr key={key}>
                      <th
                        scope="row"
                        className="px-2.5 py-2.5 text-start font-semibold text-[var(--text-primary)] whitespace-nowrap"
                      >
                        {label}
                      </th>
                      <td className="px-2 py-2.5 text-end text-[var(--text-secondary)]">
                        <BidiNum>{stats.played}</BidiNum>
                      </td>
                      <td className="px-2 py-2.5 text-end font-semibold text-[var(--accent-maroon)]">
                        {stats.ppg !== null && stats.ppg !== undefined ? (
                          <BidiNum>{formatDecimal(stats.ppg, 2)}</BidiNum>
                        ) : (
                          <span className="font-normal text-[var(--text-secondary)]">
                            {t.common.na}
                          </span>
                        )}
                      </td>
                      <td className="px-2 py-2.5 text-end whitespace-nowrap text-[var(--text-primary)]">
                        <BidiNum>{`${stats.goals_for}–${stats.goals_against}`}</BidiNum>
                      </td>
                      <td className="px-2 py-2.5 text-end text-[var(--text-primary)]">
                        {stats.xg_for !== null && stats.xg_for !== undefined ? (
                          <BidiNum>{formatDecimal(stats.xg_for, 2)}</BidiNum>
                        ) : (
                          <span className="text-[var(--text-secondary)]">
                            {t.common.na}
                          </span>
                        )}
                      </td>
                      <td className="px-2 py-2.5 text-end text-[var(--text-primary)]">
                        {stats.xg_against !== null &&
                        stats.xg_against !== undefined ? (
                          <BidiNum>{formatDecimal(stats.xg_against, 2)}</BidiNum>
                        ) : (
                          <span className="text-[var(--text-secondary)]">
                            {t.common.na}
                          </span>
                        )}
                      </td>
                      <td className="px-2.5 py-2.5 text-end font-semibold text-[var(--text-primary)]">
                        <BidiNum>{stats.clean_sheets}</BidiNum>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Compact tactical indicators (Clean sheets, Big chances, Final-3rd passes, Field tilt, PPDA, High turnovers, Long-ball %, 1st sub, Cards) */}
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-3">
            <div>
              <dt className="text-[0.6875rem] font-medium text-[var(--text-secondary)]">
                {t.club.keyMetrics.cleanSheets}
              </dt>
              <dd className="mt-1 text-base font-bold text-[var(--text-primary)]">
                {totalCleanSheets !== null ? (
                  <BidiNum>{totalCleanSheets}</BidiNum>
                ) : (
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    {t.common.na}
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-[0.6875rem] font-medium text-[var(--text-secondary)]">
                {t.club.keyMetrics.bigChancesPerMatch}
              </dt>
              <dd className="mt-1 text-base font-bold text-[var(--text-primary)]">
                {bigChancesPerMatch !== null ? (
                  <BidiNum>{formatDecimal(bigChancesPerMatch, 2)}</BidiNum>
                ) : (
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    {t.common.na}
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-[0.6875rem] font-medium text-[var(--text-secondary)]">
                {t.club.keyMetrics.passesFinalThirdPerMatch}
              </dt>
              <dd className="mt-1 text-base font-bold text-[var(--text-primary)]">
                {passesFinalThirdPerMatch !== null ? (
                  <BidiNum>{formatDecimal(passesFinalThirdPerMatch, 1)}</BidiNum>
                ) : (
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    {t.common.na}
                  </span>
                )}
              </dd>
            </div>
            {club.field_tilt_pct !== null &&
            club.field_tilt_pct !== undefined ? (
              <div>
                <dt className="text-[0.6875rem] font-medium text-[var(--text-secondary)]">
                  {t.club.keyMetrics.fieldTiltPct}
                </dt>
                <dd className="mt-1 text-base font-bold text-[var(--accent-maroon)]">
                  <BidiNum>{formatPercent(club.field_tilt_pct, 1)}</BidiNum>
                </dd>
              </div>
            ) : null}
            {club.ppda_proxy !== null && club.ppda_proxy !== undefined ? (
              <div>
                <dt className="text-[0.6875rem] font-medium text-[var(--text-secondary)]">
                  {t.club.keyMetrics.ppdaProxy}
                </dt>
                <dd className="mt-1 text-base font-bold text-[var(--text-primary)]">
                  <BidiNum>{formatDecimal(club.ppda_proxy, 2)}</BidiNum>
                </dd>
              </div>
            ) : null}
            {club.high_turnovers_per_match !== null &&
            club.high_turnovers_per_match !== undefined ? (
              <div>
                <dt className="text-[0.6875rem] font-medium text-[var(--text-secondary)]">
                  {t.club.keyMetrics.highTurnoversPerMatch}
                </dt>
                <dd className="mt-1 text-base font-bold text-[var(--text-primary)]">
                  <BidiNum>
                    {formatDecimal(club.high_turnovers_per_match, 2)}
                  </BidiNum>
                </dd>
              </div>
            ) : null}
            {club.tactical_summary?.long_pass_share_pct !== null &&
            club.tactical_summary?.long_pass_share_pct !== undefined ? (
              <div>
                <dt className="text-[0.6875rem] font-medium text-[var(--text-secondary)]">
                  {t.club.keyMetrics.longPassSharePct}
                </dt>
                <dd className="mt-1 text-base font-bold text-[var(--text-primary)]">
                  <BidiNum>
                    {formatPercent(
                      club.tactical_summary.long_pass_share_pct,
                      1,
                    )}
                  </BidiNum>
                </dd>
              </div>
            ) : null}
            {club.tactical_summary?.avg_first_sub_minute !== null &&
            club.tactical_summary?.avg_first_sub_minute !== undefined ? (
              <div>
                <dt className="text-[0.6875rem] font-medium text-[var(--text-secondary)]">
                  {t.club.keyMetrics.avgFirstSubMinute}
                </dt>
                <dd className="mt-1 text-base font-bold text-[var(--text-primary)]">
                  <BidiNum>
                    {`${formatDecimal(club.tactical_summary.avg_first_sub_minute, 0)}'`}
                  </BidiNum>
                </dd>
              </div>
            ) : null}
            {club.tactical_summary?.yellow_cards !== undefined ? (
              <div>
                <dt className="text-[0.6875rem] font-medium text-[var(--text-secondary)]">
                  {t.club.keyMetrics.disciplineCards}
                </dt>
                <dd className="mt-1 text-base font-bold text-[var(--text-primary)]">
                  <BidiNum>
                    {`${club.tactical_summary.yellow_cards} / ${club.tactical_summary.red_cards ?? 0}`}
                  </BidiNum>
                </dd>
              </div>
            ) : null}
          </dl>

          {clubForecast ? (
            <dl className="grid grid-cols-3 gap-3 border-y border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-3 text-xs">
              <div>
                <dt className="text-[0.6875rem] font-medium text-[var(--text-secondary)]">
                  {t.club.forecastProjPtsLabel}
                </dt>
                <dd className="mt-0.5 text-base font-bold text-[var(--text-primary)]">
                  <BidiNum>
                    {formatDecimal(clubForecast.projected_points_mean, 1)}
                  </BidiNum>
                </dd>
              </div>
              <div>
                <dt className="text-[0.6875rem] font-medium text-[var(--text-secondary)]">
                  {t.club.forecastTitleLabel}
                </dt>
                <dd className="mt-0.5 text-base font-bold text-[var(--accent-maroon)]">
                  <BidiNum>
                    {formatPercent(clubForecast.title_prob_pct, 1)}
                  </BidiNum>
                </dd>
              </div>
              <div>
                <dt className="text-[0.6875rem] font-medium text-[var(--text-secondary)]">
                  {t.club.forecastTop3Label}
                </dt>
                <dd className="mt-0.5 text-base font-bold text-[var(--text-primary)]">
                  <BidiNum>
                    {formatPercent(clubForecast.top3_prob_pct, 1)}
                  </BidiNum>
                </dd>
              </div>
            </dl>
          ) : null}
        </section>
      </div>

      {/* Asymmetric 2-Column Magazine Layout: Goal Intervals (5) | QFA 5+2 Quota (7) */}
      <div className="grid grid-cols-1 gap-10 border-t border-[var(--border-subtle)] pt-8 lg:grid-cols-12 lg:gap-0">
        <div className="min-w-0 lg:col-span-5 lg:border-e lg:border-[var(--border-subtle)] lg:pe-8">
          <GoalIntervalsChart
            intervals={club.goal_intervals}
            matchesAvailable={club.goal_events_matches_available}
            matchesPlayed={club.summary.played}
          />
        </div>

        <div className="min-w-0 space-y-5 border-t border-[var(--border-subtle)] pt-8 lg:col-span-7 lg:border-t-0 lg:ps-8 lg:pt-0">
          <QfaQuotaSection quota={club.qfa_quota} rule={qfaRule} />

          {club.youth_development &&
          club.youth_development.avg_squad_age !== null ? (
            <dl className="grid grid-cols-3 gap-4 border-y border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-xs">
              <div>
                <dt className="text-[0.6875rem] font-medium text-[var(--text-secondary)]">
                  {t.club.avgAgeLabel}
                </dt>
                <dd className="mt-0.5 text-base font-bold text-[var(--text-primary)]">
                  <BidiNum>
                    {formatDecimal(club.youth_development.avg_squad_age, 1)}
                  </BidiNum>
                </dd>
              </div>
              <div>
                <dt className="text-[0.6875rem] font-medium text-[var(--text-secondary)]">
                  {t.club.u23ShareLabel}
                </dt>
                <dd className="mt-0.5 text-base font-bold text-[var(--text-primary)]">
                  {club.youth_development.u23_minutes_share_pct !== null ? (
                    <BidiNum>
                      {formatPercent(
                        club.youth_development.u23_minutes_share_pct,
                        1,
                      )}
                    </BidiNum>
                  ) : (
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                      {t.common.na}
                    </span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-[0.6875rem] font-medium text-[var(--text-secondary)]">
                  {t.club.u23LocalShareLabel}
                </dt>
                <dd className="mt-0.5 text-base font-bold text-[var(--accent-maroon)]">
                  {club.youth_development.u23_local_minutes_share_pct !==
                  null ? (
                    <BidiNum>
                      {formatPercent(
                        club.youth_development.u23_local_minutes_share_pct,
                        1,
                      )}
                    </BidiNum>
                  ) : (
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                      {t.common.na}
                    </span>
                  )}
                </dd>
              </div>
            </dl>
          ) : null}
        </div>
      </div>

      {/* Asymmetric 5/7 Section: Bench Impact & Game State Management */}
      <div className="grid grid-cols-1 gap-10 border-t border-[var(--border-subtle)] pt-8 lg:grid-cols-12 lg:gap-0">
        <section
          aria-labelledby="club-bench-heading"
          className="min-w-0 space-y-4 lg:col-span-5 lg:border-e lg:border-[var(--border-subtle)] lg:pe-8"
        >
          <div>
            <h2
              id="club-bench-heading"
              className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
            >
              {t.club.benchImpact.heading}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {t.club.benchImpact.subheading}
            </p>
          </div>

          {!bench ? (
            <div className="rounded-[2px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-6 text-center text-xs text-[var(--text-secondary)]">
              {t.club.benchImpact.empty}
            </div>
          ) : (
            <div className="border-y border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[var(--border-subtle)] pb-3">
                <div className="flex items-baseline gap-2">
                  <BidiNum className="text-3xl font-bold text-[var(--accent-maroon)]">
                    {bench.bench_goal_involvements}
                  </BidiNum>
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    {t.club.benchImpact.giLabel}
                  </span>
                </div>

                <div className="text-xs text-[var(--text-secondary)]">
                  {t.club.benchImpact.perAppLabel}:{" "}
                  {benchRatio !== null ? (
                    <BidiNum className="font-semibold text-[var(--text-primary)]">
                      {formatDecimal(benchRatio, 2)}
                    </BidiNum>
                  ) : (
                    <span className="font-semibold text-[var(--text-secondary)]">
                      {t.common.na}
                    </span>
                  )}
                </div>
              </div>

              <dl className="mt-3 grid grid-cols-3 gap-4 text-xs">
                <div>
                  <dt className="text-[var(--text-secondary)]">
                    {t.club.benchImpact.goalsLabel}
                  </dt>
                  <dd className="mt-0.5 text-base font-semibold text-[var(--text-primary)]">
                    <BidiNum>{bench.bench_goals}</BidiNum>
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--text-secondary)]">
                    {t.club.benchImpact.assistsLabel}
                  </dt>
                  <dd className="mt-0.5 text-base font-semibold text-[var(--text-primary)]">
                    <BidiNum>{bench.bench_assists}</BidiNum>
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--text-secondary)]">
                    {t.club.benchImpact.appearancesLabel}
                  </dt>
                  <dd className="mt-0.5 text-base font-semibold text-[var(--text-primary)]">
                    <BidiNum>{bench.bench_appearances}</BidiNum>{" "}
                    <span className="text-[0.7rem] font-normal text-[var(--text-secondary)]">
                      {bench.bench_appearances <= 1
                        ? t.club.benchImpact.appsSingular
                        : t.club.benchImpact.appsPlural}
                    </span>
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </section>

        <section
          aria-labelledby="club-gamestate-heading"
          className="min-w-0 space-y-4 border-t border-[var(--border-subtle)] pt-8 lg:col-span-7 lg:border-t-0 lg:ps-8 lg:pt-0"
        >
          <div>
            <h2
              id="club-gamestate-heading"
              className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
            >
              {t.club.gameState.heading}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {t.club.gameState.subheading}
            </p>
          </div>

          {!gameState ? (
            <div className="rounded-[2px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-6 text-center text-xs text-[var(--text-secondary)]">
              {t.club.gameState.empty}
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              {[
                {
                  key: "scored_first",
                  label: t.club.gameState.scoredFirst,
                  matches: gameState.matches_scored_first,
                  points: gameState.points_after_scoring_first,
                  ppm: ppmScoredFirst,
                  barColor: "bg-[var(--accent-maroon)]",
                },
                {
                  key: "conceded_first",
                  label: t.club.gameState.concededFirst,
                  matches: gameState.matches_conceded_first,
                  points: gameState.points_after_conceding_first,
                  ppm: ppmConcededFirst,
                  barColor: "bg-[var(--accent-sand)]",
                },
              ].map((row) => {
                const barWidth =
                  row.ppm !== null ? Math.min(100, (row.ppm / 3) * 100) : 0;
                return (
                  <div key={row.key} className="space-y-2 px-4 py-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      <span className="text-sm font-semibold text-[var(--text-primary)]">
                        {row.label}
                      </span>

                      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
                        <span>
                          <BidiNum className="font-semibold text-[var(--text-primary)]">
                            {row.matches}
                          </BidiNum>{" "}
                          {t.club.gameState.matchesLabel}
                        </span>
                        <span>
                          <BidiNum className="font-semibold text-[var(--text-primary)]">
                            {row.points}
                          </BidiNum>{" "}
                          {t.club.gameState.pointsLabel}
                        </span>
                        <span>
                          {row.ppm !== null ? (
                            <BidiNum className="font-semibold text-[var(--text-primary)]">
                              {formatDecimal(row.ppm, 2)}
                            </BidiNum>
                          ) : (
                            <span className="font-semibold text-[var(--text-secondary)]">
                              {t.common.na}
                            </span>
                          )}{" "}
                          {t.club.gameState.ppmLabel}
                        </span>
                      </div>
                    </div>

                    <div
                      dir="ltr"
                      aria-hidden="true"
                      className="h-[3px] w-full bg-[var(--border-subtle)]"
                    >
                      <div
                        className={`h-full ${row.barColor}`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Season Most-Used Starting XI Blueprint & Goal Creation Combinations */}
      <ClubTacticalBlueprintSection
        bestXi={club.best_xi ?? null}
        formationsUsed={club.formations_used ?? []}
        goalPartnerships={club.goal_partnerships ?? []}
      />

      {/* Club Squad Top 10 by Rating */}
      {(() => {
        const eligible = clubPlayers.filter((p) => p.minutes_played >= 180);
        const pool = eligible.length > 0 ? eligible : clubPlayers;
        const squadRows = [...pool]
          .sort((a, b) => {
            const ar = a.avg_rating;
            const br = b.avg_rating;
            if (ar == null && br == null) return b.minutes_played - a.minutes_played;
            if (ar == null) return 1;
            if (br == null) return -1;
            return br - ar || b.minutes_played - a.minutes_played;
          })
          .slice(0, 10);

        return (
          <section
            className="space-y-4 border-t border-[var(--border-subtle)] pt-8"
            aria-labelledby="club-squad-heading"
          >
            <div>
              <h2
                id="club-squad-heading"
                className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
              >
                {t.club.squad.heading}
              </h2>
              <p className="mt-0.5 max-w-[68ch] text-xs text-[var(--text-secondary)]">
                {t.club.squad.subheading}
              </p>
            </div>

            {squadRows.length === 0 ? (
              <div className="rounded-[2px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-6 text-center text-xs text-[var(--text-secondary)]">
                {t.club.squad.empty}
              </div>
            ) : (
              <div className="standings-wrapper border-y border-[var(--border-subtle)]">
                <table className="w-full min-w-[34rem] border-collapse bg-[var(--bg-surface)] text-sm">
                  <thead>
                    <tr className="border-b border-[var(--text-primary)] bg-[var(--bg-canvas)] text-xs text-[var(--text-secondary)]">
                      <th scope="col" className="px-3 py-2.5 text-start font-semibold">
                        {t.club.squad.colPlayer}
                      </th>
                      <th scope="col" className="px-3 py-2.5 text-end font-semibold whitespace-nowrap">
                        {t.club.squad.colMinutes}
                      </th>
                      <th scope="col" className="px-3 py-2.5 text-end font-semibold whitespace-nowrap">
                        {t.club.squad.colRating}
                      </th>
                      <th scope="col" className="px-3 py-2.5 text-end font-semibold whitespace-nowrap">
                        {t.club.squad.colKeyPasses90}
                      </th>
                      <th scope="col" className="px-3 py-2.5 text-end font-semibold whitespace-nowrap">
                        {t.club.squad.colTackles90}
                      </th>
                      <th scope="col" className="px-3 py-2.5 text-end font-semibold whitespace-nowrap">
                        {t.club.squad.colGi}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {squadRows.map((p) => (
                      <tr key={p.player_id}>
                        <th scope="row" className="px-3 py-2.5 text-start font-normal">
                          <div className="flex items-center gap-2.5">
                            <PlayerAvatar
                              name={p.name}
                              nameAr={p.name_ar}
                              photoUrl={p.photo_url}
                              locale={locale}
                              size={28}
                              category={p.category}
                              decorative
                            />
                            <PlayerLink
                              playerId={p.player_id}
                              name={getPlayerDisplayName(
                                p.name,
                                p.name_ar,
                                locale,
                                t.common.na,
                              )}
                              className="text-sm font-semibold text-[var(--text-primary)] underline decoration-[var(--border-strong)] decoration-1 underline-offset-4 hover:text-[#8A1538] hover:decoration-[#8A1538] hover:underline"
                            />
                            {p.category === "local" ? (
                              <span className="inline-flex shrink-0 items-center rounded-[2px] border border-[#8A1538] px-1.5 py-px font-mono text-[0.6875rem] leading-4 font-semibold text-[#8A1538]">
                                {t.players.badge.qat}
                              </span>
                            ) : p.category === "talented" ? (
                              <span className="inline-flex shrink-0 items-center rounded-[2px] border border-[#B8935A] bg-[#FAF8F5] px-1.5 py-px font-mono text-[0.6875rem] leading-4 font-semibold text-[#181414]">
                                {t.players.badge.u21}
                              </span>
                            ) : null}
                          </div>
                        </th>
                        <td className="px-3 py-2.5 text-end text-[0.8125rem] text-[var(--text-secondary)]">
                          <BidiNum>{p.minutes_played}</BidiNum>
                        </td>
                        <td className="px-3 py-2.5 text-end text-[0.8125rem]">
                          {p.avg_rating !== null && p.avg_rating !== undefined ? (
                            <BidiNum className="font-semibold text-[var(--accent-maroon)]">
                              {formatDecimal(p.avg_rating, 2)}
                            </BidiNum>
                          ) : (
                            <span className="text-xs text-[var(--text-secondary)]">
                              {t.common.na}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-end text-[0.8125rem] text-[var(--text-primary)]">
                          {p.key_passes_per_90 !== null && p.key_passes_per_90 !== undefined ? (
                            <BidiNum>{formatDecimal(p.key_passes_per_90, 2)}</BidiNum>
                          ) : (
                            <span className="text-xs text-[var(--text-secondary)]">
                              {t.common.na}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-end text-[0.8125rem] text-[var(--text-primary)]">
                          {p.tackles_per_90 !== null && p.tackles_per_90 !== undefined ? (
                            <BidiNum>{formatDecimal(p.tackles_per_90, 2)}</BidiNum>
                          ) : (
                            <span className="text-xs text-[var(--text-secondary)]">
                              {t.common.na}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-end text-[0.8125rem] text-[var(--text-primary)]">
                          <BidiNum>{p.goal_involvements}</BidiNum>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        );
      })()}

      {/* Club Match Log */}
      <section
        className="space-y-4 border-t border-[var(--border-subtle)] pt-8"
        aria-labelledby="club-matches-heading"
      >
        <div>
          <h2
            id="club-matches-heading"
            className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
          >
            {t.club.matches.heading}
          </h2>
          <p className="mt-0.5 max-w-[68ch] text-xs text-[var(--text-secondary)]">
            {t.club.matches.subheading}
          </p>
        </div>

        {clubMatches.length === 0 ? (
          <div className="rounded-[2px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-8 text-center text-xs text-[var(--text-secondary)]">
            {t.club.matches.empty}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {clubMatches.map((m) => (
              <MatchCardView key={m.match_id} match={m} showGoals />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
