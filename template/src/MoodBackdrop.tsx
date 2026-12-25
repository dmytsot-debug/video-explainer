import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { EASE, lerpHex, linearMath } from "./motion";

export interface MoodKeyframe {
  frame: number;
  top: string;
  bottom: string;
  glowA: string;
  glowB: string;
  /** Optional underwater/volumetric caustic shaft opacity (0..1) */
  causticOpacity?: number;
}

interface MoodBackdropProps {
  moods: MoodKeyframe[];
}

/**
 * Act-driven Kurzgesagt-style atmospheric color mood backdrop.
 * Smoothly shifts full-canvas hues across story acts and renders animated
 * volumetric caustic light shafts when diving underwater or into energy fields.
 */
export const MoodBackdrop: React.FC<MoodBackdropProps> = ({ moods }) => {
  const frame = useCurrentFrame();
  const sorted = [...moods].sort((a, b) => a.frame - b.frame);

  let top = sorted[0]?.top ?? "#0B0F19";
  let bottom = sorted[0]?.bottom ?? "#131A2B";
  let glowA = sorted[0]?.glowA ?? "#38BDF8";
  let glowB = sorted[0]?.glowB ?? "#F59E0B";
  let caustic = sorted[0]?.causticOpacity ?? 0;

  if (sorted.length > 1) {
    if (frame >= sorted[sorted.length - 1].frame) {
      const last = sorted[sorted.length - 1];
      top = last.top;
      bottom = last.bottom;
      glowA = last.glowA;
      glowB = last.glowB;
      caustic = last.causticOpacity ?? 0;
    } else {
      for (let i = 0; i < sorted.length - 1; i++) {
        const a = sorted[i];
        const b = sorted[i + 1];
        if (frame >= a.frame && frame <= b.frame) {
          const t = interpolate(frame, [a.frame, Math.max(a.frame + 1, b.frame)], [0, 1], {
            easing: EASE.inOut,
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          top = lerpHex(a.top, b.top, t);
          bottom = lerpHex(a.bottom, b.bottom, t);
          glowA = lerpHex(a.glowA, b.glowA, t);
          glowB = lerpHex(a.glowB, b.glowB, t);
          caustic = (a.causticOpacity ?? 0) + ((b.causticOpacity ?? 0) - (a.causticOpacity ?? 0)) * t;
          break;
        }
      }
    }
  }

  const drift = linearMath(frame, [0, 300], [0, Math.PI * 2], false);

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(165deg, ${top} 0%, ${bottom} 100%)`,
        overflow: "hidden",
      }}
    >
      {/* Dual soft volumetric mood glows */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(1250px 820px at ${24 + Math.sin(drift) * 4}% 18%, ${glowA}38, transparent 62%), radial-gradient(1100px 760px at ${78 + Math.cos(drift) * 4}% 82%, ${glowB}32, transparent 62%)`,
        }}
      />

      {/* Animated underwater/volumetric caustic shafts */}
      {caustic > 0.01 && (
        <svg
          viewBox="0 0 1920 1080"
          preserveAspectRatio="xMidYMid slice"
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: caustic * 0.42 }}
        >
          <defs>
            <linearGradient id="causticBeam" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.65" />
              <stop offset="65%" stopColor="#38BDF8" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0, 1, 2, 3, 4].map((idx) => {
            const sway = Math.sin(drift + idx * 1.3) * 45;
            const bx = 220 + idx * 370 + sway;
            const bw = 130 + (idx % 2) * 55;
            return (
              <polygon
                key={idx}
                points={`${bx},-40 ${bx + bw},-40 ${bx + bw + 210},1120 ${bx + 90},1120`}
                fill="url(#causticBeam)"
              />
            );
          })}
        </svg>
      )}
    </AbsoluteFill>
  );
};
