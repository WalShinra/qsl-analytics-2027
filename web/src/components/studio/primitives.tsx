"use client";

import React from "react";
import { STUDIO_COLORS, STUDIO_FONTS } from "@/components/studio/tokens";
import type { Locale, MatchResultCode } from "@/lib/types";

export function IsoNum({
  children,
  monoFont = STUDIO_FONTS.mono,
  style,
}: {
  children: React.ReactNode;
  monoFont?: string;
  style?: React.CSSProperties;
}) {
  return (
    <span
      dir="ltr"
      style={{
        display: "inline-block",
        unicodeBidi: "isolate",
        fontVariantNumeric: "tabular-nums",
        fontFamily: monoFont,
        ...style,
      }}
    >
      {children}
    </span>
  );
}

export function MirrorBar({
  label,
  valueA,
  valueB,
  displayA,
  displayB,
  subA,
  subB,
  isArabic,
  compact = false,
  dense = false,
  barHeight = 8,
  maxScale,
  labelWidth,
  leagueAvg,
  leagueAvgLabel,
  leagueAvgDisplay,
}: {
  label: React.ReactNode;
  valueA: number | null;
  valueB: number | null;
  displayA: string;
  displayB: string;
  subA?: string | null;
  subB?: string | null;
  isArabic: boolean;
  compact?: boolean;
  dense?: boolean;
  barHeight?: number;
  maxScale?: number;
  labelWidth?: number;
  leagueAvg?: number | null;
  leagueAvgLabel?: string;
  leagueAvgDisplay?: string;
}) {
  const effectiveBarHeight = dense ? Math.min(barHeight, 7) : barHeight;
  const valFontSize = dense ? 20 : compact ? 24 : 30;
  const lblFontSize = dense ? 14 : compact ? 17 : 19;
  const subFontSize = dense ? 13 : compact ? 15 : 17;
  const innerGap = dense ? 4 : compact ? 6 : 8;
  const available = valueA !== null && valueB !== null;
  const hasBenchmark =
    available &&
    typeof leagueAvg === "number" &&
    Number.isFinite(leagueAvg) &&
    leagueAvg > 0;
  const total = available ? valueA + valueB : 0;
  const benchMax = hasBenchmark
    ? Math.max(valueA, valueB, leagueAvg, 0.01) * 1.18
    : 1;
  const pctA = available
    ? hasBenchmark
      ? Math.min(100, (valueA / benchMax) * 100)
      : maxScale && maxScale > 0
        ? Math.min(100, (valueA / maxScale) * 100)
        : total > 0
          ? (valueA / total) * 100
          : 50
    : 50;
  const pctB = available
    ? hasBenchmark
      ? Math.min(100, (valueB / benchMax) * 100)
      : maxScale && maxScale > 0
        ? Math.min(100, (valueB / maxScale) * 100)
        : total > 0
          ? 100 - pctA
          : 50
    : 50;
  const avgPct = hasBenchmark
    ? Math.min(96, Math.max(6, (leagueAvg / benchMax) * 100))
    : 0;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: `${innerGap}px`,
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: labelWidth
            ? `1fr ${labelWidth}px 1fr`
            : "1fr auto 1fr",
          alignItems: "baseline",
          gap: "12px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "flex-start",
            gap: "8px",
          }}
        >
          <IsoNum
            style={{
              fontSize: `${valFontSize}px`,
              fontWeight: 700,
              color: available ? STUDIO_COLORS.ink : STUDIO_COLORS.muted,
              lineHeight: 1.1,
            }}
          >
            {displayA}
          </IsoNum>
          {subA ? (
            <IsoNum
              style={{
                fontSize: `${subFontSize}px`,
                color: STUDIO_COLORS.muted,
                fontWeight: 500,
              }}
            >
              {subA}
            </IsoNum>
          ) : null}
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "1px",
          }}
        >
          <span
            style={{
              fontSize: `${lblFontSize}px`,
              fontWeight: 600,
              color: STUDIO_COLORS.muted,
              letterSpacing:
                isArabic ||
                (typeof label === "string" && /sqxG|xPTS|PPDA/i.test(label))
                  ? "0px"
                  : "0.06em",
              textTransform:
                isArabic ||
                (typeof label === "string" && /sqxG|xPTS|PPDA/i.test(label))
                  ? "none"
                  : "uppercase",
              textAlign: "center",
              whiteSpace: "nowrap",
            }}
          >
            {label}
          </span>
          {hasBenchmark && leagueAvgLabel ? (
            <span
              style={{
                fontSize: "10.5px",
                fontWeight: 600,
                color: STUDIO_COLORS.muted,
                whiteSpace: "nowrap",
                lineHeight: 1.1,
              }}
            >
              {leagueAvgLabel}{" "}
              <IsoNum style={{ color: STUDIO_COLORS.ink, fontWeight: 700 }}>
                {leagueAvgDisplay ?? String(leagueAvg)}
              </IsoNum>
            </span>
          ) : null}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "flex-end",
            gap: "8px",
          }}
        >
          {subB ? (
            <IsoNum
              style={{
                fontSize: `${subFontSize}px`,
                color: STUDIO_COLORS.muted,
                fontWeight: 500,
              }}
            >
              {subB}
            </IsoNum>
          ) : null}
          <IsoNum
            style={{
              fontSize: `${valFontSize}px`,
              fontWeight: 700,
              color: available ? STUDIO_COLORS.ink : STUDIO_COLORS.muted,
              lineHeight: 1.1,
            }}
          >
            {displayB}
          </IsoNum>
        </div>
      </div>

      {available ? (
        hasBenchmark ? (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "6px",
              width: "100%",
              paddingTop: "2px",
              paddingBottom: "2px",
            }}
          >
            {/* Start team bar (grows outward from center seam) with QSL average vertical tick */}
            <div
              style={{
                position: "relative",
                width: "100%",
                height: `${effectiveBarHeight}px`,
                backgroundColor: STUDIO_COLORS.border,
                display: "flex",
                justifyContent: "flex-end",
              }}
            >
              <div
                style={{
                  width: `${Math.max(valueA > 0 ? 4 : 0, pctA)}%`,
                  height: "100%",
                  backgroundColor: STUDIO_COLORS.maroon,
                }}
              />
              <div
                data-benchmark="qsl-avg"
                style={{
                  position: "absolute",
                  top: "-3px",
                  bottom: "-3px",
                  [isArabic ? "left" : "right"]: `${avgPct}%`,
                  width: "2px",
                  backgroundColor: STUDIO_COLORS.ink,
                }}
              />
            </div>

            {/* End team bar (grows outward from center seam) with QSL average vertical tick */}
            <div
              style={{
                position: "relative",
                width: "100%",
                height: `${effectiveBarHeight}px`,
                backgroundColor: STUDIO_COLORS.border,
                display: "flex",
                justifyContent: "flex-start",
              }}
            >
              <div
                style={{
                  width: `${Math.max(valueB > 0 ? 4 : 0, pctB)}%`,
                  height: "100%",
                  backgroundColor: STUDIO_COLORS.sand,
                }}
              />
              <div
                data-benchmark="qsl-avg"
                style={{
                  position: "absolute",
                  top: "-3px",
                  bottom: "-3px",
                  [isArabic ? "right" : "left"]: `${avgPct}%`,
                  width: "2px",
                  backgroundColor: STUDIO_COLORS.ink,
                }}
              />
            </div>
          </div>
        ) : (
          <div
            style={{
              display: "flex",
              width: "100%",
              height: `${effectiveBarHeight}px`,
              backgroundColor: STUDIO_COLORS.border,
              gap: "2px",
            }}
          >
            <div
              style={{
                width: `${Math.max(valueA > 0 ? 3 : 0, pctA)}%`,
                height: "100%",
                backgroundColor: STUDIO_COLORS.maroon,
              }}
            />
            <div
              style={{
                flex: 1,
                display: "flex",
                justifyContent: "flex-end",
                height: "100%",
              }}
            >
              <div
                style={{
                  width: `${
                    maxScale
                      ? Math.max(valueB > 0 ? 3 : 0, pctB)
                      : valueB > 0
                        ? 100
                        : 0
                  }%`,
                  height: "100%",
                  backgroundColor: STUDIO_COLORS.sand,
                }}
              />
            </div>
          </div>
        )
      ) : (
        <div
          style={{
            width: "100%",
            height: `${barHeight}px`,
            border: `1px dashed ${STUDIO_COLORS.borderStrong}`,
            backgroundColor: STUDIO_COLORS.paper,
            boxSizing: "border-box",
          }}
        />
      )}
    </div>
  );
}

const FORM_LABEL_MAP: Record<Locale, Record<MatchResultCode, string>> = {
  ar: { W: "ف", D: "ت", L: "خ" },
  en: { W: "W", D: "D", L: "L" },
  fr: { W: "V", D: "N", L: "D" },
};

function getFormColor(code: MatchResultCode): string {
  if (code === "W") return STUDIO_COLORS.positive;
  if (code === "L") return STUDIO_COLORS.negative;
  return STUDIO_COLORS.muted;
}

export function FormPips({
  form,
  locale,
  size = 24,
  fontSize = 13,
  gap = 6,
}: {
  form: readonly MatchResultCode[];
  locale: Locale;
  size?: number;
  fontSize?: number;
  gap?: number;
}) {
  const latestFive = form.slice(-5);
  const missingCount = Math.max(0, 5 - latestFive.length);
  const labels = FORM_LABEL_MAP[locale];

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: `${gap}px`,
        whiteSpace: "nowrap",
        flexShrink: 0,
      }}
    >
      {Array.from({ length: missingCount }).map((_, idx) => (
        <span
          key={`empty-${idx}`}
          aria-hidden="true"
          style={{
            width: `${size}px`,
            height: `${size}px`,
            borderRadius: "2px",
            border: `1px dashed ${STUDIO_COLORS.borderStrong}`,
            backgroundColor: STUDIO_COLORS.paper,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: `${fontSize}px`,
            color: STUDIO_COLORS.muted,
            boxSizing: "border-box",
            flexShrink: 0,
          }}
        >
          –
        </span>
      ))}
      {latestFive.map((code, idx) => {
        const color = getFormColor(code);
        return (
          <span
            key={`pip-${idx}-${code}`}
            style={{
              width: `${size}px`,
              height: `${size}px`,
              borderRadius: "2px",
              border: `1px solid ${STUDIO_COLORS.borderStrong}`,
              borderBottom: `3px solid ${color}`,
              backgroundColor: STUDIO_COLORS.surface,
              color,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: `${fontSize}px`,
              fontWeight: 700,
              fontFamily:
                locale === "ar" ? STUDIO_FONTS.arabic : STUDIO_FONTS.mono,
              lineHeight: 1,
              boxSizing: "border-box",
              flexShrink: 0,
            }}
          >
            {labels[code]}
          </span>
        );
      })}
    </div>
  );
}

export function AutoInsightBanner({
  text,
  isArabic,
  fontSize = 18,
  compact = false,
  transparent = false,
}: {
  text: string;
  isArabic: boolean;
  fontSize?: number;
  compact?: boolean;
  transparent?: boolean;
}) {
  if (!text) return null;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        padding: compact ? "8px 14px" : "10px 16px",
        borderRadius: "2px",
        backgroundColor: transparent
          ? "rgba(255, 255, 255, 0.94)"
          : STUDIO_COLORS.surface,
        border: transparent
          ? `1.5px solid ${STUDIO_COLORS.maroon}`
          : `1px solid ${STUDIO_COLORS.border}`,
        borderInlineStart: `4px solid ${STUDIO_COLORS.maroon}`,
        fontFamily: isArabic ? STUDIO_FONTS.arabic : STUDIO_FONTS.serif,
        fontSize: `${fontSize}px`,
        fontWeight: isArabic ? 600 : 500,
        color: STUDIO_COLORS.ink,
        lineHeight: isArabic ? 1.45 : 1.3,
        letterSpacing: isArabic ? "0px" : "-0.01em",
      }}
    >
      <span style={{ minWidth: 0 }}>{text}</span>
    </div>
  );
}

export function CanvasHeader({
  eyebrow,
  endLabel,
  isArabic,
  fontSize = 20,
  paddingBottom = 14,
  transparent = false,
}: {
  eyebrow: React.ReactNode;
  endLabel?: React.ReactNode;
  isArabic: boolean;
  fontSize?: number;
  paddingBottom?: number;
  transparent?: boolean;
}) {
  const verticalPad = paddingBottom <= 9 ? 10 : 12;
  return (
    <div
      data-testid="canvas-header-band"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "16px",
        padding: `${verticalPad}px 18px`,
        borderRadius: "2px",
        backgroundColor: transparent
          ? "rgba(138, 21, 56, 0.94)"
          : STUDIO_COLORS.maroon,
        border: transparent
          ? `1.5px solid ${STUDIO_COLORS.sand}`
          : "none",
        borderBottom: `3px solid ${STUDIO_COLORS.sand}`,
        color: "#FFFFFF",
      }}
    >
      <span
        style={{
          fontSize: `${fontSize}px`,
          fontWeight: 700,
          color: "#FFFFFF",
          letterSpacing: isArabic ? "0px" : "0.06em",
          textTransform: isArabic ? "none" : "uppercase",
        }}
      >
        {eyebrow}
      </span>
      {endLabel ? (
        <span
          style={{
            fontSize: `${Math.max(14, fontSize - 2)}px`,
            fontWeight: 600,
            color: "#FAF8F5",
            letterSpacing: isArabic ? "0px" : "0.04em",
            textTransform: isArabic ? "none" : "uppercase",
            whiteSpace: "nowrap",
          }}
        >
          {endLabel}
        </span>
      ) : null}
    </div>
  );
}

export function CanvasFooter({
  text,
  endText = "qsl-analytics-2027.pages.dev",
  fontSize = 15,
  paddingTop = 12,
  transparent = false,
}: {
  text: React.ReactNode;
  endText?: React.ReactNode;
  fontSize?: number;
  paddingTop?: number;
  transparent?: boolean;
}) {
  const isDomainEnd = endText === "qsl-analytics-2027.pages.dev";
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "16px",
        padding: transparent ? "9px 16px" : `${paddingTop}px 0 0 0`,
        borderRadius: transparent ? "2px" : undefined,
        backgroundColor: transparent ? "rgba(255, 255, 255, 0.94)" : "transparent",
        border: transparent ? `1.5px solid ${STUDIO_COLORS.maroon}` : "none",
        borderTop: transparent
          ? `1.5px solid ${STUDIO_COLORS.maroon}`
          : `1px solid ${STUDIO_COLORS.border}`,
        fontSize: `${fontSize}px`,
        color: STUDIO_COLORS.muted,
        fontWeight: 600,
      }}
    >
      <span style={{ whiteSpace: "nowrap" }}>{text}</span>
      {endText ? (
        isDomainEnd ? (
          <span
            dir="ltr"
            style={{
              unicodeBidi: "isolate",
              fontFamily: STUDIO_FONTS.mono,
              fontWeight: 700,
              color: STUDIO_COLORS.maroon,
              fontSize: `${Math.max(13, fontSize - 1)}px`,
              whiteSpace: "nowrap",
            }}
          >
            {endText}
          </span>
        ) : (
          <span style={{ whiteSpace: "nowrap" }}>{endText}</span>
        )
      ) : null}
    </div>
  );
}
