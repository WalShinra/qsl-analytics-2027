import { describe, expect, it } from "vitest";
import {
  buildAxisScale,
  buildMatrixPoints,
  projectPoint,
  resolveCollisions,
  resolveLeagueMean,
} from "@/lib/tacticalMatrix";
import type { ClubProfile } from "@/lib/types";

function makeClub(
  id: string,
  xgFor: number | null,
  xgAgainst: number | null,
  poss: number | null = 50,
  passes: number | null = 70,
  fieldTilt: number | null = 52,
  ppda: number | null = 10.5,
): ClubProfile {
  return {
    club_id: id,
    name: { ar: id, en: id, fr: id },
    short_name: { ar: id.slice(0, 3), en: id.slice(0, 3).toUpperCase(), fr: id.slice(0, 3).toUpperCase() },
    logo_url: `/logos/${id}.png`,
    xg_for_per_match: xgFor,
    xg_against_per_match: xgAgainst,
    avg_possession: poss,
    passes_final_third_per_match: passes,
    field_tilt_pct: fieldTilt,
    ppda_proxy: ppda,
    summary: {
      rank: 1,
      expected_rank: 1,
      played: 10,
      points: 20,
      xpts: 18,
      goals_for: 15,
      goals_against: 10,
      xg_for: xgFor !== null ? xgFor * 10 : null,
      xg_against: xgAgainst !== null ? xgAgainst * 10 : null,
      attack_goals_minus_xg: 0,
      defense_goals_minus_xg: 0,
    },
    goal_events_matches_available: 10,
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

describe("tacticalMatrix helpers", () => {
  it("excludes clubs with null X or Y values instead of defaulting to zero", () => {
    const { points, excluded } = buildMatrixPoints(
      [makeClub("al-sadd", 2.6, 1.79), makeClub("missing", null, 1.5), makeClub("missing-y", 1.8, null)],
      "efficiency",
    );
    expect(points.map((p) => p.club.club_id)).toEqual(["al-sadd"]);
    expect(excluded.map((c) => c.club_id)).toEqual(["missing", "missing-y"]);
  });

  it("inverts the Y axis in efficiency mode so lower xGA sits higher", () => {
    const rect = { left: 50, top: 20, width: 400, height: 300 };
    const xAxis = buildAxisScale([1.0, 2.6], 1.8, false);
    const yAxis = buildAxisScale([0.9, 2.4], 1.65, true);

    const bestDef = projectPoint(1.8, 0.94, xAxis, yAxis, rect);
    const worstDef = projectPoint(1.8, 2.37, xAxis, yAxis, rect);
    expect(bestDef.py).toBeLessThan(worstDef.py);
  });

  it("falls back to arithmetic mean when league_averages is absent", () => {
    const { points } = buildMatrixPoints(
      [makeClub("a", 1.0, 2.0), makeClub("b", 3.0, 1.0)],
      "efficiency",
    );
    expect(resolveLeagueMean(points, null, "efficiency")).toEqual({ x: 2, y: 1.5 });
    expect(resolveLeagueMean(points.slice(0, 1), null, "efficiency")).toEqual({ x: null, y: null });
  });

  it("separates overlapping Qatar SC / Al-Shahaniya markers deterministically within bounds", () => {
    const rect = { left: 60, top: 22, width: 600, height: 400 };
    const qsc = makeClub("qatar-sc", 1.64, 2.37);
    const shh = makeClub("al-shahaniya", 1.66, 2.23);
    const { points } = buildMatrixPoints([qsc, shh], "efficiency");
    const xAxis = buildAxisScale([1.0, 2.6], 1.82, false);
    const yAxis = buildAxisScale([0.9, 2.4], 1.82, true);
    const projected = points.map((p) => ({ ...p, ...projectPoint(p.x, p.y, xAxis, yAxis, rect) }));

    const run1 = resolveCollisions(projected, { markerWidth: 40, markerHeight: 48, rect, maxShift: 55 });
    const run2 = resolveCollisions(projected, { markerWidth: 40, markerHeight: 48, rect, maxShift: 55 });

    expect(run1).toEqual(run2);
    const distX = Math.abs(run1[0].renderX - run1[1].renderX);
    const distY = Math.abs(run1[0].renderY - run1[1].renderY);
    expect(distX >= 39 || distY >= 47).toBe(true);
    for (const m of run1) {
      expect(m.shift).toBeLessThanOrEqual(55.01);
      expect(m.renderX).toBeGreaterThanOrEqual(rect.left + 20);
      expect(m.renderX).toBeLessThanOrEqual(rect.left + rect.width - 20);
    }
  });

  it("separates identical coordinates cleanly", () => {
    const rect = { left: 40, top: 20, width: 400, height: 300 };
    const a = makeClub("club-a", 1.5, 1.5);
    const b = makeClub("club-b", 1.5, 1.5);
    const { points } = buildMatrixPoints([a, b], "efficiency");
    const projected = points.map((p) => ({ ...p, px: 200, py: 150 }));
    const resolved = resolveCollisions(projected, { markerWidth: 36, markerHeight: 44, rect });
    expect(Math.abs(resolved[0].renderX - resolved[1].renderX)).toBeGreaterThanOrEqual(35);
  });

  it("extracts field_tilt_pct and ppda_proxy in pressing mode with inverted PPDA Y axis", () => {
    const duh = makeClub("al-duhail", 2.0, 1.0, 60, 105, 64.0, 7.97);
    const low = makeClub("low-block", 1.2, 1.9, 41, 52, 38.5, 14.8);
    const missing = makeClub("missing-press", 1.4, 1.5, 48, 60, null, 11.2);

    const { points, excluded } = buildMatrixPoints([duh, low, missing], "pressing");
    expect(points.map((p) => p.club.club_id)).toEqual(["al-duhail", "low-block"]);
    expect(excluded.map((c) => c.club_id)).toEqual(["missing-press"]);
    expect(resolveLeagueMean(points, null, "pressing")).toEqual({
      x: (64.0 + 38.5) / 2,
      y: (7.97 + 14.8) / 2,
    });

    const rect = { left: 50, top: 20, width: 400, height: 300 };
    const xAxis = buildAxisScale([38.5, 64.0], 50.0, false);
    const yAxis = buildAxisScale([7.97, 14.8], 11.2, true);
    const highPressPt = projectPoint(64.0, 7.97, xAxis, yAxis, rect);
    const passivePt = projectPoint(38.5, 14.8, xAxis, yAxis, rect);
    expect(highPressPt.py).toBeLessThan(passivePt.py);
  });
});
