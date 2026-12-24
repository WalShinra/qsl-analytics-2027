import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { toPng } from "html-to-image";
import {
  LanguageProvider,
  LOCALE_STORAGE_KEY,
} from "@/components/LanguageProvider";
import { PlayerProfileClient } from "@/components/PlayerProfileClient";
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
    await waitFor(() => {
      expect(toPng).toHaveBeenCalledTimes(1);
    });
    expect(vi.mocked(toPng).mock.calls[0][1]).toMatchObject({
      width: 1080,
      height: 1350,
      canvasWidth: 1080,
      canvasHeight: 1350,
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
});
