"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BidiNum } from "@/components/BidiNum";
import { ClubCrest } from "@/components/ClubCrest";
import { useLanguage } from "@/components/LanguageProvider";
import { PizzaChart } from "@/components/PizzaChart";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { PlayerHeatmap } from "@/components/PlayerHeatmap";
import { PlayerLink } from "@/components/PlayerLink";
import { PlayerRatingTrendChart } from "@/components/PlayerRatingTrendChart";
import { PlayerCardCanvas } from "@/components/studio/PlayerCardCanvas";
import { useExportPng } from "@/components/studio/useExportPng";
import {
  formatDecimal,
  formatPercent,
  getLocalizedText,
  getPlayerDisplayName,
} from "@/lib/format";
import {
  buildGkPizzaSlices,
  buildPizzaSlices,
  getScoutingState,
  hasGkRadar,
  resolvePositionGroup,
  selectSimilarPlayers,
  type SimilarTab,
} from "@/lib/player-profile";
import { useScoutingShortlist } from "@/lib/shortlist";
import type { ClubRef, PlayerCategory, PlayerStat, PositionGroup } from "@/lib/types";

export interface SimilarPlayerLookupEntry {
  club: ClubRef;
  position_group: PositionGroup | null;
  avg_rating: number | null;
  photo_url?: string | null;
}

function CategoryPill({
  category,
  label,
}: {
  category: PlayerCategory;
  label: string;
}) {
  if (category === "local") {
    return (
      <span className="inline-flex shrink-0 items-center rounded-[2px] border border-[#8A1538] px-1.5 py-0.5 text-[0.6875rem] font-semibold text-[#8A1538]">
        {label}
      </span>
    );
  }
  if (category === "talented") {
    return (
      <span className="inline-flex shrink-0 items-center rounded-[2px] border border-[#B8935A] bg-[#FAF8F5] px-1.5 py-0.5 text-[0.6875rem] font-semibold text-[#181414]">
        {label}
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center rounded-[2px] border border-[var(--border-strong)] px-1.5 py-0.5 text-[0.6875rem] font-medium text-[var(--text-secondary)]">
      {label}
    </span>
  );
}

export function PlayerProfileClient({
  player,
  club,
  cohortSize,
  similarLookup,
  similarityMetricsCount = null,
  clubLookup = {},
}: {
  player: PlayerStat | null;
  club: ClubRef | null;
  cohortSize: number;
  similarLookup: Record<string, SimilarPlayerLookupEntry>;
  similarityMetricsCount?: number | null;
  clubLookup?: Record<string, ClubRef>;
}) {
  const { locale, t } = useLanguage();
  const [similarTab, setSimilarTab] = useState<SimilarTab>("all");
  const { isShortlisted, toggleShortlist } = useScoutingShortlist();

  const {
    isExporting,
    exportStatus,
    exportError,
    exportedResult,
    canvasRef,
    handleExport,
  } = useExportPng({
    kind: "player",
    slug: player ? `${player.player_id}-${player.name}` : "unavailable",
    locale,
    initialPreset: "player",
    exportingMessage: t.player.cardExport.exporting,
    successMessage: t.player.cardExport.success,
    errorMessage: t.player.cardExport.error,
  });

  if (!player || !club) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <nav aria-label="Breadcrumb" className="text-xs text-[var(--text-secondary)]">
          <Link
            href="/players/"
            className="font-medium text-[var(--accent-maroon)] underline-offset-4 hover:underline"
          >
            {t.player.backToPlayers}
          </Link>
        </nav>

        <section className="rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] border-s-[var(--accent-maroon)] bg-[var(--bg-surface)] p-6 sm:p-8">
          <h1 className="font-editorial text-2xl font-semibold text-[var(--text-primary)]">
            {t.player.unavailableTitle}
          </h1>
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            {t.player.unavailableBody}
          </p>
          <div className="mt-5 border-t border-[var(--border-subtle)] pt-4 text-xs">
            <Link
              href="/players/"
              className="font-semibold text-[var(--accent-maroon)] underline-offset-4 hover:underline"
            >
              {t.player.backToPlayers}
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const displayPlayerName = getPlayerDisplayName(
    player.name,
    player.name_ar,
    locale,
    t.common.na,
  );
  const posGroup = resolvePositionGroup(player.position_group);
  const scoutingState = getScoutingState(player);
  const gkRadarReady = hasGkRadar(player);
  const showRadar = scoutingState === "ready" || gkRadarReady;
  const slices = gkRadarReady ? buildGkPizzaSlices(player) : buildPizzaSlices(player);
  const similarRows = selectSimilarPlayers(player, similarTab);
  const positionPluralLabel = posGroup ? t.player.positionPlural[posGroup] : "";
  const pizzaHeading = gkRadarReady
    ? t.player.gkPizza.heading
    : posGroup
      ? `${t.player.pizza.headingPrefix} ${positionPluralLabel}`
      : t.player.pizza.headingPrefix;
  const pizzaSubheading = t.player.pizza.subheading.replace(
    "{count}",
    String(cohortSize),
  );
  const similarityMethodologyNote = t.player.similar.methodologyNote.replace(
    "{count}",
    similarityMetricsCount !== null && similarityMetricsCount !== undefined
      ? String(similarityMetricsCount)
      : t.common.na,
  );

  const detailedMetricRows: Array<{ label: string; value: string | null }> =
    posGroup === "GK" &&
    (player.saves !== null && player.saves !== undefined || gkRadarReady)
      ? [
          {
            label: t.player.gkPizza.axes.saves_per_90,
            value:
              player.saves_per_90 !== null && player.saves_per_90 !== undefined
                ? formatDecimal(player.saves_per_90, 2)
                : null,
          },
          {
            label: t.player.gkPizza.axes.save_pct,
            value:
              player.save_pct !== null && player.save_pct !== undefined
                ? formatPercent(player.save_pct, 1)
                : null,
          },
          {
            label: t.player.gkPizza.axes.goals_conceded_per_90,
            value:
              player.goals_conceded_per_90 !== null &&
              player.goals_conceded_per_90 !== undefined
                ? formatDecimal(player.goals_conceded_per_90, 2)
                : null,
          },
          {
            label: t.player.gkPizza.axes.clean_sheet_pct,
            value:
              player.clean_sheet_pct !== null &&
              player.clean_sheet_pct !== undefined
                ? formatPercent(player.clean_sheet_pct, 1)
                : null,
          },
          {
            label: t.player.detailedStats.passAccuracyPct,
            value:
              player.avg_pass_accuracy !== null &&
              player.avg_pass_accuracy !== undefined
                ? formatPercent(player.avg_pass_accuracy, 1)
                : null,
          },
        ]
      : [
          {
            label: t.player.detailedStats.npgPer90,
            value:
              player.npg_per_90 !== null && player.npg_per_90 !== undefined
                ? formatDecimal(player.npg_per_90, 2)
                : null,
          },
          {
            label: t.player.detailedStats.shotConversionPct,
            value:
              player.shot_conversion_pct !== null &&
              player.shot_conversion_pct !== undefined
                ? formatPercent(player.shot_conversion_pct, 1)
                : null,
          },
          {
            label: t.player.detailedStats.dribblesWonPer90,
            value:
              player.dribbles_won_per_90 !== null &&
              player.dribbles_won_per_90 !== undefined
                ? formatDecimal(player.dribbles_won_per_90, 2)
                : null,
          },
          {
            label: t.player.detailedStats.interceptionsPer90,
            value:
              player.interceptions_per_90 !== null &&
              player.interceptions_per_90 !== undefined
                ? formatDecimal(player.interceptions_per_90, 2)
                : null,
          },
          {
            label: t.player.detailedStats.passAccuracyPct,
            value:
              player.avg_pass_accuracy !== null &&
              player.avg_pass_accuracy !== undefined
                ? formatPercent(player.avg_pass_accuracy, 1)
                : null,
          },
        ];

  const rawOnlyRows =
    scoutingState === "gk"
      ? [
          { label: t.player.matchesLabel, value: String(player.matches_played) },
          { label: t.player.startsLabel, value: String(player.starts) },
          { label: t.player.minutesLabel, value: String(player.minutes_played) },
          {
            label: t.player.ratingLabel,
            value:
              player.avg_rating !== null && player.avg_rating !== undefined
                ? formatDecimal(player.avg_rating, 2)
                : null,
          },
        ]
      : slices.map((s) => ({
          label:
            s.key in t.player.pizza.axes
              ? t.player.pizza.axes[s.key as keyof typeof t.player.pizza.axes]
              : t.player.gkPizza.axes[s.key as keyof typeof t.player.gkPizza.axes],
          value: s.rawValue !== null ? formatDecimal(s.rawValue, s.decimals) : null,
        }));

  return (
    <div className="space-y-8">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]"
      >
        <Link
          href="/players/"
          className="hover:text-[var(--accent-maroon)] hover:underline"
        >
          {t.player.breadcrumbPlayers}
        </Link>
        <span aria-hidden="true" className="text-[var(--border-strong)]">
          /
        </span>
        <span className="font-semibold text-[var(--text-primary)]">
          <bdi>{displayPlayerName}</bdi>
        </span>
      </nav>

      {/* Editorial Player Header */}
      <header className="space-y-5 border-b border-[var(--border-subtle)] pb-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-center gap-4 min-w-0">
            <PlayerAvatar
              name={player.name}
              nameAr={player.name_ar}
              photoUrl={player.photo_url}
              locale={locale}
              size={76}
              category={player.category}
            />
            <div className="min-w-0 space-y-2">
              <h1
                className="font-editorial font-semibold text-[var(--text-primary)]"
                style={{
                  fontSize: "clamp(1.75rem, 1.3rem + 1.6vw, 2.5rem)",
                  lineHeight: 1.12,
                }}
              >
                <bdi>{displayPlayerName}</bdi>
              </h1>

              <div className="flex flex-wrap items-center gap-2.5 text-sm">
                <Link
                  href={`/club/${club.id}/`}
                  className="inline-flex items-center gap-2 font-semibold text-[var(--text-primary)] transition-colors hover:text-[#8A1538] hover:underline underline-offset-4"
                >
                  <ClubCrest club={club} locale={locale} size={26} decorative />
                  <span>{getLocalizedText(club.name, locale)}</span>
                </Link>
                {player.age !== null && player.age !== undefined ? (
                  <>
                    <span aria-hidden="true" className="text-[var(--border-strong)]">
                      ·
                    </span>
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                      <BidiNum className="font-semibold text-[var(--text-primary)]">
                        {player.age}
                      </BidiNum>{" "}
                      {t.player.yearsSuffix}
                    </span>
                  </>
                ) : null}
                {player.tactical_role &&
                player.tactical_role in t.player.roles ? (
                  <>
                    <span aria-hidden="true" className="text-[var(--border-strong)]">
                      ·
                    </span>
                    <span
                      data-testid="player-tactical-role-badge"
                      className="inline-flex items-center rounded-[2px] border border-[var(--accent-sand)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs font-semibold text-[var(--text-primary)]"
                    >
                      {t.player.roles[player.tactical_role]}
                    </span>
                  </>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-start gap-1.5 sm:items-end">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={isShortlisted(player.player_id)}
                onClick={() => toggleShortlist(player.player_id)}
                className={`min-h-9 rounded-[2px] border px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
                  isShortlisted(player.player_id)
                    ? "border-[var(--accent-maroon)] bg-[var(--accent-maroon)] text-white"
                    : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-maroon)] hover:text-[var(--accent-maroon)]"
                }`}
              >
                {isShortlisted(player.player_id)
                  ? t.player.shortlistSaved
                  : t.player.shortlistAdd}
              </button>
              <button
                type="button"
                disabled={isExporting}
                onClick={handleExport}
                className="min-h-9 rounded-[2px] border border-[var(--accent-maroon)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold whitespace-nowrap text-[var(--accent-maroon)] transition-colors hover:bg-[var(--accent-maroon)] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isExporting
                  ? t.player.cardExport.exporting
                  : t.player.cardExport.button}
              </button>
            </div>
            <div role="status" aria-live="polite" className="sr-only-live">
              {exportStatus}
            </div>
            {exportError ? (
              <p className="text-xs font-medium text-[var(--data-negative)]">
                {exportError}
              </p>
            ) : null}
          </div>
        </div>

        {exportedResult ? (
          <div
            data-testid="export-verification-banner"
            className="flex flex-col gap-3 rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] border-s-[var(--data-positive)] bg-[var(--bg-surface)] p-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 text-xs">
              <p className="font-semibold text-[var(--data-positive)]">
                {t.player.cardExport.previewTitle}
              </p>
              <p className="mt-0.5 text-[var(--text-secondary)]">
                <BidiNum className="font-semibold text-[var(--text-primary)]">
                  {`${exportedResult.filename} · ${exportedResult.width}×${exportedResult.height}`}
                </BidiNum>
              </p>
            </div>
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                data-testid="exported-png-preview"
                src={exportedResult.dataUrl}
                alt={`${player.name} (${exportedResult.width}×${exportedResult.height})`}
                className="h-16 w-auto rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] object-contain"
              />
              <a
                href={exportedResult.dataUrl}
                download={exportedResult.filename}
                className="inline-flex min-h-8 shrink-0 items-center rounded-[2px] border border-[var(--accent-maroon)] px-3 py-1 text-xs font-semibold text-[var(--accent-maroon)] hover:bg-[var(--accent-maroon)] hover:text-white"
              >
                {t.player.cardExport.downloadAgain}
              </a>
            </div>
          </div>
        ) : null}

        {/* Horizontal 4-item ledger (no KPI cards) */}
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-4">
          <div>
            <dt className="text-[0.6875rem] font-medium tracking-wide text-[var(--text-secondary)] uppercase">
              {t.player.positionLabel}
            </dt>
            <dd className="mt-1 font-mono text-base font-bold text-[var(--text-primary)]">
              {posGroup ? t.player.positions[posGroup] : t.common.na}
            </dd>
          </div>

          <div>
            <dt className="text-[0.6875rem] font-medium tracking-wide text-[var(--text-secondary)] uppercase">
              {t.player.categoryLabel}
            </dt>
            <dd className="mt-1.5">
              <CategoryPill
                category={player.category}
                label={t.player.categories[player.category]}
              />
            </dd>
          </div>

          <div>
            <dt className="text-[0.6875rem] font-medium tracking-wide text-[var(--text-secondary)] uppercase">
              {t.player.minutesLabel}
            </dt>
            <dd className="mt-1 flex items-baseline gap-2">
              <BidiNum className="text-lg font-bold text-[var(--text-primary)]">
                {player.minutes_played}
              </BidiNum>
              <span className="text-xs text-[var(--text-secondary)]">
                <BidiNum>{player.matches_played}</BidiNum>{" "}
                {t.player.matchesLabel}
              </span>
            </dd>
          </div>

          <div>
            <dt className="text-[0.6875rem] font-medium tracking-wide text-[var(--text-secondary)] uppercase">
              {t.player.ratingLabel}
            </dt>
            <dd className="mt-1 text-lg font-bold">
              {player.avg_rating !== null && player.avg_rating !== undefined ? (
                <BidiNum className="text-[var(--accent-maroon)]">
                  {formatDecimal(player.avg_rating, 2)}
                </BidiNum>
              ) : (
                <span className="text-sm font-semibold text-[var(--text-secondary)]">
                  {t.common.na}
                </span>
              )}
            </dd>
          </div>
        </dl>
      </header>

      {/* Asymmetric 12-col layout: Left 5 (Pizza Chart) | Right 7 (Similarity Engine) */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-0">
        {/* Left column (5 cols) */}
        <section
          aria-labelledby="pizza-heading"
          className="min-w-0 space-y-4 lg:col-span-5 lg:border-e lg:border-[var(--border-subtle)] lg:pe-8"
        >
          <div className="space-y-1">
            <h2
              id="pizza-heading"
              className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
            >
              {pizzaHeading}
            </h2>
            {showRadar ? (
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {pizzaSubheading}
              </p>
            ) : null}
          </div>

          {showRadar ? (
            <PizzaChart slices={slices} ariaLabel={pizzaHeading} />
          ) : (
            <div className="space-y-4">
              <div className="rounded-[2px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-5 text-xs leading-relaxed text-[var(--text-secondary)]">
                {scoutingState === "gk"
                  ? t.player.pizza.gkNotice
                  : t.player.pizza.lowMinutesNotice}
              </div>

              <div className="overflow-x-auto border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[var(--text-primary)] bg-[var(--bg-canvas)] text-[0.6875rem] font-semibold text-[var(--text-secondary)]">
                      <th scope="col" className="px-3 py-2 text-start">
                        {t.player.pizza.metricCol}
                      </th>
                      <th scope="col" className="px-3 py-2 text-end">
                        {t.player.pizza.per90Col}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {rawOnlyRows.map((row) => (
                      <tr key={row.label}>
                        <th
                          scope="row"
                          className="px-3 py-2 text-start font-medium text-[var(--text-primary)]"
                        >
                          {row.label}
                        </th>
                        <td className="px-3 py-2 text-end">
                          {row.value !== null ? (
                            <BidiNum className="font-semibold text-[var(--text-primary)]">
                              {row.value}
                            </BidiNum>
                          ) : (
                            <span className="text-[var(--text-secondary)]">
                              {t.common.na}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

        {/* Right column (7 cols): Similarity Engine */}
        <section
          aria-labelledby="similar-heading"
          className="min-w-0 space-y-4 border-t border-[var(--border-subtle)] pt-8 lg:col-span-7 lg:border-t-0 lg:ps-8 lg:pt-0"
        >
          <div className="space-y-1">
            <h2
              id="similar-heading"
              className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
            >
              {t.player.similar.heading}
            </h2>
          </div>

          {/* Tab bar */}
          <div
            role="tablist"
            aria-label={t.player.similar.heading}
            className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-[var(--border-subtle)] text-xs sm:text-sm"
          >
            <button
              type="button"
              role="tab"
              aria-selected={similarTab === "all"}
              onClick={() => setSimilarTab("all")}
              className={`min-h-10 border-b-2 pb-1.5 transition-colors ${
                similarTab === "all"
                  ? "border-[var(--accent-maroon)] font-semibold text-[var(--text-primary)]"
                  : "border-transparent font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {t.player.similar.tabAll}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={similarTab === "local_u21"}
              onClick={() => setSimilarTab("local_u21")}
              className={`min-h-10 border-b-2 pb-1.5 transition-colors ${
                similarTab === "local_u21"
                  ? "border-[var(--accent-maroon)] font-semibold text-[var(--text-primary)]"
                  : "border-transparent font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {t.player.similar.tabLocalU21}
            </button>
          </div>

          {similarRows.length === 0 ? (
            <div className="rounded-[2px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-8 text-center text-xs text-[var(--text-secondary)]">
              {t.player.similar.empty}
            </div>
          ) : (
            <ol
              role="tabpanel"
              className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]"
            >
              {similarRows.map((sim, idx) => {
                const lookup = similarLookup[sim.player_id];
                const simClub: ClubRef = lookup?.club ?? {
                  id: sim.club_id,
                  name: { ar: sim.club_id, en: sim.club_id, fr: sim.club_id },
                  short_name: null,
                  logo_url: `/logos/${sim.club_id}.png`,
                };
                const simPos = resolvePositionGroup(lookup?.position_group);
                const pctWidth = Math.max(0, Math.min(100, sim.similarity_pct));

                return (
                  <li
                    key={`${similarTab}-${sim.player_id}`}
                    className="grid grid-cols-[1.5rem_auto_1fr_auto] items-center gap-3 px-4 py-3.5 sm:grid-cols-[1.75rem_auto_1fr_8.5rem]"
                  >
                    <BidiNum className="text-xs font-semibold text-[var(--text-secondary)]">
                      {idx + 1}
                    </BidiNum>

                    <PlayerAvatar
                      name={sim.name}
                      nameAr={sim.name_ar}
                      photoUrl={sim.photo_url ?? lookup?.photo_url ?? null}
                      locale={locale}
                      size={38}
                      category={sim.category}
                      decorative
                    />

                    <div className="min-w-0">
                      <PlayerLink
                        playerId={sim.player_id}
                        name={getPlayerDisplayName(
                          sim.name,
                          sim.name_ar,
                          locale,
                          t.common.na,
                        )}
                        className="block truncate text-sm font-semibold text-[var(--text-primary)]"
                      />
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[0.6875rem] text-[var(--text-secondary)]">
                        <Link
                          href={`/club/${simClub.id}/`}
                          className="inline-flex items-center gap-1 font-medium text-[var(--text-secondary)] hover:text-[#8A1538] hover:underline"
                        >
                          <ClubCrest
                            club={simClub}
                            locale={locale}
                            size={15}
                            framed={false}
                            decorative
                          />
                          <span>{getLocalizedText(simClub.name, locale)}</span>
                        </Link>
                        {simPos ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono font-semibold text-[var(--text-primary)]">
                              {t.player.positions[simPos]}
                            </span>
                          </>
                        ) : null}
                        {sim.age !== null && sim.age !== undefined ? (
                          <span>
                            <BidiNum className="font-semibold text-[var(--text-primary)]">
                              {sim.age}
                            </BidiNum>{" "}
                            {t.player.yearsSuffix}
                          </span>
                        ) : null}
                        <CategoryPill
                          category={sim.category}
                          label={t.player.categories[sim.category]}
                        />
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <BidiNum className="text-xs font-bold text-[var(--accent-maroon)]">
                        {formatPercent(sim.similarity_pct, 1)}
                      </BidiNum>
                      {sim.level_similarity_pct !== null &&
                      sim.level_similarity_pct !== undefined ? (
                        <span className="text-[0.65rem] text-[var(--text-secondary)]">
                          {t.player.similar.levelLabel}{" "}
                          <BidiNum className="font-semibold text-[var(--text-primary)]">
                            {formatPercent(sim.level_similarity_pct, 1)}
                          </BidiNum>
                        </span>
                      ) : null}
                      <div
                        dir="ltr"
                        aria-hidden="true"
                        className="h-[3px] w-16 bg-[var(--border-subtle)] sm:w-full"
                      >
                        <div
                          className="h-full bg-[var(--accent-maroon)]"
                          style={{ width: `${pctWidth}%` }}
                        />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          <p className="text-[0.6875rem] leading-relaxed text-[var(--text-secondary)]">
            {similarityMethodologyNote}
          </p>
        </section>
      </div>

      {/* Asymmetric 7/5 Band: 15-Zone Tactical Occupancy & Activity Heatmap */}
      <div className="border-t border-[var(--border-subtle)] pt-8">
        <PlayerHeatmap heatmap={player.heatmap ?? null} />
      </div>

      {/* Asymmetric 7/5 Band: Round-by-round Rating Consistency | Detailed Stats */}
      <div className="grid grid-cols-1 gap-10 border-t border-[var(--border-subtle)] pt-8 lg:grid-cols-12 lg:gap-0">
        <div className="min-w-0 lg:col-span-7 lg:border-e lg:border-[var(--border-subtle)] lg:pe-8">
          <PlayerRatingTrendChart
            history={player.rating_history ?? []}
            avgRating={player.avg_rating ?? null}
            clubLookup={clubLookup}
          />
        </div>

        <section
          aria-labelledby="player-detailed-stats-heading"
          className="min-w-0 space-y-3 border-t border-[var(--border-subtle)] pt-8 lg:col-span-5 lg:border-t-0 lg:ps-8 lg:pt-0"
        >
          <h2
            id="player-detailed-stats-heading"
            className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
          >
            {t.player.detailedStats.heading}
          </h2>

          <div className="overflow-x-auto border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <table className="w-full border-collapse text-xs sm:text-[0.8125rem]">
              <thead>
                <tr className="border-b border-[var(--text-primary)] bg-[var(--bg-canvas)] text-[0.6875rem] font-semibold text-[var(--text-secondary)]">
                  <th scope="col" className="px-3 py-2 text-start">
                    {t.player.pizza.metricCol}
                  </th>
                  <th scope="col" className="px-3 py-2 text-end">
                    {t.player.pizza.per90Col}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {detailedMetricRows.map((row) => (
                  <tr key={row.label}>
                    <th
                      scope="row"
                      className="px-3 py-2.5 text-start font-medium text-[var(--text-primary)]"
                    >
                      {row.label}
                    </th>
                    <td className="px-3 py-2.5 text-end">
                      {row.value !== null ? (
                        <BidiNum className="font-semibold text-[var(--text-primary)]">
                          {row.value}
                        </BidiNum>
                      ) : (
                        <span className="text-[var(--text-secondary)]">
                          {t.common.na}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Season Match-by-Match Scouting Log */}
      {player.match_log && player.match_log.length > 0 ? (
        <section
          aria-labelledby="player-match-log-heading"
          data-testid="player-match-log-section"
          className="space-y-3 border-t border-[var(--border-subtle)] pt-8"
        >
          <div>
            <h2
              id="player-match-log-heading"
              className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
            >
              {t.player.matchLog.heading}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {t.player.matchLog.subheading}
            </p>
          </div>

          <div className="overflow-x-auto border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <table className="w-full border-collapse text-xs sm:text-[0.8125rem]">
              <thead>
                <tr className="border-b border-[var(--text-primary)] bg-[var(--bg-canvas)] text-[0.6875rem] font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
                  <th scope="col" className="px-3 py-2.5 text-start">
                    {t.player.matchLog.colRound}
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-start">
                    {t.player.matchLog.colOpponent}
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-center">
                    {t.player.matchLog.colScore}
                  </th>
                  <th scope="col" className="px-2.5 py-2.5 text-center">
                    {t.player.matchLog.colRole}
                  </th>
                  <th scope="col" className="px-2.5 py-2.5 text-end">
                    {t.player.matchLog.colMinutes}
                  </th>
                  <th scope="col" className="px-2.5 py-2.5 text-end">
                    {t.player.matchLog.colGoals}
                  </th>
                  <th scope="col" className="px-2.5 py-2.5 text-end">
                    {t.player.matchLog.colAssists}
                  </th>
                  <th scope="col" className="px-2.5 py-2.5 text-end">
                    {t.player.matchLog.colKeyPasses}
                  </th>
                  <th scope="col" className="px-2.5 py-2.5 text-end">
                    {t.player.matchLog.colShots}
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-end">
                    {t.player.matchLog.colRating}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {player.match_log.map((entry) => {
                  const oppRef = clubLookup[entry.opponent_id];
                  const oppLabel = oppRef
                    ? getLocalizedText(oppRef.name, locale)
                    : entry.opponent_short_name
                      ? getLocalizedText(entry.opponent_short_name, locale)
                      : entry.opponent_id;
                  const venuePrefix = entry.is_home
                    ? t.dashboard.forecast.homeBadge
                    : t.dashboard.forecast.awayBadge;
                  const resColor =
                    entry.result === "W"
                      ? "text-[var(--data-positive)]"
                      : entry.result === "L"
                        ? "text-[var(--data-negative)]"
                        : "text-[var(--text-primary)]";
                  return (
                    <tr key={`${entry.match_id}-${entry.round_number}`}>
                      <td className="px-3 py-2.5 text-start whitespace-nowrap">
                        <Link
                          href={`/match/${entry.match_id}/`}
                          className="font-mono font-semibold text-[var(--accent-maroon)] underline-offset-4 hover:underline"
                        >
                          {`${t.player.ratingTrend.roundPrefix}${entry.round_number}`}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 text-start whitespace-nowrap">
                        <Link
                          href={`/club/${entry.opponent_id}/`}
                          className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)] hover:text-[#8A1538] hover:underline"
                        >
                          <span className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-1 py-px font-mono text-[0.625rem] text-[var(--text-secondary)]">
                            {venuePrefix}
                          </span>
                          <span>{oppLabel}</span>
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 text-center whitespace-nowrap">
                        {entry.team_goals !== null &&
                        entry.team_goals !== undefined &&
                        entry.opponent_goals !== null &&
                        entry.opponent_goals !== undefined ? (
                          <Link
                            href={`/match/${entry.match_id}/`}
                            className={`font-mono font-bold hover:underline ${resColor}`}
                          >
                            <BidiNum>
                              {`${entry.team_goals}–${entry.opponent_goals}`}
                            </BidiNum>
                          </Link>
                        ) : (
                          <span className="text-[var(--text-secondary)]">
                            {t.common.na}
                          </span>
                        )}
                      </td>
                      <td className="px-2.5 py-2.5 text-center whitespace-nowrap text-[var(--text-secondary)]">
                        {entry.started
                          ? t.player.matchLog.starterTag
                          : t.player.matchLog.subTag}
                      </td>
                      <td className="px-2.5 py-2.5 text-end">
                        <BidiNum>{`${entry.minutes_played}'`}</BidiNum>
                      </td>
                      <td className="px-2.5 py-2.5 text-end font-semibold text-[var(--text-primary)]">
                        <BidiNum>{entry.goals}</BidiNum>
                      </td>
                      <td className="px-2.5 py-2.5 text-end font-semibold text-[var(--text-primary)]">
                        <BidiNum>{entry.assists}</BidiNum>
                      </td>
                      <td className="px-2.5 py-2.5 text-end">
                        {entry.key_passes !== null &&
                        entry.key_passes !== undefined ? (
                          <BidiNum>{entry.key_passes}</BidiNum>
                        ) : (
                          <span className="text-[var(--text-secondary)]">
                            {t.common.na}
                          </span>
                        )}
                      </td>
                      <td className="px-2.5 py-2.5 text-end">
                        {entry.shots !== null && entry.shots !== undefined ? (
                          <BidiNum>{entry.shots}</BidiNum>
                        ) : (
                          <span className="text-[var(--text-secondary)]">
                            {t.common.na}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-end">
                        {entry.rating !== null && entry.rating !== undefined ? (
                          <BidiNum
                            className={
                              entry.rating >= 7.5
                                ? "font-bold text-[var(--accent-maroon)]"
                                : "font-semibold text-[var(--text-primary)]"
                            }
                          >
                            {formatDecimal(entry.rating, 2)}
                          </BidiNum>
                        ) : (
                          <span className="text-[var(--text-secondary)]">
                            {t.common.na}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {/* Off-screen 1080x1350 Scouting Card PNG export canvas */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          left: "-99999px",
          top: 0,
          pointerEvents: "none",
          zIndex: -1,
        }}
      >
        <PlayerCardCanvas
          ref={canvasRef}
          player={player}
          club={club}
          locale={locale}
          cohortSize={cohortSize}
          similarLookup={similarLookup}
        />
      </div>
    </div>
  );
}
