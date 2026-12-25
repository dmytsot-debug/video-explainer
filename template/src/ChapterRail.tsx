import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { THEMES } from "./themes";
import type { BeatsManifest, ThemeName } from "./types";

export interface ChapterRailProps {
  manifest: BeatsManifest;
  themeName?: ThemeName;
  /** Optional accent color override (defaults to theme.accent) */
  accentColor?: string;
}

/**
 * Sleek 4px segmented progress rail along the top safe margin showing
 * every shot filling smoothly across totalFrames.
 */
export const ChapterRail: React.FC<ChapterRailProps> = ({
  manifest,
  themeName = "editorial-dark",
  accentColor,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const isVertical = height > width;
  const theme = THEMES[themeName] || THEMES["editorial-dark"];
  const accent = accentColor || theme.accent;
  const isLightTheme = themeName === "clean-technical" || themeName === "warm-paper";

  if (!manifest.beats || manifest.beats.length === 0) {
    return null;
  }

  return (
    <div
      style={{
        position: "absolute",
        top: isVertical ? 148 : 18,
        left: 64,
        right: 64,
        height: 4,
        display: "flex",
        alignItems: "center",
        gap: 5,
        pointerEvents: "none",
        zIndex: 40,
      }}
    >
      {manifest.beats.map((beat) => {
        const dur = Math.max(1, beat.durationInFrames);
        const progress = Math.max(0, Math.min(1, (frame - beat.startFrame) / dur));
        const isActive = frame >= beat.startFrame && frame < beat.startFrame + dur;

        return (
          <div
            key={beat.id}
            style={{
              position: "relative",
              flexGrow: dur,
              flexBasis: 0,
              height: 4,
              borderRadius: 999,
              background: isLightTheme
                ? "rgba(15, 23, 42, 0.16)"
                : "rgba(255, 255, 255, 0.18)",
              overflow: "hidden",
              boxShadow: isLightTheme ? "none" : "0 1px 4px rgba(0, 0, 0, 0.35)",
            }}
          >
            {progress > 0 && (
              <div
                style={{
                  width: `${progress * 100}%`,
                  height: "100%",
                  borderRadius: 999,
                  background: accent,
                  opacity: isActive ? 1 : 0.78,
                  boxShadow: isActive ? `0 0 10px ${accent}` : "none",
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
};
