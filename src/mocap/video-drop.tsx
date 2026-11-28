"use client";

import { useRef, useState } from "react";

/** Drag-and-drop zone that also opens the file picker on click. */
export function VideoDrop({ onFile }: { onFile: (file: File) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  const accept = (file: File | undefined) => {
    if (file?.type.startsWith("video/")) onFile(file);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => input.current?.click()}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        accept(e.dataTransfer.files[0]);
      }}
      className={`flex h-64 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed text-sm transition-colors ${
        over ? "border-foreground/40 bg-foreground/5" : "border-foreground/15 hover:bg-foreground/[0.03]"
      }`}
    >
      <span className="text-foreground/80">Drop a video here</span>
      <span className="text-foreground/50">or click to choose a file</span>
      <input
        ref={input}
        type="file"
        accept="video/*"
        hidden
        onChange={(e) => {
          accept(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </div>
  );
}
