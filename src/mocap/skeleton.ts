import type { KeypointName, PoseFrame } from "@/types/pose";

const BONES: [KeypointName, KeypointName][] = [
  ["leftShoulder", "rightShoulder"],
  ["leftHip", "rightHip"],
  ["leftShoulder", "leftHip"],
  ["rightShoulder", "rightHip"],
  ["leftShoulder", "leftElbow"],
  ["leftElbow", "leftWrist"],
  ["rightShoulder", "rightElbow"],
  ["rightElbow", "rightWrist"],
  ["leftHip", "leftKnee"],
  ["leftKnee", "leftAnkle"],
  ["rightHip", "rightKnee"],
  ["rightKnee", "rightAnkle"],
];

/** Subject's left in blue, right in orange, centre (nose, shoulder/hip lines) in white. */
const colorFor = (...names: KeypointName[]) =>
  names.every((n) => n.startsWith("left")) ? "#38bdf8" : names.every((n) => n.startsWith("right")) ? "#fb923c" : "#ffffff";

/** The frame at or just before `ms`, by binary search. Frames are sorted by timestamp. */
export function frameAt(frames: PoseFrame[], ms: number): PoseFrame | null {
  if (frames.length === 0) return null;
  let lo = 0;
  let hi = frames.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (frames[mid].timestamp <= ms) lo = mid;
    else hi = mid - 1;
  }
  return frames[lo];
}

/** Draws a frame's skeleton onto a canvas that exactly covers the video (coordinates are 0–1). */
export function drawSkeleton(ctx: CanvasRenderingContext2D, frame: PoseFrame, width: number, height: number) {
  const { keypoints } = frame;
  const px = (n: KeypointName) => [keypoints[n].x * width, keypoints[n].y * height] as const;

  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (const [a, b] of BONES) {
    const [ax, ay] = px(a);
    const [bx, by] = px(b);
    ctx.strokeStyle = colorFor(a, b);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
  }

  for (const name of Object.keys(keypoints) as KeypointName[]) {
    const [x, y] = px(name);
    // Filled-in keypoints (score 0) are drawn hollow so dropouts are visible.
    const filled = (keypoints[name].score ?? 1) > 0;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fillStyle = colorFor(name);
    ctx.strokeStyle = colorFor(name);
    ctx.lineWidth = 2;
    if (filled) {
      ctx.fill();
    } else {
      ctx.stroke();
    }
  }
}
