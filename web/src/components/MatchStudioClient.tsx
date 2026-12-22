"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BidiNum, ScorePair } from "@/components/BidiNum";
import { useLanguage } from "@/components/LanguageProvider";
import { MatchLineups } from "@/components/MatchLineups";
import { MatchStudioCanvas } from "@/components/MatchStudioCanvas";
import { ExportStage } from "@/components/studio/ExportStage";
import { ExportToolbar } from "@/components/studio/ExportToolbar";
import { LineupCanvas } from "@/components/studio/LineupCanvas";
import { useExportPng } from "@/components/studio/useExportPng";
import { formatDateTime, getLocalizedText } from "@/lib/format";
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
      {/* Breadcrumb + match switcher */}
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

      {/* Editorial title + metadata */}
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

      {/* Export Toolbar (Social, Broadcast, Lineup) */}
      <ExportToolbar
        preset={preset}
        onPresetChange={setPreset}
        onExport={handleExport}
        isExporting={isExporting}
        formatGroupLabel={t.matchStudio.formatLabel}
        socialLabel={t.matchStudio.formatSocial}
        broadcastLabel={t.matchStudio.formatBroadcast}
        lineupLabel={t.matchStudio.formatLineup}
        exportLabel={t.matchStudio.exportPng}
        exportingLabel={t.matchStudio.exporting}
      />

      {/* Unavailable Notice */}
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

      {/* Responsive Preview Stage */}
      <ExportStage
        preset={preset}
        exportStatus={exportStatus}
        exportError={exportError}
        exportedResult={exportedResult}
        exportedTitle={t.matchStudio.exportedPreviewTitle}
        downloadAgainLabel={t.matchStudio.downloadAgain}
        previewAlt={titleText}
      >
        {preset === "lineup" ? (
          <LineupCanvas ref={canvasRef} match={match} locale={locale} />
        ) : (
          <MatchStudioCanvas
            ref={canvasRef}
            match={match}
            format={preset}
            locale={locale}
          />
        )}
      </ExportStage>

      {/* Tactical Pitch 11v11 + Enriched Match Key Stats Summary */}
      {match ? <MatchLineups match={match} /> : null}
    </div>
  );
}
