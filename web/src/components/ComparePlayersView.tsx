"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BidiNum } from "@/components/BidiNum";
import { ClubCrest } from "@/components/ClubCrest";
import {
  canOverlayPlayerRadars,
  DualPlayerRadarSvg,
} from "@/components/DualPlayerRadar";
import { useLanguage } from "@/components/LanguageProvider";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { PlayerLink } from "@/components/PlayerLink";
import { ComparePlayersCanvas } from "@/components/studio/ComparePlayersCanvas";
import { ExportPreviewModal } from "@/components/studio/ExportPreviewModal";
import { useExportPng } from "@/components/studio/useExportPng";
import { getClubAbbr } from "@/lib/club-branding";
import {
  formatDecimal,
  formatPercent,
  getLocalizedText,
  getPlayerDisplayName,
} from "@/lib/format";
import { resolvePositionGroup } from "@/lib/player-profile";
import type {
  ClubRef,
  PlayerCategory,
  PlayerHeatmapData,
  PlayerStat,
} from "@/lib/types";

function CategoryTag({
  category,
  label,
}: {
  category: PlayerCategory;
  label: string;
}) {
  if (category === "local") {
    return (
      <span className="inline-flex shrink-0 items-center rounded-[2px] border border-[#8A1538] px-1.5 py-px text-[0.6875rem] font-semibold text-[#8A1538]">
        {label}
      </span>
    );
  }
  if (category === "talented") {
    return (
      <span className="inline-flex shrink-0 items-center rounded-[2px] border border-[#B8935A] bg-[#FAF8F5] px-1.5 py-px text-[0.6875rem] font-semibold text-[#181414]">
        {label}
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center rounded-[2px] border border-[var(--border-strong)] px-1.5 py-px text-[0.6875rem] font-medium text-[var(--text-secondary)]">
      {label}
    </span>
  );
}

interface MetricRowSpec {
  key: string;
  label: string;
  valA: number | null | undefined;
  valB: number | null | undefined;
  format: (v: number) => string;
  lowerIsBetter?: boolean;
}

function isFiniteNum(v: number | null | undefined): v is number {
  return v !== null && v !== undefined && Number.isFinite(v);
}

function CompactComparisonHeatmap({
  playerName,
  heatmap,
  accentColor,
  corridorLabels,
  colLabels,
  naLabel,
  emptyLabel,
}: {
  playerName: string;
  heatmap?: PlayerHeatmapData | null;
  accentColor: "#8A1538" | "#B8935A";
  corridorLabels: readonly [string, string, string];
  colLabels: readonly [string, string, string, string, string];
  naLabel: string;
  emptyLabel: string;
}) {
  if (!heatmap?.available || !heatmap.zones || heatmap.zones.length !== 15) {
    return (
      <div className="space-y-2">
        <p className="text-xs font-semibold text-[var(--text-primary)]">
          <bdi>{playerName}</bdi>
        </p>
        <div className="rounded-[2px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-8 text-center text-xs text-[var(--text-secondary)]">
          {emptyLabel}
        </div>
      </div>
    );
  }

  const zones = heatmap.zones;
  const maxZ = Math.max(...zones, 1);
  const pRow = heatmap.primary_zone_row ?? 1;
  const pCol = heatmap.primary_zone_col ?? 2;
  const pIdx = pRow * 5 + pCol;
  const W = 400;
  const H = 228;
  const px = 10;
  const py = 10;
  const pw = W - 20;
  const ph = H - 20;
  const cw = pw / 5;
  const ch = ph / 3;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
        <span
          className="font-semibold"
          style={{ color: accentColor === "#8A1538" ? "#8A1538" : "#181414" }}
        >
          <bdi>{playerName}</bdi>
        </span>
        <span className="text-[0.6875rem] text-[var(--text-secondary)]">
          {corridorLabels[pRow]} · {colLabels[pCol]} (
          <BidiNum className="font-semibold text-[var(--text-primary)]">
            {zones[pIdx] !== undefined ? formatPercent(zones[pIdx], 1) : naLabel}
          </BidiNum>
          )
        </span>
      </div>

      <div
        dir="ltr"
        className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5"
      >
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full">
          <rect x={0} y={0} width={W} height={H} fill="#FAF8F5" />
          <rect x={px} y={py} width={pw} height={ph} fill="#FFFFFF" />
          {/* Layer 1: Zone fills */}
          {zones.map((pct, idx) => {
            const r = Math.floor(idx / 5);
            const c = idx % 5;
            const zx = px + c * cw;
            const zy = py + r * ch;
            const ratio = pct / maxZ;
            const op =
              pct < 1.5
                ? 0
                : Number((0.08 + 0.7 * Math.pow(ratio, 0.85)).toFixed(3));
            return (
              <g key={`cmp-hm-fill-${idx}`}>
                {op > 0 ? (
                  <rect
                    x={zx + 0.5}
                    y={zy + 0.5}
                    width={cw - 1}
                    height={ch - 1}
                    fill={accentColor}
                    fillOpacity={op}
                  />
                ) : null}
                {idx === pIdx ? (
                  <rect
                    x={zx + 1.5}
                    y={zy + 1.5}
                    width={cw - 3}
                    height={ch - 3}
                    fill="none"
                    stroke="#181414"
                    strokeWidth={1.5}
                  />
                ) : null}
              </g>
            );
          })}
          {/* Layer 2: Pitch lines */}
          <g fill="none" stroke="#C9C0B5" strokeWidth={1.1}>
            <rect x={px} y={py} width={pw} height={ph} />
            <line x1={px + pw / 2} y1={py} x2={px + pw / 2} y2={py + ph} />
            <circle cx={px + pw / 2} cy={py + ph / 2} r={26} />
            <rect x={px} y={py + ph * 0.21} width={pw * 0.16} height={ph * 0.58} />
            <rect
              x={px + pw * 0.84}
              y={py + ph * 0.21}
              width={pw * 0.16}
              height={ph * 0.58}
            />
          </g>
          {/* Layer 3: Zone percentage pills strictly above pitch lines */}
          <g>
            {zones.map((pct, idx) => {
              const rounded = Math.round(pct);
              if (pct < 1.5 || rounded < 1) return null;
              const r = Math.floor(idx / 5);
              const c = idx % 5;
              const cx = px + c * cw + cw / 2;
              const cy = py + r * ch + ch / 2;
              const ratio = pct / maxZ;
              const op = Number((0.1 + 0.68 * Math.pow(ratio, 0.85)).toFixed(3));
              const highOp = op >= 0.46 && accentColor === "#8A1538";
              const label = `${rounded}%`;
              const pillW = label.length >= 3 ? 34 : 28;
              return (
                <g key={`cmp-hm-lbl-${idx}`}>
                  <rect
                    x={cx - pillW / 2}
                    y={cy - 9}
                    width={pillW}
                    height={18}
                    rx={2}
                    fill={highOp ? "#8A1538" : "#FFFFFF"}
                    fillOpacity={0.98}
                    stroke={highOp ? "#FFFFFF" : "#5E5552"}
                    strokeOpacity={highOp ? 0.75 : 0.72}
                    strokeWidth={1}
                  />
                  <text
                    x={cx}
                    y={cy + 0.5}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={highOp ? "#FFFFFF" : "#181414"}
                    style={{
                      fontFamily:
                        "var(--font-jetbrains-mono), 'JetBrains Mono', monospace",
                      fontSize: "11px",
                      fontWeight: 700,
                    }}
                  >
                    {label}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>
    </div>
  );
}

export function ComparePlayersView({
  players,
  playerA,
  playerB,
  clubMap,
  roundsProcessed,
  onSelectA,
  onSelectB,
}: {
  players: PlayerStat[];
  playerA: PlayerStat | null;
  playerB: PlayerStat | null;
  clubMap: Map<string, ClubRef>;
  roundsProcessed?: number | null;
  onSelectA: (id: string) => void;
  onSelectB: (id: string) => void;
}) {
  const { locale, t } = useLanguage();
  const [previewModalOpen, setPreviewModalOpen] = useState(false);

  const duelSlug =
    playerA && playerB
      ? `${playerA.player_id}-vs-${playerB.player_id}`
      : "players-duel";

  const {
    isExporting,
    exportStatus,
    exportError,
    exportedResult,
    canvasRef,
    handleExport,
  } = useExportPng({
    kind: "player",
    slug: duelSlug,
    locale,
    initialPreset: "player",
    exportingMessage: t.compare.exporting,
    successMessage: t.compare.exportSuccess,
    errorMessage: t.compare.exportError,
  });

  const resolveClubRef = (player: PlayerStat): ClubRef => {
    const found = clubMap.get(player.club_id);
    if (found) return found;
    return {
      id: player.club_id,
      name: player.club_name,
      short_name: null,
      logo_url: `/logos/${player.club_id}.png`,
    };
  };

  if (!playerA || !playerB) {
    return (
      <p className="border-y border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-6 text-sm text-[var(--text-secondary)]">
        {t.compare.playersUnavailable}
      </p>
    );
  }

  const clubA = resolveClubRef(playerA);
  const clubB = resolveClubRef(playerB);
  const abbrA = getClubAbbr(clubA, locale);
  const abbrB = getClubAbbr(clubB, locale);
  const posA = resolvePositionGroup(playerA.position_group);
  const posB = resolvePositionGroup(playerB.position_group);
  const bothGk = posA === "GK" && posB === "GK";
  const displayNameA = getPlayerDisplayName(
    playerA.name,
    playerA.name_ar,
    locale,
    t.common.na,
  );
  const displayNameB = getPlayerDisplayName(
    playerB.name,
    playerB.name_ar,
    locale,
    t.common.na,
  );

  const radarOverlay = canOverlayPlayerRadars(playerA, playerB);

  const metricRows: MetricRowSpec[] = bothGk
    ? [
        {
          key: "minutes",
          label: t.player.minutesLabel,
          valA: playerA.minutes_played,
          valB: playerB.minutes_played,
          format: (v) => String(v),
        },
        {
          key: "rating",
          label: t.player.ratingLabel,
          valA: playerA.avg_rating,
          valB: playerB.avg_rating,
          format: (v) => formatDecimal(v, 2),
        },
        {
          key: "saves90",
          label: t.player.gkPizza.axes.saves_per_90,
          valA: playerA.saves_per_90,
          valB: playerB.saves_per_90,
          format: (v) => formatDecimal(v, 2),
        },
        {
          key: "savePct",
          label: t.player.gkPizza.axes.save_pct,
          valA: playerA.save_pct,
          valB: playerB.save_pct,
          format: (v) => formatPercent(v, 1),
        },
        {
          key: "conceded90",
          label: t.player.gkPizza.axes.goals_conceded_per_90,
          valA: playerA.goals_conceded_per_90,
          valB: playerB.goals_conceded_per_90,
          format: (v) => formatDecimal(v, 2),
          lowerIsBetter: true,
        },
        {
          key: "cleanSheetPct",
          label: t.player.gkPizza.axes.clean_sheet_pct,
          valA: playerA.clean_sheet_pct,
          valB: playerB.clean_sheet_pct,
          format: (v) => formatPercent(v, 1),
        },
        {
          key: "passes90",
          label: t.player.gkPizza.axes.passes_completed_per_90,
          valA: playerA.passes_completed_per_90,
          valB: playerB.passes_completed_per_90,
          format: (v) => formatDecimal(v, 2),
        },
        {
          key: "passAcc",
          label: t.player.detailedStats.passAccuracyPct,
          valA: playerA.avg_pass_accuracy,
          valB: playerB.avg_pass_accuracy,
          format: (v) => formatPercent(v, 1),
        },
      ]
    : [
        {
          key: "minutes",
          label: t.player.minutesLabel,
          valA: playerA.minutes_played,
          valB: playerB.minutes_played,
          format: (v) => String(v),
        },
        {
          key: "rating",
          label: t.player.ratingLabel,
          valA: playerA.avg_rating,
          valB: playerB.avg_rating,
          format: (v) => formatDecimal(v, 2),
        },
        {
          key: "goals",
          label: t.players.columns.goals,
          valA: playerA.goals,
          valB: playerB.goals,
          format: (v) => String(v),
        },
        {
          key: "assists",
          label: t.players.columns.assists,
          valA: playerA.assists,
          valB: playerB.assists,
          format: (v) => String(v),
        },
        {
          key: "gi90",
          label: t.players.columns.impact90,
          valA: playerA.gi_per_90,
          valB: playerB.gi_per_90,
          format: (v) => formatDecimal(v, 2),
        },
        {
          key: "npg90",
          label: t.player.detailedStats.npgPer90,
          valA: playerA.npg_per_90,
          valB: playerB.npg_per_90,
          format: (v) => formatDecimal(v, 2),
        },
        {
          key: "shotConv",
          label: t.player.detailedStats.shotConversionPct,
          valA: playerA.shot_conversion_pct,
          valB: playerB.shot_conversion_pct,
          format: (v) => formatPercent(v, 1),
        },
        {
          key: "keyPasses90",
          label: t.players.columns.keyPasses90,
          valA: playerA.key_passes_per_90,
          valB: playerB.key_passes_per_90,
          format: (v) => formatDecimal(v, 2),
        },
        {
          key: "dribbles90",
          label: t.player.detailedStats.dribblesWonPer90,
          valA: playerA.dribbles_won_per_90,
          valB: playerB.dribbles_won_per_90,
          format: (v) => formatDecimal(v, 2),
        },
        {
          key: "tackles90",
          label: t.players.columns.tackles90,
          valA: playerA.tackles_per_90,
          valB: playerB.tackles_per_90,
          format: (v) => formatDecimal(v, 2),
        },
        {
          key: "interceptions90",
          label: t.player.detailedStats.interceptionsPer90,
          valA: playerA.interceptions_per_90,
          valB: playerB.interceptions_per_90,
          format: (v) => formatDecimal(v, 2),
        },
        {
          key: "passAcc",
          label: t.player.detailedStats.passAccuracyPct,
          valA: playerA.avg_pass_accuracy,
          valB: playerB.avg_pass_accuracy,
          format: (v) => formatPercent(v, 1),
        },
      ];

  const renderPlayerCard = (
    player: PlayerStat,
    club: ClubRef,
    abbr: string,
    pos: ReturnType<typeof resolvePositionGroup>,
    accentBorder: string,
  ) => (
    <div
      className={`flex items-center justify-between gap-3 rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] ${accentBorder} bg-[var(--bg-surface)] p-4`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <PlayerAvatar
          name={player.name}
          nameAr={player.name_ar}
          photoUrl={player.photo_url}
          locale={locale}
          size={52}
          category={player.category}
        />
        <div className="min-w-0">
          <PlayerLink
            playerId={player.player_id}
            name={getPlayerDisplayName(
              player.name,
              player.name_ar,
              locale,
              t.common.na,
            )}
            className="font-editorial block truncate text-lg font-semibold text-[var(--text-primary)]"
          />
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <Link
              href={`/club/${club.id}/`}
              className="inline-flex items-center gap-1.5 font-medium hover:text-[var(--accent-maroon)] hover:underline"
            >
              <ClubCrest
                club={club}
                locale={locale}
                size={18}
                framed={false}
                decorative
              />
              <span>{getLocalizedText(club.name, locale)}</span>
            </Link>
            <span className="font-mono text-[0.6875rem] text-[var(--text-secondary)]">
              ({abbr})
            </span>
            {pos ? (
              <span className="font-mono text-[0.6875rem] font-semibold text-[var(--text-primary)]">
                · {t.player.positions[pos]}
              </span>
            ) : null}
            <CategoryTag
              category={player.category}
              label={t.player.categories[player.category]}
            />
          </div>
        </div>
      </div>

      <div className="shrink-0 text-end">
        <p className="text-[0.6875rem] text-[var(--text-secondary)]">
          {t.player.ratingLabel}
        </p>
        <p className="mt-0.5 text-lg font-bold text-[var(--accent-maroon)]">
          {isFiniteNum(player.avg_rating) ? (
            <BidiNum>{formatDecimal(player.avg_rating, 2)}</BidiNum>
          ) : (
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              {t.common.na}
            </span>
          )}
        </p>
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      {/* Mirrored Player Selectors with Club Logos + 1080x1350 Duel PNG Export */}
      <div className="space-y-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-[1fr_auto_1fr]">
          <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
            <span>{t.compare.selectPlayerA}</span>
            <div className="flex items-center gap-2.5">
              <ClubCrest
                club={clubA}
                locale={locale}
                size={34}
                framed
                decorative
              />
              <select
                aria-label={t.compare.selectPlayerA}
                value={playerA.player_id}
                onChange={(e) => onSelectA(e.target.value)}
                className="min-h-10 w-full rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] border-s-[var(--accent-maroon)] bg-[var(--bg-surface)] px-3 text-sm font-semibold text-[var(--text-primary)]"
              >
                {players.map((p) => {
                  const c = resolveClubRef(p);
                  return (
                    <option
                      key={`pa-${p.player_id}-${p.club_id}`}
                      value={p.player_id}
                      disabled={p.player_id === playerB.player_id}
                    >
                      {getPlayerDisplayName(
                        p.name,
                        p.name_ar,
                        locale,
                        t.common.na,
                      )}{" "}
                      · {getClubAbbr(c, locale)}
                    </option>
                  );
                })}
              </select>
            </div>
          </label>

          <span
            aria-hidden="true"
            className="hidden pb-2 text-xs font-semibold text-[var(--text-secondary)] sm:inline"
          >
            {t.common.vs}
          </span>

          <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
            <span>{t.compare.selectPlayerB}</span>
            <div className="flex items-center gap-2.5">
              <select
                aria-label={t.compare.selectPlayerB}
                value={playerB.player_id}
                onChange={(e) => onSelectB(e.target.value)}
                className="min-h-10 w-full rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] border-s-[var(--accent-sand)] bg-[var(--bg-surface)] px-3 text-sm font-semibold text-[var(--text-primary)]"
              >
                {players.map((p) => {
                  const c = resolveClubRef(p);
                  return (
                    <option
                      key={`pb-${p.player_id}-${p.club_id}`}
                      value={p.player_id}
                      disabled={p.player_id === playerA.player_id}
                    >
                      {getPlayerDisplayName(
                        p.name,
                        p.name_ar,
                        locale,
                        t.common.na,
                      )}{" "}
                      · {getClubAbbr(c, locale)}
                    </option>
                  );
                })}
              </select>
              <ClubCrest
                club={clubB}
                locale={locale}
                size={34}
                framed
                decorative
              />
            </div>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => setPreviewModalOpen(true)}
            className="min-h-9 rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-maroon)] hover:text-[var(--accent-maroon)]"
          >
            {t.studio.modal.openPreviewButton}
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={handleExport}
            className="min-h-9 rounded-[2px] border border-[var(--accent-maroon)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--accent-maroon)] transition-colors hover:bg-[var(--accent-maroon)] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isExporting ? t.compare.exporting : t.compare.exportPlayersPng}
          </button>
          <div role="status" aria-live="polite" className="sr-only-live">
            {exportStatus}
          </div>
          {exportError ? (
            <p className="text-xs font-medium text-[var(--data-negative)]">
              {exportError}
            </p>
          ) : null}
        </div>

        {exportedResult ? (
          <div
            data-testid="player-duel-export-banner"
            className="flex flex-col gap-3 rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] border-s-[var(--data-positive)] bg-[var(--bg-surface)] p-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 text-xs">
              <p className="font-semibold text-[var(--data-positive)]">
                {t.compare.exportedPreviewTitle}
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
                src={exportedResult.dataUrl}
                alt={`${playerA.name} vs ${playerB.name}`}
                className="h-16 w-auto rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] object-contain"
              />
              <a
                href={exportedResult.dataUrl}
                download={exportedResult.filename}
                className="inline-flex min-h-8 shrink-0 items-center rounded-[2px] border border-[var(--accent-maroon)] px-3 py-1 text-xs font-semibold text-[var(--accent-maroon)] hover:bg-[var(--accent-maroon)] hover:text-white"
              >
                {t.compare.downloadAgain}
              </a>
            </div>
          </div>
        ) : null}
      </div>

      {/* Selected Player Identity Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {renderPlayerCard(
          playerA,
          clubA,
          abbrA,
          posA,
          "border-s-[var(--accent-maroon)]",
        )}
        {renderPlayerCard(
          playerB,
          clubB,
          abbrB,
          posB,
          "border-s-[var(--accent-sand)]",
        )}
      </div>

      {/* Asymmetric 5/7 Band: Overlaid Positional Percentile Radar | Side-by-Side 15-Zone Tactical Heatmaps */}
      <div className="grid grid-cols-1 gap-8 border-y border-[var(--border-subtle)] py-8 lg:grid-cols-12 lg:gap-0">
        <section
          aria-labelledby="compare-dual-radar-heading"
          className="min-w-0 space-y-3 lg:col-span-5 lg:border-e lg:border-[var(--border-subtle)] lg:pe-8"
        >
          <div>
            <h2
              id="compare-dual-radar-heading"
              className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
            >
              {t.compare.dualRadarHeading}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {t.compare.dualRadarSubheading}
            </p>
          </div>

          {radarOverlay.ready ? (
            <div
              dir="ltr"
              className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2"
            >
              <DualPlayerRadarSvg
                slicesA={radarOverlay.slicesA}
                slicesB={radarOverlay.slicesB}
                labelA={displayNameA}
                labelB={displayNameB}
                locale={locale}
                ariaLabel={t.compare.dualRadarHeading}
              />
            </div>
          ) : (
            <div className="rounded-[2px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-8 text-center text-xs text-[var(--text-secondary)]">
              {t.compare.dualRadarUnavailable}
            </div>
          )}
        </section>

        <section
          aria-labelledby="compare-dual-heatmap-heading"
          className="min-w-0 space-y-4 border-t border-[var(--border-subtle)] pt-6 lg:col-span-7 lg:border-t-0 lg:ps-8 lg:pt-0"
        >
          <div>
            <h2
              id="compare-dual-heatmap-heading"
              className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
            >
              {t.compare.dualHeatmapHeading}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {t.compare.dualHeatmapSubheading}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <CompactComparisonHeatmap
              playerName={displayNameA}
              heatmap={playerA.heatmap}
              accentColor="#8A1538"
              corridorLabels={[
                t.player.heatmap.corridorLeft,
                t.player.heatmap.corridorCenter,
                t.player.heatmap.corridorRight,
              ]}
              colLabels={t.player.heatmap.cols}
              naLabel={t.common.na}
              emptyLabel={t.player.heatmap.empty}
            />
            <CompactComparisonHeatmap
              playerName={displayNameB}
              heatmap={playerB.heatmap}
              accentColor="#B8935A"
              corridorLabels={[
                t.player.heatmap.corridorLeft,
                t.player.heatmap.corridorCenter,
                t.player.heatmap.corridorRight,
              ]}
              colLabels={t.player.heatmap.cols}
              naLabel={t.common.na}
              emptyLabel={t.player.heatmap.empty}
            />
          </div>
        </section>
      </div>

      {/* Mirrored Comparison Table with Bars */}
      <section
        aria-labelledby="compare-players-table-heading"
        className="space-y-3"
      >
        <div>
          <h2
            id="compare-players-table-heading"
            className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
          >
            {t.compare.playerSummaryHeading}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {t.compare.playerSummarySubheading}
          </p>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="compare-players-table-heading"
          className="overflow-x-auto border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]"
        >
          <table className="w-full min-w-[24rem] border-collapse text-sm">
            <caption className="sr-only">
              {`${displayNameA} ${t.common.vs} ${displayNameB}`}
            </caption>
            <thead>
              <tr className="border-b border-[var(--text-primary)] bg-[var(--bg-canvas)] text-xs text-[var(--text-secondary)]">
                <th scope="col" className="px-4 py-2.5 text-start font-semibold">
                  <span className="inline-flex items-center gap-2">
                    <ClubCrest
                      club={clubA}
                      locale={locale}
                      size={20}
                      framed={false}
                      abbr="end"
                      abbrSize={11}
                      decorative
                    />
                    <PlayerLink
                      playerId={playerA.player_id}
                      name={displayNameA}
                      className="text-[var(--accent-maroon)]"
                    />
                  </span>
                </th>
                <th scope="col" className="px-4 py-2.5 text-center font-medium">
                  {t.player.pizza.metricCol}
                </th>
                <th scope="col" className="px-4 py-2.5 text-end font-semibold">
                  <span className="inline-flex items-center justify-end gap-2">
                    <PlayerLink
                      playerId={playerB.player_id}
                      name={displayNameB}
                      className="text-[var(--text-primary)]"
                    />
                    <ClubCrest
                      club={clubB}
                      locale={locale}
                      size={20}
                      framed={false}
                      abbr="end"
                      abbrSize={11}
                      decorative
                    />
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {metricRows.map((row) => {
                const numA = isFiniteNum(row.valA) ? row.valA : null;
                const numB = isFiniteNum(row.valB) ? row.valB : null;
                const maxVal = Math.max(
                  numA !== null ? Math.abs(numA) : 0,
                  numB !== null ? Math.abs(numB) : 0,
                );
                const pctA =
                  numA !== null && maxVal > 0
                    ? Math.min(100, (numA / maxVal) * 100)
                    : 0;
                const pctB =
                  numB !== null && maxVal > 0
                    ? Math.min(100, (numB / maxVal) * 100)
                    : 0;
                const aBetter =
                  numA !== null &&
                  numB !== null &&
                  (row.lowerIsBetter ? numA < numB : numA > numB);
                const bBetter =
                  numA !== null &&
                  numB !== null &&
                  (row.lowerIsBetter ? numB < numA : numB > numA);

                return (
                  <tr key={row.key}>
                    <td className="w-[36%] px-4 py-2.5 text-start">
                      <div className="space-y-1">
                        {numA !== null ? (
                          <BidiNum
                            className={
                              aBetter
                                ? "font-bold text-[var(--accent-maroon)]"
                                : "font-medium text-[var(--text-primary)]"
                            }
                          >
                            {row.format(numA)}
                          </BidiNum>
                        ) : (
                          <span className="text-xs text-[var(--text-secondary)]">
                            {t.common.na}
                          </span>
                        )}
                        <div
                          dir="ltr"
                          aria-hidden="true"
                          className="h-[3px] w-full bg-[var(--border-subtle)]"
                        >
                          <div
                            className="h-full bg-[var(--accent-maroon)]"
                            style={{ width: `${pctA}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    <th
                      scope="row"
                      className="px-3 py-2.5 text-center text-xs font-medium text-[var(--text-secondary)]"
                    >
                      {row.label}
                    </th>

                    <td className="w-[36%] px-4 py-2.5 text-end">
                      <div className="space-y-1">
                        {numB !== null ? (
                          <BidiNum
                            className={
                              bBetter
                                ? "font-bold text-[var(--text-primary)]"
                                : "font-medium text-[var(--text-primary)]"
                            }
                          >
                            {row.format(numB)}
                          </BidiNum>
                        ) : (
                          <span className="text-xs text-[var(--text-secondary)]">
                            {t.common.na}
                          </span>
                        )}
                        <div
                          dir="ltr"
                          aria-hidden="true"
                          className="flex h-[3px] w-full justify-end bg-[var(--border-subtle)]"
                        >
                          <div
                            className="h-full bg-[var(--accent-sand)]"
                            style={{ width: `${pctB}%` }}
                          />
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Off-screen 1080x1350 Scouting Head-to-Head PNG export canvas */}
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
        <ComparePlayersCanvas
          ref={canvasRef}
          playerA={playerA}
          playerB={playerB}
          clubA={clubA}
          clubB={clubB}
          locale={locale}
          allPlayers={players}
          roundsProcessed={roundsProcessed}
        />
      </div>

      <ExportPreviewModal
        open={previewModalOpen}
        onClose={() => setPreviewModalOpen(false)}
        title={`${t.studio.modal.title} · ${displayNameA} ${t.common.vs} ${displayNameB}`}
        kind="player"
        slug={duelSlug}
        availablePresets={["player"]}
        initialPreset="player"
        previewAlt={`${displayNameA} ${t.common.vs} ${displayNameB}`}
        renderCanvas={({ ref, locale: exportLang, backgroundMode }) => (
          <ComparePlayersCanvas
            ref={ref}
            playerA={playerA}
            playerB={playerB}
            clubA={clubA}
            clubB={clubB}
            locale={exportLang}
            allPlayers={players}
            roundsProcessed={roundsProcessed}
            backgroundMode={backgroundMode}
          />
        )}
      />
    </div>
  );
}
