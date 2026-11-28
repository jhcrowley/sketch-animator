import { KEYPOINT_NAMES, type Keypoint, type PoseFrame } from "@/types/pose";
import type { RawFrame } from "./extract";

/** Detections below this confidence are treated as dropped and filled in. */
const MIN_SCORE = 0.3;

/**
 * Raw detections → PoseFrame[]: fills dropped keypoints, then smooths.
 * Cheap enough to re-run on every dial change.
 *
 * @param smoothing 0 = off, up to ~0.95 = heavy. Light is around 0.3.
 */
export function toPoseFrames(raw: RawFrame[], smoothing: number): PoseFrame[] {
  if (raw.length === 0) return [];
  const tracks = KEYPOINT_NAMES.map((_, k) => fillGaps(raw.map((f) => f.keypoints?.[k] ?? null)));
  if (tracks.some((t) => t === null)) return []; // no person detected anywhere
  const smoothed = tracks.map((t) => smooth(t!, smoothing));

  return raw.map((frame, i) => ({
    timestamp: frame.timestamp,
    keypoints: Object.fromEntries(KEYPOINT_NAMES.map((name, k) => [name, smoothed[k][i]])) as PoseFrame["keypoints"],
  }));
}

/**
 * Replaces low-confidence or missing points by interpolating between the
 * nearest good ones (carrying the first/last good point to the edges).
 * Filled points get score 0. If a keypoint is never confident (say, legs that
 * are always out of frame), its raw low-confidence detections are used as-is
 * rather than dropping it. Returns null only if it was never detected at all.
 */
function fillGaps(track: (Keypoint | null)[]): Keypoint[] | null {
  let good = track.map((p) => (p && (p.score ?? 1) >= MIN_SCORE ? p : null));
  if (good.every((p) => !p)) good = track;
  const goodIdx = good.flatMap((p, i) => (p ? [i] : []));
  if (goodIdx.length === 0) return null;

  return good.map((p, i) => {
    if (p) return p;
    const prev = goodIdx.findLast((j) => j < i);
    const next = goodIdx.find((j) => j > i);
    if (prev === undefined) return { x: good[next!]!.x, y: good[next!]!.y, score: 0 };
    if (next === undefined) return { x: good[prev]!.x, y: good[prev]!.y, score: 0 };
    const t = (i - prev) / (next - prev);
    const a = good[prev]!;
    const b = good[next]!;
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, score: 0 };
  });
}

/**
 * Exponential smoothing run forward then backward, so the result has no lag
 * (the video is already fully analysed, so we can look at both directions).
 */
function smooth(track: Keypoint[], smoothing: number): Keypoint[] {
  if (smoothing <= 0) return track;
  const alpha = 1 - smoothing;
  const pass = (points: Keypoint[]) => {
    const out: Keypoint[] = [];
    for (const p of points) {
      const prev = out[out.length - 1];
      out.push(
        prev
          ? { ...p, x: prev.x + alpha * (p.x - prev.x), y: prev.y + alpha * (p.y - prev.y) }
          : p,
      );
    }
    return out;
  };
  return pass(pass(track).reverse()).reverse();
}
