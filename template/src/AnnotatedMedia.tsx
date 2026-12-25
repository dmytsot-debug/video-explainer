import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { EASE, easeInOut, easeOut, springProgress } from "./motion";
import { THEMES } from "./themes";
import type { ThemeName } from "./types";

export interface MediaCallout {
  /** Target point X percentage (0..100) on the image */
  xPct: number;
  /** Target point Y percentage (0..100) on the image */
  yPct: number;
  label: string;
  sublabel?: string;
  color?: string;
  /** Global frame when this Vox-style callout animates in */
  triggerFrame: number;
  kind?: "reticle" | "ring" | "tag";
  anchorSide?: "left" | "right";
  ringRadius?: number;
}

interface AnnotatedMediaProps {
  /** Relative path inside public/ (e.g. "media/quadcopter.jpg") */
  src: string;
  mediaType?: "image" | "video";
  attribution: string;
  startFrame: number;
  durationInFrames: number;
  kenBurns?: {
    fromScale?: number;
    toScale?: number;
    fromX?: number;
    toX?: number;
    fromY?: number;
    toY?: number;
  };
  grade?: "documentary" | "cool" | "warm";
  callouts?: MediaCallout[];
  themeName?: ThemeName;
}

/**
 * Vox / Johnny Harris documentary-style full-bleed real photo/clip component
 * with smooth eased Ken Burns motion, editorial grading, animated SVG callout
 * reticles/rings/leader lines drawn directly over the footage, and attribution.
 */
export const AnnotatedMedia: React.FC<AnnotatedMediaProps> = ({
  src,
  mediaType = "image",
  attribution,
  startFrame,
  durationInFrames,
  kenBurns = {},
  grade = "documentary",
  callouts = [],
  themeName = "editorial-dark",
}) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const isVertical = height > width;
  const theme = THEMES[themeName] || THEMES["editorial-dark"];

  const endFrame = startFrame + Math.max(1, durationInFrames);
  const scale = easeInOut(
    frame,
    [startFrame, endFrame],
    [kenBurns.fromScale ?? 1.04, kenBurns.toScale ?? 1.15],
    EASE.inOut
  );
  const tx = easeInOut(frame, [startFrame, endFrame], [kenBurns.fromX ?? 0, kenBurns.toX ?? -18], EASE.inOut);
  const ty = easeInOut(frame, [startFrame, endFrame], [kenBurns.fromY ?? 0, kenBurns.toY ?? -8], EASE.inOut);

  const filterCss =
    grade === "cool"
      ? "contrast(1.08) saturate(0.95) brightness(0.84)"
      : grade === "warm"
      ? "contrast(1.08) saturate(1.1) sepia(0.1) brightness(0.84)"
      : "contrast(1.1) saturate(1.04) brightness(0.82)";

  const assetUrl = staticFile(src);

  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#060913" }}>
      {/* Full-bleed real photo or muted clip with smooth Ken Burns */}
      <AbsoluteFill
        style={{
          transform: `scale(${scale.toFixed(4)}) translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`,
          filter: filterCss,
        }}
      >
        {mediaType === "video" ? (
          <OffthreadVideo src={assetUrl} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        ) : (
          <Img src={assetUrl} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        )}
      </AbsoluteFill>

      {/* Editorial documentary vignette & bottom legibility scrim */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(6,10,20,0.08) 45%, rgba(6,10,20,0.68) 100%), linear-gradient(180deg, rgba(6,10,20,0.34) 0%, transparent 22%, transparent 68%, rgba(6,10,20,0.82) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Vox-style live animated SVG callouts drawn directly on top of the real footage */}
      {callouts.length > 0 && (
        <svg
          viewBox="0 0 1920 1080"
          preserveAspectRatio="xMidYMid slice"
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
        >
          {callouts.map((c, idx) => {
            const cx = (c.xPct / 100) * 1920;
            const cy = (c.yPct / 100) * 1080;
            const accent = c.color || theme.accent;
            const pop = springProgress(frame, fps, "snappy", c.triggerFrame);
            const draw = easeInOut(frame, [c.triggerFrame, c.triggerFrame + 16], [0, 1], EASE.out);
            const opacity = easeOut(frame, [c.triggerFrame, c.triggerFrame + 8], [0, 1]);
            if (opacity <= 0.01) return null;

            const side = c.anchorSide ?? (c.xPct > 55 ? "left" : "right");
            const dir = side === "right" ? 1 : -1;
            const r = c.ringRadius ?? 62;
            const elbowX = cx + dir * (r + 58);
            const elbowY = cy - 46;
            const endX = elbowX + dir * 70;
            const cardW = Math.max(250, c.label.length * 15 + 56);
            const cardH = c.sublabel ? 78 : 54;
            const cardX = side === "right" ? endX : endX - cardW;
            const cardY = elbowY - cardH / 2;
            const pulse = 1 + Math.sin((frame - c.triggerFrame) / 8) * 0.05;

            return (
              <g key={idx} opacity={opacity}>
                {/* Target reticle or highlight ring */}
                {c.kind === "ring" ? (
                  <g transform={`translate(${cx}, ${cy}) scale(${pulse})`}>
                    <circle
                      cx="0"
                      cy="0"
                      r={r}
                      fill="none"
                      stroke={accent}
                      strokeWidth="5"
                      strokeDasharray={2 * Math.PI * r}
                      strokeDashoffset={2 * Math.PI * r * (1 - draw)}
                    />
                    <circle cx="0" cy="0" r={r + 12} fill="none" stroke={accent} strokeWidth="2" strokeDasharray="8 10" opacity="0.55" />
                  </g>
                ) : (
                  <g transform={`translate(${cx}, ${cy}) scale(${pop * pulse})`}>
                    <circle cx="0" cy="0" r={r * 0.72} fill="none" stroke={accent} strokeWidth="4" opacity="0.85" />
                    <circle cx="0" cy="0" r="9" fill={accent} />
                    <line x1={-r} y1="0" x2={-r * 0.45} y2="0" stroke={accent} strokeWidth="3.5" strokeLinecap="round" />
                    <line x1={r * 0.45} y1="0" x2={r} y2="0" stroke={accent} strokeWidth="3.5" strokeLinecap="round" />
                    <line x1="0" y1={-r} x2="0" y2={-r * 0.45} stroke={accent} strokeWidth="3.5" strokeLinecap="round" />
                    <line x1="0" y1={r * 0.45} x2="0" y2={r} stroke={accent} strokeWidth="3.5" strokeLinecap="round" />
                  </g>
                )}

                {/* Animated leader line */}
                <path
                  d={`M ${cx + dir * (r * 0.75)} ${cy - 10} L ${elbowX} ${elbowY} L ${endX} ${elbowY}`}
                  fill="none"
                  stroke={accent}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="360"
                  strokeDashoffset={360 * (1 - draw)}
                />

                {/* Crisp floating telemetry chip */}
                <g transform={`translate(${cardX}, ${cardY}) scale(${pop})`} style={{ transformOrigin: `${side === "right" ? "0%" : "100%"} 50%` }}>
                  <rect
                    x="0"
                    y="0"
                    width={cardW}
                    height={cardH}
                    rx="14"
                    fill="rgba(10, 15, 28, 0.88)"
                    stroke={accent}
                    strokeWidth="2.5"
                  />
                  <text
                    x="22"
                    y={c.sublabel ? 33 : 35}
                    fill="#F8FAFC"
                    fontSize="24"
                    fontWeight="800"
                    fontFamily={theme.fontMono}
                  >
                    {c.label}
                  </text>
                  {c.sublabel && (
                    <text
                      x="22"
                      y="60"
                      fill={accent}
                      fontSize="18"
                      fontWeight="700"
                      fontFamily={theme.fontBody}
                    >
                      {c.sublabel}
                    </text>
                  )}
                </g>
              </g>
            );
          })}
        </svg>
      )}

      {/* Clean source attribution pill above captions */}
      <div
        style={{
          position: "absolute",
          right: isVertical ? 36 : 48,
          bottom: isVertical ? 355 : 126,
          padding: "6px 14px",
          borderRadius: 999,
          background: "rgba(9, 13, 24, 0.76)",
          border: "1px solid rgba(148, 163, 184, 0.28)",
          color: "#CBD5E1",
          fontSize: isVertical ? 18 : 16,
          fontWeight: 600,
          fontFamily: theme.fontBody,
          backdropFilter: "blur(6px)",
        }}
      >
        Source: {attribution}
      </div>
    </AbsoluteFill>
  );
};
