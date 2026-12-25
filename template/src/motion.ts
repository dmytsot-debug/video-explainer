import { Easing, interpolate, spring, type SpringConfig } from "remotion";
import type { BeatSpec, WordTiming } from "./types";

/**
 * Curated motion curves for realistic physical animation.
 *
 * RULE:
 * - Physical objects, UI cards, typography, icons, camera moves, and scene
 *   transitions MUST use ease-in-out / ease-out / ease-in / spring curves.
 * - Use EASE.linear (via linearMath()) ONLY when constant velocity is the
 *   mathematical or physical truth being explained (e.g., wave phase, function
 *   plots y = f(x), uniform motion, clocks, scanlines).
 */
export const EASE = {
  /** Smooth acceleration and deceleration — default for physical movement */
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  /** Fast start, smooth settle — ideal for entrances and reveals */
  out: Easing.bezier(0.22, 1, 0.36, 1),
  /** Smooth buildup into exit — ideal for elements leaving frame */
  in: Easing.bezier(0.64, 0, 0.78, 0),
  /** Crisp UI response with soft settle */
  snappy: Easing.bezier(0.2, 0.8, 0.2, 1),
  /** Pronounced anticipation & deceleration for hero transitions */
  dramatic: Easing.bezier(0.83, 0, 0.17, 1),
  /** Classical cubic ease-in-out */
  gentle: Easing.inOut(Easing.cubic),
  /** STRICTLY for mathematical/constant-rate phenomena (use via linearMath) */
  linear: Easing.linear,
} as const;

export const SPRING: Record<"gentle" | "snappy" | "bouncy" | "heavy", Partial<SpringConfig>> = {
  gentle: { damping: 20, stiffness: 90, mass: 1 },
  snappy: { damping: 16, stiffness: 170, mass: 0.9 },
  bouncy: { damping: 11, stiffness: 150, mass: 0.9 },
  heavy: { damping: 24, stiffness: 80, mass: 1.4 },
};

/**
 * Default physical interpolation with smooth ease-in-out and clamping.
 */
export function easeInOut(
  frame: number,
  inputRange: [number, number],
  outputRange: [number, number],
  easing: (t: number) => number = EASE.inOut
): number {
  return interpolate(frame, inputRange, outputRange, {
    easing,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
}

/**
 * Smooth entrance interpolation (fast start, organic settle).
 */
export function easeOut(
  frame: number,
  inputRange: [number, number],
  outputRange: [number, number],
  easing: (t: number) => number = EASE.out
): number {
  return interpolate(frame, inputRange, outputRange, {
    easing,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
}

/**
 * Smooth exit interpolation (gradual acceleration out of rest).
 */
export function easeIn(
  frame: number,
  inputRange: [number, number],
  outputRange: [number, number],
  easing: (t: number) => number = EASE.in
): number {
  return interpolate(frame, inputRange, outputRange, {
    easing,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
}

/**
 * Explicit constant-rate linear interpolation.
 * Use ONLY for mathematical/scientific concepts where linearity is the truth
 * (e.g., traveling wave phase, plotting y = f(x), constant-velocity physics,
 * clocks, or deterministic algorithm step sweeps).
 */
export function linearMath(
  frame: number,
  inputRange: [number, number],
  outputRange: [number, number],
  clamp = true
): number {
  return interpolate(frame, inputRange, outputRange, {
    easing: EASE.linear,
    extrapolateLeft: clamp ? "clamp" : "extend",
    extrapolateRight: clamp ? "clamp" : "extend",
  });
}

/**
 * Physics-based spring progress (0 -> 1) with optional delay in frames.
 */
export function springProgress(
  frame: number,
  fps: number,
  preset: keyof typeof SPRING = "gentle",
  delayFrames = 0
): number {
  return spring({
    frame: Math.max(0, frame - delayFrames),
    fps,
    config: SPRING[preset],
  });
}

/**
 * Returns frame delay for staggered choreography.
 */
export function stagger(index: number, stepFrames = 5): number {
  return index * stepFrames;
}

/**
 * Returns an eased 0..1 progress triggered when a specific spoken keyword
 * appears in the current beat's word timings.
 */
export function wordProgress(
  beatWords: WordTiming[],
  wordQuery: string,
  beatStartMs: number,
  currentBeatFrame: number,
  fps: number,
  durationFrames = 14
): number {
  const needle = wordQuery.toLowerCase();
  const match = beatWords.find((w) => w.text.toLowerCase().includes(needle));
  const triggerFrame = match
    ? Math.max(0, Math.round(((match.startMs - beatStartMs) / 1000) * fps))
    : 0;
  return easeOut(currentBeatFrame, [triggerFrame, triggerFrame + durationFrames], [0, 1]);
}

/**
 * Returns the exact GLOBAL frame when a spoken word starts inside a beat
 * (for syncing camera moves, morphs, or sparks inside MotionCanvas).
 */
export function wordFrame(beat: BeatSpec, wordQuery: string, fps: number): number {
  const needle = wordQuery.toLowerCase();
  const match = beat.words.find((w) => w.text.toLowerCase().includes(needle));
  if (!match) return beat.startFrame;
  return Math.max(beat.startFrame, Math.round((match.startMs / 1000) * fps));
}

/**
 * Disney anticipation + launch motion (0 -> -recoilAmount -> 1.0).
 * Pulls slightly back right before triggerFrame, then launches cleanly on impact.
 */
export function anticipateAndMove(
  frame: number,
  triggerFrame: number,
  recoilFrames = 6,
  launchFrames = 14,
  recoilAmount = 0.14
): number {
  const recoilStart = triggerFrame - recoilFrames;
  if (frame <= recoilStart) return 0;
  if (frame < triggerFrame) {
    return easeInOut(frame, [recoilStart, triggerFrame], [0, -recoilAmount], EASE.inOut);
  }
  return easeOut(frame, [triggerFrame, triggerFrame + launchFrames], [-recoilAmount, 1], EASE.out);
}

/**
 * Smoothly interpolates two #RRGGBB hex colors for act-driven mood transitions.
 */
export function lerpHex(hexA: string, hexB: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const parse = (h: string) => {
    const clean = h.replace("#", "");
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  };
  const [r1, g1, b1] = parse(hexA);
  const [r2, g2, b2] = parse(hexB);
  const toHex = (n: number) => Math.round(n).toString(16).padStart(2, "0");
  return `#${toHex(r1 + (r2 - r1) * clamped)}${toHex(g1 + (g2 - g1) * clamped)}${toHex(b1 + (b2 - b1) * clamped)}`;
}
