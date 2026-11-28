"use client";

import { useEffect, useRef, useState } from "react";
import type { PoseFrame } from "@/types/pose";
import { drawSkeleton, frameAt } from "./skeleton";

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Video with play/pause, a scrubber, and the detected skeleton drawn over it. */
export function VideoPlayer({ src, frames }: { src: string; frames: PoseFrame[] }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const framesRef = useRef(frames);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [aspect, setAspect] = useState(16 / 9);

  useEffect(() => {
    framesRef.current = frames;
  }, [frames]);

  // Redraw the overlay every animation frame; it's cheap, and keeps it in sync
  // through playback, scrubbing and dial changes without any other plumbing.
  useEffect(() => {
    const video = videoRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    let raf = 0;
    const tick = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = Math.round(canvas.clientWidth * dpr);
      const h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.clearRect(0, 0, w, h);
      const frame = frameAt(framesRef.current, video.currentTime * 1000);
      if (frame) drawSkeleton(ctx, frame, w, h);
      setTime(video.currentTime);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const toggle = () => {
    const video = videoRef.current!;
    if (video.paused) void video.play();
    else video.pause();
  };

  return (
    <div className="space-y-3">
      <div
        className="relative mx-auto w-full overflow-hidden rounded-lg border border-foreground/10 bg-foreground/5"
        style={{ aspectRatio: aspect, maxHeight: "60vh" }}
      >
        <video
          ref={videoRef}
          src={src}
          muted
          playsInline
          className="absolute inset-0 size-full"
          onLoadedMetadata={(e) => {
            const v = e.currentTarget;
            setDuration(v.duration);
            if (v.videoWidth && v.videoHeight) setAspect(v.videoWidth / v.videoHeight);
          }}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          onClick={toggle}
        />
        <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 size-full" />
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Pause" : "Play"}
          className="grid size-9 shrink-0 place-items-center rounded-full border border-foreground/10 text-foreground/80 transition-colors hover:bg-foreground/5"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" className="size-4">
            {playing ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M8 5.5v13l11-6.5z" />}
          </svg>
        </button>
        <input
          type="range"
          aria-label="Seek"
          min={0}
          max={duration || 1}
          step="any"
          value={time}
          onChange={(e) => {
            videoRef.current!.currentTime = Number(e.target.value);
          }}
          className="h-1 flex-1 cursor-pointer accent-foreground"
        />
        <span className="w-24 shrink-0 text-right font-mono text-xs text-foreground/50">
          {fmt(time)} / {fmt(duration)}
        </span>
      </div>
    </div>
  );
}
