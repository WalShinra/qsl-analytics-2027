"use client";

import React, { useMemo, useState } from "react";
import { BidiNum } from "@/components/BidiNum";
import { useLanguage } from "@/components/LanguageProvider";
import { MatchCardView } from "@/components/MatchCardView";
import { getLocalizedText } from "@/lib/format";
import type { LocalizedText, MatchCard } from "@/lib/types";

export interface MatchClubOption {
  club_id: string;
  name: LocalizedText;
}

export function MatchesClient({
  matches,
  clubs,
}: {
  matches: MatchCard[];
  clubs: MatchClubOption[];
}) {
  const { locale, t } = useLanguage();

  const availableRounds = useMemo(() => {
    const set = new Set<number>();
    for (const m of matches) {
      set.add(m.round_number);
    }
    return [...set].sort((a, b) => a - b);
  }, [matches]);

  const completedRounds = useMemo(() => {
    const set = new Set<number>();
    for (const m of matches) {
      if (m.status === "finished") {
        set.add(m.round_number);
      }
    }
    return [...set].sort((a, b) => a - b);
  }, [matches]);

  const scheduledRounds = useMemo(() => {
    const set = new Set<number>();
    for (const m of matches) {
      if (m.status !== "finished") {
        set.add(m.round_number);
      }
    }
    return [...set].sort((a, b) => a - b);
  }, [matches]);

  const latestRound =
    completedRounds.length > 0
      ? completedRounds[completedRounds.length - 1]
      : availableRounds.length > 0
        ? availableRounds[0]
        : null;

  const nextScheduledRound =
    scheduledRounds.find((r) => latestRound === null || r > latestRound) ??
    (scheduledRounds.length > 0 ? scheduledRounds[0] : null);

  const [selectedRound, setSelectedRound] = useState<string>(
    latestRound !== null ? String(latestRound) : "all",
  );
  const [selectedClub, setSelectedClub] = useState<string>("all");

  const sortedClubs = useMemo(
    () =>
      [...clubs].sort((a, b) =>
        getLocalizedText(a.name, locale).localeCompare(
          getLocalizedText(b.name, locale),
          locale,
        ),
      ),
    [clubs, locale],
  );

  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      if (selectedRound !== "all" && m.round_number !== Number(selectedRound)) {
        return false;
      }
      if (
        selectedClub !== "all" &&
        m.home_team.id !== selectedClub &&
        m.away_team.id !== selectedClub
      ) {
        return false;
      }
      return true;
    });
  }, [matches, selectedClub, selectedRound]);

  const currentRoundIdx =
    selectedRound !== "all"
      ? availableRounds.indexOf(Number(selectedRound))
      : -1;
  const canPrevRound = currentRoundIdx > 0;
  const canNextRound =
    currentRoundIdx !== -1 && currentRoundIdx < availableRounds.length - 1;

  const goPrevRound = () => {
    if (canPrevRound) {
      setSelectedRound(String(availableRounds[currentRoundIdx - 1]));
    }
  };

  const goNextRound = () => {
    if (canNextRound) {
      setSelectedRound(String(availableRounds[currentRoundIdx + 1]));
    }
  };

  const defaultRoundValue = latestRound !== null ? String(latestRound) : "all";
  const hasActiveFilter =
    selectedRound !== defaultRoundValue || selectedClub !== "all";

  const resetFilters = () => {
    setSelectedRound(defaultRoundValue);
    setSelectedClub("all");
  };

  const prevGlyph = locale === "ar" ? "→" : "←";
  const nextGlyph = locale === "ar" ? "←" : "→";

  return (
    <div className="space-y-6">
      <header className="space-y-1.5 border-b border-[var(--border-subtle)] pb-5">
        <p className="text-xs font-semibold text-[var(--accent-maroon)]">
          {t.matchesPage.eyebrow} · <BidiNum>{t.brand.seasonBadge}</BidiNum>
        </p>
        <h1
          className="font-editorial font-semibold text-[var(--text-primary)]"
          style={{
            fontSize: "clamp(1.6rem, 1.2rem + 1.4vw, 2.25rem)",
            lineHeight: 1.15,
          }}
        >
          {t.matchesPage.title}
        </h1>
        <p className="max-w-[66ch] text-sm text-[var(--text-secondary)]">
          {t.matchesPage.subtitle}
        </p>
      </header>

      {/* Filter Bar */}
      <div role="search">
        <form
          onSubmit={(e) => e.preventDefault()}
          className="flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between"
        >
          <div className="flex flex-wrap items-end gap-3">
            {/* Round selector with prev/next steppers */}
            <div className="flex flex-col gap-1">
              <label
                htmlFor="matches-round-select"
                className="text-xs font-medium text-[var(--text-secondary)]"
              >
                {t.matchesPage.roundLabel}
              </label>
              <div className="flex items-center gap-1.5">
                {availableRounds.length > 1 ? (
                  <button
                    type="button"
                    onClick={goPrevRound}
                    disabled={!canPrevRound}
                    aria-label={t.matchesPage.prevRound}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[#8A1538] hover:text-[#8A1538] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <span aria-hidden="true">{prevGlyph}</span>
                  </button>
                ) : null}

                <select
                  id="matches-round-select"
                  value={selectedRound}
                  onChange={(e) => setSelectedRound(e.target.value)}
                  className="min-h-10 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-base font-medium text-[var(--text-primary)] tabular-nums sm:text-sm"
                >
                  <option value="all">{t.common.allRounds}</option>
                  {availableRounds.map((r) => (
                    <option key={r} value={String(r)}>
                      {t.common.round} {r}
                    </option>
                  ))}
                </select>

                {availableRounds.length > 1 ? (
                  <button
                    type="button"
                    onClick={goNextRound}
                    disabled={!canNextRound}
                    aria-label={t.matchesPage.nextRound}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[#8A1538] hover:text-[#8A1538] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <span aria-hidden="true">{nextGlyph}</span>
                  </button>
                ) : null}

                {latestRound !== null && nextScheduledRound !== null ? (
                  <div className="ms-1 inline-flex items-center rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setSelectedRound(String(latestRound))}
                      className={`min-h-9 rounded-[2px] px-2.5 py-1 whitespace-nowrap transition-colors ${
                        Number(selectedRound) === latestRound
                          ? "bg-[var(--accent-maroon)] font-semibold text-white"
                          : "font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {t.matchesPage.jumpLatestCompleted} (
                      {t.matchStudio.roundShortPrefix}
                      {latestRound})
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedRound(String(nextScheduledRound))
                      }
                      className={`min-h-9 rounded-[2px] px-2.5 py-1 whitespace-nowrap transition-colors ${
                        Number(selectedRound) === nextScheduledRound
                          ? "bg-[var(--accent-maroon)] font-semibold text-white"
                          : "font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {t.matchesPage.jumpNextScheduled} (
                      {t.matchStudio.roundShortPrefix}
                      {nextScheduledRound})
                    </button>
                  </div>
                ) : null}
              </div>
            </div>

            {/* Optional club filter */}
            <div className="flex flex-col gap-1">
              <label
                htmlFor="matches-club-select"
                className="text-xs font-medium text-[var(--text-secondary)]"
              >
                {t.matchesPage.clubFilterLabel}
              </label>
              <select
                id="matches-club-select"
                value={selectedClub}
                onChange={(e) => setSelectedClub(e.target.value)}
                className="min-h-10 min-w-[11rem] rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-base font-medium text-[var(--text-primary)] sm:text-sm"
              >
                <option value="all">{t.matchesPage.allClubs}</option>
                {sortedClubs.map((c) => (
                  <option key={c.club_id} value={c.club_id}>
                    {getLocalizedText(c.name, locale)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs text-[var(--text-secondary)]">
            <p role="status" aria-live="polite">
              <BidiNum className="font-semibold text-[var(--text-primary)]">
                {filteredMatches.length}
              </BidiNum>{" "}
              {filteredMatches.length === 1
                ? t.matchesPage.countLabelOne
                : t.matchesPage.countLabel}
            </p>
            {hasActiveFilter ? (
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-8 font-semibold text-[var(--accent-maroon)] underline-offset-4 hover:underline"
              >
                {t.matchesPage.resetFilters}
              </button>
            ) : null}
          </div>
        </form>
      </div>

      {/* Matches Grid (2 columns on desktop) */}
      {filteredMatches.length === 0 ? (
        <div className="rounded-[2px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-10 text-center">
          <p className="text-sm text-[var(--text-secondary)]">
            {t.matchesPage.empty}
          </p>
          {hasActiveFilter ? (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-3 text-xs font-semibold text-[var(--accent-maroon)] underline-offset-4 hover:underline"
            >
              {t.matchesPage.resetFilters}
            </button>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredMatches.map((match) => (
            <MatchCardView key={match.match_id} match={match} />
          ))}
        </div>
      )}
    </div>
  );
}
