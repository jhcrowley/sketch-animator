"use client";

import { useRef, useState } from "react";
import type { PoseFrame } from "@/types/pose";
import { CharacterPlayer } from "./character-player";
import { parsePoseFrames } from "./parse";
import { generateSamplePoses } from "./sample";

interface Source {
  label: string;
  frames: PoseFrame[];
}

const buttonClass =
  "rounded-full border border-foreground/15 px-3 py-1 text-xs transition-colors hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/40";

/** The character page's content: a player, play/pause, and loading a PoseFrame[] JSON file. */
export function CharacterStage() {
  const [source, setSource] = useState<Source>(() => ({ label: "sample walk + wave", frames: generateSamplePoses() }));
  const [playing, setPlaying] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  async function onFile(file: File) {
    try {
      const frames = parsePoseFrames(JSON.parse(await file.text()));
      setSource({ label: file.name, frames });
      setError(null);
    } catch (e) {
      // Keep whatever was playing; just say why the file was rejected.
      setError(`Couldn't load ${file.name}: ${e instanceof Error ? e.message : "unreadable file"}`);
    }
  }

  const { frames } = source;
  const seconds = (frames[frames.length - 1].timestamp - frames[0].timestamp) / 1000;

  return (
    <div className="flex flex-col gap-4">
      <CharacterPlayer frames={frames} playing={playing} />

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={buttonClass} onClick={() => setPlaying((p) => !p)}>
          {playing ? "Pause" : "Play"}
        </button>
        <button type="button" className={buttonClass} onClick={() => fileInput.current?.click()}>
          Import JSON
        </button>
        {source.label !== "sample walk + wave" && (
          <button
            type="button"
            className={buttonClass}
            onClick={() => {
              setSource({ label: "sample walk + wave", frames: generateSamplePoses() });
              setError(null);
            }}
          >
            Use sample
          </button>
        )}
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = ""; // so picking the same file again still fires
            if (file) void onFile(file);
          }}
        />
        <span className="ml-auto font-mono text-xs text-foreground/50">
          {source.label} · {frames.length} frame{frames.length === 1 ? "" : "s"} · {seconds.toFixed(1)}s
        </span>
      </div>

      {error && (
        <p role="alert" className="font-mono text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
