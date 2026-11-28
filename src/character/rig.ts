import type { Point, Skeleton } from "./timeline";

/** One line the character is drawn with. `id` keeps its hand-drawn quirks stable between frames. */
export interface Limb {
  id: string;
  points: Point[];
}

export interface Figure {
  limbs: Limb[];
  head: { center: Point; radius: number };
}

const mid = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const dist = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);

/**
 * Rigs a skeleton (in drawing units, so the aspect ratio is already applied) into strokes.
 * The head is a circle at the nose, sized from the torso so it stays in proportion at any distance.
 */
export function buildFigure(sk: Skeleton, headSize: number): Figure {
  const shoulders = mid(sk.leftShoulder, sk.rightShoulder);
  const hips = mid(sk.leftHip, sk.rightHip);
  const radius = dist(shoulders, hips) * 0.25 * headSize;
  const center = sk.nose;

  const limbs: Limb[] = [
    { id: "spine", points: [shoulders, hips] },
    { id: "shoulders", points: [sk.rightShoulder, sk.leftShoulder] },
    { id: "hips", points: [sk.rightHip, sk.leftHip] },
    { id: "leftArm", points: [sk.leftShoulder, sk.leftElbow, sk.leftWrist] },
    { id: "rightArm", points: [sk.rightShoulder, sk.rightElbow, sk.rightWrist] },
    { id: "leftLeg", points: [sk.leftHip, sk.leftKnee, sk.leftAnkle] },
    { id: "rightLeg", points: [sk.rightHip, sk.rightKnee, sk.rightAnkle] },
  ];

  // Neck runs from the shoulders to the edge of the head; skip it if the head sits on the shoulders.
  const gap = dist(shoulders, center);
  if (gap > radius * 1.15) {
    const t = (gap - radius) / gap;
    limbs.push({
      id: "neck",
      points: [shoulders, { x: shoulders.x + (center.x - shoulders.x) * t, y: shoulders.y + (center.y - shoulders.y) * t }],
    });
  }

  return { limbs, head: { center, radius } };
}
