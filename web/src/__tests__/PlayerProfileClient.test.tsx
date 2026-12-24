import React from "react";
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  LanguageProvider,
  LOCALE_STORAGE_KEY,
} from "@/components/LanguageProvider";
import { PlayerProfileClient } from "@/components/PlayerProfileClient";
import type { ClubRef, PlayerStat } from "@/lib/types";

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
  assists_per_90: 0.75,
  gi_per_90: 1.76,
  sub_goals: 0,
  sub_assists: 0,
  sub_goal_involvements: 0,
  avg_rating: 8.87,
  key_passes_per_90: 5.03,
  tackles_per_90: 0,
  shots_per_90: 2.93,
  duels_won_per_90: 2.26,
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
  });

  it("renders header, club link, pizza chart, and interactive similarity tabs", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "fr");
    render(
      <LanguageProvider>
        <PlayerProfileClient
          player={PLAYER}
          club={SADD}
          cohortSize={79}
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
    expect(screen.getByText("Local QAT")).toBeInTheDocument();
    expect(screen.getByText(/Niveau face aux attaquants/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Riyad Mahrez" }).getAttribute("href")).toMatch(
      /^\/player\/331904\/?$/,
    );

    fireEvent.click(screen.getByRole("tab", { name: /Remplaçants Locaux QAT/ }));
    expect(screen.getByRole("link", { name: "Edmilson Junior" }).getAttribute("href")).toMatch(
      /^\/player\/375133\/?$/,
    );
    expect(screen.getByText("91.3%")).toBeInTheDocument();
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
    expect(screen.getByText(/pas calculé pour les gardiens/)).toBeInTheDocument();
    expect(screen.getByText(/Aucun profil comparable/)).toBeInTheDocument();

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
    expect(screen.getByText(/Moins de 180 minutes jouées/)).toBeInTheDocument();
    expect(screen.getAllByText("N/A").length).toBeGreaterThanOrEqual(1);
  });
});
