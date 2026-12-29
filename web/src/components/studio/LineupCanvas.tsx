"use client";

import React, { forwardRef } from "react";
import { ClubCrest } from "@/components/ClubCrest";
import { TacticalPitch } from "@/components/TacticalPitch";
import {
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
  getAdaptiveFontSize,
} from "@/lib/auto-insight";
import { getDirection, getLocalizedText } from "@/lib/format";
import { DICTIONARIES } from "@/lib/i18n";
import type { Locale, MatchCard } from "@/lib/types";

export interface LineupCanvasProps {
  match: MatchCard | null;
  locale: Locale;
  backgroundMode?: ExportBackgroundMode;
}

export const LineupCanvas = forwardRef<HTMLDivElement, LineupCanvasProps>(
  function LineupCanvas({ match, locale, backgroundMode = "paper" }, ref) {
    const dims = EXPORT_PRESETS.lineup;
    const dir = getDirection(locale);
    const isArabic = locale === "ar";
    const t = DICTIONARIES[locale];
    const c = t.matchStudio.card;
    const theme = getStudioSurfaceTheme(backgroundMode);
    const bodyFont = isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.latin;
    const displayFont = isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.serif;

    const rootStyle: React.CSSProperties = {
      width: `${dims.width}px`,
      height: `${dims.height}px`,
      position: "relative",
      overflow: "hidden",
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      padding: "36px 56px",
      gap: "14px",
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
    };

    if (!match) {
      return (
        <div ref={ref} dir={dir} lang={locale} style={rootStyle}>
          <CanvasHeader
            eyebrow={c.eyebrow}
            endLabel={t.matchStudio.formatLineup}
            isArabic={isArabic}
            fontSize={19}
            paddingBottom={10}
            transparent={theme.isTransparent}
          />
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "14px",
              border: theme.panelBorder,
              backgroundColor: theme.panelBg,
              borderRadius: "2px",
            }}
          >
            <span
              style={{
                fontFamily: isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.mono,
                fontSize: "48px",
                fontWeight: 700,
                color: STUDIO_COLORS.muted,
              }}
            >
              {t.common.na}
            </span>
            <span
              style={{
                fontFamily: displayFont,
                fontSize: "28px",
                fontWeight: 600,
                color: STUDIO_COLORS.ink,
              }}
            >
              {t.matchStudio.lineups.unavailable}
            </span>
          </div>
          <CanvasFooter
            text={formatSeasonRoundFooter(locale)}
            fontSize={15}
            paddingTop={10}
            transparent={theme.isTransparent}
          />
        </div>
      );
    }

    const homeName = getLocalizedText(match.home_team.name, locale);
    const awayName = getLocalizedText(match.away_team.name, locale);
    const naLabel = t.common.na;
    const scoreHome = match.score.home !== null ? String(match.score.home) : naLabel;
    const scoreAway = match.score.away !== null ? String(match.score.away) : naLabel;

    const roundEyebrow = (
      <>
        {t.common.round}{" "}
        <IsoNum style={{ color: STUDIO_COLORS.maroon }}>
          {match.round_number}
        </IsoNum>
        {" · "}
        <IsoNum style={{ color: STUDIO_COLORS.maroon }}>
          {t.brand.seasonBadge}
        </IsoNum>
      </>
    );

    return (
      <div ref={ref} dir={dir} lang={locale} style={rootStyle}>
        <CanvasHeader
          eyebrow={roundEyebrow}
          endLabel={t.matchStudio.lineups.heading}
          isArabic={isArabic}
          fontSize={19}
          paddingBottom={10}
          transparent={theme.isTransparent}
        />

        {/* Compact Scoreboard Header */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1fr) auto minmax(0, 1fr)",
            alignItems: "center",
            gap: "18px",
            padding: "10px 14px",
            borderRadius: "2px",
            backgroundColor: theme.panelBg,
            border: theme.panelBorder,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-start",
              gap: "12px",
              minWidth: 0,
            }}
          >
            <ClubCrest
              club={match.home_team}
              locale={locale}
              size={52}
              fallbackSide="home"
            />
            <span
              style={{
                fontFamily: displayFont,
                fontSize: `${getAdaptiveFontSize(homeName, 26, 17, 11)}px`,
                fontWeight: isArabic ? 700 : 600,
                color: STUDIO_COLORS.ink,
                whiteSpace: "nowrap",
              }}
            >
              {homeName}
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "4px 16px",
              borderRadius: "2px",
              border: `1px solid ${STUDIO_COLORS.border}`,
              backgroundColor: STUDIO_COLORS.surface,
              flexShrink: 0,
            }}
          >
            <IsoNum
              style={{
                fontSize: match.score.home !== null ? "40px" : "22px",
                fontWeight: 700,
                color: STUDIO_COLORS.ink,
                lineHeight: 1,
              }}
            >
              {scoreHome}
            </IsoNum>
            <IsoNum
              style={{
                fontSize: "26px",
                color: STUDIO_COLORS.muted,
                lineHeight: 1,
              }}
            >
              –
            </IsoNum>
            <IsoNum
              style={{
                fontSize: match.score.away !== null ? "40px" : "22px",
                fontWeight: 700,
                color: STUDIO_COLORS.ink,
                lineHeight: 1,
              }}
            >
              {scoreAway}
            </IsoNum>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              gap: "12px",
              minWidth: 0,
            }}
          >
            <span
              style={{
                fontFamily: displayFont,
                fontSize: `${getAdaptiveFontSize(awayName, 26, 17, 11)}px`,
                fontWeight: isArabic ? 700 : 600,
                color: STUDIO_COLORS.ink,
                whiteSpace: "nowrap",
              }}
            >
              {awayName}
            </span>
            <ClubCrest
              club={match.away_team}
              locale={locale}
              size={52}
              fallbackSide="away"
            />
          </div>
        </div>

        {/* Centered Tactical Pitch */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            minHeight: 0,
          }}
        >
          <div
            style={{
              width: "600px",
              maxWidth: "100%",
              padding: theme.isTransparent ? "6px" : "0",
              borderRadius: theme.isTransparent ? "2px" : undefined,
              backgroundColor: theme.isTransparent ? theme.panelBg : "transparent",
              border: theme.isTransparent ? theme.panelBorder : "none",
            }}
          >
            <TacticalPitch
              homeTeam={match.home_team}
              awayTeam={match.away_team}
              lineups={match.lineups}
              locale={locale}
              exportMode
              svgWidth={598}
              svgHeight={940}
            />
          </div>
        </div>

        <CanvasFooter
          text={formatSeasonRoundFooter(locale, match.round_number)}
          fontSize={15}
          paddingTop={10}
          transparent={theme.isTransparent}
        />
      </div>
    );
  },
);
