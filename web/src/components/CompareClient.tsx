"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { BidiNum } from "@/components/BidiNum";
import { ClubCrest } from "@/components/ClubCrest";
import { CompareCanvas } from "@/components/CompareCanvas";
import { ComparePlayersView } from "@/components/ComparePlayersView";
import { CompareSummaryTable } from "@/components/CompareSummaryTable";
import { useLanguage } from "@/components/LanguageProvider";
import { ExportPreviewModal } from "@/components/studio/ExportPreviewModal";
import { ExportStage } from "@/components/studio/ExportStage";
import { ExportToolbar } from "@/components/studio/ExportToolbar";
import { useExportPng } from "@/components/studio/useExportPng";
import { getClubAbbr } from "@/lib/club-branding";
import {
  compareClubToRef,
  resolveCompareSelection,
  resolvePlayerCompareSelection,
  type CompareDataset,
} from "@/lib/compare";
import { getLocalizedText } from "@/lib/format";
import type { ClubRef } from "@/lib/types";

type CompareMode = "clubs" | "players";

export function CompareClient({ dataset }: { dataset: CompareDataset }) {
  const { locale, t } = useLanguage();
  const router = useRouter();
  const pathname = usePathname() || "/compare/";
  const searchParams = useSearchParams();

  const modeParam = searchParams.get("mode");
  const aParam = searchParams.get("a");
  const bParam = searchParams.get("b");
  const paParam = searchParams.get("pa");
  const pbParam = searchParams.get("pb");
  const searchKey = `${modeParam ?? ""}|${aParam ?? ""}|${bParam ?? ""}|${paParam ?? ""}|${pbParam ?? ""}`;

  const [mode, setMode] = useState<CompareMode>(
    modeParam === "players" ? "players" : "clubs",
  );
  const [previewModalOpen, setPreviewModalOpen] = useState(false);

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

  const playersList = useMemo(() => dataset.players ?? [], [dataset.players]);

  const [selectedPlayerIds, setSelectedPlayerIds] = useState<{
    a: string | null;
    b: string | null;
  }>(() => {
    const initial = resolvePlayerCompareSelection(playersList, paParam, pbParam);
    return {
      a: initial.playerA?.player_id ?? null,
      b: initial.playerB?.player_id ?? null,
    };
  });

  const selectedRef = useRef(selectedIds);
  const selectedPlayersRef = useRef(selectedPlayerIds);
  const pendingUrlRef = useRef<string | null>(null);
  const prevSearchKeyRef = useRef<string>(searchKey);

  useEffect(() => {
    selectedRef.current = selectedIds;
  }, [selectedIds]);

  useEffect(() => {
    selectedPlayersRef.current = selectedPlayerIds;
  }, [selectedPlayerIds]);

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
    setMode(modeParam === "players" ? "players" : "clubs");

    const resolved = resolveCompareSelection(dataset.clubs, aParam, bParam);
    const nextState = {
      a: resolved.clubA?.club_id ?? null,
      b: resolved.clubB?.club_id ?? null,
    };
    selectedRef.current = nextState;
    setSelectedIds(nextState);

    const resolvedPlayers = resolvePlayerCompareSelection(
      playersList,
      paParam,
      pbParam,
    );
    const nextPState = {
      a: resolvedPlayers.playerA?.player_id ?? null,
      b: resolvedPlayers.playerB?.player_id ?? null,
    };
    selectedPlayersRef.current = nextPState;
    setSelectedPlayerIds(nextPState);
  }, [aParam, bParam, paParam, pbParam, modeParam, dataset.clubs, playersList, searchKey]);

  const { clubA, clubB } = useMemo(
    () => resolveCompareSelection(dataset.clubs, selectedIds.a, selectedIds.b),
    [dataset.clubs, selectedIds.a, selectedIds.b],
  );

  const { playerA, playerB } = useMemo(
    () =>
      resolvePlayerCompareSelection(
        playersList,
        selectedPlayerIds.a,
        selectedPlayerIds.b,
      ),
    [playersList, selectedPlayerIds.a, selectedPlayerIds.b],
  );

  const clubRefMap = useMemo(() => {
    const map = new Map<string, ClubRef>();
    for (const c of dataset.clubs) {
      map.set(c.club_id, compareClubToRef(c));
    }
    return map;
  }, [dataset.clubs]);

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

    pendingUrlRef.current = `|${resolvedA}|${resolvedB}|${paParam ?? ""}|${pbParam ?? ""}`;
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const commitPlayerSelection = (nextA: string, nextB: string) => {
    const resolved = resolvePlayerCompareSelection(playersList, nextA, nextB);
    const resolvedA = resolved.playerA?.player_id ?? nextA;
    const resolvedB = resolved.playerB?.player_id ?? nextB;
    const nextState = { a: resolvedA, b: resolvedB };

    selectedPlayersRef.current = nextState;
    setSelectedPlayerIds(nextState);

    const params = new URLSearchParams(
      typeof window !== "undefined"
        ? window.location.search
        : searchParams.toString(),
    );
    params.set("mode", "players");
    params.set("pa", resolvedA);
    params.set("pb", resolvedB);

    pendingUrlRef.current = `players|${params.get("a") ?? ""}|${params.get("b") ?? ""}|${resolvedA}|${resolvedB}`;
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const handleSelectPlayerA = (nextA: string) => {
    const current = resolvePlayerCompareSelection(
      playersList,
      selectedPlayersRef.current.a,
      selectedPlayersRef.current.b,
    );
    commitPlayerSelection(nextA, current.playerB?.player_id ?? nextA);
  };

  const handleSelectPlayerB = (nextB: string) => {
    const current = resolvePlayerCompareSelection(
      playersList,
      selectedPlayersRef.current.a,
      selectedPlayersRef.current.b,
    );
    commitPlayerSelection(current.playerA?.player_id ?? nextB, nextB);
  };

  const handleModeSwitch = (nextMode: CompareMode) => {
    setMode(nextMode);
    const params = new URLSearchParams(
      typeof window !== "undefined"
        ? window.location.search
        : searchParams.toString(),
    );
    if (nextMode === "players") {
      params.set("mode", "players");
    } else {
      params.delete("mode");
    }
    const qs = params.toString();
    pendingUrlRef.current = `${nextMode === "players" ? "players" : ""}|${params.get("a") ?? ""}|${params.get("b") ?? ""}|${params.get("pa") ?? ""}|${params.get("pb") ?? ""}`;
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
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
  const refA = compareClubToRef(clubA);
  const refB = compareClubToRef(clubB);
  const abbrA = getClubAbbr(refA, locale);
  const abbrB = getClubAbbr(refB, locale);
  const isPartialRound = clubA.played !== clubB.played;

  return (
    <div className="min-w-0 max-w-full space-y-6">
      <header className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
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
        </div>

        {/* Mode toggle: Clubs | Players */}
        {playersList.length >= 2 ? (
          <div
            role="tablist"
            aria-label={t.compare.modeLabel}
            className="inline-flex shrink-0 items-center self-start rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-xs sm:self-end"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "clubs"}
              onClick={() => handleModeSwitch("clubs")}
              className={`min-h-8 rounded-[2px] px-3 py-1 whitespace-nowrap transition-colors ${
                mode === "clubs"
                  ? "bg-[var(--accent-maroon)] font-semibold text-white"
                  : "font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {t.compare.modeClubs}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "players"}
              onClick={() => handleModeSwitch("players")}
              className={`min-h-8 rounded-[2px] px-3 py-1 whitespace-nowrap transition-colors ${
                mode === "players"
                  ? "bg-[var(--accent-maroon)] font-semibold text-white"
                  : "font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {t.compare.modePlayers}
            </button>
          </div>
        ) : null}
      </header>

      {mode === "players" ? (
        <ComparePlayersView
          players={playersList}
          playerA={playerA}
          playerB={playerB}
          clubMap={clubRefMap}
          roundsProcessed={dataset.roundsProcessed}
          onSelectA={handleSelectPlayerA}
          onSelectB={handleSelectPlayerB}
        />
      ) : (
        <>
          {/* Mirrored Club A | vs | Club B Selectors with official club crests */}
          <div className="grid grid-cols-1 items-end gap-4 border-b border-[var(--border-subtle)] pb-4 sm:grid-cols-[1fr_auto_1fr]">
            <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
              <span className="flex items-center justify-between gap-2">
                <span>{t.compare.selectA}</span>
                <span className="font-mono text-[0.6875rem] font-semibold text-[var(--text-primary)]">
                  {abbrA}
                </span>
              </span>
              <div className="flex items-center gap-2.5">
                <ClubCrest
                  club={refA}
                  locale={locale}
                  size={36}
                  framed
                  decorative
                />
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
              </div>
            </label>

            <span
              aria-hidden="true"
              className="hidden pb-2 text-xs font-semibold text-[var(--text-secondary)] sm:inline"
            >
              {t.common.vs}
            </span>

            <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
              <span className="flex items-center justify-between gap-2">
                <span>{t.compare.selectB}</span>
                <span className="font-mono text-[0.6875rem] font-semibold text-[var(--text-primary)]">
                  {abbrB}
                </span>
              </span>
              <div className="flex items-center gap-2.5">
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
                <ClubCrest
                  club={refB}
                  locale={locale}
                  size={36}
                  framed
                  decorative
                />
              </div>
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

          {/* Discreet 1-line Export Toolbar + Studio Modal Trigger */}
          <div className="space-y-2">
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
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewModalOpen(true)}
                className="min-h-8 rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-maroon)] hover:text-[var(--accent-maroon)]"
              >
                {t.studio.modal.openPreviewButton}
              </button>
            </div>
          </div>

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
              leagueAverages={dataset.leagueAverages}
            />
          </ExportStage>

          {/* Accessible Mirrored Summary Table */}
          <CompareSummaryTable clubA={clubA} clubB={clubB} />

          <ExportPreviewModal
            open={previewModalOpen}
            onClose={() => setPreviewModalOpen(false)}
            title={`${t.studio.modal.title} · ${nameA} ${t.common.vs} ${nameB}`}
            kind="compare"
            slug={exportSlug}
            availablePresets={["social", "broadcast"]}
            initialPreset={preset}
            previewAlt={`${nameA} ${t.common.vs} ${nameB}`}
            renderCanvas={({
              ref,
              locale: exportLang,
              preset: exportPreset,
              backgroundMode,
            }) => (
              <CompareCanvas
                ref={ref}
                clubA={clubA}
                clubB={clubB}
                roundsProcessed={dataset.roundsProcessed}
                preset={exportPreset}
                locale={exportLang}
                backgroundMode={backgroundMode}
                leagueAverages={dataset.leagueAverages}
              />
            )}
          />
        </>
      )}
    </div>
  );
}
