"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useDialKit } from "dialkit";
import type { PoseFrame } from "@/types/pose";
import { buildFigure } from "./rig";
import { sketchFigure, type SketchStroke } from "./sketch";
import { smoothSkeleton, Timeline, type Skeleton } from "./timeline";
import { SAMPLE_ASPECT } from "./sample";

/** Drawing units: the frame is always 1000 tall, so line weight and wobble mean the same thing at any size. */
const FRAME_HEIGHT = 1000;
/** Longest the limb smoothing can lag, in ms, at the top of the dial. */
const MAX_SMOOTHING_MS = 400;

interface Props {
  frames: PoseFrame[];
  playing: boolean;
}

/** Plays PoseFrame[] as a looping, hand-drawn stick figure. Knows nothing about where the poses came from. */
export function CharacterPlayer({ frames, playing }: Props) {
  const dial = useDialKit("Character", {
    lineWeight: [7, 1, 30, 0.5],
    wobble: [3, 0, 14, 0.25],
    limbSmoothing: [0.3, 0, 1, 0.01],
    followTheme: true,
    strokeColor: "#e5484d",
    headSize: [1, 0.5, 2, 0.05],
    playbackSpeed: [1, 0, 3, 0.05],
    // PoseFrame is normalized to the video, so the shape of the video has to come from somewhere.
    videoAspect: [SAMPLE_ASPECT, 0.4, 2.6, 0.01],
  });

  // The animation loop reads the latest dial values without restarting.
  const dialRef = useRef(dial);
  const playingRef = useRef(playing);
  useEffect(() => {
    dialRef.current = dial;
    playingRef.current = playing;
  });

  const [strokes, setStrokes] = useState<SketchStroke[]>([]);
  const timeline = useMemo(() => new Timeline(frames), [frames]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let clock = 0; // ms into the loop
    let smoothed: Skeleton | null = null;

    const step = (now: number) => {
      const dt = Math.min(now - last, 100); // a backgrounded tab shouldn't fling the playhead
      last = now;
      const d = dialRef.current;

      if (playingRef.current) clock += dt * d.playbackSpeed;
      const target = timeline.sample(clock);
      smoothed = smoothSkeleton(smoothed, target, dt, d.limbSmoothing ** 2 * MAX_SMOOTHING_MS);

      // Keypoints are normalized to the video, so scale x by the aspect ratio to keep proportions.
      const width = d.videoAspect * FRAME_HEIGHT;
      const world = {} as Skeleton;
      for (const name of Object.keys(smoothed) as (keyof Skeleton)[]) {
        world[name] = { x: smoothed[name].x * width, y: smoothed[name].y * FRAME_HEIGHT };
      }

      setStrokes(sketchFigure(buildFigure(world, d.headSize), d.wobble, now));
      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [timeline]);

  return (
    <div
      className="mx-auto w-full overflow-hidden rounded-lg border border-foreground/10"
      style={{ aspectRatio: dial.videoAspect, maxWidth: `calc(65vh * ${dial.videoAspect})` }}
    >
      <svg
        viewBox={`0 0 ${dial.videoAspect * FRAME_HEIGHT} ${FRAME_HEIGHT}`}
        className="block h-full w-full text-foreground"
        fill="none"
        stroke={dial.followTheme ? "currentColor" : dial.strokeColor}
        strokeLinecap="round"
        strokeLinejoin="round"
        role="img"
        aria-label="Animated line-drawing character"
      >
        {strokes.map((s) => (
          <path key={s.id} d={s.d} strokeWidth={dial.lineWeight * s.weight} />
        ))}
      </svg>
    </div>
  );
}
