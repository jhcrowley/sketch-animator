import { KEYPOINT_NAMES, type KeypointName, type PoseFrame } from "@/types/pose";

/**
 * Procedural stand-in for real mocap: a character walks in place, stops, waves, then walks again.
 * The loop is seamless — the duration is a whole number of walk cycles and the wave weight is 0 at both ends.
 */

/** Aspect ratio (width / height) of the imaginary video frame the sample is "filmed" in. */
export const SAMPLE_ASPECT = 16 / 9;

const FPS = 30;
const CYCLE_S = 1.2; // seconds per full walk cycle (two steps)
const DURATION_S = CYCLE_S * 6;

const GROUND_Y = 0.86;
const THIGH = 0.19;
const SHIN = 0.19;
const UPPER_ARM = 0.105;
const FOREARM = 0.105;
const TORSO = 0.2;
const NECK_TO_NOSE = 0.11;
const SHOULDER_HALF = 0.04;
const HIP_HALF = 0.03;

type XY = { x: number; y: number };

const smoothstep = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Point `length` away from `from` at `angle` radians clockwise from straight down (+x is forward). */
const along = (from: XY, length: number, angle: number): XY => ({
  x: from.x + length * Math.sin(angle),
  y: from.y + length * Math.cos(angle),
});

/** 0 while walking, 1 while waving, with smooth ramps between. */
function waveWeight(t: number) {
  return smoothstep((t - 2.4) / 0.6) * (1 - smoothstep((t - 5.4) / 0.6));
}

/** One pose at time `t` seconds, in frame-height units (x from 0 to SAMPLE_ASPECT, y from 0 to 1, y down). */
function poseAt(t: number): Record<KeypointName, XY> {
  const wave = waveWeight(t);
  const walk = 1 - wave;
  const phase = (2 * Math.PI * t) / CYCLE_S;

  // Legs: thigh swings from the hip, knee flexes while the leg swings forward.
  const leg = (legPhase: number, hip: XY) => {
    const thigh = 0.5 * walk * Math.sin(legPhase);
    const flex = 1.0 * walk * Math.max(0, Math.cos(legPhase));
    const knee = along(hip, THIGH, thigh);
    const ankle = along(knee, SHIN, thigh - flex);
    return { knee, ankle };
  };

  // Keep the lowest foot on the ground so the body bobs as it walks.
  const probe = { x: 0, y: 0 };
  const reach = Math.max(
    leg(phase, probe).ankle.y,
    leg(phase + Math.PI, probe).ankle.y,
  );
  const cx = SAMPLE_ASPECT / 2 + 0.004 * walk * Math.sin(phase);
  const hipMid = { x: cx, y: GROUND_Y - reach };

  // Subject faces right in a three-quarter view, so their right side sits left of centre.
  const rHip = { x: hipMid.x - HIP_HALF, y: hipMid.y };
  const lHip = { x: hipMid.x + HIP_HALF, y: hipMid.y };
  const lLeg = leg(phase, lHip);
  const rLeg = leg(phase + Math.PI, rHip);

  const shoulderMid = { x: hipMid.x + 0.02 * walk, y: hipMid.y - TORSO };
  const rShoulder = { x: shoulderMid.x - SHOULDER_HALF, y: shoulderMid.y };
  const lShoulder = { x: shoulderMid.x + SHOULDER_HALF, y: shoulderMid.y };
  const nose = { x: shoulderMid.x + 0.014, y: shoulderMid.y - NECK_TO_NOSE };

  // Arms swing opposite their same-side leg while walking; the right arm raises and waves.
  const swing = 0.45 * walk * Math.sin(phase);
  const lUpper = -swing;
  const lElbow = along(lShoulder, UPPER_ARM, lUpper);
  const lWrist = along(lElbow, FOREARM, lUpper + 0.3);

  const rUpper = lerp(swing, -2.4, wave);
  const rFore = lerp(swing + 0.3, -3.0 + 0.55 * Math.sin(2 * Math.PI * 2.2 * t), wave);
  const rElbow = along(rShoulder, UPPER_ARM, rUpper);
  const rWrist = along(rElbow, FOREARM, rFore);

  return {
    nose,
    leftShoulder: lShoulder,
    rightShoulder: rShoulder,
    leftElbow: lElbow,
    rightElbow: rElbow,
    leftWrist: lWrist,
    rightWrist: rWrist,
    leftHip: lHip,
    rightHip: rHip,
    leftKnee: lLeg.knee,
    rightKnee: rLeg.knee,
    leftAnkle: lLeg.ankle,
    rightAnkle: rLeg.ankle,
  };
}

/** A looping walk-then-wave animation, normalized to the video frame as PoseFrame requires. */
export function generateSamplePoses(): PoseFrame[] {
  const count = Math.round(DURATION_S * FPS);
  return Array.from({ length: count }, (_, i) => {
    const seconds = i / FPS;
    const pose = poseAt(seconds);
    const keypoints = {} as PoseFrame["keypoints"];
    for (const name of KEYPOINT_NAMES) {
      keypoints[name] = { x: pose[name].x / SAMPLE_ASPECT, y: pose[name].y, score: 1 };
    }
    return { timestamp: Math.round(seconds * 1000), keypoints };
  });
}
