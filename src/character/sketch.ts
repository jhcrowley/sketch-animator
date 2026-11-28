import type { Figure } from "./rig";
import type { Point } from "./timeline";

/** How often the lines re-roll their jitter — the "boil". Animation cels were typically drawn on twos. */
export const BOIL_FPS = 12;

export interface SketchStroke {
  id: string;
  /** SVG path data. */
  d: string;
  /** Per-stroke multiplier on the line weight, so no two lines are quite the same thickness. */
  weight: number;
}

/** Deterministic hash → [0, 1). Same inputs always give the same value, so quirks don't flicker. */
function hash(a: number, b = 0, c = 0): number {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
const signed = (n: number) => n * 2 - 1;

function seedOf(id: string): number {
  let s = 7;
  for (let i = 0; i < id.length; i++) s = Math.imul(s ^ id.charCodeAt(i), 16777619);
  return s;
}

/** Catmull-Rom spline through the points, written as cubic Béziers. */
function smoothPath(pts: Point[]): string {
  const f = (n: number) => n.toFixed(1);
  let d = `M${f(pts[0].x)} ${f(pts[0].y)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    d += `C${f(p1.x + (p2.x - p0.x) / 6)} ${f(p1.y + (p2.y - p0.y) / 6)} ${f(p2.x - (p3.x - p1.x) / 6)} ${f(p2.y - (p3.y - p1.y) / 6)} ${f(p2.x)} ${f(p2.y)}`;
  }
  return d;
}

/** Shift every point by a random vector up to `amount`, re-rolled each `tick`. */
function jitter(pts: Point[], seed: number, tick: number, amount: number): Point[] {
  if (amount <= 0) return pts;
  return pts.map((p, i) => ({
    x: p.x + signed(hash(seed, i, tick * 2)) * amount,
    y: p.y + signed(hash(seed, i, tick * 2 + 1)) * amount,
  }));
}

/**
 * Break a polyline into short pieces and bow each piece a little, like a line drawn freehand.
 * The bow is fixed per stroke (it depends only on the seed), so it reads as the artist's hand, not noise.
 */
function bow(pts: Point[], seed: number): Point[] {
  const out: Point[] = [pts[0]];
  for (let s = 0; s < pts.length - 1; s++) {
    const a = pts[s];
    const b = pts[s + 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const pieces = Math.max(2, Math.round(len / 80));
    const bend = signed(hash(seed, s, 991)) * 0.05 * len;
    // Unit normal of the segment.
    const nx = len ? -(b.y - a.y) / len : 0;
    const ny = len ? (b.x - a.x) / len : 0;
    for (let k = 1; k <= pieces; k++) {
      const f = k / pieces;
      const off = bend * Math.sin(Math.PI * f);
      out.push({ x: a.x + (b.x - a.x) * f + nx * off, y: a.y + (b.y - a.y) * f + ny * off });
    }
  }
  return out;
}

/** A wobbly, not-quite-closed circle that overshoots its starting point. */
function scribbleCircle(center: Point, r: number, seed: number): Point[] {
  const steps = 16;
  const turns = 1.07;
  const start = hash(seed, 1) * Math.PI * 2;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const f = i / steps;
    const angle = start + f * turns * Math.PI * 2;
    // The slow outward drift is what makes the ends miss each other.
    const radius = r * (1 + 0.05 * signed(hash(seed, i, 7)) + 0.05 * f);
    return { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius };
  });
}

/**
 * Turn a rigged figure into hand-drawn SVG strokes.
 * `wobble` is the jitter amplitude in drawing units; `now` (ms, wall clock) drives the boil so it keeps going while paused.
 */
export function sketchFigure(figure: Figure, wobble: number, now: number): SketchStroke[] {
  const tick = Math.floor((now / 1000) * BOIL_FPS);

  const strokes = figure.limbs.map(({ id, points }) => {
    const seed = seedOf(id);
    return { id, seed, pts: bow(points, seed) };
  });
  const headSeed = seedOf("head");
  strokes.push({ id: "head", seed: headSeed, pts: scribbleCircle(figure.head.center, figure.head.radius, headSeed) });

  return strokes.map(({ id, seed, pts }) => ({
    id,
    d: smoothPath(jitter(pts, seed, tick, wobble)),
    weight: 0.85 + 0.3 * hash(seed, 3),
  }));
}
