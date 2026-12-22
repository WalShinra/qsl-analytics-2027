"use client";

import React from "react";
import { STUDIO_COLORS, STUDIO_FONTS } from "@/components/studio/tokens";
import { formatDecimal, getLocalizedText } from "@/lib/format";
import { DICTIONARIES } from "@/lib/i18n";
import {
  layoutTeam,
  PITCH_HEIGHT,
  PITCH_WIDTH,
  type PositionedPlayer,
} from "@/lib/pitch";
import type { ClubRef, Locale, MatchLineups, PlayerCategory } from "@/lib/types";

function interpolate(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    String(values[key] ?? ""),
  );
}

function QfaMarkerSvg({
  category,
  cx,
  cy,
}: {
  category: PlayerCategory;
  cx: number;
  cy: number;
}) {
  if (category === "local") {
    return (
      <circle
        cx={cx}
        cy={cy}
        r={5.5}
        fill={STUDIO_COLORS.maroon}
        stroke="#FFFFFF"
        strokeWidth={1.6}
      />
    );
  }
  if (category === "talented") {
    // Rotated square (diamond) for non-color distinction vs solid QAT dot.
    return (
      <polygon
        points={`${cx},${cy - 6} ${cx + 6},${cy} ${cx},${cy + 6} ${cx - 6},${cy}`}
        fill={STUDIO_COLORS.sand}
        stroke="#FFFFFF"
        strokeWidth={1.4}
      />
    );
  }
  return (
    <circle
      cx={cx}
      cy={cy}
      r={4.8}
      fill="#FFFFFF"
      stroke={STUDIO_COLORS.muted}
      strokeWidth={2}
    />
  );
}

function PlayerToken({
  item,
  team,
  naLabel,
  monoFont,
  labelFont,
}: {
  item: PositionedPlayer;
  team: "home" | "away";
  naLabel: string;
  monoFont: string;
  labelFont: string;
}) {
  const { player, x, y, shortLabel, isBestRating } = item;
  const hasJersey =
    player.jersey_number !== null &&
    player.jersey_number !== undefined &&
    player.jersey_number > 0;
  const jerseyDisplay = hasJersey ? String(player.jersey_number) : "–";
  const hasRating = player.rating !== null && player.rating !== undefined;
  const ratingDisplay = hasRating
    ? formatDecimal(player.rating, 1, naLabel)
    : naLabel;
  const pillWidth = hasRating ? 34 : Math.max(34, naLabel.length * 6.5 + 8);
  const pillX = 11;
  const pillY = 6;

  const isHome = team === "home";
  const circleFill = isHome ? STUDIO_COLORS.surface : STUDIO_COLORS.paper;
  const circleStroke = isHome ? STUDIO_COLORS.maroon : STUDIO_COLORS.ink;

  const pillFill = isBestRating ? STUDIO_COLORS.maroon : STUDIO_COLORS.surface;
  const pillStroke = isBestRating
    ? STUDIO_COLORS.maroon
    : STUDIO_COLORS.borderStrong;
  const pillText = isBestRating ? "#FFFFFF" : STUDIO_COLORS.ink;

  return (
    <g transform={`translate(${x}, ${y})`} data-testid={`pitch-player-${player.player_id}`}>
      {/* Jersey circle */}
      <circle
        cx={0}
        cy={0}
        r={20}
        fill={circleFill}
        stroke={circleStroke}
        strokeWidth={isBestRating ? 2.6 : 2}
      />
      <text
        x={0}
        y={5.5}
        textAnchor="middle"
        fontFamily={monoFont}
        fontSize={14}
        fontWeight={700}
        fill={STUDIO_COLORS.ink}
      >
        {hasJersey ? jerseyDisplay : jerseyDisplay}
        {!hasJersey ? <title>{naLabel}</title> : null}
      </text>

      {/* QFA 5+2 category indicator dot (top-left) */}
      <QfaMarkerSvg category={player.category} cx={-16} cy={-16} />

      {/* Rating pill (bottom-right) */}
      <g>
        <rect
          x={pillX}
          y={pillY}
          width={pillWidth}
          height={18}
          rx={2}
          ry={2}
          fill={pillFill}
          stroke={pillStroke}
          strokeWidth={1}
        />
        <text
          x={pillX + pillWidth / 2}
          y={pillY + 12.8}
          textAnchor="middle"
          fontFamily={monoFont}
          fontSize={11}
          fontWeight={700}
          fill={pillText}
        >
          {ratingDisplay}
        </text>
      </g>

      {/* Short player name */}
      <text
        x={0}
        y={38}
        textAnchor="middle"
        direction="ltr"
        fontFamily={labelFont}
        fontSize={13.5}
        fontWeight={600}
        fill={STUDIO_COLORS.ink}
        stroke="#FFFFFF"
        strokeWidth={3.5}
        strokeLinejoin="round"
        paintOrder="stroke"
      >
        {shortLabel}
      </text>
    </g>
  );
}

export function TacticalPitch({
  homeTeam,
  awayTeam,
  lineups,
  locale,
  exportMode = false,
  svgWidth,
  svgHeight,
}: {
  homeTeam: ClubRef;
  awayTeam: ClubRef;
  lineups: MatchLineups | null | undefined;
  locale: Locale;
  exportMode?: boolean;
  svgWidth?: number;
  svgHeight?: number;
}) {
  const t = DICTIONARIES[locale];
  const l = t.matchStudio.lineups;
  const naLabel = t.common.na;
  const isArabic = locale === "ar";
  const displayFont = isArabic
    ? exportMode
      ? STUDIO_FONTS.arabic
      : "var(--font-arabic)"
    : exportMode
      ? STUDIO_FONTS.serif
      : "var(--font-serif)";
  const labelFont = exportMode
    ? STUDIO_FONTS.latin
    : "var(--font-sans)";
  const bodyFont = isArabic
    ? exportMode
      ? STUDIO_FONTS.arabic
      : "var(--font-arabic)"
    : exportMode
      ? STUDIO_FONTS.latin
      : "var(--font-sans)";
  const monoFont = exportMode ? STUDIO_FONTS.mono : "var(--font-mono)";

  if (!lineups || !lineups.available) {
    return (
      <div
        className="rounded-[2px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-10 text-center"
        style={
          exportMode
            ? {
                border: `1px dashed ${STUDIO_COLORS.borderStrong}`,
                backgroundColor: STUDIO_COLORS.surface,
                borderRadius: "2px",
                padding: "48px 24px",
                textAlign: "center",
              }
            : undefined
        }
      >
        <p
          style={{
            fontFamily: monoFont,
            fontSize: exportMode ? "28px" : "18px",
            fontWeight: 700,
            color: STUDIO_COLORS.muted,
          }}
        >
          {naLabel}
        </p>
        <p
          style={{
            fontFamily: bodyFont,
            fontSize: exportMode ? "20px" : "13px",
            color: STUDIO_COLORS.muted,
            marginTop: "6px",
          }}
        >
          {l.unavailable}
        </p>
      </div>
    );
  }

  const homeName = getLocalizedText(homeTeam.name, locale);
  const awayName = getLocalizedText(awayTeam.name, locale);
  const homeStarters = lineups.home?.starters ?? [];
  const awayStarters = lineups.away?.starters ?? [];
  const homeFormation = lineups.home?.formation ?? null;
  const awayFormation = lineups.away?.formation ?? null;
  const bestIds = lineups.best_rating_player_ids ?? [];

  const homePositioned = layoutTeam(homeStarters, "home", homeFormation, bestIds);
  const awayPositioned = layoutTeam(awayStarters, "away", awayFormation, bestIds);

  const partialNotes: string[] = [];
  if (homeStarters.length > 0 && homeStarters.length < 11) {
    partialNotes.push(
      interpolate(l.startersCountNote, {
        count: homeStarters.length,
        team: homeName,
      }),
    );
  }
  if (awayStarters.length > 0 && awayStarters.length < 11) {
    partialNotes.push(
      interpolate(l.startersCountNote, {
        count: awayStarters.length,
        team: awayName,
      }),
    );
  }

  const pitchAriaLabel = interpolate(l.pitchAria, {
    home: homeName,
    away: awayName,
  });

  const pad = 20;
  const innerW = PITCH_WIDTH - pad * 2;
  const innerH = PITCH_HEIGHT - pad * 2;
  const stripeCount = 10;
  const stripeH = innerH / stripeCount;
  const midY = PITCH_HEIGHT / 2;
  const midX = PITCH_WIDTH / 2;

  const boxW = 403;
  const boxH = 165;
  const sixW = 183;
  const sixH = 55;
  const penSpotDist = 110;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: exportMode ? "10px" : "8px",
        width: "100%",
      }}
    >
      {/* Top team header: Away */}
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: "12px",
          paddingBottom: exportMode ? "4px" : "2px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            minWidth: 0,
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: "10px",
              height: "10px",
              borderRadius: "9999px",
              backgroundColor: STUDIO_COLORS.paper,
              border: `2px solid ${STUDIO_COLORS.ink}`,
              flexShrink: 0,
            }}
          />
          <span
            style={{
              fontFamily: displayFont,
              fontSize: exportMode ? "24px" : "15px",
              fontWeight: 600,
              color: STUDIO_COLORS.ink,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {awayName}
          </span>
        </div>
        <span
          dir="ltr"
          style={{
            fontFamily: monoFont,
            fontSize: exportMode ? "20px" : "12px",
            fontWeight: 600,
            color: STUDIO_COLORS.muted,
            fontVariantNumeric: "tabular-nums",
            flexShrink: 0,
          }}
        >
          {awayFormation || naLabel}
        </span>
      </div>

      {/* Editorial SVG Pitch (LTR geometry preserved in RTL) */}
      <div
        dir="ltr"
        style={{
          border: `1px solid ${STUDIO_COLORS.border}`,
          borderRadius: "2px",
          backgroundColor: STUDIO_COLORS.surface,
          overflow: "hidden",
          display: "flex",
          justifyContent: "center",
        }}
      >
        <svg
          role="img"
          aria-label={pitchAriaLabel}
          viewBox={`0 0 ${PITCH_WIDTH} ${PITCH_HEIGHT}`}
          width={svgWidth}
          height={svgHeight}
          style={{
            display: "block",
            width: svgWidth ? `${svgWidth}px` : "100%",
            height: svgHeight ? `${svgHeight}px` : "auto",
            maxWidth: "100%",
          }}
        >
          {/* Base white turf */}
          <rect
            x={0}
            y={0}
            width={PITCH_WIDTH}
            height={PITCH_HEIGHT}
            fill={STUDIO_COLORS.surface}
          />

          {/* Subtle alternating mow stripes (#FAF8F5 on #FFFFFF) */}
          {Array.from({ length: stripeCount }).map((_, i) =>
            i % 2 === 1 ? (
              <rect
                key={i}
                x={pad}
                y={pad + i * stripeH}
                width={innerW}
                height={stripeH}
                fill={STUDIO_COLORS.paper}
              />
            ) : null,
          )}

          {/* Pitch markings (#E6E0D8) */}
          <g fill="none" stroke={STUDIO_COLORS.border} strokeWidth={2.2}>
            {/* Outer boundary */}
            <rect x={pad} y={pad} width={innerW} height={innerH} />
            {/* Halfway line */}
            <line x1={pad} y1={midY} x2={pad + innerW} y2={midY} />
            {/* Center circle */}
            <circle cx={midX} cy={midY} r={91.5} />

            {/* Top penalty area (Away goal) */}
            <rect x={midX - boxW / 2} y={pad} width={boxW} height={boxH} />
            <rect x={midX - sixW / 2} y={pad} width={sixW} height={sixH} />
            {/* Top penalty arc */}
            <path d={`M ${midX - 73} ${pad + boxH} A 91.5 91.5 0 0 0 ${midX + 73} ${pad + boxH}`} />

            {/* Bottom penalty area (Home goal) */}
            <rect
              x={midX - boxW / 2}
              y={pad + innerH - boxH}
              width={boxW}
              height={boxH}
            />
            <rect
              x={midX - sixW / 2}
              y={pad + innerH - sixH}
              width={sixW}
              height={sixH}
            />
            {/* Bottom penalty arc */}
            <path
              d={`M ${midX - 73} ${pad + innerH - boxH} A 91.5 91.5 0 0 1 ${midX + 73} ${pad + innerH - boxH}`}
            />
          </g>

          {/* Center & penalty spots */}
          <circle cx={midX} cy={midY} r={3.5} fill={STUDIO_COLORS.border} />
          <circle
            cx={midX}
            cy={pad + penSpotDist}
            r={3.2}
            fill={STUDIO_COLORS.border}
          />
          <circle
            cx={midX}
            cy={pad + innerH - penSpotDist}
            r={3.2}
            fill={STUDIO_COLORS.border}
          />

          {/* Away starters (top half) */}
          {awayPositioned.map((item) => (
            <PlayerToken
              key={`away-${item.player.player_id}`}
              item={item}
              team="away"
              naLabel={naLabel}
              monoFont={monoFont}
              labelFont={labelFont}
            />
          ))}

          {/* Home starters (bottom half) */}
          {homePositioned.map((item) => (
            <PlayerToken
              key={`home-${item.player.player_id}`}
              item={item}
              team="home"
              naLabel={naLabel}
              monoFont={monoFont}
              labelFont={labelFont}
            />
          ))}
        </svg>
      </div>

      {/* Bottom team header: Home */}
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: "12px",
          paddingTop: exportMode ? "4px" : "2px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            minWidth: 0,
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: "10px",
              height: "10px",
              borderRadius: "9999px",
              backgroundColor: STUDIO_COLORS.surface,
              border: `2px solid ${STUDIO_COLORS.maroon}`,
              flexShrink: 0,
            }}
          />
          <span
            style={{
              fontFamily: displayFont,
              fontSize: exportMode ? "24px" : "15px",
              fontWeight: 600,
              color: STUDIO_COLORS.ink,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {homeName}
          </span>
        </div>
        <span
          dir="ltr"
          style={{
            fontFamily: monoFont,
            fontSize: exportMode ? "20px" : "12px",
            fontWeight: 600,
            color: STUDIO_COLORS.maroon,
            fontVariantNumeric: "tabular-nums",
            flexShrink: 0,
          }}
        >
          {homeFormation || naLabel}
        </span>
      </div>

      {/* Partial lineup factual note (e.g., 10 starters listed) */}
      {partialNotes.length > 0 ? (
        <div
          style={{
            borderTop: `1px solid ${STUDIO_COLORS.border}`,
            paddingTop: "6px",
            fontSize: exportMode ? "16px" : "12px",
            color: STUDIO_COLORS.muted,
            fontFamily: bodyFont,
          }}
        >
          {partialNotes.join(" · ")}
        </div>
      ) : null}

      {/* Legend bar */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: exportMode ? "10px 24px" : "6px 18px",
          borderTop: `1px solid ${STUDIO_COLORS.border}`,
          paddingTop: exportMode ? "10px" : "8px",
          fontSize: exportMode ? "16px" : "12px",
          color: STUDIO_COLORS.muted,
          fontFamily: bodyFont,
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <circle cx="6" cy="6" r="4.5" fill={STUDIO_COLORS.maroon} />
          </svg>
          <span>{l.legendLocal}</span>
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <polygon points="6,1 11,6 6,11 1,6" fill={STUDIO_COLORS.sand} />
          </svg>
          <span>{l.legendTalented}</span>
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <circle
              cx="6"
              cy="6"
              r="4"
              fill={STUDIO_COLORS.surface}
              stroke={STUDIO_COLORS.muted}
              strokeWidth="1.8"
            />
          </svg>
          <span>{l.legendForeign}</span>
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <span
            aria-hidden="true"
            style={{
              display: "inline-block",
              width: "16px",
              height: "10px",
              borderRadius: "2px",
              backgroundColor: STUDIO_COLORS.maroon,
            }}
          />
          <span>{l.legendBestRating}</span>
        </span>
      </div>

      {/* Screen-reader accessible roster */}
      {!exportMode ? (
        <div className="sr-only">
          <h3>{homeName}</h3>
          <ul>
            {homeStarters.map((p) => (
              <li key={`sr-h-${p.player_id}`}>
                {p.jersey_number && p.jersey_number > 0 ? `#${p.jersey_number} ` : ""}
                {p.name} ({p.category}){p.rating !== null ? ` ${formatDecimal(p.rating, 1)}` : ` ${naLabel}`}
              </li>
            ))}
          </ul>
          <h3>{awayName}</h3>
          <ul>
            {awayStarters.map((p) => (
              <li key={`sr-a-${p.player_id}`}>
                {p.jersey_number && p.jersey_number > 0 ? `#${p.jersey_number} ` : ""}
                {p.name} ({p.category}){p.rating !== null ? ` ${formatDecimal(p.rating, 1)}` : ` ${naLabel}`}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
