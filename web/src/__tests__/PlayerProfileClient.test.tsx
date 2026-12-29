import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { toPng } from "html-to-image";
import {
  LanguageProvider,
  LOCALE_STORAGE_KEY,
} from "@/components/LanguageProvider";
import { PlayerProfileClient } from "@/components/PlayerProfileClient";
import { resetShortlistStoreForTests } from "@/lib/shortlist";
import type { ClubRef, PlayerStat } from "@/lib/types";

vi.mock("html-to-image", () => ({
  toPng: vi.fn().mockResolvedValue(
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  ),
  getFontEmbedCSS: vi.fn().mockResolvedValue("/* mock-css */"),
}));

const SADD: ClubRef = {
  id: "al-sadd",
  name: { ar: "السد", en: "Al-Sadd", fr: "Al-Sadd" },
  short_name: { ar: "السد", en: "SAD", fr: "SAD" },
  logo_url: "/logos/al-sadd.png",
};

const DUHAIL: ClubRef = {
  id: "al-duhail",
  name: { ar: "الدحيل", en: "Al-Duhail", fr: "Al-Duhail" },
  short_name: { ar: "دحيل", en: "DUH", fr: "DUH" },
  logo_url: "/logos/al-duhail.png",
};

const PLAYER: PlayerStat = {
  player_id: "613844",
  name: "Akram Afif",
  club_id: "al-sadd",
  club_name: SADD.name,
  category: "local",
  position_group: "FWD",
  matches_played: 12,
  starts: 12,
  sub_appearances: 0,
  minutes_played: 1074,
  goals: 12,
  assists: 9,
  goal_involvements: 21,
  goals_per_90: 1.01,
  npg_per_90: 0.92,
  assists_per_90: 0.75,
  gi_per_90: 1.76,
  shot_conversion_pct: 34.29,
  sub_goals: 0,
  sub_assists: 0,
  sub_goal_involvements: 0,
  avg_rating: 8.87,
  avg_pass_accuracy: 82.75,
  key_passes_per_90: 5.03,
  tackles_per_90: 0,
  shots_per_90: 2.93,
  dribbles_won_per_90: 1.01,
  interceptions_per_90: 0.25,
  duels_won_per_90: 2.26,
  rating_history: [
    { round_number: 1, match_id: "m1", opponent_id: "al-duhail", rating: 9.5, minutes_played: 90 },
    { round_number: 2, match_id: "m2", opponent_id: "al-duhail", rating: 8.4, minutes_played: 84 },
  ],
  percentiles: {
    goals_per_90: 93,
    assists_per_90: 99,
    key_passes_per_90: 97,
    shots_per_90: 55,
    tackles_per_90: 1,
    avg_rating: 99,
    duels_won_per_90: 4,
  },
  similar_all: [
    { player_id: "331904", name: "Riyad Mahrez", club_id: "al-duhail", category: "foreign", similarity_pct: 97.3 },
  ],
  similar_local_u21: [
    { player_id: "375133", name: "Edmilson Junior", club_id: "al-duhail", category: "local", similarity_pct: 91.3 },
  ],
};

describe("PlayerProfileClient", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetShortlistStoreForTests();
    vi.mocked(toPng).mockClear();
  });

  it("renders header, club link, pizza chart, detailed stats, rating chart, dynamic metrics count, and exports 1080x1350 PNG", async () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "fr");
    render(
      <LanguageProvider>
        <PlayerProfileClient
          player={PLAYER}
          club={SADD}
          cohortSize={79}
          similarityMetricsCount={10}
          clubLookup={{ "al-duhail": DUHAIL, "al-sadd": SADD }}
          similarLookup={{
            "331904": { club: DUHAIL, position_group: "FWD", avg_rating: 8.2 },
            "375133": { club: DUHAIL, position_group: "FWD", avg_rating: 7.9 },
          }}
        />
      </LanguageProvider>,
    );

    expect(screen.getByRole("heading", { name: "Akram Afif" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Al-Sadd/ }).getAttribute("href")).toMatch(
      /^\/club\/al-sadd\/?$/,
    );
    expect(screen.getAllByText("ATT").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Local QAT").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Niveau face aux attaquants/).length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByText(
        /calculée sur 10 indicateurs par 90 minutes : les 7 du radar, plus les passes réussies, les dribbles réussis et les interceptions/,
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Buts hors pen. / 90").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("0.92").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("34.3%").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("82.8%").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole("img", { name: /Graphique de régularité des notes/ })).toBeInTheDocument();

    expect(screen.getByRole("link", { name: "Riyad Mahrez" }).getAttribute("href")).toMatch(
      /^\/player\/331904\/?$/,
    );

    fireEvent.click(screen.getByRole("tab", { name: /Remplaçants Locaux QAT/ }));
    expect(screen.getByRole("link", { name: "Edmilson Junior" }).getAttribute("href")).toMatch(
      /^\/player\/375133\/?$/,
    );
    expect(screen.getByText("91.3%")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Exporter Carte Joueur PNG" }));
    expect(screen.getByTestId("export-preview-modal")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Télécharger PNG HD" }));
    await waitFor(() => {
      expect(toPng).toHaveBeenCalledTimes(1);
    });
    expect(vi.mocked(toPng).mock.calls[0][1]).toMatchObject({
      width: 1080,
      height: 1350,
      canvasWidth: 1080,
      canvasHeight: 1350,
      pixelRatio: 2,
    });
    expect(screen.getByTestId("export-verification-banner")).toBeInTheDocument();
  });

  it("handles goalkeeper and low-minutes states without pizza chart", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "fr");
    const { rerender } = render(
      <LanguageProvider>
        <PlayerProfileClient
          player={{ ...PLAYER, position_group: "GK", similar_all: [], similar_local_u21: [] }}
          club={SADD}
          cohortSize={16}
          similarLookup={{}}
        />
      </LanguageProvider>,
    );
    expect(screen.getAllByText(/pas calculé pour les gardiens/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Aucun profil comparable/).length).toBeGreaterThanOrEqual(1);

    rerender(
      <LanguageProvider>
        <PlayerProfileClient
          player={{ ...PLAYER, minutes_played: 60, avg_rating: null, percentiles: null, similar_all: [], similar_local_u21: [] }}
          club={SADD}
          cohortSize={79}
          similarLookup={{}}
        />
      </LanguageProvider>,
    );
    expect(screen.getAllByText(/Moins de 180 minutes jouées/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("N/A").length).toBeGreaterThanOrEqual(1);
  });

  it("renders 7-axis goalkeeper radar, Arabic player names, age, and output level match when enriched data is present", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "ar");
    const gkPlayer: PlayerStat = {
      ...PLAYER,
      player_id: "4644826",
      name: "Mohammed Al Bakri",
      name_ar: "محمد البكري",
      age: 29,
      position_group: "GK",
      saves: 38,
      goals_conceded: 14,
      clean_sheets: 5,
      saves_per_90: 3.17,
      save_pct: 73.08,
      goals_conceded_per_90: 1.17,
      clean_sheet_pct: 41.67,
      passes_completed_per_90: 21.5,
      gk_percentiles: {
        saves_per_90: 82,
        save_pct: 88,
        goals_conceded_per_90: 79,
        clean_sheet_pct: 91,
        avg_pass_accuracy: 76,
        passes_completed_per_90: 84,
        avg_rating: 85,
      },
      similar_all: [
        {
          player_id: "331904",
          name: "Riyad Mahrez",
          name_ar: "رياض محرز",
          club_id: "al-duhail",
          category: "foreign",
          age: 35,
          similarity_pct: 97.3,
          level_similarity_pct: 67.1,
        },
      ],
    };

    render(
      <LanguageProvider>
        <PlayerProfileClient
          player={gkPlayer}
          club={SADD}
          cohortSize={16}
          similarLookup={{
            "331904": { club: DUHAIL, position_group: "FWD", avg_rating: 8.2 },
          }}
        />
      </LanguageProvider>,
    );

    expect(screen.getByRole("heading", { name: "محمد البكري" })).toBeInTheDocument();
    expect(screen.getAllByText(/المستوى مقارنة مع حراس الدوري/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("تصديات / 90").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole("link", { name: "رياض محرز" })).toBeInTheDocument();
    expect(screen.getByText("67.1%")).toBeInTheDocument();
    expect(screen.getByTestId("player-heatmap-empty")).toBeInTheDocument();
  });

  it("renders 15-zone tactical heatmap pitch, corridor balance, and third split when spatial data is available", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "en");
    const withHeatmap: PlayerStat = {
      ...PLAYER,
      photo_url: "/players/613844.png",
      heatmap: {
        available: true,
        source: "lineup_coords",
        appearances_tracked: 12,
        minutes_tracked: 1074,
        grid_rows: 3,
        grid_cols: 5,
        zones: [
          1.2, 4.5, 11.8, 28.4, 15.1,
          0.5, 2.0, 6.4, 11.2, 13.9,
          0.1, 0.4, 1.3, 1.8, 1.4,
        ],
        primary_zone_row: 0,
        primary_zone_col: 3,
        avg_depth_pct: 71.8,
        avg_width_pct: 31.2,
        corridor_shares: {
          left_pct: 61.0,
          center_pct: 34.0,
          right_pct: 5.0,
        },
        third_shares: {
          defensive_pct: 6.4,
          middle_pct: 35.6,
          attacking_pct: 58.0,
        },
      },
    };

    render(
      <LanguageProvider>
        <PlayerProfileClient
          player={withHeatmap}
          club={SADD}
          cohortSize={79}
          similarLookup={{}}
        />
      </LanguageProvider>,
    );

    expect(screen.getByTestId("player-heatmap-section")).toBeInTheDocument();
    expect(
      screen.getByRole("img", {
        name: /15-zone tactical occupancy and activity pitch map/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Match lineup coordinates")).toBeInTheDocument();
    expect(screen.getAllByText(/Left corridor · Final third/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("71.8%")).toBeInTheDocument();
    expect(screen.getByText("61.0%")).toBeInTheDocument();
    expect(screen.getByText("58.0%")).toBeInTheDocument();
  });

  it("renders tactical role badge, toggles recruitment shortlist state, and displays match-by-match scouting log", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "en");
    const enriched: PlayerStat = {
      ...PLAYER,
      tactical_role: "creative_forward",
      match_log: [
        {
          round_number: 1,
          match_id: "qsl-2026-27-r01-al-sadd-al-duhail",
          kickoff_utc: "2026-08-10T17:00:00Z",
          opponent_id: "al-duhail",
          opponent_short_name: DUHAIL.short_name,
          is_home: true,
          team_goals: 3,
          opponent_goals: 1,
          result: "W",
          started: true,
          minutes_played: 90,
          goals: 2,
          assists: 1,
          key_passes: 5,
          shots: 4,
          tackles: 0,
          rating: 9.4,
        },
      ],
    };

    render(
      <LanguageProvider>
        <PlayerProfileClient
          player={enriched}
          club={SADD}
          cohortSize={79}
          clubLookup={{ "al-duhail": DUHAIL, "al-sadd": SADD }}
          similarLookup={{}}
        />
      </LanguageProvider>,
    );

    expect(screen.getByTestId("player-tactical-role-badge")).toHaveTextContent(
      "Chance-creating forward",
    );
    expect(screen.getByTestId("player-match-log-section")).toBeInTheDocument();
    expect(screen.getByText("3–1")).toBeInTheDocument();
    expect(screen.getByText("9.40")).toBeInTheDocument();

    const shortlistBtn = screen.getByRole("button", {
      name: "+ Add to shortlist",
    });
    expect(shortlistBtn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(shortlistBtn);
    expect(
      screen.getByRole("button", { name: "Saved in shortlist" }),
    ).toHaveAttribute("aria-pressed", "true");
  });
});
