"use client";

import { motion } from "motion/react";
import { useDialKit } from "dialkit";

/** A hand-drawn underline that draws itself in. Tune it from the DialKit panel in dev. */
export function SketchLine() {
  const dial = useDialKit("Sketch line", {
    strokeWidth: [2.5, 0.5, 8, 0.25],
    duration: [1.2, 0.2, 4, 0.1],
  });

  return (
    <svg viewBox="0 0 320 16" className="h-4 w-64 text-foreground" fill="none" aria-hidden>
      <motion.path
        // Remount on change so new timing replays from the start.
        key={dial.duration}
        d="M2 10 C 40 4, 70 14, 110 8 S 180 3, 220 9 S 290 12, 318 6"
        stroke="currentColor"
        strokeWidth={dial.strokeWidth}
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: dial.duration, ease: "easeInOut" }}
      />
    </svg>
  );
}
