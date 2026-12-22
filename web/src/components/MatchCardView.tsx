"use client";

import Link from "next/link";
import { BidiNum, ScorePair } from "@/components/BidiNum";
import { useLanguage } from "@/components/LanguageProvider";
import {
  formatDateTime,
  formatDecimal,
  getLocalizedText,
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

  return (
    <article className="editorial-panel flex flex-col justify-between gap-3 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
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
        <Link
          href={`/club/${match.home_team.id}/`}
          className={`truncate text-start text-sm hover:text-[var(--accent-maroon)] hover:underline ${
            match.score.winner === "home"
              ? "font-semibold text-[var(--text-primary)]"
              : "font-medium text-[var(--text-secondary)]"
          }`}
        >
          {getLocalizedText(match.home_team.name, locale)}
        </Link>

        <div className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-center text-sm font-bold text-[var(--text-primary)]">
          <ScorePair
            home={match.score.home}
            away={match.score.away}
            naLabel={t.common.na}
          />
        </div>

        <Link
          href={`/club/${match.away_team.id}/`}
          className={`truncate text-end text-sm hover:text-[var(--accent-maroon)] hover:underline ${
            match.score.winner === "away"
              ? "font-semibold text-[var(--text-primary)]"
              : "font-medium text-[var(--text-secondary)]"
          }`}
        >
          {getLocalizedText(match.away_team.name, locale)}
        </Link>
      </div>

      {/* xG & xPTS strip */}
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
                {g.scorer_name || t.common.na}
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

      {/* Kickoff + Stadium + Direct Match Card Link */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[0.7rem] text-[var(--text-secondary)]">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5">
          <BidiNum>{formatDateTime(match.kickoff_utc, locale)}</BidiNum>
          {match.stadium ? (
            <span className="truncate">
              · {getLocalizedText(match.stadium, locale)}
            </span>
          ) : null}
        </div>

        <Link
          href={`/match/${match.match_id}/`}
          className="shrink-0 font-semibold text-[var(--accent-maroon)] underline-offset-4 hover:text-[var(--accent-maroon-hover)] hover:underline"
        >
          {t.dashboard.matchCardLink}
        </Link>
      </div>
    </article>
  );
}
