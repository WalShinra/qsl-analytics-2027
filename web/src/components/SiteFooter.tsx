"use client";

import Link from "next/link";
import { BidiNum } from "@/components/BidiNum";
import { useLanguage } from "@/components/LanguageProvider";
import { formatDateTime } from "@/lib/format";

export function SiteFooter({ generatedAt }: { generatedAt: string | null }) {
  const { locale, t } = useLanguage();

  return (
    <footer className="mt-14 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-8 sm:px-6 md:flex-row md:items-end md:justify-between lg:px-8">
        <div className="space-y-1.5">
          <p className="font-editorial text-sm font-semibold text-[var(--text-primary)]">
            {t.footer.architecture}
          </p>
          <p className="max-w-[68ch] text-xs leading-relaxed text-[var(--text-secondary)]">
            {t.footer.integrity}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[var(--text-secondary)]">
          <span>
            {t.footer.lastUpdated}:{" "}
            <BidiNum className="text-[var(--text-primary)]">
              {formatDateTime(generatedAt, locale)}
            </BidiNum>
          </span>
          <Link
            href="/methodology/"
            className="font-semibold text-[var(--accent-maroon)] underline decoration-[var(--accent-maroon)]/50 underline-offset-4 hover:text-[var(--accent-maroon-hover)] hover:decoration-[var(--accent-maroon)]"
          >
            {t.footer.methodologyLink}
          </Link>
        </div>
      </div>
    </footer>
  );
}
