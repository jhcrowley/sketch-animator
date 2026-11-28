import type { PoseFrame } from "@/types/pose";

const round = (n: number) => Math.round(n * 1e4) / 1e4;

/** Downloads frames as pretty-printed JSON (coordinates rounded to 4 decimals). */
export function downloadPoseFrames(frames: PoseFrame[], videoName: string) {
  const data = frames.map((f) => ({
    timestamp: f.timestamp,
    keypoints: Object.fromEntries(
      Object.entries(f.keypoints).map(([name, k]) => [
        name,
        { x: round(k.x), y: round(k.y), ...(k.score !== undefined && { score: round(k.score) }) },
      ]),
    ),
  }));
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${videoName.replace(/\.[^.]+$/, "")}.poses.json`;
  a.click();
  URL.revokeObjectURL(url);
}
