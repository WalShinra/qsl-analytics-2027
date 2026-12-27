import type { ClubProfile, ClubRef, LeagueTacticalAverages } from "@/lib/types";

export type MatrixMode = "efficiency" | "style" | "pressing";

export interface MatrixAxisSpec {
  field:
    | "xg_for_per_match"
    | "xg_against_per_match"
    | "avg_possession"
    | "passes_final_third_per_match"
    | "field_tilt_pct"
    | "ppda_proxy";
  decimals: number;
  invert: boolean;
  suffix?: string;
}

export interface MatrixModeSpec {
  x: MatrixAxisSpec;
  y: MatrixAxisSpec;
  avg: {
    x: keyof LeagueTacticalAverages;
    y: keyof LeagueTacticalAverages;
  };
}

export const MATRIX_MODES: Record<MatrixMode, MatrixModeSpec> = {
  efficiency: {
    x: { field: "xg_for_per_match", decimals: 2, invert: false },
    y: { field: "xg_against_per_match", decimals: 2, invert: true },
    avg: { x: "xg_for_per_match", y: "xg_against_per_match" },
  },
  style: {
    x: { field: "avg_possession", decimals: 1, invert: false, suffix: "%" },
    y: { field: "passes_final_third_per_match", decimals: 0, invert: false },
    avg: { x: "avg_possession", y: "passes_final_third_per_match" },
  },
  pressing: {
    x: { field: "field_tilt_pct", decimals: 1, invert: false, suffix: "%" },
    y: { field: "ppda_proxy", decimals: 1, invert: true },
    avg: { x: "field_tilt_pct", y: "ppda_proxy" },
  },
};

export interface MatrixPoint {
  club: ClubProfile;
  clubRef: ClubRef;
  x: number;
  y: number;
}

export interface PlotRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface AxisScale {
  min: number;
  max: number;
  ticks: number[];
  invert: boolean;
}

export interface ProjectedPoint extends MatrixPoint {
  px: number;
  py: number;
}

export interface ResolvedMatrixMarker extends ProjectedPoint {
  renderX: number;
  renderY: number;
  shift: number;
}

const NICE_STEPS = [0.1, 0.2, 0.25, 0.5, 1, 2, 5, 10, 20, 25, 50];

export function clubProfileToRef(club: ClubProfile): ClubRef {
  return {
    id: club.club_id,
    name: club.name,
    short_name: club.short_name,
    logo_url: club.logo_url ?? null,
  };
}

export function buildMatrixPoints(
  clubs: readonly ClubProfile[],
  mode: MatrixMode,
): { points: MatrixPoint[]; excluded: ClubProfile[] } {
  const spec = MATRIX_MODES[mode];
  const points: MatrixPoint[] = [];
  const excluded: ClubProfile[] = [];

  for (const club of clubs) {
    const rawX = club[spec.x.field];
    const rawY = club[spec.y.field];
    if (
      typeof rawX !== "number" ||
      Number.isNaN(rawX) ||
      typeof rawY !== "number" ||
      Number.isNaN(rawY)
    ) {
      excluded.push(club);
      continue;
    }
    points.push({
      club,
      clubRef: clubProfileToRef(club),
      x: rawX,
      y: rawY,
    });
  }

  return { points, excluded };
}

export function resolveLeagueMean(
  points: readonly MatrixPoint[],
  leagueAverages: LeagueTacticalAverages | null | undefined,
  mode: MatrixMode,
): { x: number | null; y: number | null } {
  const spec = MATRIX_MODES[mode];
  const avgXFromData = leagueAverages?.[spec.avg.x];
  const avgYFromData = leagueAverages?.[spec.avg.y];

  const x =
    typeof avgXFromData === "number" && !Number.isNaN(avgXFromData)
      ? avgXFromData
      : points.length >= 2
        ? points.reduce((sum, p) => sum + p.x, 0) / points.length
        : null;

  const y =
    typeof avgYFromData === "number" && !Number.isNaN(avgYFromData)
      ? avgYFromData
      : points.length >= 2
        ? points.reduce((sum, p) => sum + p.y, 0) / points.length
        : null;

  return { x, y };
}

function pickNiceStep(span: number): number {
  const target = span / 4.5;
  for (const step of NICE_STEPS) {
    if (step >= target) return step;
  }
  return Math.ceil(target / 10) * 10;
}

export function buildAxisScale(
  values: readonly number[],
  mean: number | null,
  invert: boolean,
): AxisScale {
  const all = mean !== null ? [...values, mean] : [...values];
  if (all.length === 0) {
    return { min: 0, max: 1, ticks: [0, 0.5, 1], invert };
  }

  let rawMin = Math.min(...all);
  let rawMax = Math.max(...all);
  if (Math.abs(rawMax - rawMin) < 1e-6) {
    rawMin -= 1;
    rawMax += 1;
  }

  const rawSpan = rawMax - rawMin;
  const pad = rawSpan * 0.1;
  const paddedMin = rawMin - pad;
  const paddedMax = rawMax + pad;

  const step = pickNiceStep(paddedMax - paddedMin);
  const scaleMin = Number((Math.floor(paddedMin / step) * step).toFixed(4));
  const scaleMax = Number((Math.ceil(paddedMax / step) * step).toFixed(4));

  const ticks: number[] = [];
  for (let v = scaleMin; v <= scaleMax + step * 0.001; v += step) {
    ticks.push(Number(v.toFixed(4)));
  }

  // Keep 4–6 readable ticks if rounding produced too many
  if (ticks.length > 6) {
    const filtered = ticks.filter((_, i) => i % 2 === 0);
    if (filtered[filtered.length - 1] !== ticks[ticks.length - 1]) {
      filtered.push(ticks[ticks.length - 1]);
    }
    return { min: scaleMin, max: scaleMax, ticks: filtered, invert };
  }

  return { min: scaleMin, max: scaleMax, ticks, invert };
}

export function projectX(value: number, axis: AxisScale, rect: PlotRect): number {
  const span = axis.max - axis.min;
  if (span <= 0) return rect.left + rect.width / 2;
  const ratio = (value - axis.min) / span;
  return rect.left + ratio * rect.width;
}

export function projectY(value: number, axis: AxisScale, rect: PlotRect): number {
  const span = axis.max - axis.min;
  if (span <= 0) return rect.top + rect.height / 2;
  // When invert=true (e.g. xGA conceded), smaller values sit at the top.
  const ratio = axis.invert
    ? (value - axis.min) / span
    : (axis.max - value) / span;
  return rect.top + ratio * rect.height;
}

export function projectPoint(
  x: number,
  y: number,
  xAxis: AxisScale,
  yAxis: AxisScale,
  rect: PlotRect,
): { px: number; py: number } {
  return {
    px: projectX(x, xAxis, rect),
    py: projectY(y, yAxis, rect),
  };
}

function clamp(val: number, min: number, max: number): number {
  if (min > max) return (min + max) / 2;
  return Math.max(min, Math.min(max, val));
}

export function resolveCollisions(
  items: readonly ProjectedPoint[],
  options: {
    markerWidth: number;
    markerHeight: number;
    rect: PlotRect;
    maxShift?: number;
    iterations?: number;
  },
): ResolvedMatrixMarker[] {
  const {
    markerWidth,
    markerHeight,
    rect,
    maxShift = markerHeight * 1.15,
    iterations = 60,
  } = options;

  const sorted = [...items]
    .sort((a, b) => a.club.club_id.localeCompare(b.club.club_id))
    .map((item) => ({
      ...item,
      renderX: item.px,
      renderY: item.py,
      shift: 0,
    }));

  const halfW = markerWidth / 2;
  const halfH = markerHeight / 2;
  const minX = rect.left + halfW;
  const maxX = rect.left + rect.width - halfW;
  const minY = rect.top + halfH;
  const maxY = rect.top + rect.height - halfH;

  const clampMarker = (m: (typeof sorted)[number]) => {
    const dx = m.renderX - m.px;
    const dy = m.renderY - m.py;
    const dist = Math.hypot(dx, dy);
    if (dist > maxShift && dist > 0) {
      const ratio = maxShift / dist;
      m.renderX = m.px + dx * ratio;
      m.renderY = m.py + dy * ratio;
    }
    m.renderX = clamp(m.renderX, minX, maxX);
    m.renderY = clamp(m.renderY, minY, maxY);
  };

  for (let iter = 0; iter < iterations; iter += 1) {
    let moved = false;
    for (let i = 0; i < sorted.length; i += 1) {
      for (let j = i + 1; j < sorted.length; j += 1) {
        const a = sorted[i];
        const b = sorted[j];
        const dx = b.renderX - a.renderX;
        const dy = b.renderY - a.renderY;
        const overlapX = markerWidth - Math.abs(dx);
        const overlapY = markerHeight - Math.abs(dy);

        if (overlapX > 0 && overlapY > 0) {
          moved = true;
          if (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6) {
            // Identical position tie-break: separate horizontally by club_id order.
            const push = overlapX / 2;
            a.renderX -= push;
            b.renderX += push;
          } else if (overlapX < overlapY) {
            const sign = dx >= 0 ? 1 : -1;
            const push = overlapX / 2;
            a.renderX -= sign * push;
            b.renderX += sign * push;
          } else {
            const sign = dy >= 0 ? 1 : -1;
            const push = overlapY / 2;
            a.renderY -= sign * push;
            b.renderY += sign * push;
          }
          clampMarker(a);
          clampMarker(b);
        }
      }
    }
    if (!moved) break;
  }

  for (const m of sorted) {
    clampMarker(m);
    m.shift = Math.hypot(m.renderX - m.px, m.renderY - m.py);
  }

  return sorted;
}
