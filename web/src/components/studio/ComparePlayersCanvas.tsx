"use client";

import React, { forwardRef } from "react";
import { ClubCrest } from "@/components/ClubCrest";
import {
  canOverlayPlayerRadars,
  DualPlayerRadarSvg,
} from "@/components/DualPlayerRadar";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import {
  AutoInsightBanner,
  CanvasFooter,
  CanvasHeader,
  IsoNum,
} from "@/components/studio/primitives";
import {
  EXPORT_PRESETS,
  getStudioSurfaceTheme,
  STUDIO_COLORS,
  STUDIO_FONTS,
  type ExportBackgroundMode,
} from "@/components/studio/tokens";
import {
  computePlayerPairSimilarity,
  formatSeasonRoundFooter,
  generatePlayerDuelInsight,
  getAdaptiveFontSize,
} from "@/lib/auto-insight";
import {
  formatDecimal,
  formatPercent,
  getDirection,
  getLocalizedText,
  getPlayerDisplayName,
} from "@/lib/format";
import { DICTIONARIES } from "@/lib/i18n";
import { resolvePositionGroup } from "@/lib/player-profile";
import type {
  ClubRef,
  Locale,
  PlayerCategory,
  PlayerHeatmapData,
  PlayerStat,
} from "@/lib/types";

function categoryPillStyle(category: PlayerCategory): React.CSSProperties {
  if (category === "local") {
    return {
      border: `1px solid ${STUDIO_COLORS.maroon}`,
      color: STUDIO_COLORS.maroon,
      backgroundColor: STUDIO_COLORS.surface,
    };
  }
  if (category === "talented") {
    return {
      border: `1px solid ${STUDIO_COLORS.sand}`,
      color: STUDIO_COLORS.ink,
      backgroundColor: STUDIO_COLORS.paper,
    };
  }
  return {
    border: `1px solid ${STUDIO_COLORS.borderStrong}`,
    color: STUDIO_COLORS.muted,
    backgroundColor: STUDIO_COLORS.surface,
  };
}

function MiniHeatmapPitch({
  heatmap,
  accentColor,
  naLabel,
  panelBg,
  panelBorder,
}: {
  heatmap?: PlayerHeatmapData | null;
  accentColor: string;
  naLabel: string;
  panelBg: string;
  panelBorder: string;
}) {
  if (!heatmap?.available || !heatmap.zones || heatmap.zones.length !== 15) {
    return (
      <div
        style={{
          height: "158px",
          border: `1px dashed ${STUDIO_COLORS.borderStrong}`,
          borderRadius: "2px",
          backgroundColor: panelBg,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "14px",
          color: STUDIO_COLORS.muted,
        }}
      >
        {naLabel}
      </div>
    );
  }

  const zones = heatmap.zones;
  const maxZ = Math.max(...zones, 1);
  const pIdx = (heatmap.primary_zone_row ?? 1) * 5 + (heatmap.primary_zone_col ?? 2);
  const W = 440;
  const H = 216;
  const px = 8;
  const py = 8;
  const pw = W - 16;
  const ph = H - 16;
  const cw = pw / 5;
  const ch = ph / 3;

  return (
    <div
      dir="ltr"
      style={{
        border: panelBorder,
        borderRadius: "2px",
        backgroundColor: panelBg,
        padding: "4px",
      }}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{ display: "block", width: "100%", height: "auto" }}
      >
        {/* Layer 1: Pitch background & 15-zone density fills */}
        <rect x={0} y={0} width={W} height={H} fill="#FAF8F5" />
        <rect x={px} y={py} width={pw} height={ph} fill="#FFFFFF" />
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
            <g key={`mini-fill-${idx}`}>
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
                  stroke={STUDIO_COLORS.ink}
                  strokeWidth={1.5}
                />
              ) : null}
            </g>
          );
        })}

        {/* Layer 2: Pitch lines (strictly BELOW text labels) */}
        <g data-layer="pitch-lines" fill="none" stroke="#C9C0B5" strokeWidth={1.1}>
          <rect x={px} y={py} width={pw} height={ph} />
          <line x1={px + pw / 2} y1={py} x2={px + pw / 2} y2={py + ph} />
          <circle cx={px + pw / 2} cy={py + ph / 2} r={25} />
          <rect x={px} y={py + ph * 0.22} width={pw * 0.16} height={ph * 0.56} />
          <rect
            x={px + pw * 0.84}
            y={py + ph * 0.22}
            width={pw * 0.16}
            height={ph * 0.56}
          />
        </g>

        {/* Layer 3: Zone percentage pills rendered strictly ABOVE pitch lines */}
        <g data-layer="zone-labels">
          {zones.map((pct, idx) => {
            const rounded = Math.round(pct);
            if (pct < 1.5 || rounded < 1) return null;
            const r = Math.floor(idx / 5);
            const c = idx % 5;
            const cx = px + c * cw + cw / 2;
            const cy = py + r * ch + ch / 2;
            const ratio = pct / maxZ;
            const op = Number((0.1 + 0.68 * Math.pow(ratio, 0.85)).toFixed(3));
            const highDensity = op >= 0.46 && accentColor === STUDIO_COLORS.maroon;
            const label = `${rounded}%`;
            const pillW = label.length >= 3 ? 38 : 32;
            return (
              <g key={`mini-lbl-${idx}`}>
                <rect
                  x={cx - pillW / 2}
                  y={cy - 10}
                  width={pillW}
                  height={20}
                  rx={2}
                  fill={highDensity ? STUDIO_COLORS.maroon : "#FFFFFF"}
                  fillOpacity={0.98}
                  stroke={highDensity ? "#FFFFFF" : "#5E5552"}
                  strokeOpacity={highDensity ? 0.75 : 0.72}
                  strokeWidth={1.1}
                />
                <text
                  x={cx}
                  y={cy + 0.5}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill={highDensity ? "#FFFFFF" : STUDIO_COLORS.ink}
                  style={{
                    fontFamily: STUDIO_FONTS.mono,
                    fontSize: "12px",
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
  );
}

export interface ComparePlayersCanvasProps {
  playerA: PlayerStat;
  playerB: PlayerStat;
  clubA: ClubRef;
  clubB: ClubRef;
  locale: Locale;
  allPlayers?: readonly PlayerStat[];
  roundsProcessed?: number | null;
  backgroundMode?: ExportBackgroundMode;
}

export const ComparePlayersCanvas = forwardRef<
  HTMLDivElement,
  ComparePlayersCanvasProps
>(function ComparePlayersCanvas(
  {
    playerA,
    playerB,
    clubA,
    clubB,
    locale,
    allPlayers,
    roundsProcessed,
    backgroundMode = "paper",
  },
  ref,
) {
  const dims = EXPORT_PRESETS.player; // 1080 x 1350
  const dir = getDirection(locale);
  const isArabic = locale === "ar";
  const t = DICTIONARIES[locale];
  const theme = getStudioSurfaceTheme(backgroundMode);
  const bodyFont = isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.latin;
  const displayFont = isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.serif;
  const na = t.common.na;

  const nameA = getPlayerDisplayName(playerA.name, playerA.name_ar, locale, na);
  const nameB = getPlayerDisplayName(playerB.name, playerB.name_ar, locale, na);
  const posA = resolvePositionGroup(playerA.position_group);
  const posB = resolvePositionGroup(playerB.position_group);
  const bothGk = posA === "GK" && posB === "GK";
  const radar = canOverlayPlayerRadars(playerA, playerB);
  const pairSimilarity = computePlayerPairSimilarity(playerA, playerB, allPlayers);
  const autoInsight = generatePlayerDuelInsight(playerA, playerB, locale);
  const footerLeft = formatSeasonRoundFooter(locale, roundsProcessed);

  const rows: Array<{
    label: string;
    a: number | null | undefined;
    b: number | null | undefined;
    fmt: (v: number) => string;
    invert?: boolean;
  }> = bothGk
    ? [
        { label: t.player.minutesLabel, a: playerA.minutes_played, b: playerB.minutes_played, fmt: String },
        { label: t.player.ratingLabel, a: playerA.avg_rating, b: playerB.avg_rating, fmt: (v) => formatDecimal(v, 2) },
        { label: t.player.gkPizza.axes.saves_per_90, a: playerA.saves_per_90, b: playerB.saves_per_90, fmt: (v) => formatDecimal(v, 2) },
        { label: t.player.gkPizza.axes.save_pct, a: playerA.save_pct, b: playerB.save_pct, fmt: (v) => formatPercent(v, 1) },
        { label: t.player.gkPizza.axes.goals_conceded_per_90, a: playerA.goals_conceded_per_90, b: playerB.goals_conceded_per_90, fmt: (v) => formatDecimal(v, 2), invert: true },
        { label: t.player.gkPizza.axes.clean_sheet_pct, a: playerA.clean_sheet_pct, b: playerB.clean_sheet_pct, fmt: (v) => formatPercent(v, 1) },
        { label: t.player.gkPizza.axes.passes_completed_per_90, a: playerA.passes_completed_per_90, b: playerB.passes_completed_per_90, fmt: (v) => formatDecimal(v, 2) },
        { label: t.player.detailedStats.passAccuracyPct, a: playerA.avg_pass_accuracy, b: playerB.avg_pass_accuracy, fmt: (v) => formatPercent(v, 1) },
      ]
    : [
        { label: t.player.minutesLabel, a: playerA.minutes_played, b: playerB.minutes_played, fmt: String },
        { label: t.player.ratingLabel, a: playerA.avg_rating, b: playerB.avg_rating, fmt: (v) => formatDecimal(v, 2) },
        { label: t.players.columns.goals, a: playerA.goals, b: playerB.goals, fmt: String },
        { label: t.players.columns.assists, a: playerA.assists, b: playerB.assists, fmt: String },
        { label: t.players.columns.impact90, a: playerA.gi_per_90, b: playerB.gi_per_90, fmt: (v) => formatDecimal(v, 2) },
        { label: t.player.detailedStats.npgPer90, a: playerA.npg_per_90, b: playerB.npg_per_90, fmt: (v) => formatDecimal(v, 2) },
        { label: t.player.detailedStats.shotConversionPct, a: playerA.shot_conversion_pct, b: playerB.shot_conversion_pct, fmt: (v) => formatPercent(v, 1) },
        { label: t.players.columns.keyPasses90, a: playerA.key_passes_per_90, b: playerB.key_passes_per_90, fmt: (v) => formatDecimal(v, 2) },
        { label: t.players.columns.dribbles90, a: playerA.dribbles_won_per_90, b: playerB.dribbles_won_per_90, fmt: (v) => formatDecimal(v, 2) },
        { label: t.players.columns.tackles90, a: playerA.tackles_per_90, b: playerB.tackles_per_90, fmt: (v) => formatDecimal(v, 2) },
        { label: t.player.detailedStats.passAccuracyPct, a: playerA.avg_pass_accuracy, b: playerB.avg_pass_accuracy, fmt: (v) => formatPercent(v, 1) },
      ];

  const renderPlayerIdentityCard = (
    player: PlayerStat,
    displayName: string,
    club: ClubRef,
    pos: ReturnType<typeof resolvePositionGroup>,
    accentColor: string,
  ) => (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "12px",
        minWidth: 0,
        padding: "11px 13px",
        backgroundColor: theme.panelBg,
        border: theme.panelBorder,
        borderInlineStart: `4px solid ${accentColor}`,
        borderRadius: "2px",
      }}
    >
      <PlayerAvatar
        name={player.name}
        nameAr={player.name_ar}
        photoUrl={player.photo_url}
        locale={locale}
        size={64}
        category={player.category}
      />
      <div style={{ minWidth: 0, flex: 1 }}>
        <div
          style={{
            fontFamily: displayFont,
            fontSize: `${getAdaptiveFontSize(displayName, 25, 17, 14)}px`,
            fontWeight: 700,
            color: STUDIO_COLORS.ink,
            whiteSpace: "nowrap",
            lineHeight: 1.15,
          }}
        >
          <bdi>{displayName}</bdi>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "7px",
            marginTop: "3px",
            fontSize: "14px",
            color: STUDIO_COLORS.muted,
            fontWeight: 600,
          }}
        >
          <ClubCrest club={club} locale={locale} size={18} framed={false} decorative />
          <span style={{ whiteSpace: "nowrap" }}>{getLocalizedText(club.name, locale)}</span>
          {pos ? <span>· {t.player.positions[pos]}</span> : null}
        </div>
        {/* Age + Status (Local QAT / U21 / Foreign) */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            marginTop: "5px",
            fontSize: "12.5px",
            color: STUDIO_COLORS.muted,
            fontWeight: 600,
          }}
        >
          <span>
            {player.age !== null && player.age !== undefined ? (
              <>
                <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
                  {player.age}
                </IsoNum>{" "}
                {t.player.yearsSuffix}
              </>
            ) : (
              na
            )}
          </span>
          <span
            style={{
              padding: "1px 7px",
              borderRadius: "2px",
              fontSize: "11.5px",
              fontWeight: 700,
              ...categoryPillStyle(player.category),
            }}
          >
            {t.player.categories[player.category]}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div
      ref={ref}
      dir={dir}
      lang={locale}
      style={{
        width: `${dims.width}px`,
        height: `${dims.height}px`,
        position: "relative",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "28px 46px",
        gap: "12px",
        fontFamily: bodyFont,
        backgroundColor: theme.rootBg,
        color: STUDIO_COLORS.ink,
        boxSizing: "border-box",
        borderTop: `6px solid ${STUDIO_COLORS.maroon}`,
        borderLeft: theme.isTransparent ? theme.rootBorder : undefined,
        borderRight: theme.isTransparent ? theme.rootBorder : undefined,
        borderBottom: theme.isTransparent ? theme.rootBorder : undefined,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        <CanvasHeader
          eyebrow={t.compare.playerCardEyebrow}
          endLabel={
            <IsoNum style={{ color: "#FAF8F5" }}>
              {t.brand.seasonBadge}
            </IsoNum>
          }
          isArabic={isArabic}
          fontSize={16}
          paddingBottom={8}
          transparent={theme.isTransparent}
        />
        <AutoInsightBanner
          text={autoInsight}
          isArabic={isArabic}
          fontSize={16.5}
          compact
          transparent={theme.isTransparent}
        />
      </div>

      {/* Dual Player Identity Header */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr auto 1fr",
          alignItems: "center",
          gap: "16px",
          paddingBottom: "10px",
          borderBottom: `1px solid ${STUDIO_COLORS.border}`,
        }}
      >
        {renderPlayerIdentityCard(playerA, nameA, clubA, posA, STUDIO_COLORS.maroon)}

        <span
          style={{
            fontFamily: STUDIO_FONTS.mono,
            fontSize: "15px",
            fontWeight: 700,
            color: STUDIO_COLORS.muted,
            textTransform: "uppercase",
          }}
        >
          {t.common.vs}
        </span>

        {renderPlayerIdentityCard(playerB, nameB, clubB, posB, STUDIO_COLORS.sand)}
      </div>

      {/* Middle Band: Dual Overlaid Radar + Similarity (left) | Key Stats Ledger (right) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.06fr 0.94fr",
          gap: "20px",
          flex: 1,
          minHeight: 0,
          alignItems: "center",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            paddingInlineEnd: "18px",
            borderInlineEnd: `1px solid ${STUDIO_COLORS.border}`,
          }}
        >
          <div
            style={{
              fontFamily: displayFont,
              fontSize: "19px",
              fontWeight: 600,
              color: STUDIO_COLORS.ink,
            }}
          >
            {t.compare.dualRadarHeading}
          </div>
          {radar.ready ? (
            <div
              dir="ltr"
              style={{
                border: theme.panelBorder,
                borderRadius: "2px",
                backgroundColor: theme.isTransparent ? theme.panelBg : STUDIO_COLORS.paper,
                padding: "4px",
              }}
            >
              <DualPlayerRadarSvg
                slicesA={radar.slicesA}
                slicesB={radar.slicesB}
                labelA={nameA}
                labelB={nameB}
                locale={locale}
                ariaLabel={t.compare.dualRadarHeading}
                exportMode
                width={492}
                height={386}
              />
            </div>
          ) : (
            <div
              style={{
                padding: "44px 18px",
                border: `1px dashed ${STUDIO_COLORS.borderStrong}`,
                borderRadius: "2px",
                backgroundColor: theme.panelBg,
                textAlign: "center",
                fontSize: "15px",
                color: STUDIO_COLORS.muted,
              }}
            >
              {t.compare.dualRadarUnavailable}
            </div>
          )}

          {/* Style % / Level % similarity when both players share the same position group */}
          {pairSimilarity ? (
            <div
              data-testid="duel-similarity-strip"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px",
                padding: "9px 14px",
                borderRadius: "2px",
                border: theme.panelBorder,
                borderInlineStart: `3px solid ${STUDIO_COLORS.maroon}`,
                backgroundColor: theme.panelBg,
              }}
            >
              <span
                style={{
                  fontSize: "13px",
                  fontWeight: 700,
                  color: STUDIO_COLORS.muted,
                  textTransform: isArabic ? "none" : "uppercase",
                  letterSpacing: isArabic ? "0px" : "0.04em",
                }}
              >
                {t.studio.compare.similarityHeading}
              </span>
              <div style={{ display: "flex", alignItems: "baseline", gap: "14px" }}>
                <span style={{ fontSize: "13px", color: STUDIO_COLORS.muted }}>
                  {t.studio.compare.styleMatch}{" "}
                  <IsoNum
                    style={{
                      fontSize: "17px",
                      fontWeight: 700,
                      color: STUDIO_COLORS.maroon,
                    }}
                  >
                    {formatPercent(pairSimilarity.stylePct, 1)}
                  </IsoNum>
                </span>
                <span style={{ fontSize: "13px", color: STUDIO_COLORS.muted }}>
                  {t.studio.compare.levelMatch}{" "}
                  <IsoNum
                    style={{
                      fontSize: "17px",
                      fontWeight: 700,
                      color: STUDIO_COLORS.ink,
                    }}
                  >
                    {formatPercent(pairSimilarity.levelPct, 1)}
                  </IsoNum>
                </span>
              </div>
            </div>
          ) : null}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "7px" }}>
          <div
            style={{
              fontFamily: displayFont,
              fontSize: "19px",
              fontWeight: 600,
              color: STUDIO_COLORS.ink,
            }}
          >
            {t.player.cardExport.keyStatsHeading}
          </div>
          <div
            style={{
              borderTop: `1.5px solid ${STUDIO_COLORS.ink}`,
              borderBottom: `1px solid ${STUDIO_COLORS.border}`,
              borderLeft: theme.isTransparent ? theme.panelBorder : undefined,
              borderRight: theme.isTransparent ? theme.panelBorder : undefined,
              backgroundColor: theme.panelBg,
            }}
          >
            {rows.map((r, idx) => {
              const va = typeof r.a === "number" && Number.isFinite(r.a) ? r.a : null;
              const vb = typeof r.b === "number" && Number.isFinite(r.b) ? r.b : null;
              const aWins =
                va !== null && vb !== null && (r.invert ? va < vb : va > vb);
              const bWins =
                va !== null && vb !== null && (r.invert ? vb < va : vb > va);
              return (
                <div
                  key={r.label}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "0.9fr 1.5fr 0.9fr",
                    alignItems: "center",
                    padding: "8.5px 12px",
                    borderTop:
                      idx === 0 ? "none" : `1px solid ${STUDIO_COLORS.border}`,
                  }}
                >
                  <IsoNum
                    style={{
                      fontSize: "16px",
                      fontWeight: aWins ? 700 : 500,
                      color: aWins ? STUDIO_COLORS.maroon : STUDIO_COLORS.ink,
                      textAlign: "start",
                    }}
                  >
                    {va !== null ? r.fmt(va) : na}
                  </IsoNum>
                  <span
                    style={{
                      fontSize: "13px",
                      fontWeight: 500,
                      color: STUDIO_COLORS.muted,
                      textAlign: "center",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {r.label}
                  </span>
                  <IsoNum
                    style={{
                      fontSize: "16px",
                      fontWeight: bWins ? 700 : 500,
                      color: bWins ? STUDIO_COLORS.ink : STUDIO_COLORS.muted,
                      textAlign: "end",
                    }}
                  >
                    {vb !== null ? r.fmt(vb) : na}
                  </IsoNum>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Band: Side-by-Side 15-Zone Tactical Heatmaps (numbers above pitch lines) */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "8px",
          paddingTop: "10px",
          borderTop: `1px solid ${STUDIO_COLORS.border}`,
        }}
      >
        <div
          style={{
            fontFamily: displayFont,
            fontSize: "18px",
            fontWeight: 600,
            color: STUDIO_COLORS.ink,
          }}
        >
          {t.compare.dualHeatmapHeading}
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "18px",
          }}
        >
          <div>
            <div
              style={{
                fontSize: "13.5px",
                fontWeight: 700,
                color: STUDIO_COLORS.maroon,
                marginBottom: "4px",
              }}
            >
              <bdi>{nameA}</bdi>
            </div>
            <MiniHeatmapPitch
              heatmap={playerA.heatmap}
              accentColor={STUDIO_COLORS.maroon}
              naLabel={na}
              panelBg={theme.panelBg}
              panelBorder={theme.panelBorder}
            />
          </div>
          <div>
            <div
              style={{
                fontSize: "13.5px",
                fontWeight: 700,
                color: STUDIO_COLORS.ink,
                marginBottom: "4px",
              }}
            >
              <bdi>{nameB}</bdi>
            </div>
            <MiniHeatmapPitch
              heatmap={playerB.heatmap}
              accentColor={STUDIO_COLORS.sand}
              naLabel={na}
              panelBg={theme.panelBg}
              panelBorder={theme.panelBorder}
            />
          </div>
        </div>
      </div>

      <CanvasFooter
        text={footerLeft}
        fontSize={14}
        paddingTop={8}
        transparent={theme.isTransparent}
      />
    </div>
  );
});
