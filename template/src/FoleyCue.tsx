import React from "react";
import { Audio, Sequence, staticFile } from "remotion";
import type { SfxName } from "./types";

interface FoleyCueProps {
  /** Global frame when this micro-foley cue should fire */
  at: number;
  sfx: SfxName;
  volume?: number;
  durationFrames?: number;
  enabled?: boolean;
}

/**
 * Fires an event-synced micro-foley SFX on the exact animation/syllable frame.
 */
export const FoleyCue: React.FC<FoleyCueProps> = ({
  at,
  sfx,
  volume = 0.28,
  durationFrames = 26,
  enabled = true,
}) => {
  if (!enabled || sfx === "none" || at < 0) return null;
  return (
    <Sequence from={Math.round(at)} durationInFrames={durationFrames} name={`Foley: ${sfx}`}>
      <Audio src={staticFile(`sfx/${sfx}.wav`)} volume={volume} />
    </Sequence>
  );
};
