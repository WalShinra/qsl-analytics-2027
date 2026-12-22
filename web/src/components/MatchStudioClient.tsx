"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BidiNum, ScorePair } from "@/components/BidiNum";
import { useLanguage } from "@/components/LanguageProvider";
import { MatchStudioCanvas } from "@/components/MatchStudioCanvas";
import { ExportStage } from "@/components/studio/ExportStage";
import { ExportToolbar } from "@/components/studio/ExportToolbar";
import { useExportPng } from "@/components/studio/useExportPng";
import {
  formatDateTime,
  formatDecimal,
  formatPercent,
  getLocalizedText,
} from "@/lib/format";
import type { LocalizedText, MatchCard } from "@/lib/types";

export interface MatchNavOption {
  match_id: string;
  round_number: number;
  home_name: LocalizedText;
  away_name: LocalizedText;
  home_score?: number | null;
  away_score?: number | null;
  score_label: string;
}

export function MatchStudioClient({
  match,
  allMatches,
}: {
  match: MatchCard | null;
  allMatches: MatchNavOption[];
}) {
  const { locale, t } = useLanguage();
  const router = useRouter();

  const {
    preset,
    setPreset,
    isExporting,
    exportStatus,
    exportError,
    exportedResult,
    canvasRef,
    handleExport,
  } = useExportPng({
    kind: "match",
    slug: match ? match.match_id : "unavailable",
    locale,
    exportingMessage: t.matchStudio.exporting,
    successMessage: t.matchStudio.exportSuccess,
    errorMessage: t.matchStudio.exportError,
  });

  const titleText = match
    ? `${getLocalizedText(match.home_team.name, locale)} ${t.common.vs} ${getLocalizedText(match.away_team.name, locale)}`
    : t.matchStudio.unavailable.title;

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

  const formatOptionScore = (m: MatchNavOption) => {
    if (
      m.home_score !== null &&
      m.home_score !== undefined &&
      m.away_score !== null &&
      m.away_score !== undefined
    ) {
      return locale === "ar"
        ? `\u200F${m.home_score}\u200F–\u200F${m.away_score}\u200F`
        : `${m.home_score}–${m.away_score}`;
    }
    return t.common.na;
  };

  return (
    <div className="min-w-0 max-w-full space-y-6">
      {/* L1: 1-line breadcrumb + match switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-secondary)]">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2">
          <Link
            href="/"
            className="hover:text-[var(--accent-maroon)] hover:underline"
          >
            {t.nav.standings}
          </Link>
          <span aria-hidden="true" className="text-[var(--border-strong)]">
            /
          </span>
          <span className="font-semibold text-[var(--text-primary)]">
            {t.matchStudio.breadcrumb}
          </span>
        </nav>

        {allMatches.length > 1 && match ? (
          <label className="flex min-w-0 items-center gap-2 text-xs text-[var(--text-secondary)]">
            <span className="shrink-0">{t.matchStudio.switcherLabel}</span>
            <select
              value={match.match_id}
              onChange={(e) => router.push(`/match/${e.target.value}/`)}
              className="min-h-8 max-w-[16rem] truncate rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-primary)] sm:max-w-[22rem]"
            >
              {allMatches.map((m) => (
                <option key={m.match_id} value={m.match_id}>
                  {t.matchStudio.roundShortPrefix}
                  {m.round_number} · {getLocalizedText(m.home_name, locale)}{" "}
                  {formatOptionScore(m)} {getLocalizedText(m.away_name, locale)}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>

      {/* L2: Factual editorial title + metadata */}
      <header className="space-y-1.5 border-b border-[var(--border-subtle)] pb-5">
        <p className="text-xs font-semibold text-[var(--accent-maroon)]">
          {match ? (
            <>
              {t.common.round} <BidiNum>{match.round_number}</BidiNum> ·{" "}
              <BidiNum>{t.brand.seasonBadge}</BidiNum>
            </>
          ) : (
            <>
              {t.matchStudio.breadcrumb} ·{" "}
              <BidiNum>{t.brand.seasonBadge}</BidiNum>
            </>
          )}
        </p>

        <h1
          className="font-editorial font-semibold text-[var(--text-primary)]"
          style={{
            fontSize: "clamp(1.6rem, 1.2rem + 1.4vw, 2.25rem)",
            lineHeight: 1.15,
          }}
        >
          {match ? (
            <span className="inline-flex flex-wrap items-baseline gap-x-2">
              <span>{getLocalizedText(match.home_team.name, locale)}</span>
              <ScorePair
                home={match.score.home}
                away={match.score.away}
                naLabel={t.common.na}
                className="font-semibold text-[var(--accent-maroon)]"
              />
              <span>{getLocalizedText(match.away_team.name, locale)}</span>
            </span>
          ) : (
            t.matchStudio.unavailable.title
          )}
        </h1>

        {match ? (
          <p className="text-sm text-[var(--text-secondary)]">
            {match.stadium
              ? getLocalizedText(match.stadium, locale)
              : t.common.na}{" "}
            · <BidiNum>{formatDateTime(match.kickoff_utc, locale)}</BidiNum>
          </p>
        ) : null}
      </header>

      {/* Discreet 1-line Export Toolbar */}
      <ExportToolbar
        preset={preset}
        onPresetChange={setPreset}
        onExport={handleExport}
        isExporting={isExporting}
        formatGroupLabel={t.matchStudio.formatLabel}
        socialLabel={t.matchStudio.formatSocial}
        broadcastLabel={t.matchStudio.formatBroadcast}
        exportLabel={t.matchStudio.exportPng}
        exportingLabel={t.matchStudio.exporting}
      />

      {/* Unavailable Data Notice */}
      {!match ? (
        <section className="rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] border-s-[var(--accent-maroon)] bg-[var(--bg-surface)] p-5">
          <h2 className="font-editorial text-lg font-semibold text-[var(--text-primary)]">
            {t.matchStudio.unavailable.title}
          </h2>
          <p className="mt-1.5 max-w-[66ch] text-sm text-[var(--text-secondary)]">
            {t.matchStudio.unavailable.body}
          </p>
          <p className="mt-1.5 max-w-[66ch] text-xs text-[var(--text-secondary)]">
            {t.matchStudio.unavailable.hint}
          </p>
        </section>
      ) : null}

      {/* Responsive WYSIWYG Preview Stage */}
      <ExportStage
        preset={preset}
        exportStatus={exportStatus}
        exportError={exportError}
        exportedResult={exportedResult}
        exportedTitle={t.matchStudio.exportedPreviewTitle}
        downloadAgainLabel={t.matchStudio.downloadAgain}
        previewAlt={titleText}
      >
        <MatchStudioCanvas
          ref={canvasRef}
          match={match}
          format={preset}
          locale={locale}
        />
      </ExportStage>

      {/* Accessible Match Data Summary */}
      {match ? (
        <section
          aria-labelledby="match-summary-heading"
          className="space-y-4 border-t border-[var(--border-subtle)] pt-8"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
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
            <div className="flex flex-wrap gap-4 text-xs">
              <Link
                href={`/club/${match.home_team.id}/`}
                className="font-semibold text-[var(--accent-maroon)] underline-offset-4 hover:underline"
              >
                {getLocalizedText(match.home_team.name, locale)} —{" "}
                {t.matchStudio.viewClubProfile}
              </Link>
              <Link
                href={`/club/${match.away_team.id}/`}
                className="font-semibold text-[var(--accent-maroon)] underline-offset-4 hover:underline"
              >
                {getLocalizedText(match.away_team.name, locale)} —{" "}
                {t.matchStudio.viewClubProfile}
              </Link>
            </div>
          </div>

          <div className="overflow-x-auto border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <table className="w-full min-w-[20rem] border-collapse text-sm">
              <caption className="sr-only">{titleText}</caption>
              <thead>
                <tr className="border-b border-[var(--text-primary)] bg-[var(--bg-canvas)] text-xs text-[var(--text-secondary)]">
                  <th
                    scope="col"
                    className="px-4 py-2.5 text-start font-semibold"
                  >
                    {getLocalizedText(match.home_team.name, locale)}
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-2.5 text-center font-medium"
                  >
                    {t.matchStudio.card.kickoff}:{" "}
                    <BidiNum>
                      {formatDateTime(match.kickoff_utc, locale)}
                    </BidiNum>
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-2.5 text-end font-semibold"
                  >
                    {getLocalizedText(match.away_team.name, locale)}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                <tr>
                  <td className="px-4 py-2.5 text-start font-bold text-[var(--text-primary)]">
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
                    className="px-4 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {t.dashboard.matches.scoreLabel}
                  </th>
                  <td className="px-4 py-2.5 text-end font-bold text-[var(--text-primary)]">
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
                  <td className="px-4 py-2.5 text-start">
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
                    className="px-4 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {t.matchStudio.card.xg}
                  </th>
                  <td className="px-4 py-2.5 text-end">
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
                  <td className="px-4 py-2.5 text-start">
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
                    className="px-4 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {t.matchStudio.card.shots} (
                    {t.matchStudio.card.shotsOnTarget})
                  </th>
                  <td className="px-4 py-2.5 text-end">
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
                  <td className="px-4 py-2.5 text-start">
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
                    className="px-4 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {t.matchStudio.card.possession}
                  </th>
                  <td className="px-4 py-2.5 text-end">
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
                  <td className="px-4 py-2.5 text-start">
                    {match.expected_outcome ? (
                      <BidiNum className="font-semibold text-[var(--text-primary)]">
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
                    className="px-4 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {t.matchStudio.card.xpts} / {t.matchStudio.card.winProb}
                  </th>
                  <td className="px-4 py-2.5 text-end">
                    {match.expected_outcome ? (
                      <BidiNum className="font-semibold text-[var(--text-primary)]">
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
                  <td className="px-4 py-2.5 text-start">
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
                    className="px-4 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {`${t.matchStudio.card.quotaForeign} / ${t.matchStudio.card.quotaTalented} / ${t.matchStudio.card.quotaLocal}`}
                  </th>
                  <td className="px-4 py-2.5 text-end">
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
        </section>
      ) : null}
    </div>
  );
}
