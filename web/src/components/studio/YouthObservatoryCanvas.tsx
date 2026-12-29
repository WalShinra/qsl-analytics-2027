"use client";

import React, { forwardRef } from "react";
import { ClubCrest } from "@/components/ClubCrest";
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
  generateYouthObservatoryInsight,
  getAdaptiveFontSize,
} from "@/lib/auto-insight";
import {
  formatDecimal,
  formatPercent,
  getDirection,
  getLocalizedText,
} from "@/lib/format";
import { DICTIONARIES } from "@/lib/i18n";
import type {
  ClubProfile,
  LeagueYouthSummary,
  Locale,
} from "@/lib/types";

export interface YouthObservatoryCanvasProps {
  clubs: readonly ClubProfile[];
  summary: LeagueYouthSummary;
  locale: Locale;
  preset?: ExportPresetId;
  roundsCompleted?: number | null;
  backgroundMode?: ExportBackgroundMode;
}

export const YouthObservatoryCanvas = forwardRef<
  HTMLDivElement,
  YouthObservatoryCanvasProps
>(function YouthObservatoryCanvas(
  {
    clubs,
    summary,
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
  const y = t.dashboard.youthObservatory;
  const ye = t.studio.youthExport;
  const na = t.common.na;
  const theme = getStudioSurfaceTheme(backgroundMode);
  const bodyFont = isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.latin;
  const displayFont = isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.serif;

  const sortedClubs = [...clubs].sort((a, b) => {
    const aLoc = a.youth_development?.u23_local_minutes_share_pct ?? -1;
    const bLoc = b.youth_development?.u23_local_minutes_share_pct ?? -1;
    if (bLoc !== aLoc) return bLoc - aLoc;
    const aU23 = a.youth_development?.u23_minutes_share_pct ?? -1;
    const bU23 = b.youth_development?.u23_minutes_share_pct ?? -1;
    return bU23 - aU23;
  });

  const autoInsight = generateYouthObservatoryInsight(sortedClubs, summary, locale);
  const footerLeft = formatSeasonRoundFooter(locale, roundsCompleted);

  const kpiItems = [
    {
      label: y.u23LocalShareLabel,
      value:
        summary.u23_local_minutes_share_pct !== null
          ? formatPercent(summary.u23_local_minutes_share_pct, 1)
          : na,
      accent: true,
    },
    {
      label: y.u23ShareLabel,
      value:
        summary.u23_minutes_share_pct !== null
          ? formatPercent(summary.u23_minutes_share_pct, 1)
          : na,
      accent: false,
    },
    {
      label: y.u23PlayersLabel,
      value: `${summary.total_u23_players} (${summary.total_u23_local_players})`,
      accent: false,
    },
    {
      label: y.u23GiLabel,
      value: String(summary.u23_goal_involvements),
      accent: false,
    },
  ];

  const renderClubRow = (club: ClubProfile, idx: number, compact: boolean) => {
    const yd = club.youth_development;
    const locPct = yd?.u23_local_minutes_share_pct ?? null;
    const u23Pct = yd?.u23_minutes_share_pct ?? null;
    const clubName = getLocalizedText(club.name, locale);
    const nameSize = getAdaptiveFontSize(
      clubName,
      compact ? 17 : 18,
      compact ? 14 : 15,
      13,
    );

    return (
      <div
        key={`yo-row-${club.club_id}`}
        style={{
          display: "grid",
          gridTemplateColumns: compact
            ? "30px minmax(0, 1.55fr) 68px 82px 1.2fr 1.2fr 54px"
            : "36px minmax(0, 1.65fr) 82px 104px 1.25fr 1.25fr 68px",
          alignItems: "center",
          gap: compact ? "10px" : "14px",
          padding: compact ? "10px 14px" : "11px 18px",
          borderTop: idx === 0 ? "none" : `1px solid ${STUDIO_COLORS.border}`,
          backgroundColor:
            idx % 2 === 1 && !theme.isTransparent
              ? "rgba(250, 248, 245, 0.55)"
              : "transparent",
        }}
      >
        <IsoNum
          style={{
            fontSize: compact ? "14px" : "16px",
            fontWeight: 700,
            color: idx < 3 ? STUDIO_COLORS.maroon : STUDIO_COLORS.muted,
          }}
        >
          {idx + 1}
        </IsoNum>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            minWidth: 0,
          }}
        >
          <ClubCrest
            club={{
              id: club.club_id,
              name: club.name,
              short_name: club.short_name,
              logo_url: club.logo_url ?? `/logos/${club.club_id}.png`,
            }}
            locale={locale}
            size={compact ? 26 : 28}
            framed={false}
            decorative
          />
          <span
            style={{
              fontSize: `${nameSize}px`,
              fontWeight: 700,
              color: STUDIO_COLORS.ink,
              whiteSpace: "nowrap",
            }}
          >
            {clubName}
          </span>
        </div>

        <IsoNum
          style={{
            fontSize: compact ? "14px" : "16px",
            color: STUDIO_COLORS.muted,
            textAlign: "end",
          }}
        >
          {yd?.avg_squad_age !== null && yd?.avg_squad_age !== undefined
            ? formatDecimal(yd.avg_squad_age, 1)
            : na}
        </IsoNum>

        <div style={{ textAlign: "end", fontSize: compact ? "14px" : "16px" }}>
          <IsoNum style={{ fontWeight: 700, color: STUDIO_COLORS.maroon }}>
            {yd?.u23_local_players ?? 0}
          </IsoNum>
          <span style={{ color: STUDIO_COLORS.muted }}> / </span>
          <IsoNum style={{ fontWeight: 600, color: STUDIO_COLORS.ink }}>
            {yd?.u23_unique_players ?? 0}
          </IsoNum>
        </div>

        {/* Local QAT U23 min % with maroon bar */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            gap: "4px",
          }}
        >
          <IsoNum
            style={{
              fontSize: compact ? "15px" : "17px",
              fontWeight: 700,
              color: locPct !== null ? STUDIO_COLORS.maroon : STUDIO_COLORS.muted,
            }}
          >
            {locPct !== null ? formatPercent(locPct, 1) : na}
          </IsoNum>
          <div
            dir="ltr"
            style={{
              width: "100%",
              height: "5px",
              backgroundColor: STUDIO_COLORS.border,
            }}
          >
            {locPct !== null && locPct > 0 ? (
              <div
                style={{
                  width: `${Math.min(100, (locPct / 40) * 100)}%`,
                  height: "100%",
                  backgroundColor: STUDIO_COLORS.maroon,
                }}
              />
            ) : null}
          </div>
        </div>

        {/* All U23 min % with sand bar */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            gap: "4px",
          }}
        >
          <IsoNum
            style={{
              fontSize: compact ? "15px" : "17px",
              fontWeight: 700,
              color: u23Pct !== null ? STUDIO_COLORS.ink : STUDIO_COLORS.muted,
            }}
          >
            {u23Pct !== null ? formatPercent(u23Pct, 1) : na}
          </IsoNum>
          <div
            dir="ltr"
            style={{
              width: "100%",
              height: "5px",
              backgroundColor: STUDIO_COLORS.border,
            }}
          >
            {u23Pct !== null && u23Pct > 0 ? (
              <div
                style={{
                  width: `${Math.min(100, (u23Pct / 50) * 100)}%`,
                  height: "100%",
                  backgroundColor: STUDIO_COLORS.sand,
                }}
              />
            ) : null}
          </div>
        </div>

        <IsoNum
          style={{
            fontSize: compact ? "15px" : "17px",
            fontWeight: 700,
            color: STUDIO_COLORS.ink,
            textAlign: "end",
          }}
        >
          {yd?.u23_goal_involvements ?? 0}
        </IsoNum>
      </div>
    );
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
        padding: isBroadcast ? "34px 56px" : "30px 46px",
        gap: isBroadcast ? "16px" : "14px",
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
      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        <CanvasHeader
          eyebrow={ye.eyebrow}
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
            fontFamily: displayFont,
            fontSize: isBroadcast ? "36px" : "32px",
            fontWeight: isArabic ? 700 : 600,
            color: STUDIO_COLORS.ink,
            lineHeight: 1.12,
          }}
        >
          {ye.title}
        </div>

        <AutoInsightBanner
          text={autoInsight}
          isArabic={isArabic}
          fontSize={isBroadcast ? 20 : 17}
          compact={!isBroadcast}
          transparent={theme.isTransparent}
        />
      </div>

      {/* Global U23 KPI Strip */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          border: theme.panelBorder,
          borderRadius: "2px",
          backgroundColor: theme.panelBg,
        }}
      >
        {kpiItems.map((item, idx) => (
          <div
            key={item.label}
            style={{
              padding: isBroadcast ? "14px 20px" : "12px 14px",
              borderInlineStart:
                idx === 0 ? "none" : `1px solid ${STUDIO_COLORS.border}`,
            }}
          >
            <div
              style={{
                fontSize: isBroadcast ? "13px" : "12px",
                fontWeight: 600,
                color: STUDIO_COLORS.muted,
                textTransform: isArabic ? "none" : "uppercase",
                letterSpacing: isArabic ? "0px" : "0.04em",
              }}
            >
              {item.label}
            </div>
            <IsoNum
              style={{
                fontSize: isBroadcast ? "34px" : "28px",
                fontWeight: 700,
                color: item.accent ? STUDIO_COLORS.maroon : STUDIO_COLORS.ink,
                marginTop: "4px",
              }}
            >
              {item.value}
            </IsoNum>
          </div>
        ))}
      </div>

      {/* 12-Club Table */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          border: theme.panelBorder,
          borderTop: `2px solid ${STUDIO_COLORS.ink}`,
          borderRadius: "2px",
          backgroundColor: theme.panelBg,
          overflow: "hidden",
        }}
      >
        {/* Table Header */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: isBroadcast
              ? "36px minmax(0, 1.65fr) 82px 104px 1.25fr 1.25fr 68px"
              : "30px minmax(0, 1.55fr) 68px 82px 1.2fr 1.2fr 54px",
            alignItems: "center",
            gap: isBroadcast ? "14px" : "10px",
            padding: isBroadcast ? "11px 18px" : "10px 14px",
            borderBottom: `1.5px solid ${STUDIO_COLORS.ink}`,
            backgroundColor: theme.isTransparent
              ? "rgba(250, 248, 245, 0.96)"
              : STUDIO_COLORS.paper,
            fontSize: isBroadcast ? "13px" : "11.5px",
            fontWeight: 700,
            color: STUDIO_COLORS.muted,
            textTransform: isArabic ? "none" : "uppercase",
            letterSpacing: isArabic ? "0px" : "0.04em",
          }}
        >
          <span>#</span>
          <span>{y.colClub}</span>
          <span style={{ textAlign: "end" }}>{y.colAvgAge}</span>
          <span style={{ textAlign: "end" }}>
            {`${y.colU23LocalPlayers} / ${y.colU23Players}`}
          </span>
          <span style={{ textAlign: "end", color: STUDIO_COLORS.maroon }}>
            {y.colLocalU23MinutesPct}
          </span>
          <span style={{ textAlign: "end" }}>{y.colU23MinutesPct}</span>
          <span style={{ textAlign: "end" }}>{y.colU23Gi}</span>
        </div>

        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          {sortedClubs
            .slice(0, 12)
            .map((club, idx) => renderClubRow(club, idx, !isBroadcast))}
        </div>
      </div>

      <CanvasFooter
        text={footerLeft}
        fontSize={isBroadcast ? 15 : 14}
        paddingTop={8}
        transparent={theme.isTransparent}
      />
    </div>
  );
});
