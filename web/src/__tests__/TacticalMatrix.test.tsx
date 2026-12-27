import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { toPng } from "html-to-image";
import {
  LanguageProvider,
  LOCALE_STORAGE_KEY,
} from "@/components/LanguageProvider";
import { TacticalMatrix } from "@/components/TacticalMatrix";
import type { ClubProfile, LeagueTacticalAverages } from "@/lib/types";

vi.mock("html-to-image", () => ({
  toPng: vi.fn().mockResolvedValue(
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  ),
  getFontEmbedCSS: vi.fn().mockResolvedValue("/* mock */"),
}));

function club(
  id: string,
  shortEn: string,
  shortAr: string,
  xgf: number | null,
  xga: number | null,
  poss: number | null,
  p3: number | null,
  fieldTilt: number | null = 52.0,
  ppda: number | null = 10.5,
): ClubProfile {
  return {
    club_id: id,
    name: { ar: shortAr, en: id, fr: id },
    short_name: { ar: shortAr, en: shortEn, fr: shortEn },
    logo_url: `/logos/${id}.png`,
    xg_for_per_match: xgf,
    xg_against_per_match: xga,
    avg_possession: poss,
    passes_final_third_per_match: p3,
    field_tilt_pct: fieldTilt,
    ppda_proxy: ppda,
    summary: {
      rank: 1,
      expected_rank: 1,
      played: 12,
      points: 20,
      xpts: 18,
      goals_for: 20,
      goals_against: 12,
      xg_for: xgf !== null ? xgf * 12 : null,
      xg_against: xga !== null ? xga * 12 : null,
      attack_goals_minus_xg: 0,
      defense_goals_minus_xg: 0,
    },
    goal_events_matches_available: 12,
    goal_intervals: [],
    qfa_quota: {
      matches_with_lineups: 0,
      total_minutes: 0,
      total_goal_involvements: 0,
      by_category: {
        foreign: { unique_players: 0, appearances: 0, minutes_played: 0, minutes_share_pct: null, goals: 0, assists: 0, goal_involvements: 0, goal_involvements_share_pct: null },
        talented: { unique_players: 0, appearances: 0, minutes_played: 0, minutes_share_pct: null, goals: 0, assists: 0, goal_involvements: 0, goal_involvements_share_pct: null },
        local: { unique_players: 0, appearances: 0, minutes_played: 0, minutes_share_pct: null, goals: 0, assists: 0, goal_involvements: 0, goal_involvements_share_pct: null },
      },
      quota_group_vs_local: {
        foreign_plus_talented: { unique_players: 0, appearances: 0, minutes_played: 0, minutes_share_pct: null, goals: 0, assists: 0, goal_involvements: 0, goal_involvements_share_pct: null },
        local: { unique_players: 0, appearances: 0, minutes_played: 0, minutes_share_pct: null, goals: 0, assists: 0, goal_involvements: 0, goal_involvements_share_pct: null },
      },
      quota_usage: { max_foreign_in_match: null, max_talented_in_match: null, foreign_cap: 5, talented_cap: 2 },
    },
  };
}

const SAMPLE_CLUBS: ClubProfile[] = [
  club("al-rayyan", "RAY", "ريان", 2.1, 1.18, 50.5, 71.58, 54.2, 9.8),
  club("al-duhail", "DUH", "دحيل", 2.06, 0.94, 60.33, 105.42, 64.0, 7.97),
  club("al-sadd", "SAD", "السد", 2.6, 1.79, 57.17, 101.75, 61.1, 9.2),
  club("al-sailiya", "SAI", "سيلية", null, null, 39.17, 48.08, 37.8, 15.1),
];

const LEAGUE_AVG: LeagueTacticalAverages = {
  xg_for_per_match: 1.82,
  xg_against_per_match: 1.82,
  avg_possession: 50,
  passes_final_third_per_match: 73.85,
  big_chances_per_match: 2.71,
  field_tilt_pct: 50,
  ppda_proxy: 11.2,
};

describe("TacticalMatrix", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();
  });

  it("renders links and abbreviations for available clubs, lists excluded clubs, switches modes, and exports 1200x900 PNG", async () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "fr");
    render(
      <LanguageProvider>
        <TacticalMatrix clubs={SAMPLE_CLUBS} leagueAverages={LEAGUE_AVG} roundsProcessed={12} />
      </LanguageProvider>,
    );

    expect(screen.getByText("Matrice tactique de la ligue")).toBeInTheDocument();
    expect(screen.getAllByText("RAY").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("DUH").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("SAD").length).toBeGreaterThanOrEqual(1);
    // Excluded club due to null xG in efficiency mode
    expect(screen.getByText(/Données indisponibles/)).toBeInTheDocument();
    expect(screen.getAllByText(/SAI/).length).toBeGreaterThanOrEqual(1);

    // Switch to Playing style mode
    fireEvent.click(screen.getByRole("button", { name: /Style de jeu ·/ }));
    expect(
      screen.getAllByText(/Possession % vs passes dernier tiers/).length,
    ).toBeGreaterThanOrEqual(1);

    // Switch to Pressing & territory mode
    fireEvent.click(screen.getByRole("button", { name: /Pressing & territoire ·/ }));
    expect(
      screen.getAllByText(/Field tilt % vs indice de pressing PPDA/).length,
    ).toBeGreaterThanOrEqual(1);

    // Trigger PNG export
    fireEvent.click(screen.getByRole("button", { name: "Exporter PNG" }));
    await waitFor(() => {
      expect(toPng).toHaveBeenCalledWith(
        expect.any(HTMLElement),
        expect.objectContaining({
          width: 1200,
          height: 900,
          canvasWidth: 1200,
          canvasHeight: 900,
        }),
      );
    });
  });

  it("renders Arabic RTL labels cleanly", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "ar");
    render(
      <LanguageProvider>
        <TacticalMatrix clubs={SAMPLE_CLUBS} leagueAverages={LEAGUE_AVG} roundsProcessed={12} />
      </LanguageProvider>,
    );

    expect(screen.getByText("المصفوفة التكتيكية للدوري")).toBeInTheDocument();
    expect(screen.getAllByText("ريان").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole("button", { name: "تصدير PNG" })).toBeInTheDocument();
  });
});
