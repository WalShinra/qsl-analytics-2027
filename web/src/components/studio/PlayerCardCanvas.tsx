"use client";

import React, { forwardRef } from "react";
import { ClubCrest } from "@/components/ClubCrest";
import { PizzaChartSvg } from "@/components/PizzaChart";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { PlayerHeatmapPitchSvg } from "@/components/PlayerHeatmap";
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
  formatSeasonRoundFooter,
  generatePlayerCardInsight,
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
import {
  buildGkPizzaSlices,
  buildPizzaSlices,
  getScoutingState,
  hasGkRadar,
  resolvePositionGroup,
} from "@/lib/player-profile";
import type {
  ClubRef,
  Locale,
  PlayerCategory,
  PlayerRatingPoint,
  PlayerStat,
  PositionGroup,
} from "@/lib/types";

export interface PlayerCardSimilarLookupEntry {
  club: ClubRef;
  position_group: PositionGroup | null;
  avg_rating: number | null;
  photo_url?: string | null;
}

export interface PlayerCardCanvasProps {
  player: PlayerStat;
  club: ClubRef;
  locale: Locale;
  cohortSize: number;
  similarLookup: Record<string, PlayerCardSimilarLookupEntry>;
  backgroundMode?: ExportBackgroundMode;
}

function categoryBadgeStyle(category: PlayerCategory): React.CSSProperties {
  if (category === "local") {
    return {
      border: `1.5px solid ${STUDIO_COLORS.maroon}`,
      color: STUDIO_COLORS.maroon,
      backgroundColor: STUDIO_COLORS.surface,
    };
  }
  if (category === "talented") {
    return {
      border: `1.5px solid ${STUDIO_COLORS.sand}`,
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

function MiniRatingSparkline({
  history,
  avgRating,
  locale,
  roundPrefix,
  naLabel,
  panelBg,
  panelBorder,
}: {
  history?: readonly PlayerRatingPoint[];
  avgRating: number | null | undefined;
  locale: Locale;
  roundPrefix: string;
  naLabel: string;
  panelBg: string;
  panelBorder: string;
}) {
  const sorted = (history ?? [])
    .filter((p) => typeof p.rating === "number" && Number.isFinite(p.rating))
    .sort((a, b) => a.round_number - b.round_number);

  if (sorted.length === 0) {
    return (
      <div
        style={{
          height: "110px",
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

  const W = 450;
  const H = 122;
  const padL = 32;
  const padR = 36;
  const padT = 16;
  const padB = 24;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const vals = sorted.map((p) => p.rating as number);
  if (typeof avgRating === "number" && Number.isFinite(avgRating)) {
    vals.push(avgRating);
  }
  const minVal = Math.max(4.5, Math.floor((Math.min(...vals) - 0.5) * 2) / 2);
  const maxVal = Math.min(10, Math.ceil((Math.max(...vals) + 0.4) * 2) / 2);
  const span = Math.max(1.5, maxVal - minVal);
  const toY = (v: number) => padT + plotH - ((v - minVal) / span) * plotH;

  const points = sorted.map((p, idx) => ({
    round: p.round_number,
    rating: p.rating as number,
    x:
      sorted.length === 1
        ? padL + plotW / 2
        : padL + (idx / (sorted.length - 1)) * plotW,
    y: toY(p.rating as number),
  }));

  const pathD = points
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ");
  const avgY =
    typeof avgRating === "number" && Number.isFinite(avgRating)
      ? toY(avgRating)
      : null;

  return (
    <div
      dir="ltr"
      style={{
        border: panelBorder,
        borderRadius: "2px",
        backgroundColor: panelBg,
        padding: "4px 6px",
      }}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{ display: "block", width: "100%", height: "auto" }}
      >
        {/* Y gridlines */}
        {[minVal, (minVal + maxVal) / 2, maxVal].map((tick, i) => {
          const y = toY(tick);
          return (
            <g key={`tk-${i}`}>
              <line
                x1={padL}
                y1={y}
                x2={padL + plotW}
                y2={y}
                stroke={STUDIO_COLORS.border}
                strokeWidth={0.8}
              />
              <text
                x={padL - 5}
                y={y}
                textAnchor="end"
                dominantBaseline="middle"
                fill={STUDIO_COLORS.muted}
                style={{ fontFamily: STUDIO_FONTS.mono, fontSize: "9.5px" }}
              >
                {tick.toFixed(1)}
              </text>
            </g>
          );
        })}

        {/* Average dashed line */}
        {avgY !== null && typeof avgRating === "number" ? (
          <g>
            <line
              x1={padL}
              y1={avgY}
              x2={padL + plotW}
              y2={avgY}
              stroke={STUDIO_COLORS.sand}
              strokeWidth={1.4}
              strokeDasharray="4 3"
            />
            <text
              x={padL + plotW + 5}
              y={avgY}
              textAnchor="start"
              dominantBaseline="middle"
              fill={STUDIO_COLORS.sand}
              style={{
                fontFamily: STUDIO_FONTS.mono,
                fontSize: "9.5px",
                fontWeight: 700,
              }}
            >
              {avgRating.toFixed(2)}
            </text>
          </g>
        ) : null}

        {/* Polyline */}
        <path
          d={pathD}
          fill="none"
          stroke={STUDIO_COLORS.maroon}
          strokeWidth={2.2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Points + X round ticks */}
        {points.map((pt) => (
          <g key={`pt-${pt.round}`}>
            <circle
              cx={pt.x}
              cy={pt.y}
              r={3.5}
              fill={STUDIO_COLORS.maroon}
              stroke="#FFFFFF"
              strokeWidth={1.4}
            />
            <text
              x={pt.x}
              y={padT + plotH + 14}
              textAnchor="middle"
              fill={STUDIO_COLORS.muted}
              style={{
                fontFamily:
                  locale === "ar" ? STUDIO_FONTS.arabic : STUDIO_FONTS.mono,
                fontSize: "9px",
                fontWeight: 600,
              }}
            >
              {`${roundPrefix}${pt.round}`}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export const PlayerCardCanvas = forwardRef<
  HTMLDivElement,
  PlayerCardCanvasProps
>(function PlayerCardCanvas(
  { player, club, locale, cohortSize, similarLookup, backgroundMode = "paper" },
  ref,
) {
  const dims = EXPORT_PRESETS.player;
  const dir = getDirection(locale);
  const isArabic = locale === "ar";
  const t = DICTIONARIES[locale];
  const ce = t.player.cardExport;
  const hm = t.player.heatmap;
  const theme = getStudioSurfaceTheme(backgroundMode);
  const bodyFont = isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.latin;
  const displayFont = isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.serif;
  const na = t.common.na;

  const displayName = getPlayerDisplayName(
    player.name,
    player.name_ar,
    locale,
    na,
  );
  const clubName = getLocalizedText(club.name, locale);
  const posGroup = resolvePositionGroup(player.position_group);
  const scoutingState = getScoutingState(player);
  const gkRadarReady = hasGkRadar(player);
  const showRadar = scoutingState === "ready" || gkRadarReady;
  const slices = gkRadarReady ? buildGkPizzaSlices(player) : buildPizzaSlices(player);
  const topSimilar = (player.similar_all ?? []).slice(0, 2);
  const positionPluralLabel = posGroup ? t.player.positionPlural[posGroup] : "";
  const pizzaHeading = gkRadarReady
    ? t.player.gkPizza.heading
    : posGroup
      ? `${t.player.pizza.headingPrefix} ${positionPluralLabel}`
      : t.player.pizza.headingPrefix;

  const autoInsight = generatePlayerCardInsight(player, clubName, locale);
  const maxRound = (player.rating_history ?? []).reduce(
    (max, pt) => Math.max(max, pt.round_number),
    0,
  );
  const footerLeft = formatSeasonRoundFooter(locale, maxRound > 0 ? maxRound : null);

  const heatmap = player.heatmap ?? null;
  const hasHeatmap =
    Boolean(heatmap?.available) &&
    Array.isArray(heatmap?.zones) &&
    heatmap!.zones.length === 15;
  const corridorNames = [
    hm.corridorLeft,
    hm.corridorCenter,
    hm.corridorRight,
  ] as const;
  const primaryRow = heatmap?.primary_zone_row ?? 1;
  const primaryCol = heatmap?.primary_zone_col ?? 2;

  // 5 advanced stats block (for outfield: NPG/90, Shot conversion %, Dribbles/90, Interceptions/90, Pass accuracy %)
  const advancedFiveStats: Array<{ label: string; value: string; accent?: boolean }> =
    posGroup === "GK" && (player.saves != null || gkRadarReady)
      ? [
          {
            label: t.player.gkPizza.axes.saves_per_90,
            value:
              player.saves_per_90 != null
                ? formatDecimal(player.saves_per_90, 2)
                : na,
            accent: true,
          },
          {
            label: t.player.gkPizza.axes.save_pct,
            value:
              player.save_pct != null ? formatPercent(player.save_pct, 1) : na,
          },
          {
            label: t.player.gkPizza.axes.goals_conceded_per_90,
            value:
              player.goals_conceded_per_90 != null
                ? formatDecimal(player.goals_conceded_per_90, 2)
                : na,
          },
          {
            label: t.player.gkPizza.axes.clean_sheet_pct,
            value:
              player.clean_sheet_pct != null
                ? formatPercent(player.clean_sheet_pct, 1)
                : na,
          },
          {
            label: t.player.detailedStats.passAccuracyPct,
            value:
              player.avg_pass_accuracy != null
                ? formatPercent(player.avg_pass_accuracy, 1)
                : na,
          },
        ]
      : [
          {
            label: t.player.detailedStats.npgPer90,
            value:
              player.npg_per_90 !== null && player.npg_per_90 !== undefined
                ? formatDecimal(player.npg_per_90, 2)
                : na,
            accent: true,
          },
          {
            label: t.player.detailedStats.shotConversionPct,
            value:
              player.shot_conversion_pct !== null &&
              player.shot_conversion_pct !== undefined
                ? formatPercent(player.shot_conversion_pct, 1)
                : na,
          },
          {
            label: t.player.detailedStats.dribblesWonPer90,
            value:
              player.dribbles_won_per_90 !== null &&
              player.dribbles_won_per_90 !== undefined
                ? formatDecimal(player.dribbles_won_per_90, 2)
                : na,
          },
          {
            label: t.player.detailedStats.interceptionsPer90,
            value:
              player.interceptions_per_90 !== null &&
              player.interceptions_per_90 !== undefined
                ? formatDecimal(player.interceptions_per_90, 2)
                : na,
          },
          {
            label: t.player.detailedStats.passAccuracyPct,
            value:
              player.avg_pass_accuracy !== null &&
              player.avg_pass_accuracy !== undefined
                ? formatPercent(player.avg_pass_accuracy, 1)
                : na,
          },
        ];

  const headlineStats: Array<{ label: string; value: string; accent?: boolean }> =
    posGroup === "GK"
      ? [
          {
            label: t.player.gkPizza.axes.passes_completed_per_90,
            value:
              player.passes_completed_per_90 != null
                ? formatDecimal(player.passes_completed_per_90, 2)
                : na,
          },
          { label: t.player.startsLabel, value: String(player.starts) },
          { label: t.player.minutesLabel, value: String(player.minutes_played) },
        ]
      : [
          { label: ce.goalsShort, value: String(player.goals) },
          { label: ce.assistsShort, value: String(player.assists) },
          {
            label: ce.giPer90,
            value: formatDecimal(player.gi_per_90, 2),
            accent: true,
          },
        ];

  const heroSecondaryLabel =
    posGroup === "GK" ? t.player.gkPizza.axes.save_pct : t.compare.rows.giShort;
  const heroSecondaryValue =
    posGroup === "GK"
      ? player.save_pct != null
        ? formatPercent(player.save_pct, 1)
        : na
      : String(player.goal_involvements);
  const heroSecondarySub =
    posGroup === "GK"
      ? player.clean_sheets != null
        ? `${player.clean_sheets} CS`
        : `${player.starts} XI`
      : `${player.goals}${t.compare.rows.goalsShort} · ${player.assists}${t.compare.rows.assistsShort}`;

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
        padding: "26px 42px",
        gap: "12px",
        fontFamily: bodyFont,
        backgroundColor: theme.rootBg,
        color: STUDIO_COLORS.ink,
        boxSizing: "border-box",
        borderTop: `4px solid ${STUDIO_COLORS.maroon}`,
        borderLeft: theme.isTransparent ? theme.rootBorder : undefined,
        borderRight: theme.isTransparent ? theme.rootBorder : undefined,
        borderBottom: theme.isTransparent ? theme.rootBorder : undefined,
        letterSpacing: isArabic ? "0px" : undefined,
        lineHeight: isArabic ? 1.35 : 1.25,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        <CanvasHeader
          eyebrow={ce.eyebrow}
          endLabel={
            <IsoNum style={{ color: "#FAF8F5" }}>
              {t.brand.seasonBadge}
            </IsoNum>
          }
          isArabic={isArabic}
          fontSize={16.5}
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

      {/* Player Identity Masthead + 2 Hero KPIs (Avg Rating & G+A / Save %) */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "18px",
          padding: theme.isTransparent ? "12px 16px" : "0 0 12px 0",
          borderRadius: theme.isTransparent ? "2px" : undefined,
          backgroundColor: theme.isTransparent ? theme.panelBg : "transparent",
          border: theme.isTransparent ? theme.panelBorder : "none",
          borderBottom: theme.isTransparent
            ? theme.panelBorder
            : `1px solid ${STUDIO_COLORS.border}`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
            minWidth: 0,
          }}
        >
          <PlayerAvatar
            name={player.name}
            nameAr={player.name_ar}
            photoUrl={player.photo_url}
            locale={locale}
            size={78}
            category={player.category}
          />
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "5px",
              minWidth: 0,
            }}
          >
            <div
              style={{
                fontFamily: displayFont,
                fontSize: `${getAdaptiveFontSize(displayName, 38, 24, 15)}px`,
                fontWeight: isArabic ? 700 : 600,
                letterSpacing: isArabic ? "0px" : "-0.02em",
                lineHeight: 1.08,
                color: STUDIO_COLORS.ink,
                whiteSpace: "nowrap",
              }}
            >
              <bdi>{displayName}</bdi>
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "8px",
                fontSize: "16.5px",
                color: STUDIO_COLORS.muted,
                fontWeight: 600,
              }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  color: STUDIO_COLORS.ink,
                }}
              >
                <ClubCrest
                  club={club}
                  locale={locale}
                  size={22}
                  framed={false}
                  decorative
                />
                <span>{clubName}</span>
              </span>
              <span style={{ color: STUDIO_COLORS.borderStrong }}>·</span>
              <span
                style={{
                  fontFamily: isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.mono,
                  fontSize: "15px",
                  fontWeight: 700,
                  color: STUDIO_COLORS.ink,
                }}
              >
                {posGroup ? t.player.positions[posGroup] : na}
              </span>
              <span
                style={{
                  padding: "2px 8px",
                  borderRadius: "2px",
                  fontSize: "13px",
                  fontWeight: 700,
                  ...categoryBadgeStyle(player.category),
                }}
              >
                {t.player.categories[player.category]}
              </span>
              {player.age !== null && player.age !== undefined ? (
                <>
                  <span style={{ color: STUDIO_COLORS.borderStrong }}>·</span>
                  <span style={{ fontSize: "15px", color: STUDIO_COLORS.muted }}>
                    <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
                      {player.age}
                    </IsoNum>{" "}
                    {t.player.yearsSuffix}
                  </span>
                </>
              ) : null}
            </div>

            <div style={{ fontSize: "13.5px", color: STUDIO_COLORS.muted }}>
              <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
                {player.minutes_played}
              </IsoNum>{" "}
              {t.player.ratingTrend.minutesShort} ·{" "}
              <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
                {player.matches_played}
              </IsoNum>{" "}
              {t.player.matchesLabel}
            </div>
          </div>
        </div>

        {/* 2 Large Hero KPIs: Avg Rating + G+A (or GK Save %) */}
        <div
          data-testid="player-hero-kpis"
          style={{
            display: "flex",
            alignItems: "stretch",
            gap: "16px",
            flexShrink: 0,
            paddingInlineStart: "18px",
            borderInlineStart: `2px solid ${STUDIO_COLORS.maroon}`,
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
              justifyContent: "center",
              gap: "3px",
            }}
          >
            <span
              style={{
                fontSize: "12px",
                fontWeight: 700,
                color: STUDIO_COLORS.muted,
                textTransform: isArabic ? "none" : "uppercase",
                letterSpacing: isArabic ? "0px" : "0.06em",
              }}
            >
              {t.player.ratingLabel}
            </span>
            <IsoNum
              style={{
                fontSize: "48px",
                fontWeight: 700,
                color: STUDIO_COLORS.maroon,
                lineHeight: 0.96,
              }}
            >
              {player.avg_rating !== null && player.avg_rating !== undefined
                ? formatDecimal(player.avg_rating, 2)
                : na}
            </IsoNum>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
              justifyContent: "center",
              gap: "3px",
              paddingInlineStart: "16px",
              borderInlineStart: `1px solid ${STUDIO_COLORS.borderStrong}`,
            }}
          >
            <span
              style={{
                fontSize: "12px",
                fontWeight: 700,
                color: STUDIO_COLORS.muted,
                textTransform: isArabic ? "none" : "uppercase",
                letterSpacing: isArabic ? "0px" : "0.06em",
                whiteSpace: "nowrap",
              }}
            >
              {heroSecondaryLabel}
            </span>
            <IsoNum
              style={{
                fontSize: posGroup === "GK" ? "38px" : "48px",
                fontWeight: 700,
                color: STUDIO_COLORS.ink,
                lineHeight: 0.96,
              }}
            >
              {heroSecondaryValue}
            </IsoNum>
            <IsoNum
              style={{
                fontSize: "12.5px",
                fontWeight: 600,
                color: STUDIO_COLORS.sand,
              }}
            >
              {heroSecondarySub}
            </IsoNum>
          </div>
        </div>
      </div>

      {/* Row 1 (Visual Centerpiece): 7-Axis Radar (Left) | 15-Zone Tactical Activity Map (Right) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.06fr 0.94fr",
          gap: "0px",
          minHeight: 0,
        }}
      >
        {/* Left: 7-Axis Pizza / GK Radar */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            paddingInlineEnd: "18px",
            borderInlineEnd: `1px solid ${STUDIO_COLORS.border}`,
            minWidth: 0,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
            <div
              style={{
                fontFamily: displayFont,
                fontSize: "19px",
                fontWeight: 600,
                color: STUDIO_COLORS.ink,
              }}
            >
              {pizzaHeading}
            </div>
            <div style={{ fontSize: "12.5px", color: STUDIO_COLORS.muted }}>
              {showRadar
                ? t.player.pizza.subheading.replace("{count}", String(cohortSize))
                : scoutingState === "gk"
                  ? t.player.pizza.gkNotice
                  : t.player.pizza.lowMinutesNotice}
            </div>
          </div>

          <div
            dir="ltr"
            style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginTop: "6px",
            }}
          >
            {showRadar ? (
              <div
                style={{
                  width: "476px",
                  border: theme.panelBorder,
                  borderRadius: "2px",
                  backgroundColor: theme.isTransparent
                    ? theme.panelBg
                    : STUDIO_COLORS.paper,
                  padding: "4px",
                }}
              >
                <PizzaChartSvg
                  slices={slices}
                  locale={locale}
                  ariaLabel={pizzaHeading}
                  exportMode
                  width={466}
                  height={390}
                />
              </div>
            ) : (
              <div
                style={{
                  width: "100%",
                  border: `1px dashed ${STUDIO_COLORS.borderStrong}`,
                  borderRadius: "2px",
                  backgroundColor: theme.panelBg,
                  padding: "36px 20px",
                  textAlign: "center",
                  fontSize: "16px",
                  color: STUDIO_COLORS.muted,
                }}
              >
                {scoutingState === "gk"
                  ? t.player.pizza.gkNotice
                  : t.player.pizza.lowMinutesNotice}
              </div>
            )}
          </div>
        </div>

        {/* Right: 15-Zone Tactical Activity Map (AR/EN/FR localized) */}
        <div
          data-testid="player-card-heatmap"
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: "8px",
            paddingInlineStart: "18px",
            minWidth: 0,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
            <div
              style={{
                fontFamily: displayFont,
                fontSize: "19px",
                fontWeight: 600,
                color: STUDIO_COLORS.ink,
              }}
            >
              {hm.heading}
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "8px",
                fontSize: "12px",
                color: STUDIO_COLORS.muted,
              }}
            >
              <span
                dir="ltr"
                style={{
                  direction: "ltr",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                }}
              >
                <bdi>{hm.attackDirection}</bdi>
                <span
                  style={{ fontFamily: STUDIO_FONTS.mono, fontWeight: 700, color: STUDIO_COLORS.maroon }}
                >
                  →
                </span>
              </span>
              {hasHeatmap ? (
                <span style={{ fontWeight: 700, color: STUDIO_COLORS.maroon }}>
                  {corridorNames[primaryRow]} · {hm.cols[primaryCol]}
                </span>
              ) : null}
            </div>
          </div>

          {hasHeatmap && heatmap ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "8px",
                flex: 1,
                justifyContent: "center",
              }}
            >
              <div
                dir="ltr"
                style={{
                  direction: "ltr",
                  border: theme.panelBorder,
                  borderRadius: "2px",
                  backgroundColor: theme.panelBg,
                  padding: "6px",
                }}
              >
                <PlayerHeatmapPitchSvg
                  heatmap={heatmap}
                  ariaLabel={hm.pitchAria}
                  compact
                />
                <div
                  dir="ltr"
                  aria-hidden="true"
                  style={{
                    direction: "ltr",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    marginTop: "4px",
                    padding: "0 4px",
                    fontSize: "9.5px",
                    fontWeight: 600,
                    color: STUDIO_COLORS.muted,
                  }}
                >
                  <span
                    style={{
                      height: "1px",
                      flex: 1,
                      backgroundColor: STUDIO_COLORS.borderStrong,
                    }}
                  />
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", whiteSpace: "nowrap" }}>
                    <bdi>{hm.attackDirection}</bdi>
                    <span style={{ fontFamily: STUDIO_FONTS.mono, fontWeight: 700, color: STUDIO_COLORS.maroon }}>
                      →
                    </span>
                  </span>
                  <span
                    style={{
                      height: "1px",
                      flex: 1,
                      backgroundColor: STUDIO_COLORS.maroon,
                    }}
                  />
                </div>
                <div
                  dir="ltr"
                  data-testid="player-card-heatmap-cols"
                  style={{
                    direction: "ltr",
                    display: "grid",
                    gridTemplateColumns: "repeat(5, 1fr)",
                    marginTop: "3px",
                    textAlign: "center",
                    fontSize: "10.5px",
                    fontWeight: 600,
                    color: STUDIO_COLORS.muted,
                  }}
                >
                  {hm.cols.map((colLabel, i) => (
                    <span
                      key={`card-hm-col-${i}`}
                      style={{
                        color:
                          i === primaryCol
                            ? STUDIO_COLORS.maroon
                            : STUDIO_COLORS.muted,
                        fontWeight: i === primaryCol ? 700 : 600,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      <bdi dir={isArabic ? "rtl" : "ltr"}>{colLabel}</bdi>
                    </span>
                  ))}
                </div>
              </div>

              {/* Compact Corridor & Thirds Summary Strip */}
              {heatmap.corridor_shares && heatmap.third_shares ? (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "10px",
                    padding: "8px 10px",
                    borderRadius: "2px",
                    border: theme.panelBorder,
                    backgroundColor: theme.panelBg,
                    fontSize: "11.5px",
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                    <span style={{ fontWeight: 700, color: STUDIO_COLORS.muted }}>
                      {hm.corridorsHeading}
                    </span>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "6px",
                        color: STUDIO_COLORS.ink,
                      }}
                    >
                      <span>{hm.corridorLeft}</span>
                      <IsoNum style={{ fontWeight: 700 }}>
                        {formatPercent(heatmap.corridor_shares.left_pct, 0)}
                      </IsoNum>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "6px",
                        color: STUDIO_COLORS.ink,
                      }}
                    >
                      <span>{hm.corridorCenter}</span>
                      <IsoNum style={{ fontWeight: 700 }}>
                        {formatPercent(heatmap.corridor_shares.center_pct, 0)}
                      </IsoNum>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "6px",
                        color: STUDIO_COLORS.ink,
                      }}
                    >
                      <span>{hm.corridorRight}</span>
                      <IsoNum style={{ fontWeight: 700 }}>
                        {formatPercent(heatmap.corridor_shares.right_pct, 0)}
                      </IsoNum>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "3px",
                      paddingInlineStart: "10px",
                      borderInlineStart: `1px solid ${STUDIO_COLORS.border}`,
                    }}
                  >
                    <span style={{ fontWeight: 700, color: STUDIO_COLORS.muted }}>
                      {hm.thirdsHeading}
                    </span>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "6px",
                        color: STUDIO_COLORS.ink,
                      }}
                    >
                      <span>{hm.thirdAttacking}</span>
                      <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.maroon }}>
                        {formatPercent(heatmap.third_shares.attacking_pct, 0)}
                      </IsoNum>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "6px",
                        color: STUDIO_COLORS.ink,
                      }}
                    >
                      <span>{hm.thirdMiddle}</span>
                      <IsoNum style={{ fontWeight: 700 }}>
                        {formatPercent(heatmap.third_shares.middle_pct, 0)}
                      </IsoNum>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "6px",
                        color: STUDIO_COLORS.ink,
                      }}
                    >
                      <span>{hm.thirdDefensive}</span>
                      <IsoNum style={{ fontWeight: 700 }}>
                        {formatPercent(heatmap.third_shares.defensive_pct, 0)}
                      </IsoNum>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <div
              style={{
                flex: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: `1px dashed ${STUDIO_COLORS.borderStrong}`,
                borderRadius: "2px",
                backgroundColor: theme.panelBg,
                padding: "24px 16px",
                textAlign: "center",
                fontSize: "14px",
                color: STUDIO_COLORS.muted,
              }}
            >
              {hm.empty}
            </div>
          )}
        </div>
      </div>

      {/* Row 2: 5 Advanced Stats (Left) | Season Output Strip + Rating Regularity Curve (Right) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.02fr 0.98fr",
          gap: "0px",
          paddingTop: "10px",
          borderTop: `1px solid ${STUDIO_COLORS.border}`,
        }}
      >
        {/* Left: 5 Advanced Stats Ledger */}
        <div
          style={{
            paddingInlineEnd: "18px",
            borderInlineEnd: `1px solid ${STUDIO_COLORS.border}`,
            minWidth: 0,
          }}
        >
          <div
            style={{
              fontFamily: displayFont,
              fontSize: "18px",
              fontWeight: 600,
              color: STUDIO_COLORS.ink,
              marginBottom: "6px",
            }}
          >
            {t.player.detailedStats.heading}
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              borderTop: `1.5px solid ${STUDIO_COLORS.ink}`,
              borderBottom: `1px solid ${STUDIO_COLORS.border}`,
              borderLeft: theme.isTransparent ? theme.panelBorder : undefined,
              borderRight: theme.isTransparent ? theme.panelBorder : undefined,
              backgroundColor: theme.panelBg,
            }}
          >
            {advancedFiveStats.map((stat, idx) => (
              <div
                key={stat.label}
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  justifyContent: "space-between",
                  gap: "10px",
                  padding: "7px 12px",
                  borderTop:
                    idx === 0 ? "none" : `1px solid ${STUDIO_COLORS.border}`,
                }}
              >
                <span
                  style={{
                    fontSize: "14px",
                    fontWeight: 500,
                    color: STUDIO_COLORS.muted,
                  }}
                >
                  {stat.label}
                </span>
                <IsoNum
                  style={{
                    fontSize: "17px",
                    fontWeight: 700,
                    color: stat.accent
                      ? STUDIO_COLORS.maroon
                      : STUDIO_COLORS.ink,
                  }}
                >
                  {stat.value}
                </IsoNum>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Season Output Strip + Mini Rating Sparkline */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: "8px",
            paddingInlineStart: "18px",
            minWidth: 0,
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              border: theme.panelBorder,
              borderRadius: "2px",
              backgroundColor: theme.panelBg,
            }}
          >
            {headlineStats.map((item, idx) => (
              <div
                key={item.label}
                style={{
                  padding: "7px 6px",
                  textAlign: "center",
                  borderInlineStart:
                    idx === 0 ? "none" : `1px solid ${STUDIO_COLORS.border}`,
                }}
              >
                <div
                  style={{
                    fontSize: "11.5px",
                    color: STUDIO_COLORS.muted,
                    fontWeight: 600,
                  }}
                >
                  {item.label}
                </div>
                <IsoNum
                  style={{
                    fontSize: "22px",
                    fontWeight: 700,
                    color: item.accent ? STUDIO_COLORS.maroon : STUDIO_COLORS.ink,
                    marginTop: "1px",
                  }}
                >
                  {item.value}
                </IsoNum>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
            <div
              style={{
                fontFamily: displayFont,
                fontSize: "16.5px",
                fontWeight: 600,
                color: STUDIO_COLORS.ink,
              }}
            >
              {t.player.ratingTrend.heading}
            </div>
            <MiniRatingSparkline
              history={player.rating_history}
              avgRating={player.avg_rating}
              locale={locale}
              roundPrefix={t.player.ratingTrend.roundPrefix}
              naLabel={na}
              panelBg={theme.panelBg}
              panelBorder={theme.panelBorder}
            />
          </div>
        </div>
      </div>

      {/* Bottom Section: Top 2 Similar Profiles (Style % + Level %) */}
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
            fontSize: "20px",
            fontWeight: 600,
            color: STUDIO_COLORS.ink,
          }}
        >
          {ce.similarHeading}
        </div>

        {topSimilar.length === 0 ? (
          <div
            style={{
              padding: "16px",
              border: `1px dashed ${STUDIO_COLORS.borderStrong}`,
              borderRadius: "2px",
              backgroundColor: theme.panelBg,
              textAlign: "center",
              fontSize: "15px",
              color: STUDIO_COLORS.muted,
            }}
          >
            {t.player.similar.empty}
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2, 1fr)",
              gap: "16px",
            }}
          >
            {topSimilar.map((sim, idx) => {
              const entry = similarLookup[sim.player_id];
              const simClub: ClubRef = entry?.club ?? {
                id: sim.club_id,
                name: { ar: sim.club_id, en: sim.club_id, fr: sim.club_id },
                short_name: null,
                logo_url: `/logos/${sim.club_id}.png`,
              };
              const pctW = Math.max(0, Math.min(100, sim.similarity_pct));
              return (
                <div
                  key={`card-sim-${sim.player_id}`}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: "8px",
                    padding: "12px 16px",
                    borderRadius: "2px",
                    border: theme.panelBorder,
                    backgroundColor: theme.panelBg,
                    minWidth: 0,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "10px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        minWidth: 0,
                      }}
                    >
                      <IsoNum
                        style={{
                          fontSize: "14px",
                          fontWeight: 700,
                          color: STUDIO_COLORS.muted,
                        }}
                      >
                        {`#${idx + 1}`}
                      </IsoNum>
                      <PlayerAvatar
                        name={sim.name}
                        nameAr={sim.name_ar}
                        photoUrl={sim.photo_url ?? entry?.photo_url ?? null}
                        locale={locale}
                        size={40}
                        category={sim.category}
                        decorative
                      />
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: "17px",
                            fontWeight: 700,
                            color: STUDIO_COLORS.ink,
                            whiteSpace: "nowrap",
                          }}
                        >
                          <bdi>
                            {getPlayerDisplayName(sim.name, sim.name_ar, locale, na)}
                          </bdi>
                        </div>
                        <div
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            fontSize: "13px",
                            color: STUDIO_COLORS.muted,
                          }}
                        >
                          <ClubCrest
                            club={simClub}
                            locale={locale}
                            size={16}
                            framed={false}
                            decorative
                          />
                          <span>
                            {getLocalizedText(simClub.name, locale)} ·{" "}
                            {t.player.categories[sim.category]}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "flex-end",
                        gap: "2px",
                        flexShrink: 0,
                      }}
                    >
                      <span style={{ fontSize: "12px", color: STUDIO_COLORS.muted }}>
                        {t.studio.compare.styleMatch}{" "}
                        <IsoNum
                          style={{
                            fontSize: "18px",
                            fontWeight: 700,
                            color: STUDIO_COLORS.maroon,
                          }}
                        >
                          {formatPercent(sim.similarity_pct, 1)}
                        </IsoNum>
                      </span>
                      <span style={{ fontSize: "12px", color: STUDIO_COLORS.muted }}>
                        {t.studio.compare.levelMatch}{" "}
                        <IsoNum
                          style={{
                            fontSize: "15px",
                            fontWeight: 700,
                            color: STUDIO_COLORS.ink,
                          }}
                        >
                          {sim.level_similarity_pct !== null &&
                          sim.level_similarity_pct !== undefined
                            ? formatPercent(sim.level_similarity_pct, 1)
                            : na}
                        </IsoNum>
                      </span>
                    </div>
                  </div>

                  <div
                    dir="ltr"
                    style={{
                      width: "100%",
                      height: "3px",
                      backgroundColor: STUDIO_COLORS.border,
                    }}
                  >
                    <div
                      style={{
                        width: `${pctW}%`,
                        height: "100%",
                        backgroundColor: STUDIO_COLORS.maroon,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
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
