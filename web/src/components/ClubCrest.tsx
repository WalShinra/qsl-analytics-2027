"use client";

import React, { useState } from "react";
import { getClubMonogram, resolveClubBrand } from "@/lib/club-branding";
import type { ClubRef, Locale } from "@/lib/types";

export function ClubCrest({
  club,
  locale,
  size = 88,
  fallbackSide = "home",
}: {
  club: ClubRef;
  locale: Locale;
  size?: number;
  fallbackSide?: "home" | "away";
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const brand = resolveClubBrand(club, fallbackSide);
  const monogram = getClubMonogram(club, locale);
  const isArabic = locale === "ar";
  const fontFamily = isArabic
    ? "var(--font-ibm-arabic), 'IBM Plex Sans Arabic', sans-serif"
    : "var(--font-jakarta), 'Plus Jakarta Sans', sans-serif";

  if (club.logo_url && !imgFailed) {
    return (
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
          src={club.logo_url}
          alt={club.name[locale] || club.name.en}
          crossOrigin="anonymous"
          onError={() => setImgFailed(true)}
          style={{
            width: "82%",
            height: "82%",
            objectFit: "contain",
          }}
        />
      </div>
    );
  }

  const fontSize =
    monogram.length >= 4
      ? Math.round(size * 0.23)
      : monogram.length === 3
        ? Math.round(size * 0.27)
        : Math.round(size * 0.31);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label={club.name[locale] || club.name.en}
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
      <rect x="34" y="21" width="32" height="5" rx="2.5" fill={brand.secondary} opacity="0.85" />
      {/* Monogram */}
      <text
        x="50"
        y={isArabic ? "56" : "57"}
        textAnchor="middle"
        dominantBaseline="middle"
        fill={brand.textOnPrimary}
        style={{
          fontFamily,
          fontSize: `${fontSize}px`,
          fontWeight: 700,
          letterSpacing: isArabic ? "0px" : "0.04em",
        }}
      >
        {monogram}
      </text>
    </svg>
  );
}
