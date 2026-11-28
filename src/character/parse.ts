import { KEYPOINT_NAMES, type PoseFrame } from "@/types/pose";

const isFiniteNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/**
 * Validate parsed JSON as PoseFrame[] and return it sorted by timestamp.
 * Throws an Error with a human-readable message pointing at the first problem.
 */
export function parsePoseFrames(json: unknown): PoseFrame[] {
  if (!Array.isArray(json)) throw new Error("Expected a JSON array of PoseFrame objects.");
  if (json.length === 0) throw new Error("The array is empty — there are no frames to play.");

  json.forEach((frame, i) => {
    if (typeof frame !== "object" || frame === null) throw new Error(`Frame ${i} is not an object.`);
    const { timestamp, keypoints } = frame as Record<string, unknown>;
    if (!isFiniteNumber(timestamp)) throw new Error(`Frame ${i} has no numeric "timestamp".`);
    if (typeof keypoints !== "object" || keypoints === null) {
      throw new Error(`Frame ${i} has no "keypoints" object.`);
    }
    for (const name of KEYPOINT_NAMES) {
      const kp = (keypoints as Record<string, unknown>)[name];
      if (typeof kp !== "object" || kp === null) throw new Error(`Frame ${i} is missing keypoint "${name}".`);
      const { x, y } = kp as Record<string, unknown>;
      if (!isFiniteNumber(x) || !isFiniteNumber(y)) {
        throw new Error(`Frame ${i} keypoint "${name}" needs numeric "x" and "y".`);
      }
    }
  });

  return [...(json as PoseFrame[])].sort((a, b) => a.timestamp - b.timestamp);
}
