import type React from "react";

export type ThemeName =
  | "editorial-dark"
  | "linear-dark"
  | "clean-technical"
  | "warm-paper";

export type VideoStyle = "motion" | "3d" | "illustrated";

export type StyleSelector = "auto" | VideoStyle;

export type AspectRatio = "16:9" | "9:16";

export type SfxName =
  | "whoosh"
  | "pop"
  | "chime"
  | "tick"
  | "splash"
  | "zap"
  | "thud"
  | "hum"
  | "none";

export interface WordTiming {
  text: string;
  startMs: number;
  endMs: number;
}

export interface BeatSpec {
  id: string;
  label: string;
  narration: string;
  sfx?: SfxName;
  startMs: number;
  endMs: number;
  startFrame: number;
  durationInFrames: number;
  words: WordTiming[];
}

export interface BeatsManifest {
  fps: number;
  totalDurationMs: number;
  totalFrames: number;
  /** Per-frame normalized 0..1 voice RMS energy array (length === totalFrames) */
  energy?: number[];
  beats: BeatSpec[];
}

export interface VideoConfig {
  title: string;
  theme: ThemeName;
  style?: VideoStyle;
  aspect: AspectRatio;
  captions: boolean;
  /** Show sleek segmented shot progress rail along top safe margin (default true) */
  chapterRail?: boolean;
  /** Set true once public/narration/narration.mp3 has been generated */
  hasNarrationAudio: boolean;
  /** Set true once public/sfx/*.wav files have been generated */
  hasSfx: boolean;
  /** Set true once public/narration/music.wav has been generated */
  hasMusic: boolean;
}

export interface SafeArea {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface SceneProps {
  beat: BeatSpec;
}

export type SceneComponent = React.FC<SceneProps>;
