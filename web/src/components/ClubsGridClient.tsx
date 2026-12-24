"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { BidiNum } from "@/components/BidiNum";
import { ClubCrest } from "@/components/ClubCrest";
import { DeltaBadge } from "@/components/DeltaBadge";
import { useLanguage } from "@/components/LanguageProvider";
import { FormPips } from "@/components/studio/primitives";
import { getClubAbbr } from "@/lib/club-branding";
import { formatDecimal, getLocalizedText } from "@/lib/format";
import type { ClubProfile, ClubRef, ClubStanding } from "@/lib/types";

export type ClubsSortKey = "rank" | "xpts" | "goalsMinusXg";

interface ClubCardVM {
  standing: ClubStanding;
  clubRef: ClubRef;
  cleanSheets: number | null;
  bigChancesPerMatch: number | null;
  passesFinalThirdPerMatch: number | null;
}

function compareNullableDesc(
  a: number | null | undefined,
  b: number | null | undefined,
): number {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  return b - a;
}

export function ClubsGridClient({
  standings,
  clubs,
}: {
  standings: ClubStanding[];
  clubs: ClubProfile[];
}) {
  const { locale, t } = useLanguage();
  const [sortBy, setSortBy] = useState<ClubsSortKey>("rank");

  const items = useMemo<ClubCardVM[]>(() => {
    const profileById = new Map(clubs.map((c) => [c.club_id, c]));

    const merged = standings.map((standing) => {
      const profile = profileById.get(standing.club_id);
      const split = profile?.home_away_split ?? null;
      const tac = profile?.tactical_summary ?? null;
      const cleanSheets =
        tac?.clean_sheets ??
        (split ? split.home.clean_sheets + split.away.clean_sheets : null);
      const bigChancesPerMatch =
        tac?.big_chances_per_match ?? profile?.big_chances_per_match ?? null;
      const passesFinalThirdPerMatch =
        tac?.passes_final_third_per_match ??
        profile?.passes_final_third_per_match ??
        null;

      const clubRef: ClubRef = {
        id: standing.club_id,
        name: standing.name,
        short_name: standing.short_name ?? profile?.short_name ?? null,
        logo_url:
          standing.logo_url ??
          profile?.logo_url ??
          `/logos/${standing.club_id}.png`,
      };

      return {
        standing,
        clubRef,
        cleanSheets,
        bigChancesPerMatch,
        passesFinalThirdPerMatch,
      };
    });

    return merged.sort((a, b) => {
      if (sortBy === "xpts") {
        return (
          compareNullableDesc(a.standing.xpts, b.standing.xpts) ||
          a.standing.rank - b.standing.rank
        );
      }
      if (sortBy === "goalsMinusXg") {
        return (
          compareNullableDesc(
            a.standing.attack_goals_minus_xg,
            b.standing.attack_goals_minus_xg,
          ) || a.standing.rank - b.standing.rank
        );
      }
      return a.standing.rank - b.standing.rank;
    });
  }, [standings, clubs, sortBy]);

  const sortOptions: Array<{ key: ClubsSortKey; label: string }> = [
    { key: "rank", label: t.clubsPage.sortRank },
    { key: "xpts", label: t.clubsPage.sortXpts },
    { key: "goalsMinusXg", label: t.clubsPage.sortGoalsMinusXg },
  ];

  const activeSortLabel =
    sortOptions.find((opt) => opt.key === sortBy)?.label ??
    t.clubsPage.sortRank;

  return (
    <div className="space-y-6">
      <header className="space-y-1.5 border-b border-[var(--border-subtle)] pb-5">
        <p className="text-xs font-semibold text-[var(--accent-maroon)]">
          {t.clubsPage.eyebrow} · <BidiNum>{t.brand.seasonBadge}</BidiNum>
        </p>
        <h1
          className="font-editorial font-semibold text-[var(--text-primary)]"
          style={{
            fontSize: "clamp(1.6rem, 1.2rem + 1.4vw, 2.25rem)",
            lineHeight: 1.15,
          }}
        >
          {t.clubsPage.title}
        </h1>
        <p className="max-w-[66ch] text-sm text-[var(--text-secondary)]">
          {t.clubsPage.subtitle}
        </p>
      </header>

      {/* Editorial sort bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-2.5">
        <div
          role="radiogroup"
          aria-label={t.clubsPage.sortLabel}
          className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs sm:text-sm"
        >
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            {t.clubsPage.sortLabel}
          </span>
          {sortOptions.map((opt) => {
            const active = sortBy === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setSortBy(opt.key)}
                className={`min-h-9 border-b-2 pb-1 whitespace-nowrap transition-colors ${
                  active
                    ? "border-[var(--accent-maroon)] font-semibold text-[var(--text-primary)]"
                    : "border-transparent font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <p role="status" className="sr-only">
          {`${t.common.sortedBy} ${activeSortLabel}, ${items.length} ${t.common.rows}`}
        </p>
      </div>

      {items.length === 0 ? (
        <div className="border-y border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-8 text-center text-sm text-[var(--text-secondary)]">
          {t.clubsPage.empty}
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(
            ({
              standing,
              clubRef,
              cleanSheets,
              bigChancesPerMatch,
              passesFinalThirdPerMatch,
            }) => {
              const clubName = getLocalizedText(standing.name, locale);
              const clubAbbr = getClubAbbr(clubRef, locale);

              return (
                <li key={standing.club_id} className="min-w-0">
                  <Link
                    href={`/club/${standing.club_id}/`}
                    className="group flex h-full flex-col justify-between gap-4 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 transition-colors hover:border-[var(--accent-maroon)] focus-visible:outline-2 focus-visible:outline-[var(--accent-maroon)]"
                  >
                    {/* Top strip: Rank / xRk + 5 Form Pips */}
                    <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
                      <div className="flex items-baseline gap-2 text-xs">
                        <BidiNum
                          className={`text-sm font-bold ${
                            standing.rank === 1
                              ? "text-[var(--accent-maroon)]"
                              : "text-[var(--text-primary)]"
                          }`}
                        >
                          {`#${standing.rank}`}
                        </BidiNum>
                        <span className="text-[var(--text-secondary)]">
                          {t.club.xRankLabel}{" "}
                          {standing.expected_rank !== null ? (
                            <BidiNum className="font-semibold text-[var(--text-primary)]">
                              {`#${standing.expected_rank}`}
                            </BidiNum>
                          ) : (
                            <span>{t.common.na}</span>
                          )}
                        </span>
                      </div>

                      <div aria-label={t.clubsPage.formLabel}>
                        <FormPips
                          form={standing.form.slice(-5)}
                          locale={locale}
                          size={18}
                          fontSize={10}
                          gap={3}
                        />
                      </div>
                    </div>

                    {/* Club Crest + Full Name + Abbreviation */}
                    <div className="flex items-center gap-3">
                      <ClubCrest
                        club={clubRef}
                        locale={locale}
                        size={42}
                        framed
                        decorative
                      />
                      <div className="min-w-0">
                        <h2 className="font-editorial truncate text-lg font-semibold text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-maroon)]">
                          {clubName}
                        </h2>
                        <p className="mt-0.5 text-xs font-medium text-[var(--text-secondary)]">
                          <span className="inline-block rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-1.5 py-px font-mono text-[0.6875rem] font-semibold text-[var(--text-primary)]">
                            {clubAbbr}
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Core Standings Strip: Pts, xPTS, GF/GA, G - xG */}
                    <dl className="grid grid-cols-4 gap-2 border-y border-[var(--border-subtle)] py-2.5 text-xs">
                      <div>
                        <dt className="text-[0.6875rem] text-[var(--text-secondary)]">
                          {t.dashboard.table.colPts}
                        </dt>
                        <dd className="mt-0.5 text-sm font-bold text-[var(--accent-maroon)]">
                          <BidiNum>{standing.points}</BidiNum>
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[0.6875rem] text-[var(--text-secondary)]">
                          {t.dashboard.table.colXpts}
                        </dt>
                        <dd className="mt-0.5 text-sm font-semibold text-[var(--text-primary)]">
                          {standing.xpts !== null ? (
                            <BidiNum>{formatDecimal(standing.xpts, 2)}</BidiNum>
                          ) : (
                            <span className="text-xs font-normal text-[var(--text-secondary)]">
                              {t.common.na}
                            </span>
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[0.6875rem] text-[var(--text-secondary)]">
                          {t.clubsPage.goalsPairLabel}
                        </dt>
                        <dd className="mt-0.5 text-sm font-semibold text-[var(--text-primary)] whitespace-nowrap">
                          <BidiNum>{`${standing.goals_for}:${standing.goals_against}`}</BidiNum>
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[0.6875rem] text-[var(--text-secondary)] whitespace-nowrap">
                          {t.dashboard.table.colAttackDelta}
                        </dt>
                        <dd className="mt-0.5">
                          <DeltaBadge value={standing.attack_goals_minus_xg} />
                        </dd>
                      </div>
                    </dl>

                    {/* 3 Key Tactical Metrics */}
                    <dl className="grid grid-cols-3 gap-2 text-[0.6875rem]">
                      <div>
                        <dt className="text-[var(--text-secondary)] leading-tight">
                          {t.club.keyMetrics.cleanSheets}
                        </dt>
                        <dd className="mt-1 text-sm font-bold text-[var(--text-primary)]">
                          {cleanSheets !== null ? (
                            <BidiNum>{cleanSheets}</BidiNum>
                          ) : (
                            <span className="text-xs font-normal text-[var(--text-secondary)]">
                              {t.common.na}
                            </span>
                          )}
                        </dd>
                      </div>
                      <div className="border-s border-[var(--border-subtle)] ps-2">
                        <dt className="text-[var(--text-secondary)] leading-tight">
                          {t.club.keyMetrics.bigChancesPerMatch}
                        </dt>
                        <dd className="mt-1 text-sm font-bold text-[var(--text-primary)]">
                          {bigChancesPerMatch !== null ? (
                            <BidiNum>
                              {formatDecimal(bigChancesPerMatch, 2)}
                            </BidiNum>
                          ) : (
                            <span className="text-xs font-normal text-[var(--text-secondary)]">
                              {t.common.na}
                            </span>
                          )}
                        </dd>
                      </div>
                      <div className="border-s border-[var(--border-subtle)] ps-2">
                        <dt className="text-[var(--text-secondary)] leading-tight">
                          {t.club.keyMetrics.passesFinalThirdPerMatch}
                        </dt>
                        <dd className="mt-1 text-sm font-bold text-[var(--text-primary)]">
                          {passesFinalThirdPerMatch !== null ? (
                            <BidiNum>
                              {formatDecimal(passesFinalThirdPerMatch, 1)}
                            </BidiNum>
                          ) : (
                            <span className="text-xs font-normal text-[var(--text-secondary)]">
                              {t.common.na}
                            </span>
                          )}
                        </dd>
                      </div>
                    </dl>
                  </Link>
                </li>
              );
            },
          )}
        </ul>
      )}
    </div>
  );
}
