import type { Locale, LocalizedText } from "@/lib/types";

export const NA = "N/A";

export function isLocale(value: string | null | undefined): value is Locale {
  return value === "ar" || value === "en" || value === "fr";
}

export function getDirection(locale: Locale): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr";
}

export function formatDecimal(
  val: number | null | undefined,
  digits = 2,
): string {
  if (val === null || val === undefined || Number.isNaN(val)) {
    return NA;
  }
  return val.toFixed(digits);
}

export function formatSignedDecimal(
  val: number | null | undefined,
  digits = 2,
): string {
  if (val === null || val === undefined || Number.isNaN(val)) {
    return NA;
  }
  const fixed = Math.abs(val) < Math.pow(10, -(digits + 1)) ? 0 : val;
  const formatted = fixed.toFixed(digits);
  return fixed > 0 ? `+${formatted}` : formatted;
}

export function formatSignedInt(val: number | null | undefined): string {
  if (val === null || val === undefined || Number.isNaN(val)) {
    return NA;
  }
  return val > 0 ? `+${val}` : String(val);
}

export function formatPercent(
  val: number | null | undefined,
  digits = 1,
): string {
  if (val === null || val === undefined || Number.isNaN(val)) {
    return NA;
  }
  return `${val.toFixed(digits)}%`;
}

export function formatInt(val: number | null | undefined): string {
  if (val === null || val === undefined || Number.isNaN(val)) {
    return NA;
  }
  return String(val);
}

export function getLocalizedText(
  text: LocalizedText | null | undefined,
  locale: Locale,
): string {
  if (!text) {
    return NA;
  }
  return text[locale] || text.en || NA;
}

export function formatDateTime(
  iso: string | null | undefined,
  locale: Locale,
): string {
  if (!iso) {
    return NA;
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return NA;
  }
  const intlLocale =
    locale === "ar" ? "ar-QA" : locale === "fr" ? "fr-FR" : "en-GB";
  return new Intl.DateTimeFormat(intlLocale, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(date);
}
