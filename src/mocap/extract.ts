import type { Keypoint } from "@/types/pose";
import { createLandmarker, LANDMARK_INDICES } from "./landmarker";

/** Frames sampled per second of video. */
export const SAMPLE_FPS = 15;

/** One sampled frame straight from the detector. `keypoints` is null when no person was found. */
export interface RawFrame {
  timestamp: number;
  /** Ordered like KEYPOINT_NAMES. */
  keypoints: Keypoint[] | null;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function loadVideo(url: string): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.onloadeddata = () => resolve(video);
    video.onerror = () => reject(new Error("Couldn't decode this video."));
    video.src = url;
  });
}

function seek(video: HTMLVideoElement, seconds: number): Promise<void> {
  return new Promise((resolve) => {
    video.onseeked = () => resolve();
    video.currentTime = seconds;
  });
}

/**
 * Steps through the video at SAMPLE_FPS and runs pose detection on each sampled
 * frame. Uses its own detached <video>, so the visible player is unaffected.
 */
export async function extractPoses(
  url: string,
  onProgress: (framesSoFar: RawFrame[], total: number) => void,
  signal: AbortSignal,
): Promise<RawFrame[]> {
  const [video, landmarker] = await Promise.all([loadVideo(url), createLandmarker()]);
  try {
    const total = Math.max(1, Math.floor(video.duration * SAMPLE_FPS));
    const frames: RawFrame[] = [];
    for (let i = 0; i < total; i++) {
      signal.throwIfAborted();
      // Nudge off the exact frame boundary so we land inside the intended frame.
      await seek(video, Math.min(video.duration, (i + 0.01) / SAMPLE_FPS));
      const timestamp = Math.round((i / SAMPLE_FPS) * 1000);
      // MediaPipe wants its own timestamp, strictly increasing — this one is.
      const { landmarks } = landmarker.detectForVideo(video, timestamp);
      const pose = landmarks[0];
      frames.push({
        timestamp,
        keypoints: pose
          ? LANDMARK_INDICES.map((index) => ({
              x: clamp01(pose[index].x),
              y: clamp01(pose[index].y),
              score: pose[index].visibility,
            }))
          : null,
      });
      onProgress(frames.slice(), total);
    }
    return frames;
  } finally {
    landmarker.close();
    video.removeAttribute("src");
    video.load();
  }
}
