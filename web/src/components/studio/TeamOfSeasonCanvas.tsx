"use client";

import React, { forwardRef } from "react";
import { ClubCrest } from "@/components/ClubCrest";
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
  type ExportPresetId,
} from "@/components/studio/tokens";
import {
  formatSeasonRoundFooter,
  generateTeamOfSeasonInsight,
  getAdaptiveFontSize,
  type TeamOfSeasonPlayer,
  type TeamOfSeasonResult,
} from "@/lib/auto-insight";
import {
  formatDecimal,
  getDirection,
  getLocalizedText,
  getPlayerDisplayName,
} from "@/lib/format";
import { DICTIONARIES } from "@/lib/i18n";
import { shortName } from "@/lib/pitch";
import type { Locale, PositionGroup } from "@/lib/types";

export interface TeamOfSeasonCanvasProps {
  xi: TeamOfSeasonResult;
  locale: Locale;
  preset?: ExportPresetId;
  roundsCompleted?: number | null;
  backgroundMode?: ExportBackgroundMode;
}

const PORTRAIT_ROW_Y: Record<PositionGroup, number> = {
  FWD: 15,
  MID: 40,
  DEF: 66,
  GK: 88,
};

const LANDSCAPE_ROW_X: Record<PositionGroup, number> = {
  GK: 11,
  DEF: 34,
  MID: 62,
  FWD: 86,
};

function slotSpreadPct(index: number, count: number): number {
  if (count <= 1) return 50;
  if (count === 3) return [20, 50, 80][index] ?? 50;
  if (count === 4) return [14, 38, 62, 86][index] ?? 50;
  return 15 + (index / (count - 1)) * 70;
}

function PitchNodeCard({
  item,
  locale,
  compact,
  topPct,
  leftPct,
}: {
  item: TeamOfSeasonPlayer;
  locale: Locale;
  compact: boolean;
  topPct: number;
  leftPct: number;
}) {
  const t = DICTIONARIES[locale];
  const isArabic = locale === "ar";
  const na = t.common.na;
  const fullName = getPlayerDisplayName(
    item.player.name,
    item.player.name_ar,
    locale,
    na,
  );
  const label = isArabic ? fullName : shortName(fullName);
  const ratingStr =
    item.player.avg_rating !== null && item.player.avg_rating !== undefined
      ? formatDecimal(item.player.avg_rating, 2)
      : na;
  const isElite = (item.player.avg_rating ?? 0) >= 7.5;
  const cardWidth = compact ? 174 : 210;

  return (
    <div
      style={{
        position: "absolute",
        top: `${topPct}%`,
        left: `${leftPct}%`,
        transform: "translate(-50%, -50%)",
        width: `${cardWidth}px`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "5px",
        zIndex: 2,
      }}
    >
      {/* Portrait + Club Crest + Rating Badge */}
      <div style={{ position: "relative", display: "inline-flex" }}>
        <PlayerAvatar
          name={item.player.name}
          nameAr={item.player.name_ar}
          photoUrl={item.player.photo_url}
          locale={locale}
          size={compact ? 64 : 74}
          category={item.player.category}
          decorative
        />
        <div
          style={{
            position: "absolute",
            bottom: "-4px",
            left: "-6px",
            backgroundColor: "#FFFFFF",
            borderRadius: "2px",
            padding: "2px",
            border: `1px solid ${STUDIO_COLORS.borderStrong}`,
          }}
        >
          <ClubCrest
            club={item.club}
            locale={locale}
            size={compact ? 20 : 22}
            framed={false}
            decorative
          />
        </div>
        <div
          style={{
            position: "absolute",
            top: "-6px",
            right: "-10px",
            backgroundColor: isElite ? STUDIO_COLORS.maroon : STUDIO_COLORS.ink,
            color: "#FFFFFF",
            borderRadius: "2px",
            padding: "2px 6px",
            fontSize: compact ? "13px" : "14px",
            fontWeight: 700,
            fontFamily: STUDIO_FONTS.mono,
            fontVariantNumeric: "tabular-nums",
            border: "1.5px solid #FFFFFF",
          }}
        >
          {ratingStr}
        </div>
      </div>

      {/* Crisp Name Plate */}
      <div
        dir={isArabic ? "rtl" : "ltr"}
        style={{
          width: "100%",
          padding: compact ? "4px 7px" : "5px 9px",
          borderRadius: "2px",
          backgroundColor: "rgba(255, 255, 255, 0.96)",
          border: `1px solid ${STUDIO_COLORS.borderStrong}`,
          borderBottom: `2.5px solid ${
            item.player.category === "local"
              ? STUDIO_COLORS.maroon
              : item.player.category === "talented"
                ? STUDIO_COLORS.sand
                : STUDIO_COLORS.ink
          }`,
          textAlign: "center",
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            fontFamily: isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.latin,
            fontSize: `${getAdaptiveFontSize(label, compact ? 14.5 : 16, 12, 13)}px`,
            fontWeight: 700,
            color: STUDIO_COLORS.ink,
            whiteSpace: "nowrap",
            lineHeight: 1.2,
          }}
        >
          <bdi>{label}</bdi>
        </div>
        <div
          style={{
            marginTop: "2px",
            fontSize: compact ? "11px" : "12px",
            color: STUDIO_COLORS.muted,
            fontWeight: 600,
            whiteSpace: "nowrap",
          }}
        >
          {getLocalizedText(item.club.short_name ?? item.club.name, locale)}
          {item.slotGroup !== "GK" &&
          (item.player.goals > 0 || item.player.assists > 0) ? (
            <>
              {" · "}
              <IsoNum style={{ color: STUDIO_COLORS.maroon, fontWeight: 700 }}>
                {`${item.player.goals}${t.compare.rows.goalsShort} ${item.player.assists}${t.compare.rows.assistsShort}`}
              </IsoNum>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export const TeamOfSeasonCanvas = forwardRef<
  HTMLDivElement,
  TeamOfSeasonCanvasProps
>(function TeamOfSeasonCanvas(
  {
    xi,
    locale,
    preset = "social",
    roundsCompleted,
    backgroundMode = "paper",
  },
  ref,
) {
  const dims = EXPORT_PRESETS[preset];
  const isBroadcast = preset === "broadcast";
  const dir = getDirection(locale);
  const isArabic = locale === "ar";
  const t = DICTIONARIES[locale];
  const ts = t.studio.teamOfSeason;
  const theme = getStudioSurfaceTheme(backgroundMode);
  const bodyFont = isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.latin;
  const displayFont = isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.serif;
  const na = t.common.na;

  const autoInsight = generateTeamOfSeasonInsight(xi, locale);
  const footerLeft = formatSeasonRoundFooter(locale, roundsCompleted);

  const groupCounts: Record<PositionGroup, number> = {
    GK: xi.starters.filter((s) => s.slotGroup === "GK").length,
    DEF: xi.starters.filter((s) => s.slotGroup === "DEF").length,
    MID: xi.starters.filter((s) => s.slotGroup === "MID").length,
    FWD: xi.starters.filter((s) => s.slotGroup === "FWD").length,
  };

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
        padding: isBroadcast ? "32px 54px" : "28px 46px",
        gap: isBroadcast ? "14px" : "12px",
        fontFamily: bodyFont,
        backgroundColor: theme.rootBg,
        color: STUDIO_COLORS.ink,
        boxSizing: "border-box",
        borderTop: `6px solid ${STUDIO_COLORS.maroon}`,
        borderLeft: theme.isTransparent ? theme.rootBorder : undefined,
        borderRight: theme.isTransparent ? theme.rootBorder : undefined,
        borderBottom: theme.isTransparent ? theme.rootBorder : undefined,
        letterSpacing: isArabic ? "0px" : undefined,
        lineHeight: isArabic ? 1.35 : 1.25,
      }}
    >
      {/* Header + Title + Auto-Insight */}
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        <CanvasHeader
          eyebrow={ts.cardEyebrow}
          endLabel={
            <IsoNum style={{ color: STUDIO_COLORS.muted }}>
              {t.brand.seasonBadge}
            </IsoNum>
          }
          isArabic={isArabic}
          fontSize={isBroadcast ? 19 : 17}
          paddingBottom={8}
          transparent={theme.isTransparent}
        />

        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            gap: "16px",
            padding: theme.isTransparent ? "8px 14px" : "0",
            borderRadius: theme.isTransparent ? "2px" : undefined,
            backgroundColor: theme.isTransparent ? theme.panelBg : "transparent",
            border: theme.isTransparent ? theme.panelBorder : "none",
          }}
        >
          <div
            style={{
              fontFamily: displayFont,
              fontSize: isBroadcast ? "36px" : "32px",
              fontWeight: isArabic ? 700 : 600,
              color: STUDIO_COLORS.ink,
              lineHeight: 1.1,
            }}
          >
            {ts.cardTitle}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "18px",
              fontSize: isBroadcast ? "15px" : "14px",
              color: STUDIO_COLORS.muted,
              fontWeight: 600,
              whiteSpace: "nowrap",
            }}
          >
            <span>
              {ts.formationLabel}:{" "}
              <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.maroon }}>
                {xi.formation}
              </IsoNum>
            </span>
            <span>
              {ts.avgRatingLabel}:{" "}
              <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.ink }}>
                {xi.avgRating !== null ? formatDecimal(xi.avgRating, 2) : na}
              </IsoNum>
            </span>
            <span>
              {ts.localQatLabel}:{" "}
              <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.maroon }}>
                {`${xi.localCount}/11`}
              </IsoNum>
            </span>
          </div>
        </div>

        <AutoInsightBanner
          text={autoInsight}
          isArabic={isArabic}
          fontSize={isBroadcast ? 19 : 16.5}
          compact={!isBroadcast}
          transparent={theme.isTransparent}
        />
      </div>

      {/* 11-Player Editorial Tactical Pitch */}
      <div
        dir="ltr"
        style={{
          position: "relative",
          flex: 1,
          minHeight: 0,
          borderRadius: "2px",
          border: theme.panelBorder,
          backgroundColor: theme.panelBg,
          overflow: "hidden",
        }}
      >
        {/* Crisp Vector Pitch Markings (Layer 1 — strictly below player cards) */}
        <svg
          viewBox={isBroadcast ? "0 0 1800 720" : "0 0 980 960"}
          preserveAspectRatio="none"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            display: "block",
            zIndex: 1,
          }}
        >
          {isBroadcast ? (
            <>
              <rect x={24} y={24} width={1752} height={672} fill="#FAF8F5" stroke="#D2C9BE" strokeWidth={2} />
              <line x1={900} y1={24} x2={900} y2={696} stroke="#E6E0D8" strokeWidth={2} />
              <circle cx={900} cy={360} r={86} fill="none" stroke="#E6E0D8" strokeWidth={2} />
              <circle cx={900} cy={360} r={4} fill="#D2C9BE" />
              <rect x={24} y={160} width={220} height={400} fill="none" stroke="#E6E0D8" strokeWidth={2} />
              <rect x={24} y={252} width={76} height={216} fill="none" stroke="#E6E0D8" strokeWidth={2} />
              <rect x={1556} y={160} width={220} height={400} fill="none" stroke="#E6E0D8" strokeWidth={2} />
              <rect x={1700} y={252} width={76} height={216} fill="none" stroke="#E6E0D8" strokeWidth={2} />
            </>
          ) : (
            <>
              <rect x={24} y={24} width={932} height={912} fill="#FAF8F5" stroke="#D2C9BE" strokeWidth={2} />
              <line x1={24} y1={480} x2={956} y2={480} stroke="#E6E0D8" strokeWidth={2} />
              <circle cx={490} cy={480} r={84} fill="none" stroke="#E6E0D8" strokeWidth={2} />
              <circle cx={490} cy={480} r={4} fill="#D2C9BE" />
              <rect x={230} y={24} width={520} height={154} fill="none" stroke="#E6E0D8" strokeWidth={2} />
              <rect x={355} y={24} width={270} height={60} fill="none" stroke="#E6E0D8" strokeWidth={2} />
              <rect x={230} y={782} width={520} height={154} fill="none" stroke="#E6E0D8" strokeWidth={2} />
              <rect x={355} y={876} width={270} height={60} fill="none" stroke="#E6E0D8" strokeWidth={2} />
            </>
          )}
        </svg>

        {/* Layer 2: 11 Player Cards positioned by 4-3-3 lines */}
        {xi.starters.map((item) => {
          const count = groupCounts[item.slotGroup];
          const spread = slotSpreadPct(item.slotIndex, count);
          const leftPct = isBroadcast ? LANDSCAPE_ROW_X[item.slotGroup] : spread;
          const topPct = isBroadcast ? spread : PORTRAIT_ROW_Y[item.slotGroup];
          return (
            <PitchNodeCard
              key={`toty-${item.player.player_id}`}
              item={item}
              locale={locale}
              compact={!isBroadcast}
              topPct={topPct}
              leftPct={leftPct}
            />
          );
        })}
      </div>

      {/* Legend + Footer */}
      <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "12.5px",
            color: STUDIO_COLORS.muted,
            fontWeight: 500,
          }}
        >
          <span>{ts.qualifiedNote}</span>
          <div style={{ display: "inline-flex", alignItems: "center", gap: "14px" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
              <span style={{ width: "9px", height: "9px", backgroundColor: STUDIO_COLORS.maroon }} />
              {t.player.categories.local}
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
              <span style={{ width: "9px", height: "9px", backgroundColor: STUDIO_COLORS.sand }} />
              {t.player.categories.talented}
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
              <span style={{ width: "9px", height: "9px", backgroundColor: STUDIO_COLORS.ink }} />
              {t.player.categories.foreign}
            </span>
          </div>
        </div>

        <CanvasFooter
          text={footerLeft}
          fontSize={isBroadcast ? 15 : 14}
          paddingTop={8}
          transparent={theme.isTransparent}
        />
      </div>
    </div>
  );
});
