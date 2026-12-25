import React from "react";
import { AbsoluteFill } from "remotion";
import { EASE, easeInOut, easeOut } from "./motion";
import type { BeatSpec } from "./types";

export interface BeatRange {
  startFrame: number;
  endFrame: number;
  durationInFrames: number;
  beat: BeatSpec;
}

export function beatRange(beats: BeatSpec[], id: string, fallbackIndex = 0): BeatRange {
  const beat = beats.find((b) => b.id === id) || beats[Math.min(fallbackIndex, beats.length - 1)];
  return {
    startFrame: beat.startFrame,
    endFrame: beat.startFrame + beat.durationInFrames,
    durationInFrames: beat.durationInFrames,
    beat,
  };
}

export function whipProgress(frame: number, triggerFrame: number, duration = 14): number {
  return easeInOut(frame, [triggerFrame, triggerFrame + duration], [0, 1], EASE.dramatic);
}

export function morphProgress(frame: number, triggerFrame: number, duration = 22): number {
  return easeInOut(frame, [triggerFrame, triggerFrame + duration], [0, 1], EASE.inOut);
}

interface LiquidWaveWipeProps {
  /** 0 -> 1 sweep progress (typically whipProgress(frame, trigger, 18)) */
  progress: number;
  color: string;
  highlightColor?: string;
  direction?: "left" | "right";
}

/**
 * Full-screen organic curved wave wipe that physically sweeps across frame
 * instead of a flat opacity fade.
 */
export const LiquidWaveWipe: React.FC<LiquidWaveWipeProps> = ({
  progress,
  color,
  highlightColor = "#38BDF8",
  direction = "right",
}) => {
  if (progress <= 0.005 || progress >= 0.995) return null;
  // Sweeps from off-screen -> covers full frame at 0.5 -> exits opposite side
  const xPct = direction === "right" ? -120 + progress * 240 : 120 - progress * 240;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      <svg
        viewBox="0 0 1920 1080"
        preserveAspectRatio="none"
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          transform: `translateX(${xPct}%)`,
        }}
      >
        <path
          d="M -200 0 L 1880 0 Q 2120 270 1960 540 Q 1800 810 2060 1080 L -200 1080 Q -380 810 -220 540 Q -60 270 -200 0 Z"
          fill={color}
        />
        <path
          d="M 1880 0 Q 2120 270 1960 540 Q 1800 810 2060 1080"
          fill="none"
          stroke={highlightColor}
          strokeWidth="14"
          opacity="0.7"
        />
      </svg>
    </AbsoluteFill>
  );
};

interface ZoomThroughPortalProps {
  /** 0 -> 1 enter progress */
  enterProgress: number;
  /** 0 -> 1 exit progress (0 while visible, 1 once closed) */
  exitProgress?: number;
  /** Portal origin percentage (default 50, 50) */
  originX?: number;
  originY?: number;
  children: React.ReactNode;
}

/**
 * Physical scale-through portal transition (clip-path iris + zoom surge)
 * replacing flat opacity cross-fades when diving into macro worlds.
 */
export const ZoomThroughPortal: React.FC<ZoomThroughPortalProps> = ({
  enterProgress,
  exitProgress = 0,
  originX = 50,
  originY = 50,
  children,
}) => {
  if (enterProgress <= 0.005 || exitProgress >= 0.995) return null;
  const openRadius = enterProgress * (1 - exitProgress) * 145;
  const scale = 0.78 + enterProgress * 0.22 + exitProgress * 0.14;

  return (
    <AbsoluteFill
      style={{
        clipPath: `circle(${openRadius.toFixed(1)}% at ${originX}% ${originY}%)`,
        transform: `scale(${scale.toFixed(4)})`,
        transformOrigin: `${originX}% ${originY}%`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

interface LiquidSplashProps {
  triggerFrame: number;
  frame: number;
  x: number;
  y: number;
  color: string;
}

/**
 * Reactive secondary-motion SVG splash droplets + expanding surface shockwave
 * rendered inside a world-space SVG when an object hits liquid.
 */
export const LiquidSplash: React.FC<LiquidSplashProps> = ({
  triggerFrame,
  frame,
  x,
  y,
  color,
}) => {
  const local = frame - triggerFrame;
  if (local < 0 || local > 26) return null;

  const t = easeOut(local, [0, 22], [0, 1]);
  const fade = easeOut(local, [10, 26], [1, 0]);

  const droplets = [
    { vx: -72, vy: -78, r: 9 },
    { vx: -36, vy: -102, r: 7 },
    { vx: 38, vy: -98, r: 8 },
    { vx: 76, vy: -72, r: 9 },
    { vx: -96, vy: -44, r: 6 },
    { vx: 98, vy: -42, r: 6 },
  ];

  return (
    <g transform={`translate(${x}, ${y})`} opacity={fade}>
      {/* Expanding surface ripple ellipse */}
      <ellipse
        cx="0"
        cy="0"
        rx={28 + t * 110}
        ry={6 + t * 14}
        fill="none"
        stroke={color}
        strokeWidth={4 * (1 - t * 0.6)}
        opacity={0.85}
      />
      {/* Parabolic flying droplets */}
      {droplets.map((d, idx) => {
        const dx = d.vx * t;
        const dy = d.vy * t + 115 * t * t; // gravity arc
        return <circle key={idx} cx={dx} cy={dy} r={d.r * (1 - t * 0.35)} fill={color} />;
      })}
    </g>
  );
};
