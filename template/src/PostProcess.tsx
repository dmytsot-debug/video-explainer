import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";

export type PostProcessMode = "cinema" | "saas" | "paper";

interface PostProcessProps {
  /** Finishing preset matching the active visual style (default "cinema") */
  mode?: PostProcessMode;
  /** Dynamic warm volumetric bloom intensity (0..1), e.g. on light ignition */
  bloomIntensity?: number;
  bloomColor?: string;
  /** Subtle organic film grain / paper speckle opacity */
  grainOpacity?: number;
  /** Edge vignette strength */
  vignetteStrength?: number;
}

// Pre-computed deterministic organic grain stipples (10x faster than live feTurbulence)
const GRAIN_DOTS = Array.from({ length: 46 }, (_, i) => {
  const s1 = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  const s2 = Math.sin(i * 93.9898 + 17.133) * 24634.6345;
  const x = ((s1 - Math.floor(s1)) * 120).toFixed(1);
  const y = ((s2 - Math.floor(s2)) * 120).toFixed(1);
  const r = (0.7 + ((i * 7) % 10) * 0.08).toFixed(2);
  const light = i % 2 === 0 ? "#FFFFFF" : "#000000";
  return { x, y, r, light };
});

// Warm archival fiber speckles for paper mode
const PAPER_DOTS = Array.from({ length: 58 }, (_, i) => {
  const s1 = Math.sin(i * 17.313 + 41.91) * 43758.5453;
  const s2 = Math.sin(i * 63.171 + 11.73) * 24634.6345;
  const x = ((s1 - Math.floor(s1)) * 160).toFixed(1);
  const y = ((s2 - Math.floor(s2)) * 160).toFixed(1);
  const r = (0.55 + ((i * 5) % 9) * 0.09).toFixed(2);
  const tone = i % 3 === 0 ? "#8C6D46" : i % 3 === 1 ? "#A88B63" : "#6B5335";
  return { x, y, r, tone };
});

/**
 * After-Effects-style finishing overlay with 3 style-matched presets:
 *  - "cinema": stepped 12fps film grain, deep cinema vignette, screen bloom (3D)
 *  - "saas": ultra-fine dark glass grain, subtle vignette, crisp cool sheen (motion)
 *  - "paper": warm archival fiber texture, soft sepia edge wash, sunlit bloom (illustrated)
 */
export const PostProcess: React.FC<PostProcessProps> = ({
  mode = "cinema",
  bloomIntensity = 0,
  bloomColor,
  grainOpacity,
  vignetteStrength,
}) => {
  const frame = useCurrentFrame();
  const isPaper = mode === "paper";
  const isSaas = mode === "saas";

  const resolvedGrain = grainOpacity ?? (isPaper ? 0.045 : isSaas ? 0.024 : 0.055);
  const resolvedVignette = vignetteStrength ?? (isPaper ? 0.14 : isSaas ? 0.32 : 0.52);
  const resolvedBloomColor = bloomColor ?? (isPaper ? "#F4B840" : isSaas ? "#6366F1" : "#FBBF24");

  // Step grain gently at ~12fps for tactile texture without harsh flicker
  const step = isPaper ? 0 : Math.floor(frame / 2.5);
  const gx = (step * 37) % 120;
  const gy = (step * 53) % 120;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden", zIndex: 30 }}>
      {/* Dynamic volumetric bloom */}
      {bloomIntensity > 0.01 && (
        <AbsoluteFill
          style={{
            background: isPaper
              ? `radial-gradient(circle at 50% 38%, ${resolvedBloomColor}33 0%, ${resolvedBloomColor}10 42%, transparent 74%)`
              : `radial-gradient(circle at 50% 44%, ${resolvedBloomColor}44 0%, ${resolvedBloomColor}14 38%, transparent 72%)`,
            opacity: Math.min(1, bloomIntensity),
            mixBlendMode: isPaper ? "soft-light" : "screen",
          }}
        />
      )}

      {/* Lightweight stepped tactile film grain or archival paper texture */}
      {resolvedGrain > 0 && (
        <svg
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            opacity: resolvedGrain,
            mixBlendMode: isPaper ? "multiply" : "overlay",
          }}
        >
          <defs>
            {isPaper ? (
              <pattern
                id="paperGrain"
                width="160"
                height="160"
                patternUnits="userSpaceOnUse"
              >
                {PAPER_DOTS.map((d, i) => (
                  <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={d.tone} opacity="0.65" />
                ))}
                <line x1="18" y1="42" x2="31" y2="44" stroke="#8C6D46" strokeWidth="0.6" opacity="0.28" />
                <line x1="108" y1="114" x2="119" y2="111" stroke="#6B5335" strokeWidth="0.55" opacity="0.24" />
                <line x1="72" y1="22" x2="80" y2="25" stroke="#8C6D46" strokeWidth="0.5" opacity="0.22" />
              </pattern>
            ) : (
              <pattern
                id="cinemaGrain"
                width="120"
                height="120"
                patternUnits="userSpaceOnUse"
                patternTransform={`translate(${gx}, ${gy})`}
              >
                {GRAIN_DOTS.map((d, i) => (
                  <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={d.light} opacity="0.65" />
                ))}
              </pattern>
            )}
          </defs>
          <rect
            width="100%"
            height="100%"
            fill={isPaper ? "url(#paperGrain)" : "url(#cinemaGrain)"}
          />
        </svg>
      )}

      {/* Mode-matched vignette: warm sepia wash for paper, crisp subtle edge for SaaS, cinema dark for 3D */}
      <AbsoluteFill
        style={{
          background: isPaper
            ? `radial-gradient(ellipse at center, transparent 58%, rgba(120, 88, 52, ${resolvedVignette}) 100%)`
            : `radial-gradient(ellipse at center, transparent 54%, rgba(4, 7, 16, ${resolvedVignette}) 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};
