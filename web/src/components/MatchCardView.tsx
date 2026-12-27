"use client";

import Link from "next/link";
import { BidiNum, ScorePair } from "@/components/BidiNum";
import { ClubCrest } from "@/components/ClubCrest";
import { useLanguage } from "@/components/LanguageProvider";
import {
  formatDateTime,
  formatDecimal,
  getLocalizedText,
  getPlayerDisplayName,
} from "@/lib/format";
import type { MatchCard } from "@/lib/types";

export function MatchCardView({
  match,
  showGoals = false,
}: {
  match: MatchCard;
  showGoals?: boolean;
}) {
  const { locale, t } = useLanguage();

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

  const xptsHome = match.expected_outcome
    ? formatDecimal(match.expected_outcome.xpts_home)
    : null;
  const xptsAway = match.expected_outcome
    ? formatDecimal(match.expected_outcome.xpts_away)
    : null;

  const arrowGlyph = locale === "ar" ? "←" : "→";

  return (
    <Link
      href={`/match/${match.match_id}/`}
      className="group block h-full cursor-pointer rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 transition-colors hover:border-[#8A1538] hover:bg-white focus-visible:border-[#8A1538]"
    >
      <article className="flex h-full flex-col justify-between gap-3">
        {/* Meta row */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[0.7rem] text-[var(--text-secondary)]">
          <span className="font-medium">
            {t.common.round}{" "}
            <BidiNum className="font-semibold text-[var(--text-primary)]">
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

        {/* Teams + Score */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 py-1">
          <span
            className={`inline-flex min-w-0 items-center gap-2 text-start text-sm ${
              match.score.winner === "home"
                ? "font-semibold text-[var(--text-primary)]"
                : "font-medium text-[var(--text-secondary)]"
            }`}
          >
            <ClubCrest
              club={match.home_team}
              locale={locale}
              size={22}
              framed={false}
              fallbackSide="home"
              decorative
            />
            <span className="truncate">
              {getLocalizedText(match.home_team.name, locale)}
            </span>
          </span>

          <div className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-center text-sm font-bold text-[var(--text-primary)] transition-colors group-hover:border-[#8A1538]/40">
            <ScorePair
              home={match.score.home}
              away={match.score.away}
              naLabel={t.common.na}
            />
          </div>

          <span
            className={`inline-flex min-w-0 items-center justify-end gap-2 text-end text-sm ${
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
              size={22}
              framed={false}
              fallbackSide="away"
              decorative
            />
          </span>
        </div>

        {/* xG & xPTS strip (or Pre-Match Poisson projection for scheduled fixtures) */}
        {match.status !== "finished" && match.pre_match_prediction ? (
          <div className="space-y-2 border-y border-[var(--border-subtle)] py-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--text-secondary)]">
                {t.matchStudio.preMatch.projXgLabel}
              </span>
              <ScorePair
                home={formatDecimal(
                  match.pre_match_prediction.projected_xg_home,
                )}
                away={formatDecimal(
                  match.pre_match_prediction.projected_xg_away,
                )}
                naLabel={t.common.na}
                className="font-semibold text-[var(--text-primary)]"
              />
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between font-mono text-[0.6875rem] tabular-nums">
                <span className="font-semibold text-[var(--accent-maroon)]">
                  <BidiNum>{`${Math.round(match.pre_match_prediction.win_prob_home * 100)}%`}</BidiNum>
                </span>
                <span className="text-[var(--text-secondary)]">
                  <BidiNum>{`${Math.round(match.pre_match_prediction.draw_prob * 100)}%`}</BidiNum>
                </span>
                <span className="font-semibold text-[var(--accent-sand)]">
                  <BidiNum>{`${Math.round(match.pre_match_prediction.win_prob_away * 100)}%`}</BidiNum>
                </span>
              </div>
              <div
                dir="ltr"
                aria-hidden="true"
                className="flex h-[3px] w-full overflow-hidden bg-[var(--border-subtle)]"
              >
                <div
                  className="h-full bg-[var(--accent-maroon)]"
                  style={{
                    width: `${(match.pre_match_prediction.win_prob_home * 100).toFixed(1)}%`,
                  }}
                />
                <div
                  className="h-full bg-[var(--border-strong)]"
                  style={{
                    width: `${(match.pre_match_prediction.draw_prob * 100).toFixed(1)}%`,
                  }}
                />
                <div
                  className="h-full bg-[var(--accent-sand)]"
                  style={{
                    width: `${(match.pre_match_prediction.win_prob_away * 100).toFixed(1)}%`,
                  }}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 border-y border-[var(--border-subtle)] py-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--text-secondary)]">
                {t.dashboard.matches.xgLabel}
              </span>
              <ScorePair
                home={xgHome}
                away={xgAway}
                naLabel={t.common.na}
                className={
                  match.xg.available
                    ? "font-semibold text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)]"
                }
              />
            </div>
            <div className="flex items-center justify-between gap-2 border-s border-[var(--border-subtle)] ps-2">
              <span className="text-[var(--text-secondary)]">
                {t.dashboard.matches.xptsLabel}
              </span>
              <ScorePair
                home={xptsHome}
                away={xptsAway}
                naLabel={t.common.na}
                className={
                  match.expected_outcome
                    ? "font-semibold text-[var(--accent-sand)]"
                    : "text-[var(--text-secondary)]"
                }
              />
            </div>
          </div>
        )}

        {/* Optional timestamped goal pills (Club match log) */}
        {showGoals && match.goals.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {match.goals.map((g, idx) => (
              <span
                key={`${match.match_id}-g-${idx}`}
                className="inline-flex flex-wrap items-center gap-1 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-1.5 py-0.5 text-[0.7rem] text-[var(--text-secondary)]"
              >
                <BidiNum className="shrink-0 font-semibold text-[var(--accent-maroon)]">
                  {g.display_minute}
                </BidiNum>
                <bdi className="break-words text-[var(--text-primary)]">
                  {getPlayerDisplayName(
                    g.scorer_name,
                    g.scorer_name_ar,
                    locale,
                    t.common.na,
                  )}
                </bdi>
                {g.is_own_goal ? (
                  <span className="font-mono text-[0.625rem] font-semibold text-[var(--data-negative)]">
                    {t.club.matches.ownGoalTag}
                  </span>
                ) : null}
                {g.is_penalty ? (
                  <span className="font-mono text-[0.625rem] font-semibold text-[var(--accent-sand)]">
                    {t.club.matches.penaltyTag}
                  </span>
                ) : null}
              </span>
            ))}
          </div>
        ) : null}

        {/* Kickoff + Stadium + Direct Match Card Label */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[0.7rem] text-[var(--text-secondary)]">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5">
            <BidiNum>{formatDateTime(match.kickoff_utc, locale)}</BidiNum>
            {match.stadium ? (
              <span className="truncate">
                · {getLocalizedText(match.stadium, locale)}
              </span>
            ) : null}
          </div>

          <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[var(--accent-maroon)] underline-offset-4 group-hover:underline">
            <span>{t.dashboard.matchCardLink}</span>
            <span aria-hidden="true">{arrowGlyph}</span>
          </span>
        </div>
      </article>
    </Link>
  );
}
