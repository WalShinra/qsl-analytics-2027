import type { Locale, MatchLineupPlayer } from "@/lib/types";

export const PITCH_WIDTH = 680;
export const PITCH_HEIGHT = 1100;

const X_MIN = 0.11;
const X_MAX = 0.89;
const X_SPAN = X_MAX - X_MIN;

const DEPTH_MIN = 0.068;
const DEPTH_SPAN = 0.365;

const PARTICLES = new Set([
  "al",
  "al-",
  "el",
  "el-",
  "de",
  "da",
  "do",
  "dos",
  "das",
  "bin",
  "ben",
  "abu",
  "abdel",
  "abdul",
  "van",
  "von",
  "di",
  "la",
  "le",
  "بن",
  "أبو",
  "ابو",
  "عبد",
  "آل",
]);

export interface PositionedPlayer {
  player: MatchLineupPlayer;
  x: number;
  y: number;
  shortLabel: string;
  isBestRating: boolean;
}

function isNum(val: number | null | undefined): val is number {
  return typeof val === "number" && Number.isFinite(val);
}

function truncateLabel(label: string, maxLen = 12): string {
  const clean = label.trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

export function shortName(fullName: string): string {
  const trimmed = fullName.trim();
  if (!trimmed) return "";

  const tokens = trimmed.split(/\s+/);
  if (tokens.length === 1) {
    return truncateLabel(tokens[0]);
  }

  const last = tokens[tokens.length - 1];
  const prev = tokens[tokens.length - 2];
  const prevLower = prev.toLowerCase();

  if (PARTICLES.has(prevLower) || prevLower.endsWith("-")) {
    const combined = `${prev} ${last}`;
    if (combined.length <= 13) {
      return combined;
    }
    return truncateLabel(last);
  }

  // Handle hyphenated Arabic prefixes inside the final token, e.g. "Al-Obaidly".
  return truncateLabel(last);
}

function parseFormationRows(
  formation: string | null,
  totalPlayers: number,
): number[] {
  if (!formation) return [];
  const nums = formation
    .split(/[^0-9]+/)
    .map((part) => Number.parseInt(part, 10))
    .filter((n) => Number.isFinite(n) && n > 0);
  if (nums.length === 0) return [];
  const outfieldSum = nums.reduce((acc, n) => acc + n, 0);
  if (outfieldSum + 1 <= totalPlayers) {
    return [1, ...nums];
  }
  return nums;
}

function toPitchCoords(
  xNorm: number,
  depth: number,
  team: "home" | "away",
): { x: number; y: number } {
  const clampedX = Math.max(0.08, Math.min(0.92, xNorm));
  const clampedDepth = Math.max(0.055, Math.min(0.455, depth));
  if (team === "home") {
    return {
      x: Math.round(clampedX * PITCH_WIDTH * 10) / 10,
      y: Math.round((1 - clampedDepth) * PITCH_HEIGHT * 10) / 10,
    };
  }
  return {
    x: Math.round((1 - clampedX) * PITCH_WIDTH * 10) / 10,
    y: Math.round(clampedDepth * PITCH_HEIGHT * 10) / 10,
  };
}

function spreadEvenly(index: number, count: number): number {
  if (count <= 1) return 0.5;
  return index / (count - 1);
}

function resolveRowAntiOverlap(
  items: Array<{ player: MatchLineupPlayer; x: number; y: number }>,
): void {
  const minGap = 76;
  const byRow = new Map<number, typeof items>();
  for (const item of items) {
    const bucket = Math.round(item.y);
    const list = byRow.get(bucket) ?? [];
    list.push(item);
    byRow.set(bucket, list);
  }

  for (const row of byRow.values()) {
    if (row.length < 2) continue;
    row.sort((a, b) => a.x - b.x || a.player.player_id.localeCompare(b.player.player_id));
    for (let i = 1; i < row.length; i += 1) {
      if (row[i].x - row[i - 1].x < minGap) {
        const mid = (row[i].x + row[i - 1].x) / 2;
        row[i - 1].x = Math.max(54, mid - minGap / 2);
        row[i].x = Math.min(PITCH_WIDTH - 54, mid + minGap / 2);
      }
    }
    // Second forward pass to keep spacing clean if 3+ clustered.
    for (let i = 1; i < row.length; i += 1) {
      if (row[i].x - row[i - 1].x < minGap) {
        row[i].x = Math.min(PITCH_WIDTH - 54, row[i - 1].x + minGap);
      }
    }
  }
}

export function layoutTeam(
  players: readonly MatchLineupPlayer[],
  team: "home" | "away",
  formation: string | null,
  bestRatingIds: readonly string[] = [],
  locale: Locale = "en",
): PositionedPlayer[] {
  if (players.length === 0) return [];

  const bestSet = new Set(bestRatingIds);
  const allHaveLine = players.every((p) => isNum(p.position_line));

  const rawPlaced: Array<{ player: MatchLineupPlayer; x: number; y: number }> =
    [];

  if (allHaveLine) {
    const lines = [
      ...new Set(players.map((p) => p.position_line as number)),
    ].sort((a, b) => a - b);
    const K = Math.max(lines.length, 2);

    const byLine = new Map<number, MatchLineupPlayer[]>();
    for (const p of players) {
      const line = p.position_line as number;
      const list = byLine.get(line) ?? [];
      list.push(p);
      byLine.set(line, list);
    }

    for (const line of lines) {
      const rowPlayers = byLine.get(line) ?? [];
      const li = lines.indexOf(line);
      const depth =
        lines.length === 1
          ? DEPTH_MIN + DEPTH_SPAN * 0.5
          : DEPTH_MIN + (li / (K - 1)) * DEPTH_SPAN;

      rowPlayers.forEach((p, idx) => {
        const sideNorm = isNum(p.field_side)
          ? Math.max(0, Math.min(100, p.field_side)) / 100
          : spreadEvenly(idx, rowPlayers.length);
        const xNorm = X_MIN + sideNorm * X_SPAN;
        const coords = toPitchCoords(xNorm, depth, team);
        rawPlaced.push({ player: p, x: coords.x, y: coords.y });
      });
    }
  } else {
    const parsed = parseFormationRows(formation, players.length);
    const rows: MatchLineupPlayer[][] = [];

    if (parsed.length > 0) {
      let cursor = 0;
      for (const size of parsed) {
        if (cursor >= players.length) break;
        rows.push(players.slice(cursor, cursor + size));
        cursor += size;
      }
      if (cursor < players.length) {
        rows.push(players.slice(cursor));
      }
    } else {
      // Simple fallback: GK + evenly split remaining players into 3 rows.
      rows.push([players[0]]);
      const rest = players.slice(1);
      if (rest.length > 0) {
        const rowCount = Math.min(3, rest.length);
        const perRow = Math.ceil(rest.length / rowCount);
        for (let i = 0; i < rest.length; i += perRow) {
          rows.push(rest.slice(i, i + perRow));
        }
      }
    }

    const K = Math.max(rows.length, 2);
    rows.forEach((rowPlayers, li) => {
      const depth =
        rows.length === 1
          ? DEPTH_MIN + DEPTH_SPAN * 0.5
          : DEPTH_MIN + (li / (K - 1)) * DEPTH_SPAN;
      rowPlayers.forEach((p, idx) => {
        const sideNorm = spreadEvenly(idx, rowPlayers.length);
        const xNorm = X_MIN + sideNorm * X_SPAN;
        const coords = toPitchCoords(xNorm, depth, team);
        rawPlaced.push({ player: p, x: coords.x, y: coords.y });
      });
    });
  }

  resolveRowAntiOverlap(rawPlaced);

  return rawPlaced.map(({ player, x, y }) => {
    const rawDisplay =
      locale === "ar" && player.name_ar && player.name_ar.trim().length > 0
        ? player.name_ar
        : player.name;
    return {
      player,
      x,
      y,
      shortLabel: shortName(rawDisplay),
      isBestRating: bestSet.has(player.player_id),
    };
  });
}
