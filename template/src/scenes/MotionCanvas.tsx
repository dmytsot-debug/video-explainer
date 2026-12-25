import React from "react";
import { AbsoluteFill } from "remotion";
import { CameraRig, ParallaxLayer, type CameraKeyframe } from "../Camera";
import { useViewport } from "../Stage";
import { springProgress } from "../motion";
import type { BeatsManifest } from "../types";

export const MotionCanvas: React.FC<{ manifest: BeatsManifest }> = ({ manifest }) => {
  const { theme, frame, fps } = useViewport();
  const total = Math.max(90, manifest.totalFrames);

  const keyframes: CameraKeyframe[] = [
    { frame: 0, x: 0, y: 0, zoom: 1.0 },
    { frame: Math.round(total * 0.5), x: 80, y: -20, zoom: 1.18 },
    { frame: total, x: 0, y: 0, zoom: 1.02 },
  ];

  const pop = springProgress(frame, fps, "snappy", 6);

  return (
    <AbsoluteFill style={{ background: theme.bgGradient, color: theme.text }}>
      <CameraRig keyframes={keyframes}>
        {/* Distant atmospheric bokeh layer */}
        <ParallaxLayer depth={0.25}>
          <svg viewBox="0 0 1920 1080" style={{ width: "100%", height: "100%" }}>
            <circle cx="420" cy="260" r="340" fill={theme.accent} opacity="0.09" />
            <circle cx="1520" cy="780" r="380" fill={theme.accentSecondary} opacity="0.08" />
          </svg>
        </ParallaxLayer>

        {/* Midground architectural grid */}
        <ParallaxLayer depth={0.55}>
          <div
            style={{
              width: "100%",
              height: "100%",
              backgroundImage: `linear-gradient(${theme.gridColor} 1px, transparent 1px), linear-gradient(90deg, ${theme.gridColor} 1px, transparent 1px)`,
              backgroundSize: "72px 72px",
            }}
          />
        </ParallaxLayer>

        {/* Hero world layer (replace with continuous animated topic world) */}
        <ParallaxLayer depth={1.0}>
          <svg viewBox="0 0 1920 1080" style={{ width: "100%", height: "100%" }}>
            <g transform={`translate(960, 500) scale(${pop})`}>
              <circle cx="0" cy="0" r="140" fill={theme.accentSoft} stroke={theme.accent} strokeWidth="4" />
              <text
                x="0"
                y="12"
                textAnchor="middle"
                fill={theme.text}
                fontSize="36"
                fontWeight="800"
                fontFamily={theme.fontDisplay}
              >
                MotionCanvas Ready
              </text>
            </g>
          </svg>
        </ParallaxLayer>
      </CameraRig>
    </AbsoluteFill>
  );
};
