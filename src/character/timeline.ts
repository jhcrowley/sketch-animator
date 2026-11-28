import { KEYPOINT_NAMES, type KeypointName, type PoseFrame } from "@/types/pose";

export type Point = { x: number; y: number };
/** Keypoint positions with no confidence — what the rig needs. */
export type Skeleton = Record<KeypointName, Point>;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function blend(a: PoseFrame, b: PoseFrame, t: number): Skeleton {
  const out = {} as Skeleton;
  for (const name of KEYPOINT_NAMES) {
    const p = a.keypoints[name];
    const q = b.keypoints[name];
    out[name] = { x: lerp(p.x, q.x, t), y: lerp(p.y, q.y, t) };
  }
  return out;
}

/**
 * Turns discrete PoseFrames into a continuous, looping pose you can sample at any time.
 * Frames must be sorted by timestamp. The loop ends with a blend from the last frame back to the first,
 * spaced like an average frame, so playback wraps without a pop.
 */
export class Timeline {
  /** Loop length in ms (0 for a single frame). */
  readonly duration: number;
  private readonly frames: PoseFrame[];
  private readonly start: number;

  constructor(frames: PoseFrame[]) {
    this.frames = frames;
    this.start = frames[0].timestamp;
    const span = frames[frames.length - 1].timestamp - this.start;
    this.duration = frames.length > 1 ? span + span / (frames.length - 1) : 0;
  }

  /** Pose at `ms` since the first frame; wraps around the loop. */
  sample(ms: number): Skeleton {
    const { frames } = this;
    if (this.duration === 0) return blend(frames[0], frames[0], 0);

    const u = ((ms % this.duration) + this.duration) % this.duration;

    // Last frame whose time is <= u (binary search).
    let lo = 0;
    let hi = frames.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (frames[mid].timestamp - this.start <= u) lo = mid;
      else hi = mid - 1;
    }

    const next = lo + 1 < frames.length ? frames[lo + 1] : frames[0];
    const from = frames[lo].timestamp - this.start;
    const to = lo + 1 < frames.length ? next.timestamp - this.start : this.duration;
    const t = to > from ? (u - from) / (to - from) : 0;
    return blend(frames[lo], next, t);
  }
}

/** Low-pass `current` toward `target`. Frame-rate independent; `tauMs` of 0 follows the target exactly. */
export function smoothSkeleton(current: Skeleton | null, target: Skeleton, dtMs: number, tauMs: number): Skeleton {
  if (!current || tauMs < 1) return target;
  const alpha = 1 - Math.exp(-dtMs / tauMs);
  const out = {} as Skeleton;
  for (const name of KEYPOINT_NAMES) {
    out[name] = {
      x: lerp(current[name].x, target[name].x, alpha),
      y: lerp(current[name].y, target[name].y, alpha),
    };
  }
  return out;
}
