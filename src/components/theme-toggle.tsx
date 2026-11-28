"use client";

import { AnimatePresence, motion } from "motion/react";
import { useSyncExternalStore } from "react";
import { useTheme } from "./theme";

const noopSubscribe = () => () => {};

function SunIcon() {
  return (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  );
}

function MoonIcon() {
  return <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />;
}

const svgProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const isDark = theme === "dark";
  // The server can't know the theme, so until hydration the icon is picked by CSS.
  // After that, Motion takes over and only animates on an actual toggle.
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
      className="relative grid size-9 place-items-center rounded-full text-foreground/70 transition-colors hover:bg-foreground/5 hover:text-foreground"
    >
      {hydrated ? (
        <AnimatePresence mode="wait" initial={false}>
          <motion.svg
            key={theme}
            {...svgProps}
            className="size-[18px]"
            initial={{ opacity: 0, rotate: -45, scale: 0.8 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: 45, scale: 0.8 }}
            transition={{ duration: 0.15 }}
          >
            {isDark ? <MoonIcon /> : <SunIcon />}
          </motion.svg>
        </AnimatePresence>
      ) : (
        <>
          <svg {...svgProps} className="size-[18px] dark:hidden">
            <SunIcon />
          </svg>
          <svg {...svgProps} className="hidden size-[18px] dark:block">
            <MoonIcon />
          </svg>
        </>
      )}
    </button>
  );
}
