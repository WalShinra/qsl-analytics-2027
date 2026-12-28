"use client";

import React, { useEffect, useRef, useState } from "react";
import type { Locale, PlayerCategory } from "@/lib/types";

const LATIN_PARTICLES = new Set([
  "al",
  "al-",
  "el",
  "el-",
  "de",
  "da",
  "do",
  "dos",
  "das",
  "bin",
  "ben",
  "abu",
  "abdel",
  "abdul",
  "van",
  "von",
  "di",
  "la",
  "le",
]);

function stripLeadingAl(token: string): string {
  const clean = token.replace(/^al-/i, "").trim();
  if (/^[\u0600-\u06FF]/.test(clean) && clean.startsWith("ال") && clean.length > 3) {
    return clean.slice(2);
  }
  return clean || token;
}

export function getPlayerInitials(
  name: string,
  nameAr?: string | null,
  locale: Locale = "en",
): string {
  const useArabic =
    locale === "ar" && Boolean(nameAr && nameAr.trim().length > 0);
  const source = (useArabic ? nameAr! : name).trim();
  if (!source) return "—";

  const rawTokens = source.split(/\s+/).filter(Boolean);
  if (rawTokens.length === 1) {
    const single = stripLeadingAl(rawTokens[0]);
    return useArabic
      ? single.slice(0, 1)
      : single.slice(0, 2).toUpperCase();
  }

  const first = stripLeadingAl(rawTokens[0]);
  let lastIdx = rawTokens.length - 1;
  while (
    lastIdx > 1 &&
    LATIN_PARTICLES.has(rawTokens[lastIdx].toLowerCase())
  ) {
    lastIdx -= 1;
  }
  const last = stripLeadingAl(rawTokens[lastIdx]);

  const c1 = first.slice(0, 1);
  const c2 = last.slice(0, 1);
  if (useArabic) {
    return `${c1} ${c2}`.trim();
  }
  return `${c1}${c2}`.toUpperCase();
}

export function PlayerAvatar({
  name,
  nameAr = null,
  photoUrl = null,
  locale = "en",
  size = 48,
  category,
  decorative = false,
}: {
  name: string;
  nameAr?: string | null;
  photoUrl?: string | null;
  locale?: Locale;
  size?: number;
  category?: PlayerCategory;
  decorative?: boolean;
}) {
  const normalizedSrc =
    photoUrl && photoUrl.trim().length > 0 ? photoUrl.trim() : null;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = imgRef.current;
    if (normalizedSrc && img && img.complete && img.naturalWidth === 0) {
      setFailedSrc(normalizedSrc);
    }
  }, [normalizedSrc]);

  const isArabic = locale === "ar";
  const displayLabel =
    isArabic && nameAr && nameAr.trim().length > 0 ? nameAr.trim() : name;
  const initials = getPlayerInitials(name, nameAr, locale);
  const showPhoto = normalizedSrc !== null && failedSrc !== normalizedSrc;

  const accentBarColor =
    category === "local"
      ? "#8A1538"
      : category === "talented"
        ? "#B8935A"
        : "#E6E0D8";

  const fontFamily = isArabic
    ? "var(--font-ibm-arabic), 'IBM Plex Sans Arabic', sans-serif"
    : "var(--font-jakarta), 'Plus Jakarta Sans', sans-serif";

  const fontSize = Math.max(
    10,
    Math.round(size * (isArabic ? 0.3 : 0.34)),
  );

  return (
    <div
      role={decorative || showPhoto ? undefined : "img"}
      aria-label={decorative || showPhoto ? undefined : displayLabel}
      aria-hidden={decorative || undefined}
      data-testid="player-avatar"
      data-has-photo={showPhoto ? "true" : "false"}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: "2px",
        backgroundColor: "#FAF8F5",
        border: "1px solid #E6E0D8",
        borderBottom: `2px solid ${accentBarColor}`,
        display: "flex",
        alignItems: showPhoto ? "flex-end" : "center",
        justifyContent: "center",
        overflow: "hidden",
        flexShrink: 0,
        boxSizing: "border-box",
        position: "relative",
      }}
    >
      {showPhoto ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          ref={imgRef}
          src={normalizedSrc}
          alt={decorative ? "" : displayLabel}
          aria-hidden={decorative || undefined}
          loading="eager"
          decoding="sync"
          draggable={false}
          width={size}
          height={size}
          onError={() => setFailedSrc(normalizedSrc)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "contain",
            objectPosition: "bottom center",
            display: "block",
          }}
        />
      ) : (
        <span
          style={{
            fontFamily,
            fontSize: `${fontSize}px`,
            fontWeight: 700,
            lineHeight: 1,
            letterSpacing: isArabic ? "0px" : "0.03em",
            color: category === "local" ? "#8A1538" : "#5E5552",
            userSelect: "none",
            whiteSpace: "nowrap",
          }}
        >
          {initials}
        </span>
      )}
    </div>
  );
}
