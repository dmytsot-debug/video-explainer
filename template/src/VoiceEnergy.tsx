import React from "react";
import { useCurrentFrame } from "remotion";
import type { BeatsManifest } from "./types";

function fallbackWordEnergy(manifest: BeatsManifest, frame: number): number {
  const fps = manifest.fps || 30;
  const ms = (frame / fps) * 1000;
  let peak = 0;

  for (const beat of manifest.beats) {
    if (ms < beat.startMs - 60 || ms > beat.endMs + 60) continue;
    for (const w of beat.words || []) {
      if (ms >= w.startMs - 30 && ms <= w.endMs + 40) {
        const span = Math.max(60, w.endMs - w.startMs);
        const t = Math.max(0, Math.min(1, (ms - w.startMs) / span));
        const envelope = Math.sin(t * Math.PI);
        const cadence = 0.82 + 0.18 * Math.sin(frame * 0.9);
        peak = Math.max(peak, (0.28 + 0.65 * envelope) * cadence);
      }
    }
  }
  return Math.max(0, Math.min(1, peak));
}

/**
 * Returns smoothed 0..1 voice energy at the given global frame.
 * Reads pre-extracted PCM RMS energy from beats.json (`manifest.energy`),
 * gracefully falling back to a word-window envelope if absent.
 */
export function useVoiceEnergy(
  manifest: BeatsManifest,
  frame: number,
  smoothingFrames = 3
): number {
  const energy = manifest.energy;
  const windowSize = Math.max(1, Math.round(smoothingFrames));

  if (Array.isArray(energy) && energy.length > 0) {
    const center = Math.round(frame);
    const half = Math.floor(windowSize / 2);
    let sum = 0;
    let count = 0;
    for (let offset = -half; offset <= windowSize - 1 - half; offset++) {
      const idx = Math.max(0, Math.min(energy.length - 1, center + offset));
      sum += energy[idx] ?? 0;
      count++;
    }
    return Math.max(0, Math.min(1, count > 0 ? sum / count : 0));
  }

  // Word-window fallback with simple trailing/centered averaging
  let sum = 0;
  const half = Math.floor(windowSize / 2);
  for (let offset = -half; offset <= windowSize - 1 - half; offset++) {
    sum += fallbackWordEnergy(manifest, Math.max(0, frame + offset));
  }
  return Math.max(0, Math.min(1, sum / windowSize));
}

export interface VoiceWaveBarProps {
  manifest: BeatsManifest;
  /** Number of reactive vertical bars (default 18) */
  bars?: number;
  /** Primary bar color (default "#38BDF8") */
  color?: string;
  /** Optional secondary highlight color for peak bars */
  secondaryColor?: string;
  /** Overall width in px (default 220) */
  width?: number;
  /** Maximum bar height in px (default 36) */
  height?: number;
  /** Smoothing window in frames (default 3) */
  smoothingFrames?: number;
  style?: React.CSSProperties;
}

/**
 * Lightweight live audio-reactive equalizer bar accent driven by useVoiceEnergy().
 */
export const VoiceWaveBar: React.FC<VoiceWaveBarProps> = ({
  manifest,
  bars = 18,
  color = "#38BDF8",
  secondaryColor,
  width = 220,
  height = 36,
  smoothingFrames = 3,
  style,
}) => {
  const frame = useCurrentFrame();
  const energy = useVoiceEnergy(manifest, frame, smoothingFrames);
  const gap = 4;
  const barWidth = Math.max(3, Math.floor((width - gap * (bars - 1)) / bars));

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap,
        width,
        height,
        pointerEvents: "none",
        ...style,
      }}
    >
      {Array.from({ length: bars }, (_, i) => {
        const normPos = bars > 1 ? i / (bars - 1) : 0.5;
        // Bell curve peaks near the center of the wave bar
        const bell = Math.sin(normPos * Math.PI);
        const harmonic = 0.55 + 0.45 * Math.abs(Math.sin(frame * 0.38 + i * 0.85));
        const activeLevel = energy * (0.28 + 0.72 * bell) * harmonic;
        const barH = Math.max(4, Math.round(4 + activeLevel * (height - 4)));
        const useSecondary = secondaryColor && activeLevel > 0.55;

        return (
          <div
            key={i}
            style={{
              width: barWidth,
              height: barH,
              borderRadius: 999,
              background: useSecondary ? secondaryColor : color,
              opacity: 0.35 + 0.65 * Math.min(1, energy * 1.2 + 0.12),
              boxShadow: energy > 0.25 ? `0 0 10px ${useSecondary ? secondaryColor : color}66` : "none",
            }}
          />
        );
      })}
    </div>
  );
};
