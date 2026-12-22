import React from "react";

export function BidiNum({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      dir="ltr"
      className={`bidi-num inline-block ${className}`.trim()}
    >
      {children}
    </span>
  );
}

export function ScorePair({
  home,
  away,
  naLabel = "N/A",
  className = "",
  separatorClassName = "text-[var(--text-secondary)]",
}: {
  home: string | number | null | undefined;
  away: string | number | null | undefined;
  naLabel?: string;
  className?: string;
  separatorClassName?: string;
}) {
  if (home === null || home === undefined || away === null || away === undefined) {
    return <span className={className}>{naLabel}</span>;
  }

  return (
    <span className={`inline-flex items-center gap-1 ${className}`.trim()}>
      <BidiNum>{home}</BidiNum>
      <span aria-hidden="true" className={separatorClassName}>
        –
      </span>
      <BidiNum>{away}</BidiNum>
    </span>
  );
}
