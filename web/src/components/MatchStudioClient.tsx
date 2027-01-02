"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BidiNum, ScorePair } from "@/components/BidiNum";
import { ClubCrest } from "@/components/ClubCrest";
import { useLanguage } from "@/components/LanguageProvider";
import { MatchLineups } from "@/components/MatchLineups";
import { MatchStudioCanvas } from "@/components/MatchStudioCanvas";
import { ExportPreviewModal } from "@/components/studio/ExportPreviewModal";
import { ExportStage } from "@/components/studio/ExportStage";
import { ExportToolbar } from "@/components/studio/ExportToolbar";
import { LineupCanvas } from "@/components/studio/LineupCanvas";
import { useExportPng } from "@/components/studio/useExportPng";
import {
  formatDateTime,
  formatDecimal,
  formatPercent,
  getLocalizedText,
} from "@/lib/format";
import type {
  LeagueTacticalAverages,
  LocalizedText,
  MatchCard,
} from "@/lib/types";

export interface MatchNavOption {
  match_id: string;
  round_number: number;
  stage_name?: LocalizedText | null;
  home_name: LocalizedText;
  away_name: LocalizedText;
  home_score?: number | null;
  away_score?: number | null;
  score_label: string;
}

export function MatchStudioClient({
  match,
  allMatches,
  leagueAverages = null,
  qslClubIds,
}: {
  match: MatchCard | null;
  allMatches: MatchNavOption[];
  leagueAverages?: LeagueTacticalAverages | null;
  qslClubIds?: string[];
}) {
  const { locale, t } = useLanguage();
  const router = useRouter();
  const [viewMode, setViewMode] = useState<"read" | "export">("read");
  const [previewModalOpen, setPreviewModalOpen] = useState(false);

  const isCupMatch = Boolean(
    match?.competition_id && match.competition_id !== "qsl",
  );
  const qslClubSet = qslClubIds ? new Set(qslClubIds) : null;
  const canLinkClub = (clubId: string) =>
    qslClubSet ? qslClubSet.has(clubId) : true;

  const hasPenalties = Boolean(
    match &&
      match.score.penalties_home !== null &&
      match.score.penalties_home !== undefined &&
      match.score.penalties_away !== null &&
      match.score.penalties_away !== undefined,
  );
  const wentToExtraTime = Boolean(match?.score.went_to_extra_time);
  const qualifiedClub =
    match && match.score.qualified_team_id
      ? match.score.qualified_team_id === match.home_team.id
        ? match.home_team
        : match.score.qualified_team_id === match.away_team.id
          ? match.away_team
          : null
      : null;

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
    <div className="min-w-0 max-w-full space-y-5">
      {/* Breadcrumb + match switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-secondary)]">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2">
          <Link
            href="/"
            className="underline-offset-4 hover:text-[#8A1538] hover:underline"
          >
            {t.nav.standings}
          </Link>
          <span aria-hidden="true" className="text-[var(--border-strong)]">
            /
          </span>
          {isCupMatch && match?.competition_id ? (
            <>
              <Link
                href="/cups/"
                className="underline-offset-4 hover:text-[#8A1538] hover:underline"
              >
                {t.nav.cups}
              </Link>
              <span aria-hidden="true" className="text-[var(--border-strong)]">
                /
              </span>
              <Link
                href={`/cups/${match.competition_id}/`}
                className="underline-offset-4 hover:text-[#8A1538] hover:underline"
              >
                {match.competition_name
                  ? getLocalizedText(match.competition_name, locale)
                  : match.competition_id}
              </Link>
            </>
          ) : (
            <Link
              href="/matches/"
              className="underline-offset-4 hover:text-[#8A1538] hover:underline"
            >
              {t.nav.matches}
            </Link>
          )}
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
                  {m.stage_name
                    ? `${getLocalizedText(m.stage_name, locale)} · `
                    : `${t.matchStudio.roundShortPrefix}${m.round_number} · `}
                  {getLocalizedText(m.home_name, locale)}{" "}
                  {formatOptionScore(m)} {getLocalizedText(m.away_name, locale)}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>

      {/* Editorial title (clickable club names for QSL clubs) + mode switch */}
      <header className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-4 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--accent-maroon)]">
            {match ? (
              isCupMatch ? (
                <>
                  <span className="rounded-[2px] border border-[var(--accent-maroon)] px-1.5 py-0.5 text-[0.6875rem]">
                    {match.competition_name
                      ? getLocalizedText(match.competition_name, locale)
                      : t.cups.match.cupBadge}
                  </span>
                  {match.stage_name ? (
                    <span>{getLocalizedText(match.stage_name, locale)}</span>
                  ) : null}
                  <span>·</span>
                  <BidiNum>{t.brand.seasonBadge}</BidiNum>
                </>
              ) : (
                <>
                  {t.common.round} <BidiNum>{match.round_number}</BidiNum> ·{" "}
                  <BidiNum>{t.brand.seasonBadge}</BidiNum>
                </>
              )
            ) : (
              <>
                {t.matchStudio.breadcrumb} ·{" "}
                <BidiNum>{t.brand.seasonBadge}</BidiNum>
              </>
            )}
          </div>

          <h1
            className="font-editorial font-semibold text-[var(--text-primary)]"
            style={{
              fontSize: "clamp(1.45rem, 1.15rem + 1.25vw, 2.15rem)",
              lineHeight: 1.15,
            }}
          >
            {match ? (
              <span className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                {canLinkClub(match.home_team.id) ? (
                  <Link
                    href={`/club/${match.home_team.id}/`}
                    className="inline-flex items-center gap-2 underline decoration-[var(--border-strong)] decoration-1 underline-offset-4 transition-colors hover:text-[#8A1538] hover:decoration-[#8A1538]"
                  >
                    <ClubCrest
                      club={match.home_team}
                      locale={locale}
                      size={28}
                      framed={false}
                      fallbackSide="home"
                      decorative
                    />
                    <span>{getLocalizedText(match.home_team.name, locale)}</span>
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-2">
                    <ClubCrest
                      club={match.home_team}
                      locale={locale}
                      size={28}
                      framed={false}
                      fallbackSide="home"
                      decorative
                    />
                    <span>{getLocalizedText(match.home_team.name, locale)}</span>
                  </span>
                )}
                <ScorePair
                  home={match.score.home}
                  away={match.score.away}
                  naLabel={t.common.na}
                  className="font-semibold text-[var(--accent-maroon)]"
                />
                {canLinkClub(match.away_team.id) ? (
                  <Link
                    href={`/club/${match.away_team.id}/`}
                    className="inline-flex items-center gap-2 underline decoration-[var(--border-strong)] decoration-1 underline-offset-4 transition-colors hover:text-[#8A1538] hover:decoration-[#8A1538]"
                  >
                    <span>{getLocalizedText(match.away_team.name, locale)}</span>
                    <ClubCrest
                      club={match.away_team}
                      locale={locale}
                      size={28}
                      framed={false}
                      fallbackSide="away"
                      decorative
                    />
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-2">
                    <span>{getLocalizedText(match.away_team.name, locale)}</span>
                    <ClubCrest
                      club={match.away_team}
                      locale={locale}
                      size={28}
                      framed={false}
                      fallbackSide="away"
                      decorative
                    />
                  </span>
                )}
              </span>
            ) : (
              t.matchStudio.unavailable.title
            )}
          </h1>

          {match && (wentToExtraTime || hasPenalties || qualifiedClub) ? (
            <div
              data-testid="cup-match-outcome-strip"
              className="flex flex-wrap items-center gap-2 pt-0.5 text-xs"
            >
              {wentToExtraTime ? (
                <span className="rounded-[2px] border border-[var(--accent-sand)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[0.6875rem] font-semibold text-[var(--text-primary)]">
                  {t.cups.bracket.aetTag} · {t.cups.match.extraTimeNote}
                </span>
              ) : null}
              {hasPenalties ? (
                <span className="rounded-[2px] border border-[var(--accent-maroon)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[0.6875rem] font-semibold text-[var(--accent-maroon)]">
                  {t.cups.bracket.penTag}{" "}
                  <ScorePair
                    home={match.score.penalties_home ?? null}
                    away={match.score.penalties_away ?? null}
                    naLabel={t.common.na}
                  />
                </span>
              ) : null}
              {qualifiedClub ? (
                <span className="text-[var(--text-secondary)]">
                  {t.cups.match.qualifiedPrefix}{" "}
                  <strong className="font-semibold text-[var(--accent-maroon)]">
                    {getLocalizedText(qualifiedClub.name, locale)}
                  </strong>
                </span>
              ) : null}
            </div>
          ) : null}

          {match ? (
            <p className="text-xs text-[var(--text-secondary)] sm:text-sm">
              {match.stadium
                ? getLocalizedText(match.stadium, locale)
                : t.common.na}{" "}
              · <BidiNum>{formatDateTime(match.kickoff_utc, locale)}</BidiNum>
            </p>
          ) : null}
        </div>

        {/* Mode switch: Web reading view (default) vs PNG Export Studio + Live Modal */}
        {match ? (
          <div className="flex flex-wrap shrink-0 items-center gap-2 self-start md:self-end">
            <div
              role="tablist"
              aria-label={t.matchStudio.formatLabel}
              className="flex shrink-0 items-center gap-2"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === "read"}
                onClick={() => setViewMode("read")}
                className={`min-h-9 rounded-[2px] border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  viewMode === "read"
                    ? "border-[var(--text-primary)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                    : "border-[var(--border-subtle)] bg-transparent text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                }`}
              >
                {t.matchStudio.viewRead}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === "export"}
                onClick={() => setViewMode("export")}
                className={`min-h-9 rounded-[2px] border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  viewMode === "export"
                    ? "border-[var(--accent-maroon)] bg-[var(--accent-maroon)] text-white"
                    : "border-[var(--accent-maroon)] bg-[var(--bg-surface)] text-[var(--accent-maroon)] hover:bg-[var(--accent-maroon)] hover:text-white"
                }`}
              >
                {t.matchStudio.viewExport}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setPreviewModalOpen(true)}
              className="min-h-9 rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold whitespace-nowrap text-[var(--text-primary)] transition-colors hover:border-[var(--accent-maroon)] hover:text-[var(--accent-maroon)]"
            >
              {t.studio.modal.openPreviewButton}
            </button>
          </div>
        ) : null}
      </header>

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
          <p className="mt-3 text-xs text-[var(--text-secondary)]">
            <span className="font-mono font-semibold">{t.common.na}</span>
          </p>
        </section>
      ) : viewMode === "read" ? (
        <div className="space-y-6">
          {match.status !== "finished" && match.pre_match_prediction ? (
            <section
              data-testid="pre-match-projection-banner"
              className="space-y-3 rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] border-s-[var(--accent-maroon)] bg-[var(--bg-surface)] p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <span className="text-xs font-semibold tracking-wide text-[var(--accent-maroon)] uppercase">
                    {t.matchStudio.preMatch.badge}
                  </span>
                  <span className="text-xs text-[var(--text-secondary)]">
                    {t.matchStudio.preMatch.projXgLabel}:{" "}
                    <BidiNum className="font-semibold text-[var(--text-primary)]">
                      {`${formatDecimal(match.pre_match_prediction.projected_xg_home, 2)} – ${formatDecimal(match.pre_match_prediction.projected_xg_away, 2)}`}
                    </BidiNum>
                  </span>
                </div>

                <Link
                  href={`/compare/?a=${match.home_team.id}&b=${match.away_team.id}`}
                  className="text-xs font-semibold text-[var(--accent-maroon)] underline-offset-4 hover:underline"
                >
                  {t.matchStudio.preMatch.compareCta}
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs">
                <div>
                  <p className="text-[var(--text-secondary)]">
                    {t.matchStudio.preMatch.winHomeLabel} (
                    {getLocalizedText(match.home_team.name, locale)})
                  </p>
                  <p className="mt-0.5 text-lg font-bold text-[var(--accent-maroon)]">
                    <BidiNum>
                      {formatPercent(
                        match.pre_match_prediction.win_prob_home * 100,
                        1,
                      )}
                    </BidiNum>
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-[var(--text-secondary)]">
                    {t.matchStudio.preMatch.drawLabel}
                  </p>
                  <p className="mt-0.5 text-lg font-bold text-[var(--text-primary)]">
                    <BidiNum>
                      {formatPercent(
                        match.pre_match_prediction.draw_prob * 100,
                        1,
                      )}
                    </BidiNum>
                  </p>
                </div>
                <div className="text-end">
                  <p className="text-[var(--text-secondary)]">
                    {t.matchStudio.preMatch.winAwayLabel} (
                    {getLocalizedText(match.away_team.name, locale)})
                  </p>
                  <p className="mt-0.5 text-lg font-bold text-[var(--accent-sand)]">
                    <BidiNum>
                      {formatPercent(
                        match.pre_match_prediction.win_prob_away * 100,
                        1,
                      )}
                    </BidiNum>
                  </p>
                </div>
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

              <p className="text-[0.6875rem] text-[var(--text-secondary)]">
                {t.matchStudio.preMatch.note}
              </p>
            </section>
          ) : null}

          {/* Default Web Reading View: 7/5 layout fitting on 1280px screen */}
          <MatchLineups match={match} qslClubIds={qslClubIds} />
        </div>
      ) : (
        /* Separate PNG Export Studio (Social 1080×1350, Broadcast TV 1920×1080, Lineup 1080×1350) */
        <section
          aria-label={t.matchStudio.viewExport}
          className="space-y-4"
        >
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
                leagueAverages={leagueAverages}
              />
            )}
          </ExportStage>
        </section>
      )}

      {match ? (
        <ExportPreviewModal
          open={previewModalOpen}
          onClose={() => setPreviewModalOpen(false)}
          title={`${t.studio.modal.title} · ${titleText}`}
          kind="match"
          slug={match.match_id}
          availablePresets={["social", "broadcast", "lineup"]}
          initialPreset={preset}
          previewAlt={titleText}
          renderCanvas={({ ref, locale: exportLang, preset: exportPreset, backgroundMode }) =>
            exportPreset === "lineup" ? (
              <LineupCanvas
                ref={ref}
                match={match}
                locale={exportLang}
                backgroundMode={backgroundMode}
              />
            ) : (
              <MatchStudioCanvas
                ref={ref}
                match={match}
                format={exportPreset}
                locale={exportLang}
                backgroundMode={backgroundMode}
                leagueAverages={leagueAverages}
              />
            )
          }
        />
      ) : null}
    </div>
  );
}
