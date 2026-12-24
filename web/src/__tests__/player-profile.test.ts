import { describe, expect, it } from "vitest";
import {
  buildPizzaSlices,
  getScoutingState,
  playerHref,
  selectSimilarPlayers,
} from "@/lib/player-profile";
import type { PlayerStat } from "@/lib/types";

const BASE_PLAYER: PlayerStat = {
  player_id: "613844",
  name: "Akram Afif",
  club_id: "al-sadd",
  club_name: { ar: "السد", en: "Al-Sadd", fr: "Al-Sadd" },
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
    { player_id: "p1", name: "Sim One", club_id: "al-shamal", category: "foreign", similarity_pct: 95.1 },
  ],
  similar_local_u21: [
    { player_id: "p2", name: "Sim Local", club_id: "al-duhail", category: "local", similarity_pct: 89.2 },
  ],
};

describe("player-profile helpers", () => {
  it("builds player href with trailing slash for static export", () => {
    expect(playerHref("613844")).toBe("/player/613844/");
  });

  it("classifies ready, gk, and low_minutes states accurately", () => {
    expect(getScoutingState(BASE_PLAYER)).toBe("ready");
    expect(getScoutingState({ ...BASE_PLAYER, position_group: "GK" })).toBe("gk");
    expect(getScoutingState({ ...BASE_PLAYER, minutes_played: 120 })).toBe("low_minutes");
    expect(getScoutingState({ ...BASE_PLAYER, percentiles: null })).toBe("low_minutes");
  });

  it("builds 7 pizza slices and selects matching similarity tab", () => {
    const slices = buildPizzaSlices(BASE_PLAYER);
    expect(slices).toHaveLength(7);
    expect(slices[0]).toMatchObject({ key: "goals_per_90", percentile: 93, rawValue: 1.01 });
    expect(selectSimilarPlayers(BASE_PLAYER, "all")[0].name).toBe("Sim One");
    expect(selectSimilarPlayers(BASE_PLAYER, "local_u21")[0].name).toBe("Sim Local");
  });
});
