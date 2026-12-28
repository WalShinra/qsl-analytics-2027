import { describe, expect, it } from "vitest";
import {
  buildCompareDataset,
  buildIntervalRows,
  getBenchRatio,
  resolveCompareSelection,
  resolvePlayerCompareSelection,
} from "@/lib/compare";
import type { ClubsOutput, PlayersOutput, StandingsOutput } from "@/lib/types";

const STANDINGS: StandingsOutput = {
  season: "2026-2027",
  league: "Qatar Stars League",
  generated_at: "2026-12-22T12:00:00Z",
  rounds_processed: 2,
  clubs_count: 2,
  matches_finished: 2,
  matches_with_xg: 0,
  standings: [
    {
      rank: 1,
      expected_rank: null,
      rank_diff: null,
      club_id: "club-a",
      name: { ar: "ألفا", en: "Alpha", fr: "Alpha" },
      short_name: null,
      played: 2,
      won: 2,
      drawn: 0,
      lost: 0,
      goals_for: 4,
      goals_against: 1,
      goal_difference: 3,
      points: 6,
      xg_matches_played: 0,
      xg_coverage_complete: false,
      xg_for: null,
      xg_against: null,
      xg_diff: null,
      xpts: null,
      points_minus_xpts: null,
      attack_goals_minus_xg: null,
      defense_goals_minus_xg: null,
      form: ["W", "W"],
    },
    {
      rank: 2,
      expected_rank: null,
      rank_diff: null,
      club_id: "club-b",
      name: { ar: "بيتا", en: "Beta", fr: "Beta" },
      short_name: null,
      played: 1,
      won: 1,
      drawn: 0,
      lost: 0,
      goals_for: 2,
      goals_against: 1,
      goal_difference: 1,
      points: 3,
      xg_matches_played: 0,
      xg_coverage_complete: false,
      xg_for: null,
      xg_against: null,
      xg_diff: null,
      xpts: null,
      points_minus_xpts: null,
      attack_goals_minus_xg: null,
      defense_goals_minus_xg: null,
      form: ["W"],
    },
  ],
};

const emptyQuotaBucket = {
  unique_players: 0,
  appearances: 0,
  minutes_played: 0,
  minutes_share_pct: null,
  goals: 0,
  assists: 0,
  goal_involvements: 0,
  goal_involvements_share_pct: null,
};

const CLUBS: ClubsOutput = {
  season: "2026-2027",
  league: "Qatar Stars League",
  generated_at: "2026-12-22T12:00:00Z",
  qfa_quota_rule: {
    season: "2026-2027",
    max_foreign: 5,
    max_talented: 2,
    label: "5 foreign + 2 talented",
  },
  clubs_count: 2,
  clubs: [
    {
      club_id: "club-a",
      name: { ar: "ألفا", en: "Alpha", fr: "Alpha" },
      short_name: null,
      summary: {
        rank: 1,
        expected_rank: null,
        played: 2,
        points: 6,
        xpts: null,
        goals_for: 4,
        goals_against: 1,
        xg_for: null,
        xg_against: null,
        attack_goals_minus_xg: null,
        defense_goals_minus_xg: null,
      },
      goal_events_matches_available: 2,
      goal_intervals: [
        { interval: "0-15", goals_for: 2, goals_against: 0, net: 2 },
        { interval: "76-90+", goals_for: 2, goals_against: 1, net: 1 },
      ],
      qfa_quota: {
        matches_with_lineups: 2,
        total_minutes: 0,
        total_goal_involvements: 0,
        by_category: {
          foreign: { ...emptyQuotaBucket, minutes_share_pct: 50 },
          talented: { ...emptyQuotaBucket, minutes_share_pct: 10 },
          local: { ...emptyQuotaBucket, minutes_share_pct: 40 },
        },
        quota_group_vs_local: {
          foreign_plus_talented: {
            ...emptyQuotaBucket,
            minutes_share_pct: 60,
            goal_involvements_share_pct: 75,
          },
          local: {
            ...emptyQuotaBucket,
            minutes_share_pct: 40,
            goal_involvements_share_pct: 25,
          },
        },
        quota_usage: {
          max_foreign_in_match: 5,
          max_talented_in_match: 1,
          foreign_cap: 5,
          talented_cap: 2,
        },
      },
      bench_impact: {
        bench_appearances: 0,
        bench_goals: 0,
        bench_assists: 0,
        bench_goal_involvements: 0,
      },
      game_state: {
        matches_scored_first: 2,
        points_after_scoring_first: 6,
        matches_conceded_first: 0,
        points_after_conceding_first: 0,
      },
    },
    {
      club_id: "club-b",
      name: { ar: "بيتا", en: "Beta", fr: "Beta" },
      short_name: null,
      summary: {
        rank: 2,
        expected_rank: null,
        played: 1,
        points: 3,
        xpts: null,
        goals_for: 2,
        goals_against: 1,
        xg_for: null,
        xg_against: null,
        attack_goals_minus_xg: null,
        defense_goals_minus_xg: null,
      },
      goal_events_matches_available: 1,
      goal_intervals: [
        { interval: "0-15", goals_for: 1, goals_against: 1, net: 0 },
      ],
      qfa_quota: {
        matches_with_lineups: 1,
        total_minutes: 0,
        total_goal_involvements: 0,
        by_category: {
          foreign: emptyQuotaBucket,
          talented: emptyQuotaBucket,
          local: emptyQuotaBucket,
        },
        quota_group_vs_local: {
          foreign_plus_talented: emptyQuotaBucket,
          local: emptyQuotaBucket,
        },
        quota_usage: {
          max_foreign_in_match: null,
          max_talented_in_match: null,
          foreign_cap: 5,
          talented_cap: 2,
        },
      },
    },
  ],
};

const PLAYERS: PlayersOutput = {
  season: "2026-2027",
  league: "Qatar Stars League",
  generated_at: "2026-12-22T12:00:00Z",
  players_count: 3,
  players: [
    {
      player_id: "a1",
      name: "Top A",
      club_id: "club-a",
      club_name: { ar: "ألفا", en: "Alpha", fr: "Alpha" },
      category: "local",
      matches_played: 2,
      starts: 2,
      sub_appearances: 0,
      minutes_played: 180,
      goals: 3,
      assists: 1,
      goal_involvements: 4,
      goals_per_90: 1.5,
      assists_per_90: 0.5,
      gi_per_90: 2.0,
      sub_goals: 0,
      sub_assists: 0,
      sub_goal_involvements: 0,
    },
    {
      player_id: "a2",
      name: "Second A",
      club_id: "club-a",
      club_name: { ar: "ألفا", en: "Alpha", fr: "Alpha" },
      category: "talented",
      matches_played: 2,
      starts: 1,
      sub_appearances: 1,
      minutes_played: 120,
      goals: 1,
      assists: 1,
      goal_involvements: 2,
      goals_per_90: 0.75,
      assists_per_90: 0.75,
      gi_per_90: 1.5,
      sub_goals: 0,
      sub_assists: 1,
      sub_goal_involvements: 1,
    },
    {
      player_id: "a3",
      name: "Third A",
      club_id: "club-a",
      club_name: { ar: "ألفا", en: "Alpha", fr: "Alpha" },
      category: "foreign",
      matches_played: 2,
      starts: 2,
      sub_appearances: 0,
      minutes_played: 180,
      goals: 0,
      assists: 1,
      goal_involvements: 1,
      goals_per_90: 0,
      assists_per_90: 0.5,
      gi_per_90: 0.5,
      sub_goals: 0,
      sub_assists: 0,
      sub_goal_involvements: 0,
    },
  ],
};

describe("compare helpers", () => {
  it("builds dataset preserving null xPTS and guarding division by zero", () => {
    const dataset = buildCompareDataset(STANDINGS, CLUBS, PLAYERS);
    expect(dataset.clubs).toHaveLength(2);
    const [a, b] = dataset.clubs;

    expect(a.xpts).toBeNull();
    expect(a.expected_rank).toBeNull();
    expect(a.gameState?.ppmScoredFirst).toBe(3);
    expect(a.gameState?.ppmConcededFirst).toBeNull();
    expect(getBenchRatio(a.bench)).toBeNull();
    expect(a.topPlayers.map((p) => p.player_id)).toEqual(["a1", "a2"]);
    expect(a.played).not.toBe(b.played);
    expect(b.bench).toBeNull();
    expect(b.gameState).toBeNull();
  });

  it("crosses 15-minute intervals A scored vs B conceded and B scored vs A conceded", () => {
    const dataset = buildCompareDataset(STANDINGS, CLUBS, PLAYERS);
    const [a, b] = dataset.clubs;
    const rows = buildIntervalRows(a, b);
    expect(rows).toHaveLength(6);
    expect(rows[0]).toEqual({
      interval: "0-15",
      aFor: 2,
      bAgainst: 1,
      aAgainst: 0,
      bFor: 1,
    });
    expect(rows[5]).toEqual({
      interval: "76-90+",
      aFor: 2,
      bAgainst: 0,
      aAgainst: 1,
      bFor: 0,
    });
  });

  it("prevents selecting the same club twice and handles invalid params", () => {
    const dataset = buildCompareDataset(STANDINGS, CLUBS, PLAYERS);
    const same = resolveCompareSelection(dataset.clubs, "club-a", "club-a");
    expect(same.clubA?.club_id).toBe("club-a");
    expect(same.clubB?.club_id).toBe("club-b");

    const fallback = resolveCompareSelection(dataset.clubs, "unknown", "nope");
    expect(fallback.clubA?.club_id).toBe("club-a");
    expect(fallback.clubB?.club_id).toBe("club-b");
  });

  it("resolves player compare selection without duplicates and exposes tactical/homeAway fields", () => {
    const dataset = buildCompareDataset(STANDINGS, CLUBS, PLAYERS);
    expect(dataset.clubs[0].tactical.cleanSheets).toBeNull();
    expect(dataset.clubs[0].homeAway).toBeNull();
    expect(dataset.players?.length).toBe(3);

    const same = resolvePlayerCompareSelection(dataset.players!, "a1", "a1");
    expect(same.playerA?.player_id).toBe("a1");
    expect(same.playerB?.player_id).toBe("a2");

    const fallback = resolvePlayerCompareSelection(dataset.players!, "missing", "nope");
    expect(fallback.playerA?.player_id).toBe("a1");
    expect(fallback.playerB?.player_id).toBe("a2");
  });

  it("derives roundsProcessed from played/completed rounds rather than total calendar rounds_processed", () => {
    const withCompleted = buildCompareDataset(
      { ...STANDINGS, rounds_processed: 20, rounds_completed: 12 },
      CLUBS,
      PLAYERS,
    );
    expect(withCompleted.roundsProcessed).toBe(12);

    const withoutCompleted = buildCompareDataset(
      { ...STANDINGS, rounds_processed: 20 },
      CLUBS,
      PLAYERS,
    );
    expect(withoutCompleted.roundsProcessed).toBe(2);
  });
});
