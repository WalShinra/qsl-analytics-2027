"use client";

import React from "react";
import Link from "next/link";
import { BidiNum } from "@/components/BidiNum";
import { ClubCrest } from "@/components/ClubCrest";
import { useLanguage } from "@/components/LanguageProvider";
import { PlayerLink } from "@/components/PlayerLink";
import { FormPips } from "@/components/studio/primitives";
import { getClubAbbr } from "@/lib/club-branding";
import {
  buildIntervalRows,
  compareClubToRef,
  getBenchRatio,
  type CompareClubVM,
} from "@/lib/compare";
import {
  formatDecimal,
  formatPercent,
  formatSignedDecimal,
  getLocalizedText,
  getPlayerDisplayName,
} from "@/lib/format";
import type { PlayerCategory } from "@/lib/types";

function InlineBadge({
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
      <span className="inline-flex shrink-0 items-center rounded-[2px] border border-[#8A1538] px-1 py-px font-mono text-[0.6875rem] leading-4 font-semibold text-[#8A1538]">
        {qatLabel}
      </span>
    );
  }
  if (category === "talented") {
    return (
      <span className="inline-flex shrink-0 items-center rounded-[2px] border border-[#B8935A] bg-[#FAF8F5] px-1 py-px font-mono text-[0.6875rem] leading-4 font-semibold text-[#181414]">
        {u21Label}
      </span>
    );
  }
  return null;
}

export function CompareSummaryTable({
  clubA,
  clubB,
}: {
  clubA: CompareClubVM;
  clubB: CompareClubVM;
}) {
  const { locale, t } = useLanguage();
  const r = t.compare.rows;
  const nameA = getLocalizedText(clubA.name, locale);
  const nameB = getLocalizedText(clubB.name, locale);
  const refA = compareClubToRef(clubA);
  const refB = compareClubToRef(clubB);
  const abbrA = getClubAbbr(refA, locale);
  const abbrB = getClubAbbr(refB, locale);
  const intervalRows = buildIntervalRows(clubA, clubB);
  const hasIntervals =
    clubA.goal_events_matches_available > 0 ||
    clubB.goal_events_matches_available > 0;
  const ratioA = getBenchRatio(clubA.bench);
  const ratioB = getBenchRatio(clubB.bench);

  const fmtNum = (val: number | null | undefined, decimals: number) =>
    val !== null && val !== undefined && Number.isFinite(val)
      ? formatDecimal(val, decimals)
      : null;

  const fmtInt = (val: number | null | undefined) =>
    val !== null && val !== undefined && Number.isFinite(val)
      ? String(val)
      : null;

  return (
    <section
      aria-labelledby="compare-summary-heading"
      className="space-y-4 border-t border-[var(--border-subtle)] pt-8"
    >
      <div>
        <h2
          id="compare-summary-heading"
          className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
        >
          {t.compare.summaryHeading}
        </h2>
        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
          {t.compare.summarySubheading}
        </p>
      </div>

      <div className="overflow-x-auto border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <table className="w-full min-w-[22rem] border-collapse text-sm">
          <caption className="sr-only">{`${nameA} ${t.common.vs} ${nameB}`}</caption>
          <thead>
            <tr className="border-b border-[var(--text-primary)] bg-[var(--bg-canvas)] text-xs text-[var(--text-secondary)]">
              <th scope="col" className="px-4 py-2.5 text-start font-semibold">
                <Link
                  href={`/club/${clubA.club_id}/`}
                  className="inline-flex items-center gap-2 text-[var(--accent-maroon)] underline decoration-[var(--accent-maroon)]/40 underline-offset-4 transition-colors hover:decoration-[#8A1538]"
                >
                  <ClubCrest club={refA} locale={locale} size={22} framed={false} decorative />
                  <span>{nameA}</span>
                  <span className="font-mono text-[0.6875rem] font-normal text-[var(--text-secondary)]">
                    {abbrA}
                  </span>
                </Link>
              </th>
              <th scope="col" className="px-4 py-2.5 text-center font-medium">
                {t.common.vs}
              </th>
              <th scope="col" className="px-4 py-2.5 text-end font-semibold">
                <Link
                  href={`/club/${clubB.club_id}/`}
                  className="inline-flex items-center justify-end gap-2 text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors hover:text-[#8A1538] hover:decoration-[#8A1538]"
                >
                  <span className="font-mono text-[0.6875rem] font-normal text-[var(--text-secondary)]">
                    {abbrB}
                  </span>
                  <span>{nameB}</span>
                  <ClubCrest club={refB} locale={locale} size={22} framed={false} decorative />
                </Link>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            <tr>
              <td className="px-4 py-2.5 text-start">
                <BidiNum className="font-semibold text-[var(--accent-maroon)]">
                  {`#${clubA.rank}`}
                </BidiNum>{" "}
                · <BidiNum>{clubA.points}</BidiNum> {r.pointsShort}
              </td>
              <th
                scope="row"
                className="px-4 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
              >
                {r.rankShort} / {r.pointsShort}
              </th>
              <td className="px-4 py-2.5 text-end">
                <BidiNum className="font-semibold text-[var(--text-primary)]">
                  {`#${clubB.rank}`}
                </BidiNum>{" "}
                · <BidiNum>{clubB.points}</BidiNum> {r.pointsShort}
              </td>
            </tr>

            <tr>
              <td className="px-4 py-2.5 text-start text-[var(--text-secondary)]">
                {clubA.xpts !== null ? (
                  <BidiNum className="font-semibold text-[var(--text-primary)]">
                    {formatDecimal(clubA.xpts, 2)}
                  </BidiNum>
                ) : (
                  <span>{t.common.na}</span>
                )}{" "}
                (
                {clubA.expected_rank !== null ? (
                  <BidiNum>{`#${clubA.expected_rank}`}</BidiNum>
                ) : (
                  <span>{t.common.na}</span>
                )}
                ) ·{" "}
                {clubA.points_minus_xpts !== null ? (
                  <BidiNum>
                    {formatSignedDecimal(clubA.points_minus_xpts, 2)}
                  </BidiNum>
                ) : (
                  <span>{t.common.na}</span>
                )}
              </td>
              <th
                scope="row"
                className="px-4 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
              >
                {r.xptsShort} ({r.expectedRankShort}) · {r.deltaShort}
              </th>
              <td className="px-4 py-2.5 text-end text-[var(--text-secondary)]">
                {clubB.xpts !== null ? (
                  <BidiNum className="font-semibold text-[var(--text-primary)]">
                    {formatDecimal(clubB.xpts, 2)}
                  </BidiNum>
                ) : (
                  <span>{t.common.na}</span>
                )}{" "}
                (
                {clubB.expected_rank !== null ? (
                  <BidiNum>{`#${clubB.expected_rank}`}</BidiNum>
                ) : (
                  <span>{t.common.na}</span>
                )}
                ) ·{" "}
                {clubB.points_minus_xpts !== null ? (
                  <BidiNum>
                    {formatSignedDecimal(clubB.points_minus_xpts, 2)}
                  </BidiNum>
                ) : (
                  <span>{t.common.na}</span>
                )}
              </td>
            </tr>

            <tr>
              <td className="px-4 py-2.5 text-start">
                <FormPips
                  form={clubA.form}
                  locale={locale}
                  size={22}
                  fontSize={12}
                  gap={4}
                />
              </td>
              <th
                scope="row"
                className="px-4 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
              >
                {r.form}
              </th>
              <td className="px-4 py-2.5 text-end">
                <FormPips
                  form={clubB.form}
                  locale={locale}
                  size={22}
                  fontSize={12}
                  gap={4}
                />
              </td>
            </tr>

            <tr>
              <td className="px-4 py-2.5 text-start text-xs">
                {fmtInt(clubA.tactical?.cleanSheets) !== null ? (
                  <BidiNum className="font-semibold text-[var(--accent-maroon)]">
                    {fmtInt(clubA.tactical?.cleanSheets)!}
                  </BidiNum>
                ) : (
                  <span className="text-[var(--text-secondary)]">
                    {t.common.na}
                  </span>
                )}
              </td>
              <th
                scope="row"
                className="px-4 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
              >
                {r.cleanSheets}
              </th>
              <td className="px-4 py-2.5 text-end text-xs">
                {fmtInt(clubB.tactical?.cleanSheets) !== null ? (
                  <BidiNum className="font-semibold text-[var(--text-primary)]">
                    {fmtInt(clubB.tactical?.cleanSheets)!}
                  </BidiNum>
                ) : (
                  <span className="text-[var(--text-secondary)]">
                    {t.common.na}
                  </span>
                )}
              </td>
            </tr>

            <tr>
              <td className="px-4 py-2.5 text-start text-xs">
                {fmtNum(clubA.tactical?.bigChancesPerMatch, 2) !== null ? (
                  <BidiNum className="font-semibold text-[var(--accent-maroon)]">
                    {fmtNum(clubA.tactical?.bigChancesPerMatch, 2)!}
                  </BidiNum>
                ) : (
                  <span className="text-[var(--text-secondary)]">
                    {t.common.na}
                  </span>
                )}
              </td>
              <th
                scope="row"
                className="px-4 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
              >
                {r.bigChancesPerMatch}
              </th>
              <td className="px-4 py-2.5 text-end text-xs">
                {fmtNum(clubB.tactical?.bigChancesPerMatch, 2) !== null ? (
                  <BidiNum className="font-semibold text-[var(--text-primary)]">
                    {fmtNum(clubB.tactical?.bigChancesPerMatch, 2)!}
                  </BidiNum>
                ) : (
                  <span className="text-[var(--text-secondary)]">
                    {t.common.na}
                  </span>
                )}
              </td>
            </tr>

            <tr>
              <td className="px-4 py-2.5 text-start text-xs">
                {fmtNum(clubA.tactical?.passesFinalThirdPerMatch, 1) !==
                null ? (
                  <BidiNum className="font-semibold text-[var(--accent-maroon)]">
                    {fmtNum(clubA.tactical?.passesFinalThirdPerMatch, 1)!}
                  </BidiNum>
                ) : (
                  <span className="text-[var(--text-secondary)]">
                    {t.common.na}
                  </span>
                )}
              </td>
              <th
                scope="row"
                className="px-4 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
              >
                {r.passesFinalThirdPerMatch}
              </th>
              <td className="px-4 py-2.5 text-end text-xs">
                {fmtNum(clubB.tactical?.passesFinalThirdPerMatch, 1) !==
                null ? (
                  <BidiNum className="font-semibold text-[var(--text-primary)]">
                    {fmtNum(clubB.tactical?.passesFinalThirdPerMatch, 1)!}
                  </BidiNum>
                ) : (
                  <span className="text-[var(--text-secondary)]">
                    {t.common.na}
                  </span>
                )}
              </td>
            </tr>

            <tr>
              <td className="px-4 py-2.5 text-start text-xs">
                {clubA.homeAway ? (
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span>
                      {r.homeShort}{" "}
                      {fmtNum(clubA.homeAway.homePpg, 2) !== null ? (
                        <BidiNum className="font-semibold text-[var(--accent-maroon)]">
                          {fmtNum(clubA.homeAway.homePpg, 2)!}
                        </BidiNum>
                      ) : (
                        <span className="text-[var(--text-secondary)]">
                          {t.common.na}
                        </span>
                      )}
                    </span>
                    <span className="text-[var(--border-strong)]">·</span>
                    <span>
                      {r.awayShort}{" "}
                      {fmtNum(clubA.homeAway.awayPpg, 2) !== null ? (
                        <BidiNum className="font-semibold text-[var(--text-primary)]">
                          {fmtNum(clubA.homeAway.awayPpg, 2)!}
                        </BidiNum>
                      ) : (
                        <span className="text-[var(--text-secondary)]">
                          {t.common.na}
                        </span>
                      )}
                    </span>
                  </div>
                ) : (
                  <span className="text-[var(--text-secondary)]">
                    {t.common.na}
                  </span>
                )}
              </td>
              <th
                scope="row"
                className="px-4 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
              >
                {r.homeAwayPpg}
              </th>
              <td className="px-4 py-2.5 text-end text-xs">
                {clubB.homeAway ? (
                  <div className="flex flex-wrap items-baseline justify-end gap-x-2 gap-y-0.5">
                    <span>
                      {r.homeShort}{" "}
                      {fmtNum(clubB.homeAway.homePpg, 2) !== null ? (
                        <BidiNum className="font-semibold text-[var(--text-primary)]">
                          {fmtNum(clubB.homeAway.homePpg, 2)!}
                        </BidiNum>
                      ) : (
                        <span className="text-[var(--text-secondary)]">
                          {t.common.na}
                        </span>
                      )}
                    </span>
                    <span className="text-[var(--border-strong)]">·</span>
                    <span>
                      {r.awayShort}{" "}
                      {fmtNum(clubB.homeAway.awayPpg, 2) !== null ? (
                        <BidiNum className="font-semibold text-[var(--text-primary)]">
                          {fmtNum(clubB.homeAway.awayPpg, 2)!}
                        </BidiNum>
                      ) : (
                        <span className="text-[var(--text-secondary)]">
                          {t.common.na}
                        </span>
                      )}
                    </span>
                  </div>
                ) : (
                  <span className="text-[var(--text-secondary)]">
                    {t.common.na}
                  </span>
                )}
              </td>
            </tr>

            <tr>
              <td className="px-4 py-2.5 text-start text-xs">
                {clubA.qfa.quota_minutes_share_pct !== null ? (
                  <BidiNum className="font-semibold text-[var(--text-primary)]">
                    {formatPercent(clubA.qfa.quota_minutes_share_pct, 1)}
                  </BidiNum>
                ) : (
                  <span className="text-[var(--text-secondary)]">
                    {t.common.na}
                  </span>
                )}{" "}
                /{" "}
                {clubA.qfa.quota_gi_share_pct !== null ? (
                  <BidiNum>
                    {formatPercent(clubA.qfa.quota_gi_share_pct, 1)}
                  </BidiNum>
                ) : (
                  <span className="text-[var(--text-secondary)]">
                    {t.common.na}
                  </span>
                )}
              </td>
              <th
                scope="row"
                className="px-4 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
              >
                {r.quotaMinutesShare} / {r.quotaGiShare}
              </th>
              <td className="px-4 py-2.5 text-end text-xs">
                {clubB.qfa.quota_minutes_share_pct !== null ? (
                  <BidiNum className="font-semibold text-[var(--text-primary)]">
                    {formatPercent(clubB.qfa.quota_minutes_share_pct, 1)}
                  </BidiNum>
                ) : (
                  <span className="text-[var(--text-secondary)]">
                    {t.common.na}
                  </span>
                )}{" "}
                /{" "}
                {clubB.qfa.quota_gi_share_pct !== null ? (
                  <BidiNum>
                    {formatPercent(clubB.qfa.quota_gi_share_pct, 1)}
                  </BidiNum>
                ) : (
                  <span className="text-[var(--text-secondary)]">
                    {t.common.na}
                  </span>
                )}
              </td>
            </tr>

            <tr>
              <td className="px-4 py-2.5 text-start text-xs">
                {clubA.bench ? (
                  <>
                    <BidiNum className="font-semibold text-[var(--accent-maroon)]">
                      {clubA.bench.bench_goal_involvements}
                    </BidiNum>{" "}
                    {r.giShort} (
                    <BidiNum>{clubA.bench.bench_appearances}</BidiNum>{" "}
                    {clubA.bench.bench_appearances <= 1
                      ? r.benchAppsSingular
                      : r.benchApps}{" "}
                    ·{" "}
                    {ratioA !== null ? (
                      <BidiNum>{formatDecimal(ratioA, 2)}</BidiNum>
                    ) : (
                      <span>{t.common.na}</span>
                    )}
                    )
                  </>
                ) : (
                  t.common.na
                )}
              </td>
              <th
                scope="row"
                className="px-4 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
              >
                {r.benchImpact}
              </th>
              <td className="px-4 py-2.5 text-end text-xs">
                {clubB.bench ? (
                  <>
                    <BidiNum className="font-semibold text-[var(--text-primary)]">
                      {clubB.bench.bench_goal_involvements}
                    </BidiNum>{" "}
                    {r.giShort} (
                    <BidiNum>{clubB.bench.bench_appearances}</BidiNum>{" "}
                    {clubB.bench.bench_appearances <= 1
                      ? r.benchAppsSingular
                      : r.benchApps}{" "}
                    ·{" "}
                    {ratioB !== null ? (
                      <BidiNum>{formatDecimal(ratioB, 2)}</BidiNum>
                    ) : (
                      <span>{t.common.na}</span>
                    )}
                    )
                  </>
                ) : (
                  t.common.na
                )}
              </td>
            </tr>

            <tr>
              <td className="px-4 py-2.5 text-start text-xs">
                {clubA.gameState ? (
                  <div className="space-y-0.5">
                    <div>
                      {r.scoredFirst}:{" "}
                      <BidiNum>{clubA.gameState.scoredFirst}</BidiNum> ·{" "}
                      <BidiNum>{clubA.gameState.ptsAfterScoredFirst}</BidiNum>{" "}
                      {r.pointsShort} (
                      {clubA.gameState.ppmScoredFirst !== null ? (
                        <BidiNum>
                          {formatDecimal(clubA.gameState.ppmScoredFirst, 2)}
                        </BidiNum>
                      ) : (
                        <span>{t.common.na}</span>
                      )}
                      )
                    </div>
                    <div>
                      {r.concededFirst}:{" "}
                      <BidiNum>{clubA.gameState.concededFirst}</BidiNum> ·{" "}
                      <BidiNum>{clubA.gameState.ptsAfterConcededFirst}</BidiNum>{" "}
                      {r.pointsShort} (
                      {clubA.gameState.ppmConcededFirst !== null ? (
                        <BidiNum>
                          {formatDecimal(clubA.gameState.ppmConcededFirst, 2)}
                        </BidiNum>
                      ) : (
                        <span>{t.common.na}</span>
                      )}
                      )
                    </div>
                  </div>
                ) : (
                  t.common.na
                )}
              </td>
              <th
                scope="row"
                className="px-4 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
              >
                {r.gameState}
              </th>
              <td className="px-4 py-2.5 text-end text-xs">
                {clubB.gameState ? (
                  <div className="space-y-0.5">
                    <div>
                      {r.scoredFirst}:{" "}
                      <BidiNum>{clubB.gameState.scoredFirst}</BidiNum> ·{" "}
                      <BidiNum>{clubB.gameState.ptsAfterScoredFirst}</BidiNum>{" "}
                      {r.pointsShort} (
                      {clubB.gameState.ppmScoredFirst !== null ? (
                        <BidiNum>
                          {formatDecimal(clubB.gameState.ppmScoredFirst, 2)}
                        </BidiNum>
                      ) : (
                        <span>{t.common.na}</span>
                      )}
                      )
                    </div>
                    <div>
                      {r.concededFirst}:{" "}
                      <BidiNum>{clubB.gameState.concededFirst}</BidiNum> ·{" "}
                      <BidiNum>{clubB.gameState.ptsAfterConcededFirst}</BidiNum>{" "}
                      {r.pointsShort} (
                      {clubB.gameState.ppmConcededFirst !== null ? (
                        <BidiNum>
                          {formatDecimal(clubB.gameState.ppmConcededFirst, 2)}
                        </BidiNum>
                      ) : (
                        <span>{t.common.na}</span>
                      )}
                      )
                    </div>
                  </div>
                ) : (
                  t.common.na
                )}
              </td>
            </tr>

            <tr>
              <td className="px-4 py-2.5 text-start text-xs">
                {clubA.topPlayers.length === 0 ? (
                  t.common.na
                ) : (
                  <ul className="space-y-1">
                    {clubA.topPlayers.map((p) => (
                      <li
                        key={`sum-a-${p.player_id}`}
                        className="flex flex-wrap items-center gap-1.5"
                      >
                        <PlayerLink
                          playerId={p.player_id}
                          name={getPlayerDisplayName(
                            p.name,
                            p.name_ar,
                            locale,
                            t.common.na,
                          )}
                          className="font-semibold text-[var(--text-primary)]"
                        />
                        <InlineBadge
                          category={p.category}
                          qatLabel={t.players.badge.qat}
                          u21Label={t.players.badge.u21}
                        />
                        <BidiNum className="font-semibold text-[var(--accent-maroon)]">
                          {p.goal_involvements}
                        </BidiNum>
                      </li>
                    ))}
                  </ul>
                )}
              </td>
              <th
                scope="row"
                className="px-4 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
              >
                {r.topPlayers}
              </th>
              <td className="px-4 py-2.5 text-end text-xs">
                {clubB.topPlayers.length === 0 ? (
                  t.common.na
                ) : (
                  <ul className="space-y-1">
                    {clubB.topPlayers.map((p) => (
                      <li
                        key={`sum-b-${p.player_id}`}
                        className="flex flex-wrap items-center justify-end gap-1.5"
                      >
                        <PlayerLink
                          playerId={p.player_id}
                          name={getPlayerDisplayName(
                            p.name,
                            p.name_ar,
                            locale,
                            t.common.na,
                          )}
                          className="font-semibold text-[var(--text-primary)]"
                        />
                        <InlineBadge
                          category={p.category}
                          qatLabel={t.players.badge.qat}
                          u21Label={t.players.badge.u21}
                        />
                        <BidiNum className="font-semibold text-[var(--text-primary)]">
                          {p.goal_involvements}
                        </BidiNum>
                      </li>
                    ))}
                  </ul>
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {hasIntervals ? (
        <div className="overflow-x-auto border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <table className="w-full min-w-[22rem] border-collapse text-xs">
            <caption className="sr-only">{r.intervalsTitle}</caption>
            <thead>
              <tr className="border-b border-[var(--text-primary)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]">
                <th scope="col" className="px-3 py-2 text-start font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <ClubCrest club={refA} locale={locale} size={16} framed={false} decorative />
                    <span>
                      {abbrA} {t.club.intervals.goalsFor}
                    </span>
                  </span>
                </th>
                <th scope="col" className="px-3 py-2 text-start font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <ClubCrest club={refB} locale={locale} size={16} framed={false} decorative />
                    <span>
                      {abbrB} {t.club.intervals.goalsAgainst}
                    </span>
                  </span>
                </th>
                <th scope="col" className="px-3 py-2 text-center font-semibold">
                  {r.intervalsTitle}
                </th>
                <th scope="col" className="px-3 py-2 text-end font-semibold">
                  <span className="inline-flex items-center justify-end gap-1.5">
                    <span>
                      {abbrB} {t.club.intervals.goalsFor}
                    </span>
                    <ClubCrest club={refB} locale={locale} size={16} framed={false} decorative />
                  </span>
                </th>
                <th scope="col" className="px-3 py-2 text-end font-semibold">
                  <span className="inline-flex items-center justify-end gap-1.5">
                    <span>
                      {abbrA} {t.club.intervals.goalsAgainst}
                    </span>
                    <ClubCrest club={refA} locale={locale} size={16} framed={false} decorative />
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {intervalRows.map((row) => (
                <tr key={`sum-int-${row.interval}`}>
                  <td className="px-3 py-2 text-start">
                    <BidiNum className="font-semibold text-[var(--accent-maroon)]">
                      {row.aFor}
                    </BidiNum>
                  </td>
                  <td className="px-3 py-2 text-start">
                    <BidiNum>{row.bAgainst}</BidiNum>
                  </td>
                  <th
                    scope="row"
                    className="px-3 py-2 text-center font-medium text-[var(--text-secondary)]"
                  >
                    <BidiNum>{`${row.interval}'`}</BidiNum>
                  </th>
                  <td className="px-3 py-2 text-end">
                    <BidiNum className="font-semibold text-[var(--text-primary)]">
                      {row.bFor}
                    </BidiNum>
                  </td>
                  <td className="px-3 py-2 text-end">
                    <BidiNum>{row.aAgainst}</BidiNum>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="border-y border-[var(--border-subtle)] py-3 text-center text-xs text-[var(--text-secondary)]">
          {r.intervalsEmpty}
        </p>
      )}
    </section>
  );
}
