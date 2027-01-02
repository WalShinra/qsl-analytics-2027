import type { ClubRef, Locale, LocalizedText } from "@/lib/types";

export interface ClubBrandTheme {
  primary: string;
  secondary: string;
  accent: string;
  textOnPrimary: string;
  monogram: LocalizedText;
}

const KNOWN_QSL_CLUBS: Record<string, ClubBrandTheme> = {
  al_sadd: {
    primary: "#F8FAFC",
    secondary: "#18181B",
    accent: "#B8935A",
    textOnPrimary: "#0F172A",
    monogram: { ar: "السد", en: "SAD", fr: "SAD" },
  },
  al_duhail: {
    primary: "#B91C1C",
    secondary: "#1E293B",
    accent: "#FCA5A5",
    textOnPrimary: "#FFFFFF",
    monogram: { ar: "دحيل", en: "DUH", fr: "DUH" },
  },
  al_rayyan: {
    primary: "#DC2626",
    secondary: "#0A0A0A",
    accent: "#F87171",
    textOnPrimary: "#FFFFFF",
    monogram: { ar: "ريان", en: "RAY", fr: "RAY" },
  },
  al_gharafa: {
    primary: "#FACC15",
    secondary: "#1D4ED8",
    accent: "#60A5FA",
    textOnPrimary: "#0F172A",
    monogram: { ar: "غرافة", en: "GHA", fr: "GHA" },
  },
  al_arabi: {
    primary: "#991B1B",
    secondary: "#FFFFFF",
    accent: "#FECACA",
    textOnPrimary: "#FFFFFF",
    monogram: { ar: "عربي", en: "ARA", fr: "ARA" },
  },
  al_wakrah: {
    primary: "#0284C7",
    secondary: "#FFFFFF",
    accent: "#7DD3FC",
    textOnPrimary: "#FFFFFF",
    monogram: { ar: "وكرة", en: "WAK", fr: "WAK" },
  },
  qatar_sc: {
    primary: "#EAB308",
    secondary: "#111827",
    accent: "#FEF08A",
    textOnPrimary: "#0F172A",
    monogram: { ar: "قطر", en: "QSC", fr: "QSC" },
  },
  al_ahli: {
    primary: "#059669",
    secondary: "#FFFFFF",
    accent: "#6EE7B7",
    textOnPrimary: "#FFFFFF",
    monogram: { ar: "أهلي", en: "AHL", fr: "AHL" },
  },
  umm_salal: {
    primary: "#EA580C",
    secondary: "#FFFFFF",
    accent: "#FDBA74",
    textOnPrimary: "#FFFFFF",
    monogram: { ar: "صلال", en: "UMS", fr: "UMS" },
  },
  al_shamal: {
    primary: "#9F1239",
    secondary: "#FFFFFF",
    accent: "#FDA4AF",
    textOnPrimary: "#FFFFFF",
    monogram: { ar: "شمال", en: "SHM", fr: "SHM" },
  },
  al_khor: {
    primary: "#0369A1",
    secondary: "#F8FAFC",
    accent: "#BAE6FD",
    textOnPrimary: "#FFFFFF",
    monogram: { ar: "خور", en: "KHR", fr: "KHR" },
  },
  al_shahaniya: {
    primary: "#1D4ED8",
    secondary: "#FFFFFF",
    accent: "#93C5FD",
    textOnPrimary: "#FFFFFF",
    monogram: { ar: "شحانية", en: "SHH", fr: "SHH" },
  },
  lusail: {
    primary: "#8A1538",
    secondary: "#F8FAFC",
    accent: "#B8935A",
    textOnPrimary: "#FFFFFF",
    monogram: { ar: "لوسيل", en: "LUS", fr: "LUS" },
  },
  al_sailiya: {
    primary: "#0EA5E9",
    secondary: "#0F172A",
    accent: "#7DD3FC",
    textOnPrimary: "#0F172A",
    monogram: { ar: "سيلية", en: "SAI", fr: "SAI" },
  },
  al_markhiya: {
    primary: "#7F1D1D",
    secondary: "#F8FAFC",
    accent: "#FCA5A5",
    textOnPrimary: "#FFFFFF",
    monogram: { ar: "مرخي", en: "MRK", fr: "MRK" },
  },
  muaither: {
    primary: "#4F46E5",
    secondary: "#FFFFFF",
    accent: "#A5B4FC",
    textOnPrimary: "#FFFFFF",
    monogram: { ar: "معيذر", en: "MUA", fr: "MUA" },
  },
  al_kharaitiyat: {
    primary: "#1D4ED8",
    secondary: "#FFFFFF",
    accent: "#93C5FD",
    textOnPrimary: "#FFFFFF",
    monogram: { ar: "خريطيات", en: "KHT", fr: "KHT" },
  },
  mesaimeer: {
    primary: "#B45309",
    secondary: "#FFFFFF",
    accent: "#FCD34D",
    textOnPrimary: "#FFFFFF",
    monogram: { ar: "مسيمير", en: "MES", fr: "MES" },
  },
  al_bidda: {
    primary: "#334155",
    secondary: "#F8FAFC",
    accent: "#CBD5E1",
    textOnPrimary: "#FFFFFF",
    monogram: { ar: "البدع", en: "BID", fr: "BID" },
  },
  al_waab: {
    primary: "#0F766E",
    secondary: "#FFFFFF",
    accent: "#5EEAD4",
    textOnPrimary: "#FFFFFF",
    monogram: { ar: "الوعب", en: "WAB", fr: "WAB" },
  },
};

const FALLBACK_PALETTE: Array<{ primary: string; secondary: string; accent: string }> = [
  { primary: "#0EA5E9", secondary: "#0F172A", accent: "#7DD3FC" },
  { primary: "#E11D48", secondary: "#1F2937", accent: "#FDA4AF" },
  { primary: "#10B981", secondary: "#064E3B", accent: "#6EE7B7" },
  { primary: "#F59E0B", secondary: "#1E293B", accent: "#FCD34D" },
  { primary: "#8B5CF6", secondary: "#1E1B4B", accent: "#C4B5FD" },
  { primary: "#06B6D4", secondary: "#164E63", accent: "#67E8F9" },
];

function normalizeClubId(id: string): string {
  return id.trim().toLowerCase().replace(/-/g, "_");
}

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function getRelativeLuminance(hex: string): number {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return 0;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const linear = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

export function getContrastingTextColor(bgHex: string): string {
  return getRelativeLuminance(bgHex) > 0.45 ? "#181414" : "#FFFFFF";
}

function buildInitials(name: string, locale: Locale): string {
  const cleaned = name.trim();
  if (!cleaned) return "QSL";
  if (locale === "ar") {
    const withoutAl = cleaned.replace(/^ال/, "");
    return withoutAl.slice(0, 4);
  }
  const words = cleaned.replace(/[^A-Za-z0-9\s]/g, " ").trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}${words[1][1] ?? ""}`.toUpperCase().slice(0, 3);
  }
  return cleaned.replace(/[^A-Za-z0-9]/g, "").slice(0, 3).toUpperCase() || "QSL";
}

export function getClubLogoSrc(club: ClubRef): string {
  if (club.logo_url && club.logo_url.trim().length > 0) {
    return club.logo_url;
  }
  return `/logos/${club.id}.png`;
}

export function getClubAbbr(club: ClubRef, locale: Locale): string {
  return getClubMonogram(club, locale);
}

export function getClubMonogram(club: ClubRef, locale: Locale): string {
  if (club.short_name) {
    const short = club.short_name[locale] || club.short_name.en;
    if (short && short.trim().length > 0 && short.trim().length <= 6) {
      return short.trim();
    }
  }
  const known = KNOWN_QSL_CLUBS[normalizeClubId(club.id)];
  if (known) {
    return known.monogram[locale] || known.monogram.en;
  }
  const full = club.name[locale] || club.name.en || "";
  return buildInitials(full, locale);
}

export function resolveClubBrand(
  club: ClubRef,
  fallbackSide: "home" | "away" = "home",
): ClubBrandTheme {
  const known = KNOWN_QSL_CLUBS[normalizeClubId(club.id)];
  const fallbackIdx =
    fallbackSide === "home"
      ? hashString(club.id) % FALLBACK_PALETTE.length
      : (hashString(club.id) + 3) % FALLBACK_PALETTE.length;
  const fallback = FALLBACK_PALETTE[fallbackIdx];

  const primary = club.primary_color || known?.primary || fallback.primary;
  const secondary = club.secondary_color || known?.secondary || fallback.secondary;
  const accent = known?.accent || (club.primary_color ? "#B8935A" : fallback.accent);

  return {
    primary,
    secondary,
    accent,
    textOnPrimary: getContrastingTextColor(primary),
    monogram: known?.monogram ?? {
      ar: buildInitials(club.name.ar, "ar"),
      en: buildInitials(club.name.en, "en"),
      fr: buildInitials(club.name.fr, "fr"),
    },
  };
}

export function ensureDistinctBarColors(
  homeBrand: ClubBrandTheme,
  awayBrand: ClubBrandTheme,
): { homeBar: string; awayBar: string } {
  const homeBar = homeBrand.primary;
  const awayBar =
    awayBrand.primary.toLowerCase() === homeBrand.primary.toLowerCase()
      ? awayBrand.secondary.toLowerCase() === homeBrand.primary.toLowerCase()
        ? "#B8935A"
        : awayBrand.secondary
      : awayBrand.primary;
  return { homeBar, awayBar };
}
