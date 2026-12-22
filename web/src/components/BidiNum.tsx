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
