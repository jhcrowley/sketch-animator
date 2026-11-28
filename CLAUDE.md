@AGENTS.md

# Sketch Animator

Turns the motion in a video into a 2D line-drawing character animation.

## Architecture

The app is two independent halves joined by one data type:

```
video ──▶ mocap ──▶ PoseFrame[] ──▶ character ──▶ line-drawing animation
```

- **Mocap side**: takes a video and outputs `PoseFrame[]`, one frame per sampled video frame, sorted by `timestamp`. It owns everything about pose detection: the model, sampling rate, smoothing, and filling in dropped keypoints.
- **Character side**: takes `PoseFrame[]` and renders and animates a hand-drawn character. It owns rigging, stroke style, interpolation between frames, and playback. It must not depend on the video or on how poses were detected.
- **The contract**: `src/types/pose.ts`. Both sides import from there and never from each other. Either side should be replaceable (another pose model, a recorded JSON file, a different character) without touching the other.

The mocap side is built in `src/mocap/` and has its own page at `/mocap` (upload a video, see the skeleton overlay, tune smoothing in DialKit, export `PoseFrame[]` as JSON). The character side is not built yet; planned location `src/character/`.

### `PoseFrame`

```ts
interface PoseFrame {
  timestamp: number; // ms from the start of the video
  keypoints: Record<KeypointName, { x: number; y: number; score?: number }>;
}
```

- Keypoints: `nose`, plus left/right `Shoulder`, `Elbow`, `Wrist`, `Hip`, `Knee`, `Ankle` (13 total, listed in `KEYPOINT_NAMES`).
- Coordinates are normalized 0–1 to the video frame. The origin is top-left and `y` points down, so the character side has to account for the video's aspect ratio itself.
- `left`/`right` are the subject's own sides, not the viewer's.
- `score` is the detector's confidence, if the backend provides it.
- Every keypoint is present in every frame. If the detector loses one, the mocap side fills it in (by carrying it forward or interpolating) and can lower its `score`.

Changing `PoseFrame` affects both sides, so update this section whenever it changes.

## Stack

- Next.js (App Router, `src/` dir, Turbopack) + TypeScript + Tailwind CSS v4
- **Motion** (`motion/react`) for animation
- **DialKit** (`dialkit`) for live tuning. Call `useDialKit("Panel name", { ... })` in any client component; its panel is mounted once in `src/app/layout.tsx` and is hidden in production builds.
- **Geist / Geist Mono** via `next/font`, exposed as Tailwind's `font-sans` / `font-mono`

## Conventions

- **Theme**: the `dark` class on `<html>` is the source of truth. An inline script in `layout.tsx` sets it before first paint, using the value saved in `localStorage` or else the OS preference. Use Tailwind `dark:` variants and the `background` / `foreground` color tokens from `globals.css`. Read or change the theme with `useTheme()` from `src/components/theme.tsx`.
- Keep the UI minimal and neutral. Use opacity steps of `foreground` (`text-foreground/60`, `border-foreground/10`) rather than new colors.
- Import from `@/` (maps to `src/`).

## Commands

```bash
npm run dev     # http://localhost:3000
npm run build
npm run lint
```
