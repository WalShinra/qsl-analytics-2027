"use client";

import React, { forwardRef } from "react";
import { ClubCrest } from "@/components/ClubCrest";
import {
  canOverlayPlayerRadars,
  DualPlayerRadarSvg,
} from "@/components/DualPlayerRadar";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import {
  CanvasFooter,
  CanvasHeader,
  IsoNum,
} from "@/components/studio/primitives";
import {
  EXPORT_PRESETS,
  STUDIO_COLORS,
  STUDIO_FONTS,
} from "@/components/studio/tokens";
import {
  formatDecimal,
  formatPercent,
  getDirection,
  getLocalizedText,
  getPlayerDisplayName,
} from "@/lib/format";
import { DICTIONARIES } from "@/lib/i18n";
import { resolvePositionGroup } from "@/lib/player-profile";
import type { ClubRef, Locale, PlayerHeatmapData, PlayerStat } from "@/lib/types";

function MiniHeatmapPitch({
  heatmap,
  accentColor,
  naLabel,
}: {
  heatmap?: PlayerHeatmapData | null;
  accentColor: string;
  naLabel: string;
}) {
  if (!heatmap?.available || !heatmap.zones || heatmap.zones.length !== 15) {
    return (
      <div
        style={{
          height: "152px",
          border: `1px dashed ${STUDIO_COLORS.borderStrong}`,
          borderRadius: "2px",
          backgroundColor: STUDIO_COLORS.surface,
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
  const H = 228;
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
        border: `1px solid ${STUDIO_COLORS.border}`,
        borderRadius: "2px",
        backgroundColor: STUDIO_COLORS.surface,
        padding: "4px",
      }}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{ display: "block", width: "100%", height: "auto" }}
      >
        <rect x={0} y={0} width={W} height={H} fill="#FAF8F5" />
        <rect x={px} y={py} width={pw} height={ph} fill="#FFFFFF" />
        {zones.map((pct, idx) => {
          const r = Math.floor(idx / 5);
          const c = idx % 5;
          const zx = px + c * cw;
          const zy = py + r * ch;
          const ratio = pct / maxZ;
          const op = pct < 1.5 ? 0 : Number((0.08 + 0.7 * Math.pow(ratio, 0.85)).toFixed(3));
          return (
            <g key={`mini-z-${idx}`}>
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
              {pct >= 4.0 ? (
                <text
                  x={zx + cw / 2}
                  y={zy + ch / 2 + 1}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill={op >= 0.48 ? "#FFFFFF" : STUDIO_COLORS.ink}
                  style={{
                    fontFamily: STUDIO_FONTS.mono,
                    fontSize: "11px",
                    fontWeight: 700,
                  }}
                >
                  {`${pct.toFixed(0)}%`}
                </text>
              ) : null}
            </g>
          );
        })}
        <g fill="none" stroke="#C9C0B5" strokeWidth={1.1}>
          <rect x={px} y={py} width={pw} height={ph} />
          <line x1={px + pw / 2} y1={py} x2={px + pw / 2} y2={py + ph} />
          <circle cx={px + pw / 2} cy={py + ph / 2} r={26} />
          <rect x={px} y={py + ph * 0.22} width={pw * 0.16} height={ph * 0.56} />
          <rect
            x={px + pw * 0.84}
            y={py + ph * 0.22}
            width={pw * 0.16}
            height={ph * 0.56}
          />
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
}

export const ComparePlayersCanvas = forwardRef<
  HTMLDivElement,
  ComparePlayersCanvasProps
>(function ComparePlayersCanvas(
  { playerA, playerB, clubA, clubB, locale },
  ref,
) {
  const dims = EXPORT_PRESETS.player; // 1080 x 1350
  const dir = getDirection(locale);
  const isArabic = locale === "ar";
  const t = DICTIONARIES[locale];
  const bodyFont = isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.latin;
  const displayFont = isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.serif;
  const na = t.common.na;

  const nameA = getPlayerDisplayName(playerA.name, playerA.name_ar, locale, na);
  const nameB = getPlayerDisplayName(playerB.name, playerB.name_ar, locale, na);
  const posA = resolvePositionGroup(playerA.position_group);
  const posB = resolvePositionGroup(playerB.position_group);
  const bothGk = posA === "GK" && posB === "GK";
  const radar = canOverlayPlayerRadars(playerA, playerB);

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
        { label: t.players.columns.keyPasses90, a: playerA.key_passes_per_90, b: playerB.key_passes_per_90, fmt: (v) => formatDecimal(v, 2) },
        { label: t.players.columns.dribbles90, a: playerA.dribbles_won_per_90, b: playerB.dribbles_won_per_90, fmt: (v) => formatDecimal(v, 2) },
        { label: t.players.columns.tackles90, a: playerA.tackles_per_90, b: playerB.tackles_per_90, fmt: (v) => formatDecimal(v, 2) },
      ];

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
        padding: "36px 52px",
        gap: "18px",
        fontFamily: bodyFont,
        backgroundColor: STUDIO_COLORS.paper,
        color: STUDIO_COLORS.ink,
        boxSizing: "border-box",
        borderTop: `6px solid ${STUDIO_COLORS.maroon}`,
      }}
    >
      <CanvasHeader
        eyebrow={t.compare.playerCardEyebrow}
        endLabel={
          <IsoNum style={{ color: STUDIO_COLORS.muted }}>
            {t.brand.seasonBadge}
          </IsoNum>
        }
        isArabic={isArabic}
        fontSize={17}
        paddingBottom={10}
      />

      {/* Dual Player Header */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr auto 1fr",
          alignItems: "center",
          gap: "18px",
          paddingBottom: "16px",
          borderBottom: `1px solid ${STUDIO_COLORS.border}`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
            minWidth: 0,
            padding: "12px 14px",
            backgroundColor: STUDIO_COLORS.surface,
            border: `1px solid ${STUDIO_COLORS.border}`,
            borderInlineStart: `4px solid ${STUDIO_COLORS.maroon}`,
            borderRadius: "2px",
          }}
        >
          <PlayerAvatar
            name={playerA.name}
            nameAr={playerA.name_ar}
            photoUrl={playerA.photo_url}
            locale={locale}
            size={68}
            category={playerA.category}
          />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                fontFamily: displayFont,
                fontSize: "26px",
                fontWeight: 700,
                color: STUDIO_COLORS.ink,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              <bdi>{nameA}</bdi>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                marginTop: "4px",
                fontSize: "15px",
                color: STUDIO_COLORS.muted,
                fontWeight: 600,
              }}
            >
              <ClubCrest club={clubA} locale={locale} size={20} framed={false} decorative />
              <span>{getLocalizedText(clubA.name, locale)}</span>
              {posA ? <span>· {t.player.positions[posA]}</span> : null}
            </div>
          </div>
        </div>

        <span
          style={{
            fontFamily: STUDIO_FONTS.mono,
            fontSize: "16px",
            fontWeight: 700,
            color: STUDIO_COLORS.muted,
            textTransform: "uppercase",
          }}
        >
          {t.common.vs}
        </span>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
            minWidth: 0,
            padding: "12px 14px",
            backgroundColor: STUDIO_COLORS.surface,
            border: `1px solid ${STUDIO_COLORS.border}`,
            borderInlineStart: `4px solid ${STUDIO_COLORS.sand}`,
            borderRadius: "2px",
          }}
        >
          <PlayerAvatar
            name={playerB.name}
            nameAr={playerB.name_ar}
            photoUrl={playerB.photo_url}
            locale={locale}
            size={68}
            category={playerB.category}
          />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                fontFamily: displayFont,
                fontSize: "26px",
                fontWeight: 700,
                color: STUDIO_COLORS.ink,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              <bdi>{nameB}</bdi>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                marginTop: "4px",
                fontSize: "15px",
                color: STUDIO_COLORS.muted,
                fontWeight: 600,
              }}
            >
              <ClubCrest club={clubB} locale={locale} size={20} framed={false} decorative />
              <span>{getLocalizedText(clubB.name, locale)}</span>
              {posB ? <span>· {t.player.positions[posB]}</span> : null}
            </div>
          </div>
        </div>
      </div>

      {/* Middle Band: Dual Overlaid Radar (left) | Head-to-Head Metrics Table (right) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.08fr 0.92fr",
          gap: "24px",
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
            paddingInlineEnd: "20px",
            borderInlineEnd: `1px solid ${STUDIO_COLORS.border}`,
          }}
        >
          <div
            style={{
              fontFamily: displayFont,
              fontSize: "21px",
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
                border: `1px solid ${STUDIO_COLORS.border}`,
                borderRadius: "2px",
                backgroundColor: STUDIO_COLORS.paper,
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
                width={500}
                height={410}
              />
            </div>
          ) : (
            <div
              style={{
                padding: "48px 20px",
                border: `1px dashed ${STUDIO_COLORS.borderStrong}`,
                borderRadius: "2px",
                backgroundColor: STUDIO_COLORS.surface,
                textAlign: "center",
                fontSize: "16px",
                color: STUDIO_COLORS.muted,
              }}
            >
              {t.compare.dualRadarUnavailable}
            </div>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <div
            style={{
              fontFamily: displayFont,
              fontSize: "21px",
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
              backgroundColor: STUDIO_COLORS.surface,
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
                    gridTemplateColumns: "1fr 1.3fr 1fr",
                    alignItems: "center",
                    padding: "12px 14px",
                    borderTop:
                      idx === 0 ? "none" : `1px solid ${STUDIO_COLORS.border}`,
                  }}
                >
                  <IsoNum
                    style={{
                      fontSize: "18px",
                      fontWeight: aWins ? 700 : 500,
                      color: aWins ? STUDIO_COLORS.maroon : STUDIO_COLORS.ink,
                      textAlign: "start",
                    }}
                  >
                    {va !== null ? r.fmt(va) : na}
                  </IsoNum>
                  <span
                    style={{
                      fontSize: "14px",
                      fontWeight: 500,
                      color: STUDIO_COLORS.muted,
                      textAlign: "center",
                    }}
                  >
                    {r.label}
                  </span>
                  <IsoNum
                    style={{
                      fontSize: "18px",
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

      {/* Bottom Band: Side-by-Side 15-Zone Tactical Heatmaps */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "10px",
          paddingTop: "14px",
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
                fontSize: "14px",
                fontWeight: 700,
                color: STUDIO_COLORS.maroon,
                marginBottom: "6px",
              }}
            >
              <bdi>{nameA}</bdi>
            </div>
            <MiniHeatmapPitch
              heatmap={playerA.heatmap}
              accentColor={STUDIO_COLORS.maroon}
              naLabel={na}
            />
          </div>
          <div>
            <div
              style={{
                fontSize: "14px",
                fontWeight: 700,
                color: STUDIO_COLORS.ink,
                marginBottom: "6px",
              }}
            >
              <bdi>{nameB}</bdi>
            </div>
            <MiniHeatmapPitch
              heatmap={playerB.heatmap}
              accentColor={STUDIO_COLORS.sand}
              naLabel={na}
            />
          </div>
        </div>
      </div>

      <CanvasFooter text={t.footer.line} fontSize={14} paddingTop={8} />
    </div>
  );
});
