"use client";

import { BidiNum } from "@/components/BidiNum";
import { useLanguage } from "@/components/LanguageProvider";
import { formatSignedDecimal, formatSignedInt } from "@/lib/format";

export function DeltaBadge({
  value,
  digits = 2,
  isInt = false,
  invertPolarity = false,
  className = "",
}: {
  value: number | null | undefined;
  digits?: number;
  isInt?: boolean;
  invertPolarity?: boolean;
  className?: string;
}) {
  const { locale, t } = useLanguage();

  if (value === null || value === undefined || Number.isNaN(value)) {
    return (
      <span
        className={`text-xs text-[var(--text-secondary)] ${
          locale !== "ar" ? "font-mono tabular-nums" : ""
        } ${className}`.trim()}
      >
        {t.common.na}
      </span>
    );
  }

  const threshold = isInt ? 0 : Math.pow(10, -(digits + 1));
  const isZero = Math.abs(value) <= threshold;
  const isPositiveNum = value > threshold;
  const isGood = invertPolarity ? !isPositiveNum && !isZero : isPositiveNum;
  const isBad = invertPolarity ? isPositiveNum : !isPositiveNum && !isZero;

  const toneClass = isZero
    ? "text-[var(--text-secondary)]"
    : isGood
      ? "text-[var(--data-positive)]"
      : isBad
        ? "text-[var(--data-negative)]"
        : "text-[var(--text-secondary)]";

  const label = isInt
    ? formatSignedInt(value)
    : formatSignedDecimal(value, digits);

  return (
    <BidiNum className={`text-xs font-medium ${toneClass} ${className}`.trim()}>
      {label}
    </BidiNum>
  );
}
