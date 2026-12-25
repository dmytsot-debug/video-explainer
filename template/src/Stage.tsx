import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { THEMES, type ThemeTokens } from "./themes";
import type { SafeArea, ThemeName } from "./types";
import { videoConfig } from "./video.config";

export interface ViewportContext {
  theme: ThemeTokens;
  isVertical: boolean;
  width: number;
  height: number;
  safeArea: SafeArea;
  fps: number;
  frame: number;
}

/**
 * Lightweight viewport hook for full-bleed MotionCanvas scenes.
 */
export function useViewport(themeOverride?: ThemeName): ViewportContext {
  const { width, height, fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const isVertical = height > width;
  const theme = THEMES[themeOverride ?? videoConfig.theme] || THEMES["editorial-dark"];

  const safeArea: SafeArea = isVertical
    ? {
        top: 170,
        right: 130,
        bottom: videoConfig.captions ? 390 : 160,
        left: 60,
      }
    : {
        top: 56,
        right: 80,
        bottom: videoConfig.captions ? 165 : 64,
        left: 80,
      };

  return {
    theme,
    isVertical,
    width,
    height,
    safeArea,
    fps,
    frame,
  };
}
