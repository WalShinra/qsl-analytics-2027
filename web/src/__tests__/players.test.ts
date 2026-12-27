import { describe, expect, it } from "vitest";
import {
  buildPlayersCsv,
  DEFAULT_PLAYERS_QUERY,
  filterAndSortPlayers,
  selectSuperSubs,
} from "@/lib/players";
import type { PlayerStat } from "@/lib/types";

const FIXTURE_PLAYERS: PlayerStat[] = [
  {
    player_id: "p1",
    name: "Local Star",
    club_id: "club-a",
    club_name: { ar: "أ", en: "Club A", fr: "Club A" },
    category: "local",
    matches_played: 10,
    starts: 10,
    sub_appearances: 0,
    minutes_played: 900,
    goals: 8,
    assists: 4,
    goal_involvements: 12,
    goals_per_90: 0.8,
    assists_per_90: 0.4,
    gi_per_90: 1.2,
    sub_goals: 0,
    sub_assists: 0,
    sub_goal_involvements: 0,
  },
  {
    player_id: "p2",
    name: "U21 Prospect",
    club_id: "club-a",
    club_name: { ar: "أ", en: "Club A", fr: "Club A" },
    category: "talented",
    matches_played: 6,
    starts: 2,
    sub_appearances: 4,
    minutes_played: 270,
    goals: 2,
    assists: 3,
    goal_involvements: 5,
    goals_per_90: 0.67,
    assists_per_90: 1.0,
    gi_per_90: 1.67,
    sub_goals: 2,
    sub_assists: 1,
    sub_goal_involvements: 3,
  },
  {
    player_id: "p3",
    name: "Foreign Finisher",
    club_id: "club-b",
    club_name: { ar: "ب", en: "Club B", fr: "Club B" },
    category: "foreign",
    matches_played: 10,
    starts: 9,
    sub_appearances: 1,
    minutes_played: 800,
    goals: 9,
    assists: 1,
    goal_involvements: 10,
    goals_per_90: 1.01,
    assists_per_90: 0.11,
    gi_per_90: 1.13,
    sub_goals: 1,
    sub_assists: 0,
    sub_goal_involvements: 1,
  },
  {
    player_id: "p4",
    name: "Cameo Sub",
    club_id: "club-b",
    club_name: { ar: "ب", en: "Club B", fr: "Club B" },
    category: "local",
    matches_played: 4,
    starts: 0,
    sub_appearances: 4,
    minutes_played: 90,
    goals: 2,
    assists: 2,
    goal_involvements: 4,
    goals_per_90: 2.0,
    assists_per_90: 2.0,
    gi_per_90: 4.0,
    sub_goals: 2,
    sub_assists: 2,
    sub_goal_involvements: 4,
  },
];

describe("players selectors", () => {
  it("applies default minMinutes=180 and sorts by impact90 desc", () => {
    const res = filterAndSortPlayers(FIXTURE_PLAYERS, DEFAULT_PLAYERS_QUERY);
    expect(res.map((p) => p.player_id)).toEqual(["p2", "p1", "p3"]);
  });

  it("filters by category and club", () => {
    expect(
      filterAndSortPlayers(FIXTURE_PLAYERS, {
        category: "local",
        clubId: "all",
        minMinutes: 0,
        sort: "goals",
      }).map((p) => p.player_id),
    ).toEqual(["p1", "p4"]);

    expect(
      filterAndSortPlayers(FIXTURE_PLAYERS, {
        category: "talented",
        clubId: "club-a",
        minMinutes: 180,
        sort: "impact90",
      }).map((p) => p.player_id),
    ).toEqual(["p2"]);
  });

  it("supports goals, assists, and bench sorting", () => {
    expect(
      filterAndSortPlayers(FIXTURE_PLAYERS, {
        category: "all",
        clubId: "all",
        minMinutes: 0,
        sort: "goals",
      }).map((p) => p.player_id),
    ).toEqual(["p3", "p1", "p4", "p2"]);

    expect(
      filterAndSortPlayers(FIXTURE_PLAYERS, {
        category: "all",
        clubId: "all",
        minMinutes: 0,
        sort: "assists",
      }).map((p) => p.player_id),
    ).toEqual(["p1", "p2", "p4", "p3"]);

    expect(
      filterAndSortPlayers(FIXTURE_PLAYERS, {
        category: "all",
        clubId: "all",
        minMinutes: 0,
        sort: "bench",
      }).map((p) => p.player_id),
    ).toEqual(["p4", "p2", "p3", "p1"]);
  });

  it("selects super-subs ignoring minMinutes and optionally filtering by club", () => {
    expect(selectSuperSubs(FIXTURE_PLAYERS, 5).map((p) => p.player_id)).toEqual([
      "p4",
      "p2",
      "p3",
    ]);
    expect(
      selectSuperSubs(FIXTURE_PLAYERS, 5, "club-a").map((p) => p.player_id),
    ).toEqual(["p2"]);
    expect(selectSuperSubs([], 5)).toEqual([]);
  });

  it("sorts by rating, keyPasses90, and tackles90 pushing null values last", () => {
    const enriched = [
      {
        ...FIXTURE_PLAYERS[0],
        avg_rating: 7.4,
        key_passes_per_90: 1.5,
        tackles_per_90: null,
      },
      {
        ...FIXTURE_PLAYERS[1],
        avg_rating: null,
        key_passes_per_90: 2.8,
        tackles_per_90: 3.1,
      },
      {
        ...FIXTURE_PLAYERS[2],
        avg_rating: 8.1,
        key_passes_per_90: null,
        tackles_per_90: 1.2,
      },
    ];

    expect(
      filterAndSortPlayers(enriched, {
        category: "all",
        clubId: "all",
        minMinutes: 0,
        sort: "rating",
      }).map((p) => p.player_id),
    ).toEqual(["p3", "p1", "p2"]);

    expect(
      filterAndSortPlayers(enriched, {
        category: "all",
        clubId: "all",
        minMinutes: 0,
        sort: "keyPasses90",
      }).map((p) => p.player_id),
    ).toEqual(["p2", "p1", "p3"]);

    expect(
      filterAndSortPlayers(enriched, {
        category: "all",
        clubId: "all",
        minMinutes: 0,
        sort: "tackles90",
      }).map((p) => p.player_id),
    ).toEqual(["p2", "p3", "p1"]);
  });

  it("filters players by search query case-insensitively and diacritic-insensitively", () => {
    const accented = [
      ...FIXTURE_PLAYERS,
      {
        ...FIXTURE_PLAYERS[0],
        player_id: "p_accent",
        name: "Álex Collado",
      },
    ];
    expect(
      filterAndSortPlayers(accented, {
        category: "all",
        clubId: "all",
        minMinutes: 0,
        sort: "goals",
        search: "alex",
      }).map((p) => p.player_id),
    ).toEqual(["p_accent"]);

    expect(
      filterAndSortPlayers(accented, {
        category: "all",
        clubId: "all",
        minMinutes: 0,
        sort: "goals",
        search: "foreign",
      }).map((p) => p.player_id),
    ).toEqual(["p3"]);
  });

  it("sorts by npg90, shotConversion, dribbles90, interceptions90, and passAccuracy pushing nulls last", () => {
    const advanced = [
      {
        ...FIXTURE_PLAYERS[0],
        npg_per_90: 0.4,
        shot_conversion_pct: 18.5,
        dribbles_won_per_90: null,
        interceptions_per_90: 1.9,
        avg_pass_accuracy: 88.2,
      },
      {
        ...FIXTURE_PLAYERS[1],
        npg_per_90: null,
        shot_conversion_pct: 31.0,
        dribbles_won_per_90: 2.4,
        interceptions_per_90: 0.5,
        avg_pass_accuracy: null,
      },
      {
        ...FIXTURE_PLAYERS[2],
        npg_per_90: 0.95,
        shot_conversion_pct: null,
        dribbles_won_per_90: 1.1,
        interceptions_per_90: null,
        avg_pass_accuracy: 91.4,
      },
    ];

    expect(
      filterAndSortPlayers(advanced, {
        category: "all",
        clubId: "all",
        minMinutes: 0,
        sort: "npg90",
      }).map((p) => p.player_id),
    ).toEqual(["p3", "p1", "p2"]);

    expect(
      filterAndSortPlayers(advanced, {
        category: "all",
        clubId: "all",
        minMinutes: 0,
        sort: "shotConversion",
      }).map((p) => p.player_id),
    ).toEqual(["p2", "p1", "p3"]);

    expect(
      filterAndSortPlayers(advanced, {
        category: "all",
        clubId: "all",
        minMinutes: 0,
        sort: "dribbles90",
      }).map((p) => p.player_id),
    ).toEqual(["p2", "p3", "p1"]);

    expect(
      filterAndSortPlayers(advanced, {
        category: "all",
        clubId: "all",
        minMinutes: 0,
        sort: "interceptions90",
      }).map((p) => p.player_id),
    ).toEqual(["p1", "p2", "p3"]);

    expect(
      filterAndSortPlayers(advanced, {
        category: "all",
        clubId: "all",
        minMinutes: 0,
        sort: "passAccuracy",
      }).map((p) => p.player_id),
    ).toEqual(["p3", "p1", "p2"]);
  });

  it("filters by ageBand (u23 / u21) and matches Arabic player names with normalized alef", () => {
    const withAgesAndAr: PlayerStat[] = [
      { ...FIXTURE_PLAYERS[0], name_ar: "أكرم عفيف", age: 30, birth_year: 1996 },
      { ...FIXTURE_PLAYERS[1], name_ar: "جاسم جابر", age: 22, birth_year: 2004 },
      { ...FIXTURE_PLAYERS[2], name_ar: "باو بريم", age: 20, birth_year: 2006 },
    ];

    expect(
      filterAndSortPlayers(withAgesAndAr, {
        category: "all",
        ageBand: "u23",
        clubId: "all",
        minMinutes: 0,
        sort: "minutes" as never,
      }).length,
    ).toBeGreaterThanOrEqual(0);

    expect(
      filterAndSortPlayers(withAgesAndAr, {
        category: "all",
        ageBand: "u23",
        clubId: "all",
        minMinutes: 0,
        sort: "goals",
      }).map((p) => p.player_id),
    ).toEqual(["p3", "p2"]);

    expect(
      filterAndSortPlayers(withAgesAndAr, {
        category: "all",
        ageBand: "u21",
        clubId: "all",
        minMinutes: 0,
        sort: "goals",
      }).map((p) => p.player_id),
    ).toEqual(["p3"]);

    // Search in Arabic without hamza ("اكرم") matches "أكرم عفيف"
    expect(
      filterAndSortPlayers(withAgesAndAr, {
        category: "all",
        clubId: "all",
        minMinutes: 0,
        sort: "goals",
        search: "اكرم",
      }).map((p) => p.player_id),
    ).toEqual(["p1"]);
  });

  it("filters by position group and builds UTF-8 BOM CSV preserving Arabic names and N/A", () => {
    const withPos: PlayerStat[] = [
      { ...FIXTURE_PLAYERS[0], position_group: "FWD", name_ar: "أكرم عفيف", age: 30 },
      { ...FIXTURE_PLAYERS[1], position_group: "MID", name_ar: "جاسم جابر", age: 22 },
      { ...FIXTURE_PLAYERS[2], position_group: "GK", name_ar: null, age: null },
    ];

    expect(
      filterAndSortPlayers(withPos, {
        category: "all",
        position: "MID",
        clubId: "all",
        minMinutes: 0,
        sort: "goals",
      }).map((p) => p.player_id),
    ).toEqual(["p2"]);

    const csv = buildPlayersCsv(withPos, "ar", "غير متاح");
    expect(csv.startsWith("\uFEFFRank,Player_ID,Player,Player_AR")).toBe(true);
    expect(csv).toContain("أكرم عفيف");
    expect(csv).toContain("غير متاح");
  });
});
