import { describe, expect, it } from "vitest";
import {
  layoutTeam,
  PITCH_HEIGHT,
  PITCH_WIDTH,
  shortName,
} from "@/lib/pitch";
import type { MatchLineupPlayer } from "@/lib/types";

function makeXI(prefix: string): MatchLineupPlayer[] {
  const specs: Array<[number, number, string]> = [
    [1, 50, "GK"],
    [2, 0, "LB"],
    [2, 33, "LCB"],
    [2, 66, "RCB"],
    [2, 100, "RB"],
    [3, 25, "LDM"],
    [3, 75, "RDM"],
    [4, 0, "LW"],
    [4, 50, "CAM"],
    [4, 100, "RW"],
    [5, 50, "ST"],
  ];
  return specs.map(([line, side, role], idx) => ({
    player_id: `${prefix}-${idx}`,
    name: `${prefix} ${role}`,
    category: idx % 3 === 0 ? "local" : idx % 3 === 1 ? "talented" : "foreign",
    jersey_number: idx + 1,
    position_line: line,
    field_side: side,
    rating: 6.5 + (idx === 10 ? 2.1 : 0),
    goals: idx === 10 ? 1 : 0,
    assists: 0,
    minutes_played: 90,
  }));
}

describe("pitch layout helpers", () => {
  it("positions 11v11 home (bottom half) and away (mirrored top half) inside bounds", () => {
    const home = layoutTeam(makeXI("H"), "home", "4-2-3-1", ["H-10"]);
    const away = layoutTeam(makeXI("A"), "away", "4-2-3-1", []);

    expect(home).toHaveLength(11);
    expect(away).toHaveLength(11);

    for (const p of [...home, ...away]) {
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(PITCH_WIDTH);
      expect(p.y).toBeGreaterThan(0);
      expect(p.y).toBeLessThan(PITCH_HEIGHT);
    }

    // Home GK is near bottom; Home ST is higher up (smaller y) but still in bottom half.
    expect(home[0].y).toBeGreaterThan(home[10].y);
    expect(home[10].y).toBeGreaterThan(PITCH_HEIGHT / 2);

    // Away GK is near top; Away ST is lower down (larger y) but still in top half.
    expect(away[0].y).toBeLessThan(away[10].y);
    expect(away[10].y).toBeLessThan(PITCH_HEIGHT / 2);

    // Mirror check: home LB (field_side=0) is left of RB (field_side=100);
    // away LB (field_side=0) is mirrored right of away RB (field_side=100).
    expect(home[1].x).toBeLessThan(home[4].x);
    expect(away[1].x).toBeGreaterThan(away[4].x);

    expect(home[10].isBestRating).toBe(true);
    expect(home[0].isBestRating).toBe(false);
  });

  it("preserves a 10-starter team without fabricating an 11th player", () => {
    const ten = makeXI("L").slice(0, 10);
    const positioned = layoutTeam(ten, "away", "4-5-1", []);
    expect(positioned).toHaveLength(10);
  });

  it("falls back to formation string when position_line is missing", () => {
    const bare = makeXI("F").map((p) => ({
      ...p,
      position_line: null,
      field_side: null,
    }));
    const positioned = layoutTeam(bare, "home", "4-2-3-1", []);
    expect(positioned).toHaveLength(11);
    const ys = new Set(positioned.map((p) => Math.round(p.y)));
    expect(ys.size).toBe(5); // GK + 4-2-3-1
  });

  it("formats short names keeping Arabic and Latin particles compact", () => {
    expect(shortName("Bruno Tabata")).toBe("Tabata");
    expect(shortName("Khalid Abdulwahed Al-Obaidly")).toBe("Al-Obaidly");
    expect(shortName("João Pedro dos Santos")).toBe("dos Santos");
    expect(shortName("Gregore")).toBe("Gregore");
    expect(shortName("Naif Al Hadhrami")).toBe("Al Hadhrami");
  });
});
