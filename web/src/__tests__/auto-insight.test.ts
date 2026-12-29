import { describe, expect, it } from "vitest";
import {
  computePlayerPairSimilarity,
  computeTeamOfTheSeason,
  formatSeasonRoundFooter,
  generateClubCompareInsight,
  generateMatchInsight,
  generatePlayerCardInsight,
  generatePlayerDuelInsight,
  generateTeamOfSeasonInsight,
  generateYouthObservatoryInsight,
  getAdaptiveFontSize,
} from "@/lib/auto-insight";
import { formatIntervalPanelTitle, type CompareClubVM } from "@/lib/compare";
import type { ClubProfile, ClubRef, LeagueYouthSummary, Locale, MatchCard, PlayerStat } from "@/lib/types";

const LOCALES: readonly Locale[] = ["ar", "en", "fr"];

const RAYYAN: ClubRef = {
  id: "al-rayyan",
  name: { ar: "الريان", en: "Al-Rayyan", fr: "Al-Rayyan" },
  short_name: { ar: "ريان", en: "RAY", fr: "RAY" },
  logo_url: "/logos/al-rayyan.png",
};

const DUHAIL: ClubRef = {
  id: "al-duhail",
  name: { ar: "الدحيل", en: "Al-Duhail", fr: "Al-Duhail" },
  short_name: { ar: "دحيل", en: "DUH", fr: "DUH" },
  logo_url: "/logos/al-duhail.png",
};

const SAMPLE_MATCH: MatchCard = {
  match_id: "qsl-2026-27-r05-al-rayyan-al-duhail",
  round_number: 5,
  kickoff_utc: "2026-10-01T17:00:00Z",
  status: "finished",
  stadium: { ar: "استاد أحمد بن علي", en: "Ahmad Bin Ali Stadium", fr: "Stade Ahmad Bin Ali" },
  home_team: RAYYAN,
  away_team: DUHAIL,
  score: { home: 2, away: 1, winner: "home" },
  xg: {
    available: true,
    home: 2.15,
    away: 1.05,
    diff_home: 1.1,
    goals_minus_xg_home: -0.15,
    goals_minus_xg_away: -0.05,
  },
  expected_outcome: {
    win_prob_home: 0.64,
    draw_prob: 0.21,
    win_prob_away: 0.15,
    xpts_home: 2.13,
    xpts_away: 0.66,
  },
  stats: {
    shots_home: 16,
    shots_away: 11,
    shots_on_target_home: 6,
    shots_on_target_away: 4,
    possession_home: 42.0,
    possession_away: 58.0,
    field_tilt_home_pct: 48.2,
    field_tilt_away_pct: 51.8,
  },
  goals: [],
  qfa_quota_match: { available: false, home: null, away: null },
};

const CLUB_A: CompareClubVM = {
  club_id: "al-rayyan",
  name: RAYYAN.name,
  short_name: RAYYAN.short_name,
  logo_url: RAYYAN.logo_url,
  rank: 1,
  points: 28,
  played: 12,
  goal_difference: 15,
  expected_rank: 2,
  xpts: 22.4,
  points_minus_xpts: 5.6,
  form: ["W", "W", "D", "W", "W"],
  goal_events_matches_available: 12,
  intervals: [],
  qfa: {
    quota_minutes_share_pct: 61,
    quota_gi_share_pct: 70,
    foreign_min_pct: 49,
    talented_min_pct: 12,
    local_min_pct: 39,
  },
  bench: null,
  gameState: null,
  tactical: {
    cleanSheets: 5,
    bigChancesPerMatch: 3.5,
    passesFinalThirdPerMatch: 72.1,
    fieldTiltPct: 51.0,
    ppdaProxy: 9.4,
  },
  homeAway: null,
  forecast: {
    projected_points_mean: 42.4,
    title_prob_pct: 51.8,
    fdr_next_5: 1.8,
  },
  youth: {
    u23MinutesSharePct: 11.1,
    u23LocalMinutesSharePct: 1.6,
    avgSquadAge: 27.7,
  },
  topPlayers: [],
};

const CLUB_B: CompareClubVM = {
  ...CLUB_A,
  club_id: "al-duhail",
  name: DUHAIL.name,
  short_name: DUHAIL.short_name,
  logo_url: DUHAIL.logo_url,
  rank: 2,
  points: 25,
  expected_rank: 1,
  xpts: 25.8,
  points_minus_xpts: -0.8,
  tactical: {
    cleanSheets: 4,
    bigChancesPerMatch: 3.1,
    passesFinalThirdPerMatch: 84.5,
    fieldTiltPct: 60.4,
    ppdaProxy: 8.1,
  },
  forecast: {
    projected_points_mean: 39.2,
    title_prob_pct: 31.0,
    fdr_next_5: 2.3,
  },
};

function makePlayer(overrides: Partial<PlayerStat>): PlayerStat {
  return {
    player_id: "p1",
    name: "Player One",
    name_ar: "لاعب واحد",
    club_id: "al-rayyan",
    club_name: RAYYAN.name,
    category: "local",
    position_group: "MID",
    matches_played: 10,
    starts: 10,
    sub_appearances: 0,
    minutes_played: 900,
    goals: 3,
    assists: 4,
    goal_involvements: 7,
    goals_per_90: 0.3,
    npg_per_90: 0.3,
    assists_per_90: 0.4,
    gi_per_90: 0.7,
    shot_conversion_pct: 18.5,
    avg_rating: 7.45,
    avg_pass_accuracy: 84.2,
    key_passes_per_90: 2.6,
    tackles_per_90: 0.6,
    interceptions_per_90: 0.4,
    dribbles_won_per_90: 1.4,
    duels_won_per_90: 4.1,
    shots_per_90: 1.8,
    passes_completed_per_90: 42.0,
    sub_goals: 0,
    sub_assists: 0,
    sub_goal_involvements: 0,
    percentiles: {
      goals_per_90: 70,
      assists_per_90: 85,
      key_passes_per_90: 92,
      shots_per_90: 65,
      tackles_per_90: 20,
      avg_rating: 82,
      duels_won_per_90: 55,
    },
    ...overrides,
  };
}

describe("Auto-Insight, abbreviations, and deterministic Team of the Season helpers", () => {
  it("formats 15-min interval titles with real club abbreviations instead of A/B across AR/EN/FR", () => {
    expect(formatIntervalPanelTitle("RAY", "DUH", "fr")).toBe("RAY marque / DUH encaisse");
    expect(formatIntervalPanelTitle("RAY", "DUH", "en")).toBe("RAY scores / DUH concedes");
    expect(formatIntervalPanelTitle("ريان", "دحيل", "ar")).toBe("ريان يسجل / دحيل يستقبل");
  });

  it("generates factual sqxG vs possession match insight with zero em-dashes across AR/EN/FR", () => {
    for (const locale of LOCALES) {
      const text = generateMatchInsight(SAMPLE_MATCH, locale);
      expect(text).toContain("sqxG");
      expect(text).not.toContain("\u2014");
      expect(text).not.toContain("--");
      expect(text).toContain(locale === "ar" ? "الريان" : "Al-Rayyan");
      expect(text).toContain("58.0%");
    }

    // Edge case: match without xG falls back gracefully without fabricating sqxG
    const noXgMatch: MatchCard = {
      ...SAMPLE_MATCH,
      xg: {
        available: false,
        home: null,
        away: null,
        diff_home: null,
        goals_minus_xg_home: null,
        goals_minus_xg_away: null,
      },
      stats: undefined,
    };
    const fallbackFr = generateMatchInsight(noXgMatch, "fr");
    expect(fallbackFr).not.toContain("sqxG");
    expect(fallbackFr).toContain("Al-Rayyan");
  });

  it("generates factual club comparison insight highlighting points vs xPTS divergence", () => {
    for (const locale of LOCALES) {
      const text = generateClubCompareInsight(CLUB_A, CLUB_B, locale);
      expect(text).toContain("xPTS");
      expect(text).not.toContain("\u2014");
      expect(text).toContain(locale === "ar" ? "الريان" : "Al-Rayyan");
      expect(text).toContain(locale === "ar" ? "الدحيل" : "Al-Duhail");
    }
  });

  it("generates factual player duel insight contrasting creation vs ball recovery and computes same-position similarity", () => {
    const creator = makePlayer({
      player_id: "pA",
      name: "Akram Afif",
      name_ar: "أكرم عفيف",
      key_passes_per_90: 3.2,
      tackles_per_90: 0.2,
      interceptions_per_90: 0.2,
    });
    const ballWinner = makePlayer({
      player_id: "pB",
      name: "Karim Boudiaf",
      name_ar: "كريم بوضياف",
      key_passes_per_90: 0.7,
      tackles_per_90: 2.8,
      interceptions_per_90: 1.6,
      percentiles: {
        goals_per_90: 30,
        assists_per_90: 40,
        key_passes_per_90: 35,
        shots_per_90: 25,
        tackles_per_90: 94,
        avg_rating: 76,
        duels_won_per_90: 88,
      },
    });

    for (const locale of LOCALES) {
      const duel = generatePlayerDuelInsight(creator, ballWinner, locale);
      expect(duel).not.toContain("\u2014");
      expect(duel).toContain(locale === "ar" ? "أكرم عفيف" : "Akram Afif");
      expect(duel).toContain(locale === "ar" ? "كريم بوضياف" : "Karim Boudiaf");

      const card = generatePlayerCardInsight(
        creator,
        locale === "ar" ? "الريان" : "Al-Rayyan",
        locale,
      );
      expect(card).not.toContain("\u2014");
      expect(card).toContain(locale === "ar" ? "أكرم عفيف" : "Akram Afif");
    }

    const sim = computePlayerPairSimilarity(creator, ballWinner);
    expect(sim).not.toBeNull();
    expect(sim!.stylePct).toBeGreaterThanOrEqual(0);
    expect(sim!.stylePct).toBeLessThanOrEqual(100);
    expect(sim!.levelPct).toBeGreaterThanOrEqual(0);
    expect(sim!.levelPct).toBeLessThanOrEqual(100);

    // Different position groups return null similarity
    const gk = makePlayer({ player_id: "gk1", position_group: "GK" });
    expect(computePlayerPairSimilarity(creator, gk)).toBeNull();
  });

  it("computes deterministic 1-4-3-3 Team of the Season filtering <180 min and ranking by avg_rating", () => {
    const pool: PlayerStat[] = [
      // Under 180 min — must be excluded despite 9.9 rating
      makePlayer({ player_id: "ineligible", name: "Short Sub", position_group: "FWD", minutes_played: 90, avg_rating: 9.9 }),
      makePlayer({ player_id: "gk1", name: "Keeper Best", name_ar: "أفضل حارس", position_group: "GK", avg_rating: 7.8 }),
      makePlayer({ player_id: "gk2", name: "Keeper Second", position_group: "GK", avg_rating: 7.2 }),
      ...Array.from({ length: 5 }, (_, i) =>
        makePlayer({ player_id: `def${i}`, name: `Def ${i}`, position_group: "DEF", avg_rating: 7.9 - i * 0.1 }),
      ),
      ...Array.from({ length: 4 }, (_, i) =>
        makePlayer({ player_id: `mid${i}`, name: `Mid ${i}`, position_group: "MID", avg_rating: 8.1 - i * 0.1 }),
      ),
      ...Array.from({ length: 4 }, (_, i) =>
        makePlayer({
          player_id: `fwd${i}`,
          name: i === 0 ? "Akram Afif" : `Fwd ${i}`,
          name_ar: i === 0 ? "أكرم عفيف" : `مهاجم ${i}`,
          position_group: "FWD",
          avg_rating: 8.9 - i * 0.2,
        }),
      ),
    ];

    const xi = computeTeamOfTheSeason(pool, [RAYYAN, DUHAIL], 180);
    expect(xi.formation).toBe("4-3-3");
    expect(xi.starters).toHaveLength(11);
    expect(xi.starters.filter((s) => s.slotGroup === "GK")).toHaveLength(1);
    expect(xi.starters.filter((s) => s.slotGroup === "DEF")).toHaveLength(4);
    expect(xi.starters.filter((s) => s.slotGroup === "MID")).toHaveLength(3);
    expect(xi.starters.filter((s) => s.slotGroup === "FWD")).toHaveLength(3);
    expect(xi.starters.some((s) => s.player.player_id === "ineligible")).toBe(false);
    expect(xi.topRated?.player.player_id).toBe("fwd0");

    for (const locale of LOCALES) {
      const headline = generateTeamOfSeasonInsight(xi, locale);
      expect(headline).not.toContain("\u2014");
      expect(headline).toContain(locale === "ar" ? "أكرم عفيف" : "Akram Afif");
    }
  });

  it("generates Youth Observatory insight, adaptive font sizes, and season/round footers", () => {
    const clubs: ClubProfile[] = [
      {
        club_id: "al-rayyan",
        name: RAYYAN.name,
        short_name: RAYYAN.short_name,
        summary: {
          rank: 1,
          expected_rank: 1,
          played: 12,
          points: 28,
          xpts: 24,
          goals_for: 22,
          goals_against: 9,
          xg_for: 20,
          xg_against: 10,
          attack_goals_minus_xg: 2,
          defense_goals_minus_xg: 1,
        },
        goal_events_matches_available: 12,
        goal_intervals: [],
        qfa_quota: {
          matches_with_lineups: 12,
          total_minutes: 1000,
          total_goal_involvements: 20,
          by_category: {
            foreign: { unique_players: 5, appearances: 50, minutes_played: 500, minutes_share_pct: 50, goals: 10, assists: 5, goal_involvements: 15, goal_involvements_share_pct: 75 },
            talented: { unique_players: 2, appearances: 10, minutes_played: 100, minutes_share_pct: 10, goals: 1, assists: 1, goal_involvements: 2, goal_involvements_share_pct: 10 },
            local: { unique_players: 5, appearances: 40, minutes_played: 400, minutes_share_pct: 40, goals: 2, assists: 1, goal_involvements: 3, goal_involvements_share_pct: 15 },
          },
          quota_group_vs_local: {
            foreign_plus_talented: { unique_players: 7, appearances: 60, minutes_played: 600, minutes_share_pct: 60, goals: 11, assists: 6, goal_involvements: 17, goal_involvements_share_pct: 85 },
            local: { unique_players: 5, appearances: 40, minutes_played: 400, minutes_share_pct: 40, goals: 2, assists: 1, goal_involvements: 3, goal_involvements_share_pct: 15 },
          },
          quota_usage: { max_foreign_in_match: 5, max_talented_in_match: 2, foreign_cap: 5, talented_cap: 2 },
        },
        youth_development: {
          u23_unique_players: 6,
          u23_local_players: 4,
          u23_minutes: 2500,
          u23_local_minutes: 1800,
          u23_minutes_share_pct: 22.5,
          u23_local_minutes_share_pct: 16.4,
          u23_goals: 3,
          u23_assists: 4,
          u23_goal_involvements: 7,
          avg_squad_age: 24.8,
        },
      },
    ];
    const summary: LeagueYouthSummary = {
      u23_cutoff_birth_year: 2003,
      players_with_birth_year: 260,
      total_u23_players: 58,
      total_u23_local_players: 34,
      u23_minutes_share_pct: 14.2,
      u23_local_minutes_share_pct: 8.6,
      u23_goal_involvements: 29,
    };

    for (const locale of LOCALES) {
      const yText = generateYouthObservatoryInsight(clubs, summary, locale);
      expect(yText).toContain("16.4%");
      expect(yText).not.toContain("\u2014");
    }

    expect(getAdaptiveFontSize("Al-Sadd", 40, 24, 10)).toBe(40);
    expect(getAdaptiveFontSize("Al-Shahaniya SC", 40, 24, 10)).toBeLessThan(40);
    expect(getAdaptiveFontSize("Very Very Long Club Name", 40, 24, 10)).toBeGreaterThanOrEqual(24);

    expect(formatSeasonRoundFooter("fr", 12)).toBe("QSL 2026-2027 · Journée 12");
    expect(formatSeasonRoundFooter("en", 12)).toBe("QSL 2026-2027 · Round 12");
    expect(formatSeasonRoundFooter("ar", 12)).toBe("دوري نجوم قطر 2026-2027 · الجولة 12");
  });
});
