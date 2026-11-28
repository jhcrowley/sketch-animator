"use client";

import { useDialKit } from "dialkit";
import { useEffect, useMemo, useRef, useState } from "react";
import { downloadPoseFrames } from "./export";
import { extractPoses, type RawFrame } from "./extract";
import { toPoseFrames } from "./process";
import { VideoDrop } from "./video-drop";
import { VideoPlayer } from "./video-player";

type Status =
  | { kind: "idle" }
  | { kind: "analyzing"; done: number; total: number }
  | { kind: "done" }
  | { kind: "error"; message: string };

const buttonClass =
  "rounded-full border border-foreground/10 px-4 py-1.5 text-sm text-foreground/80 transition-colors hover:bg-foreground/5 disabled:pointer-events-none disabled:opacity-40";

export function MocapView() {
  const [video, setVideo] = useState<{ file: File; url: string } | null>(null);
  const [raw, setRaw] = useState<RawFrame[]>([]);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const abort = useRef<AbortController | null>(null);

  const { smoothing } = useDialKit("Mocap", { smoothing: [0.3, 0, 0.95, 0.05] });
  const frames = useMemo(() => toPoseFrames(raw, smoothing), [raw, smoothing]);

  // Stop any analysis and free the object URL when the video changes or we unmount.
  useEffect(() => {
    if (!video) return;
    return () => {
      abort.current?.abort();
      URL.revokeObjectURL(video.url);
    };
  }, [video]);

  const analyze = async () => {
    if (!video) return;
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    setRaw([]);
    setStatus({ kind: "analyzing", done: 0, total: 1 });
    try {
      const result = await extractPoses(
        video.url,
        (soFar, total) => {
          // Partial results show up on the overlay as they arrive.
          setRaw(soFar);
          setStatus({ kind: "analyzing", done: soFar.length, total });
        },
        controller.signal,
      );
      setRaw(result);
      setStatus(result.some((f) => f.keypoints) ? { kind: "done" } : { kind: "error", message: "No person detected in this video." });
    } catch (e) {
      if (controller.signal.aborted) return;
      setStatus({ kind: "error", message: e instanceof Error ? e.message : "Analysis failed." });
    }
  };

  const analyzing = status.kind === "analyzing";

  return (
    <div className="space-y-6">
      {video ? (
        <>
          <VideoPlayer src={video.url} frames={frames} />
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className={buttonClass} onClick={analyze} disabled={analyzing}>
              {raw.length ? "Re-run" : "Analyze"}
            </button>
            <button
              type="button"
              className={buttonClass}
              onClick={() => downloadPoseFrames(frames, video.file.name)}
              disabled={frames.length === 0}
            >
              Export JSON
            </button>
            <button type="button" className={buttonClass} onClick={() => { abort.current?.abort(); setVideo(null); setRaw([]); setStatus({ kind: "idle" }); }}>
              Choose another
            </button>
            <p className="font-mono text-xs text-foreground/50">
              {status.kind === "analyzing" && `analyzing ${status.done}/${status.total}`}
              {status.kind === "done" && `${frames.length} frames`}
              {status.kind === "error" && <span className="text-red-500">{status.message}</span>}
              {status.kind === "idle" && video.file.name}
            </p>
          </div>
        </>
      ) : (
        <VideoDrop
          onFile={(file) => {
            setVideo({ file, url: URL.createObjectURL(file) });
            setRaw([]);
            setStatus({ kind: "idle" });
          }}
        />
      )}
    </div>
  );
}
