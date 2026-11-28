/**
 * The contract between the two halves of the app.
 *
 *   video ──▶ [mocap] ──▶ PoseFrame[] ──▶ [character] ──▶ line-drawing animation
 *
 * The mocap side produces PoseFrame[]; the character side consumes it.
 * Neither side should import from the other — only from this file.
 */

/** Body landmarks tracked per frame. `left`/`right` are the subject's own left and right, not the viewer's. */
export const KEYPOINT_NAMES = [
  "nose",
  "leftShoulder",
  "rightShoulder",
  "leftElbow",
  "rightElbow",
  "leftWrist",
  "rightWrist",
  "leftHip",
  "rightHip",
  "leftKnee",
  "rightKnee",
  "leftAnkle",
  "rightAnkle",
] as const;

export type KeypointName = (typeof KEYPOINT_NAMES)[number];

/**
 * A 2D point normalized to the source video frame.
 * Origin is the top-left corner; `x` grows rightward, `y` grows downward.
 * Both range 0–1 regardless of the video's resolution or aspect ratio.
 */
export interface Keypoint {
  x: number;
  y: number;
  /** Detector confidence 0–1, when the mocap backend provides it. */
  score?: number;
}

export interface PoseFrame {
  /** Milliseconds from the start of the source video. */
  timestamp: number;
  keypoints: Record<KeypointName, Keypoint>;
}
