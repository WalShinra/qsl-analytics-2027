"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  getClubAbbr,
  getClubLogoSrc,
  resolveClubBrand,
} from "@/lib/club-branding";
import type { ClubRef, Locale } from "@/lib/types";

export function ClubCrest({
  club,
  locale,
  size = 88,
  fallbackSide = "home",
  framed = true,
  abbr = false,
  abbrSize,
  abbrColor = "#181414",
  decorative = false,
}: {
  club: ClubRef;
  locale: Locale;
  size?: number;
  fallbackSide?: "home" | "away";
  framed?: boolean;
  abbr?: false | "below" | "end";
  abbrSize?: number;
  abbrColor?: string;
  decorative?: boolean;
}) {
  const logoSrc = getClubLogoSrc(club);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) {
      setFailedSrc(logoSrc);
    }
  }, [logoSrc]);

  const brand = resolveClubBrand(club, fallbackSide);
  const monogram = getClubAbbr(club, locale);
  const isArabic = locale === "ar";
  const fontFamily = isArabic
    ? "var(--font-ibm-arabic), 'IBM Plex Sans Arabic', sans-serif"
    : "var(--font-jakarta), 'Plus Jakarta Sans', sans-serif";
  const computedAbbrSize =
    abbrSize ?? Math.min(20, Math.max(10, Math.round(size * 0.32)));
  const clubLabel = club.name[locale] || club.name.en;
  const showFallback = failedSrc === logoSrc;

  const visual = !showFallback ? (
    framed ? (
      <div
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: "4px",
          backgroundColor: "#FFFFFF",
          border: "1px solid #E6E0D8",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          flexShrink: 0,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          src={logoSrc}
          alt={decorative ? "" : clubLabel}
          aria-hidden={decorative || undefined}
          loading="eager"
          decoding="async"
          draggable={false}
          width={size}
          height={size}
          onError={() => setFailedSrc(logoSrc)}
          style={{
            width: "82%",
            height: "82%",
            objectFit: "contain",
            display: "block",
          }}
        />
      </div>
    ) : (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        ref={imgRef}
        src={logoSrc}
        alt={decorative ? "" : clubLabel}
        aria-hidden={decorative || undefined}
        loading="eager"
        decoding="async"
        draggable={false}
        width={size}
        height={size}
        onError={() => setFailedSrc(logoSrc)}
        style={{
          width: `${size}px`,
          height: `${size}px`,
          objectFit: "contain",
          display: "block",
          flexShrink: 0,
        }}
      />
    )
  ) : (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : clubLabel}
      aria-hidden={decorative || undefined}
      style={{ display: "block", flexShrink: 0 }}
    >
      {/* Outer shield */}
      <path
        d="M50 4 L88 18 V50 C88 73 71 88 50 96 C29 88 12 73 12 50 V18 Z"
        fill={brand.secondary}
        stroke={brand.primary}
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      {/* Diagonal club-color split accent */}
      <path
        d="M50 11 L81 22.5 V49.5 C81 68.5 67 81.5 50 88.5 C33 81.5 19 68.5 19 49.5 V22.5 Z"
        fill={brand.primary}
        opacity="0.96"
      />
      {/* Subtle bottom chevron stripe in secondary color */}
      <path
        d="M19.5 61 L50 74 L80.5 61 C76.5 74.5 64.5 83.5 50 88.5 C35.5 83.5 23.5 74.5 19.5 61 Z"
        fill={brand.secondary}
        opacity="0.88"
      />
      {/* Top crown bar */}
      <rect
        x="34"
        y="21"
        width="32"
        height="5"
        rx="2.5"
        fill={brand.secondary}
        opacity="0.85"
      />
      {/* Monogram omitted when abbr is rendered externally so it is never duplicated */}
      {!abbr ? (
        <text
          x="50"
          y={isArabic ? "56" : "57"}
          textAnchor="middle"
          dominantBaseline="middle"
          fill={brand.textOnPrimary}
          style={{
            fontFamily,
            fontSize: `${
              monogram.length >= 4
                ? Math.round(size * 0.23)
                : monogram.length === 3
                  ? Math.round(size * 0.27)
                  : Math.round(size * 0.31)
            }px`,
            fontWeight: 700,
            letterSpacing: isArabic ? "0px" : "0.04em",
          }}
        >
          {monogram}
        </text>
      ) : null}
    </svg>
  );

  if (!abbr) {
    return visual;
  }

  return (
    <span
      className={
        abbr === "below"
          ? "inline-flex shrink-0 flex-col items-center gap-[2px]"
          : "inline-flex shrink-0 items-center gap-1.5"
      }
    >
      {visual}
      <span
        style={{
          fontFamily,
          fontSize: `${computedAbbrSize}px`,
          fontWeight: 600,
          lineHeight: 1.05,
          letterSpacing: isArabic ? "0px" : "0.04em",
          color: abbrColor,
          whiteSpace: "nowrap",
          textAlign: "center",
        }}
      >
        {monogram}
      </span>
    </span>
  );
}
