import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import type { Caption } from "@remotion/captions";
import beatsData from "../public/narration/beats.json";
import timestampsData from "../public/narration/timestamps.json";
import { Captions } from "./Captions";
import { ChapterRail } from "./ChapterRail";
import { MotionCanvas } from "./scenes";
import type { BeatsManifest } from "./types";
import { videoConfig } from "./video.config";

const manifest = beatsData as BeatsManifest;
const captions = timestampsData as Caption[];

/**
 * Smoothly auto-ducks background music beneath spoken narration (-20 dB under voice,
 * gently rising in pauses and outro).
 */
function duckedMusicVolume(frame: number, fps: number, tokens: Caption[]): number {
  const ms = (frame / fps) * 1000;
  const speaking = tokens.some((tok) => ms >= tok.startMs - 160 && ms <= tok.endMs + 220);
  return speaking ? 0.13 : 0.24;
}

export const ExplainerVideo: React.FC = () => {
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill>
      {videoConfig.hasNarrationAudio && (
        <Audio src={staticFile("narration/narration.mp3")} volume={1} />
      )}

      {/* Auto-ducked procedural ambient synth music bed */}
      {videoConfig.hasMusic && (
        <Audio
          src={staticFile("narration/music.wav")}
          volume={(f) => duckedMusicVolume(f, fps, captions)}
        />
      )}

      {/* Subtle beat-synced procedural SFX cues */}
      {videoConfig.hasSfx &&
        manifest.beats.map((beat) => {
          if (!beat.sfx || beat.sfx === "none") return null;
          return (
            <Sequence
              key={`sfx-${beat.id}`}
              from={beat.startFrame}
              durationInFrames={Math.min(30, beat.durationInFrames)}
              name={`SFX: ${beat.sfx} (${beat.id})`}
            >
              <Audio src={staticFile(`sfx/${beat.sfx}.wav`)} volume={0.22} />
            </Sequence>
          );
        })}

      {/* Continuous camera-driven full-bleed motion graphics world */}
      <MotionCanvas manifest={manifest} />

      {videoConfig.chapterRail !== false && (
        <ChapterRail manifest={manifest} themeName={videoConfig.theme} />
      )}

      {videoConfig.captions && (
        <Captions captions={captions} themeName={videoConfig.theme} />
      )}
    </AbsoluteFill>
  );
};
