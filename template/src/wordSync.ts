import { anticipateAndMove, springProgress, type SPRING } from "./motion";
import type { BeatSpec, BeatsManifest } from "./types";

export interface WordSync {
  /** Exact global frame when wordQuery starts inside beatId */
  at: (beatId: string, wordQuery: string, fallbackProgress?: number) => number;
  /** Clamped [start, end] global frame tuple anchored on the exact spoken word */
  range: (
    beatId: string,
    wordQuery: string,
    durationFrames?: number,
    offsetFrames?: number
  ) => [number, number];
  /** Physical spring triggered on the exact spoken syllable */
  spring: (
    beatId: string,
    wordQuery: string,
    frame: number,
    preset?: keyof typeof SPRING,
    offsetFrames?: number
  ) => number;
  /** Disney anticipation recoil immediately before the word, launching right on impact */
  anticipate: (
    beatId: string,
    wordQuery: string,
    frame: number,
    recoilFrames?: number,
    launchFrames?: number
  ) => number;
}

function normalizeToken(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/**
 * Creates a word-exact visual sync helper backed by beats.json word timestamps.
 */
export function createWordSync(manifest: BeatsManifest, fps: number): WordSync {
  const beatMap = new Map<string, BeatSpec>();
  for (const beat of manifest.beats) {
    beatMap.set(beat.id, beat);
  }

  const at = (beatId: string, wordQuery: string, fallbackProgress = 0.15): number => {
    const beat = beatMap.get(beatId);
    if (!beat) return 0;

    const queryParts = wordQuery
      .trim()
      .split(/\s+/)
      .map(normalizeToken)
      .filter(Boolean);

    if (queryParts.length > 0 && beat.words?.length) {
      const firstNeedle = queryParts[0];
      const match = beat.words.find((w) => normalizeToken(w.text).includes(firstNeedle));
      if (match) {
        return Math.max(beat.startFrame, Math.round((match.startMs / 1000) * fps));
      }
    }
    return Math.round(beat.startFrame + beat.durationInFrames * fallbackProgress);
  };

  const range = (
    beatId: string,
    wordQuery: string,
    durationFrames = 16,
    offsetFrames = 0
  ): [number, number] => {
    const start = Math.max(0, at(beatId, wordQuery) + offsetFrames);
    return [start, start + Math.max(1, durationFrames)];
  };

  const spring = (
    beatId: string,
    wordQuery: string,
    frame: number,
    preset: keyof typeof SPRING = "snappy",
    offsetFrames = 0
  ): number => {
    const trigger = Math.max(0, at(beatId, wordQuery) + offsetFrames);
    return springProgress(frame, fps, preset, trigger);
  };

  const anticipate = (
    beatId: string,
    wordQuery: string,
    frame: number,
    recoilFrames = 6,
    launchFrames = 14
  ): number => {
    const trigger = at(beatId, wordQuery);
    return anticipateAndMove(frame, trigger, recoilFrames, launchFrames);
  };

  return { at, range, spring, anticipate };
}
