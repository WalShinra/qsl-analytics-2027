"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { BidiNum } from "@/components/BidiNum";
import { CompareCanvas } from "@/components/CompareCanvas";
import { CompareSummaryTable } from "@/components/CompareSummaryTable";
import { useLanguage } from "@/components/LanguageProvider";
import { ExportStage } from "@/components/studio/ExportStage";
import { ExportToolbar } from "@/components/studio/ExportToolbar";
import { useExportPng } from "@/components/studio/useExportPng";
import { resolveCompareSelection, type CompareDataset } from "@/lib/compare";
import { getLocalizedText } from "@/lib/format";

export function CompareClient({ dataset }: { dataset: CompareDataset }) {
  const { locale, t } = useLanguage();
  const router = useRouter();
  const pathname = usePathname() || "/compare/";
  const searchParams = useSearchParams();

  const aParam = searchParams.get("a");
  const bParam = searchParams.get("b");
  const searchKey = `${aParam ?? ""}|${bParam ?? ""}`;

  const [selectedIds, setSelectedIds] = useState<{
    a: string | null;
    b: string | null;
  }>(() => {
    const initial = resolveCompareSelection(dataset.clubs, aParam, bParam);
    return {
      a: initial.clubA?.club_id ?? null,
      b: initial.clubB?.club_id ?? null,
    };
  });

  const selectedRef = useRef(selectedIds);
  const pendingUrlRef = useRef<string | null>(null);
  const prevSearchKeyRef = useRef<string>(searchKey);

  useEffect(() => {
    selectedRef.current = selectedIds;
  }, [selectedIds]);

  // Sync only when URL changes externally (back/forward/direct link), never clobbering rapid local updates.
  useEffect(() => {
    if (prevSearchKeyRef.current === searchKey) {
      return;
    }
    prevSearchKeyRef.current = searchKey;

    if (pendingUrlRef.current === searchKey) {
      pendingUrlRef.current = null;
      return;
    }

    pendingUrlRef.current = null;
    const resolved = resolveCompareSelection(dataset.clubs, aParam, bParam);
    const nextState = {
      a: resolved.clubA?.club_id ?? null,
      b: resolved.clubB?.club_id ?? null,
    };
    selectedRef.current = nextState;
    setSelectedIds(nextState);
  }, [aParam, bParam, dataset.clubs, searchKey]);

  const { clubA, clubB } = useMemo(
    () => resolveCompareSelection(dataset.clubs, selectedIds.a, selectedIds.b),
    [dataset.clubs, selectedIds.a, selectedIds.b],
  );

  const exportSlug =
    clubA && clubB ? `${clubA.club_id}-vs-${clubB.club_id}` : "unavailable";

  const {
    preset,
    setPreset,
    isExporting,
    exportStatus,
    exportError,
    exportedResult,
    canvasRef,
    handleExport,
    clearExportResult,
  } = useExportPng({
    kind: "compare",
    slug: exportSlug,
    locale,
    exportingMessage: t.compare.exporting,
    successMessage: t.compare.exportSuccess,
    errorMessage: t.compare.exportError,
  });

  const commitSelection = (nextA: string, nextB: string) => {
    clearExportResult();
    const resolved = resolveCompareSelection(dataset.clubs, nextA, nextB);
    const resolvedA = resolved.clubA?.club_id ?? nextA;
    const resolvedB = resolved.clubB?.club_id ?? nextB;
    const nextState = { a: resolvedA, b: resolvedB };

    selectedRef.current = nextState;
    setSelectedIds(nextState);

    const params = new URLSearchParams(
      typeof window !== "undefined"
        ? window.location.search
        : searchParams.toString(),
    );
    params.set("a", resolvedA);
    params.set("b", resolvedB);

    pendingUrlRef.current = `${resolvedA}|${resolvedB}`;
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const handleSelectA = (nextA: string) => {
    const current = resolveCompareSelection(
      dataset.clubs,
      selectedRef.current.a,
      selectedRef.current.b,
    );
    commitSelection(nextA, current.clubB?.club_id ?? nextA);
  };

  const handleSelectB = (nextB: string) => {
    const current = resolveCompareSelection(
      dataset.clubs,
      selectedRef.current.a,
      selectedRef.current.b,
    );
    commitSelection(current.clubA?.club_id ?? nextB, nextB);
  };

  if (!clubA || !clubB) {
    return (
      <div className="min-w-0 max-w-full space-y-4">
        <h1 className="font-editorial text-2xl font-semibold text-[var(--text-primary)]">
          {t.compare.title}
        </h1>
        <p className="border-y border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-6 text-sm text-[var(--text-secondary)]">
          {t.compare.unavailable}
        </p>
      </div>
    );
  }

  const nameA = getLocalizedText(clubA.name, locale);
  const nameB = getLocalizedText(clubB.name, locale);
  const isPartialRound = clubA.played !== clubB.played;

  return (
    <div className="min-w-0 max-w-full space-y-6">
      <header className="space-y-1.5 border-b border-[var(--border-subtle)] pb-5">
        <p className="text-xs font-semibold text-[var(--accent-maroon)]">
          {t.compare.eyebrow} · {t.compare.roundsProcessedPrefix}{" "}
          <BidiNum>{dataset.roundsProcessed}</BidiNum>{" "}
          {t.compare.roundsProcessedSuffix}
        </p>
        <h1
          className="font-editorial font-semibold text-[var(--text-primary)]"
          style={{
            fontSize: "clamp(1.6rem, 1.2rem + 1.4vw, 2.25rem)",
            lineHeight: 1.15,
          }}
        >
          {t.compare.title}
        </h1>
      </header>

      {/* Mirrored Club A | vs | Club B Selectors */}
      <div className="grid grid-cols-1 items-end gap-4 border-b border-[var(--border-subtle)] pb-4 sm:grid-cols-[1fr_auto_1fr]">
        <label className="flex flex-col gap-1 text-xs font-medium text-[var(--text-secondary)]">
          <span>{t.compare.selectA}</span>
          <select
            aria-label={t.compare.selectA}
            value={clubA.club_id}
            onChange={(e) => handleSelectA(e.target.value)}
            className="min-h-10 w-full rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] border-s-[var(--accent-maroon)] bg-[var(--bg-surface)] px-3 text-sm font-semibold text-[var(--text-primary)]"
          >
            {dataset.clubs.map((c) => (
              <option
                key={c.club_id}
                value={c.club_id}
                disabled={c.club_id === clubB.club_id}
              >
                #{c.rank} · {getLocalizedText(c.name, locale)}
              </option>
            ))}
          </select>
        </label>

        <span
          aria-hidden="true"
          className="hidden pb-2 text-xs font-semibold text-[var(--text-secondary)] sm:inline"
        >
          {t.common.vs}
        </span>

        <label className="flex flex-col gap-1 text-xs font-medium text-[var(--text-secondary)]">
          <span>{t.compare.selectB}</span>
          <select
            aria-label={t.compare.selectB}
            value={clubB.club_id}
            onChange={(e) => handleSelectB(e.target.value)}
            className="min-h-10 w-full rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] border-s-[var(--accent-sand)] bg-[var(--bg-surface)] px-3 text-sm font-semibold text-[var(--text-primary)]"
          >
            {dataset.clubs.map((c) => (
              <option
                key={c.club_id}
                value={c.club_id}
                disabled={c.club_id === clubA.club_id}
              >
                #{c.rank} · {getLocalizedText(c.name, locale)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {isPartialRound ? (
        <p
          role="note"
          className="rounded-[2px] border border-[var(--border-subtle)] border-s-[3px] border-s-[var(--accent-sand)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs text-[var(--text-secondary)]"
        >
          {t.compare.partialRoundNote}:{" "}
          <BidiNum className="font-semibold text-[var(--text-primary)]">
            {`${clubA.played}`}
          </BidiNum>{" "}
          {t.common.vs}{" "}
          <BidiNum className="font-semibold text-[var(--text-primary)]">
            {`${clubB.played}`}
          </BidiNum>
        </p>
      ) : null}

      {/* Discreet 1-line Export Toolbar */}
      <ExportToolbar
        preset={preset}
        onPresetChange={setPreset}
        onExport={handleExport}
        isExporting={isExporting}
        formatGroupLabel={t.matchStudio.formatLabel}
        socialLabel={t.matchStudio.formatSocial}
        broadcastLabel={t.matchStudio.formatBroadcast}
        exportLabel={t.compare.exportPng}
        exportingLabel={t.compare.exporting}
      />

      {/* Responsive Preview Stage */}
      <ExportStage
        preset={preset}
        exportStatus={exportStatus}
        exportError={exportError}
        exportedResult={exportedResult}
        exportedTitle={t.compare.exportedPreviewTitle}
        downloadAgainLabel={t.compare.downloadAgain}
        previewAlt={`${nameA} ${t.common.vs} ${nameB}`}
      >
        <CompareCanvas
          ref={canvasRef}
          clubA={clubA}
          clubB={clubB}
          roundsProcessed={dataset.roundsProcessed}
          preset={preset}
          locale={locale}
        />
      </ExportStage>

      {/* Accessible Mirrored Summary Table */}
      <CompareSummaryTable clubA={clubA} clubB={clubB} />
    </div>
  );
}
