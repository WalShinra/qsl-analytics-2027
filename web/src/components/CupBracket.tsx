"use client";

import React from "react";
import Link from "next/link";
import { BidiNum } from "@/components/BidiNum";
import { ClubCrest } from "@/components/ClubCrest";
import { useLanguage } from "@/components/LanguageProvider";
import { formatDateTime, getLocalizedText } from "@/lib/format";
import type { CupStageBlock, MatchCard } from "@/lib/types";

function BracketMatchCard({ match }: { match: MatchCard }) {
  const { locale, t } = useLanguage();
  const b = t.cups.bracket;

  const isFinished = match.status === "finished";
  const qualifiedId = match.score.qualified_team_id ?? null;
  const homeQualified = isFinished && qualifiedId === match.home_team.id;
  const awayQualified = isFinished && qualifiedId === match.away_team.id;
  const hasPenalties =
    match.score.penalties_home !== null &&
    match.score.penalties_home !== undefined &&
    match.score.penalties_away !== null &&
    match.score.penalties_away !== undefined;
  const wentToExtraTime = Boolean(match.score.went_to_extra_time);

  const renderTeamRow = (side: "home" | "away") => {
    const club = side === "home" ? match.home_team : match.away_team;
    const score = side === "home" ? match.score.home : match.score.away;
    const penScore =
      side === "home" ? match.score.penalties_home : match.score.penalties_away;
    const isQualified = side === "home" ? homeQualified : awayQualified;

    return (
      <div
        data-qualified={isQualified ? "true" : "false"}
        className={`flex items-center justify-between gap-2 border-s-[3px] px-3 py-2 text-xs ${
          isQualified
            ? "border-s-[var(--accent-maroon)] bg-[var(--bg-canvas)]"
            : "border-s-transparent bg-[var(--bg-surface)]"
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <ClubCrest
            club={club}
            locale={locale}
            size={20}
            framed={false}
            fallbackSide={side}
            decorative
          />
          <span
            className={`truncate ${
              isQualified
                ? "font-semibold text-[var(--accent-maroon)]"
                : "font-medium text-[var(--text-primary)]"
            }`}
          >
            {getLocalizedText(club.name, locale)}
          </span>
          {isQualified ? (
            <span className="shrink-0 rounded-[2px] border border-[var(--accent-maroon)] px-1 py-0 font-mono text-[0.625rem] font-semibold text-[var(--accent-maroon)]">
              {b.qualifiedTag}
            </span>
          ) : null}
        </div>

        <div className="flex shrink-0 items-baseline gap-1.5 font-mono tabular-nums">
          {isFinished && score !== null && score !== undefined ? (
            <>
              <BidiNum
                className={`text-sm ${
                  isQualified
                    ? "font-bold text-[var(--accent-maroon)]"
                    : "font-semibold text-[var(--text-primary)]"
                }`}
              >
                {score}
              </BidiNum>
              {hasPenalties && penScore !== null && penScore !== undefined ? (
                <span className="text-[0.6875rem] text-[var(--text-secondary)]">
                  (<BidiNum>{penScore}</BidiNum>)
                </span>
              ) : null}
            </>
          ) : (
            <span className="text-xs text-[var(--text-secondary)]">
              {t.common.na}
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <article
      data-testid={`bracket-match-${match.match_id}`}
      className="min-w-0 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-colors hover:border-[var(--border-strong)]"
    >
      {/* Top hairline meta */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[0.6875rem] text-[var(--text-secondary)]">
        <BidiNum>{formatDateTime(match.kickoff_utc, locale)}</BidiNum>
        <div className="flex items-center gap-1.5">
          {wentToExtraTime ? (
            <span
              title={b.extraTimeLabel}
              className="rounded-[2px] border border-[var(--accent-sand)] bg-[var(--bg-surface)] px-1.5 py-0 font-mono text-[0.625rem] font-semibold text-[var(--text-primary)]"
            >
              {b.aetTag}
            </span>
          ) : null}
          {hasPenalties ? (
            <span
              title={b.penaltiesLabel}
              className="rounded-[2px] border border-[var(--accent-maroon)] bg-[var(--bg-surface)] px-1.5 py-0 font-mono text-[0.625rem] font-semibold text-[var(--accent-maroon)]"
            >
              {b.penTag}
            </span>
          ) : null}
          {!isFinished ? (
            <span className="rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-1.5 py-0 text-[0.625rem] font-medium text-[var(--text-secondary)]">
              {match.status === "postponed"
                ? t.common.postponed
                : t.common.scheduled}
            </span>
          ) : null}
        </div>
      </div>

      {/* Team rows */}
      <div className="divide-y divide-[var(--border-subtle)]">
        {renderTeamRow("home")}
        {renderTeamRow("away")}
      </div>

      {/* Footer link to full match card */}
      <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] px-3 py-1.5 text-[0.6875rem] text-[var(--text-secondary)]">
        <span className="truncate">
          {match.stadium
            ? getLocalizedText(match.stadium, locale)
            : t.common.na}
        </span>
        <Link
          href={`/match/${match.match_id}/`}
          className="shrink-0 font-semibold text-[var(--accent-maroon)] underline-offset-4 hover:underline"
        >
          {b.openMatch}
        </Link>
      </div>
    </article>
  );
}

export function CupBracket({ stages }: { stages: CupStageBlock[] }) {
  const { locale, t } = useLanguage();
  const b = t.cups.bracket;

  if (!stages || stages.length === 0) {
    return (
      <section className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <h2 className="font-editorial text-lg font-semibold text-[var(--text-primary)]">
          {b.heading}
        </h2>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">{b.empty}</p>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="cup-bracket-heading"
      data-testid="cup-bracket"
      className="space-y-4"
    >
      <div className="border-b border-[var(--border-subtle)] pb-2.5">
        <h2
          id="cup-bracket-heading"
          className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
        >
          {b.heading}
        </h2>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          {b.subheading}
        </p>
      </div>

      <div
        className="overflow-x-auto pb-2"
        tabIndex={0}
        role="region"
        aria-labelledby="cup-bracket-heading"
      >
        <div
          className={`grid grid-cols-1 gap-6 ${
            stages.length === 1
              ? "md:grid-cols-1"
              : stages.length === 2
                ? "md:grid-cols-2"
                : stages.length === 3
                  ? "lg:grid-cols-3"
                  : "lg:grid-cols-4"
          }`}
        >
          {stages.map((stage, stageIdx) => {
            const isLast = stageIdx === stages.length - 1;
            const isFinal = stage.stage_code === "F";
            return (
              <div
                key={stage.stage_code}
                data-testid={`bracket-stage-${stage.stage_code}`}
                className={`min-w-0 flex flex-col gap-3 ${
                  !isLast && stages.length > 1
                    ? "md:border-e md:border-[var(--border-subtle)] md:pe-6"
                    : ""
                }`}
              >
                <div className="flex items-baseline justify-between gap-2 border-b border-[var(--text-primary)] pb-1.5">
                  <h3
                    className={`text-xs font-semibold tracking-wide uppercase ${
                      isFinal
                        ? "text-[var(--accent-maroon)]"
                        : "text-[var(--text-primary)]"
                    }`}
                  >
                    {getLocalizedText(stage.stage_name, locale)}
                  </h3>
                  <BidiNum className="text-[0.6875rem] text-[var(--text-secondary)]">
                    {stage.matches.length}
                  </BidiNum>
                </div>

                <div
                  className={`flex flex-1 flex-col gap-3 ${
                    isFinal && stages.length > 1 ? "md:justify-center" : ""
                  }`}
                >
                  {stage.matches.map((match) => (
                    <BracketMatchCard key={match.match_id} match={match} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
