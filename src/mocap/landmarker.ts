import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";
import { KEYPOINT_NAMES, type KeypointName } from "@/types/pose";

// Keep the wasm version in step with the installed @mediapipe/tasks-vision.
const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task";

/** Index of each PoseFrame keypoint in MediaPipe's 33-landmark pose topology. */
export const LANDMARK_INDEX: Record<KeypointName, number> = {
  nose: 0,
  leftShoulder: 11,
  rightShoulder: 12,
  leftElbow: 13,
  rightElbow: 14,
  leftWrist: 15,
  rightWrist: 16,
  leftHip: 23,
  rightHip: 24,
  leftKnee: 25,
  rightKnee: 26,
  leftAnkle: 27,
  rightAnkle: 28,
};

export const LANDMARK_INDICES = KEYPOINT_NAMES.map((name) => LANDMARK_INDEX[name]);

/**
 * A fresh landmarker in VIDEO mode. VIDEO mode requires strictly increasing
 * timestamps, so make one per analysis run rather than reusing across runs.
 * Tries the GPU delegate first and falls back to CPU.
 */
export async function createLandmarker(): Promise<PoseLandmarker> {
  const fileset = await FilesetResolver.forVisionTasks(WASM_URL);
  const make = (delegate: "GPU" | "CPU") =>
    PoseLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: MODEL_URL, delegate },
      runningMode: "VIDEO",
      numPoses: 1,
    });
  try {
    return await make("GPU");
  } catch {
    return await make("CPU");
  }
}
