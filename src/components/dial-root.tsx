"use client";

import { DialRoot as DialKitRoot } from "dialkit";
import "dialkit/styles.css";
import { useTheme } from "./theme";

/** DialKit's tuning panel, synced to the app theme. Hidden in production builds by default. */
export function DialRoot() {
  const { theme } = useTheme();
  return <DialKitRoot position="bottom-right" theme={theme} />;
}
