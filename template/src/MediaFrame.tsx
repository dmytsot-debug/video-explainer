import React from "react";
import {
  AbsoluteFill,
  Img,
  OffthreadVideo,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { EASE, easeInOut } from "./motion";
import { THEMES } from "./themes";
import type { ThemeName } from "./types";

export interface KenBurnsConfig {
  fromScale?: number;
  toScale?: number;
  fromX?: number;
  toX?: number;
  fromY?: number;
  toY?: number;
}

export interface MediaFrameProps {
  /** Local asset path inside public/ (e.g. "media/m87-black-hole.jpg") */
  src: string;
  /** Media kind; auto-detects video for .mp4/.webm/.mov if omitted */
  mediaType?: "image" | "video";
  /** Credit displayed as "Source: <attribution>" pill */
  attribution?: string;
  /** Full-bleed hero frame or beveled Picture-in-Picture card (default "pip") */
  mode?: "full-bleed" | "pip";
  /** Frame when Ken Burns motion begins (default 0) */
  startFrame?: number;
  /** Duration in frames over which Ken Burns eases (default 120) */
  durationInFrames?: number;
  /** Smooth eased Ken Burns pan/zoom parameters (never linear) */
  kenBurns?: KenBurnsConfig;
  /** Optional editorial color wash / duotone tint (e.g. "rgba(56, 189, 248, 0.2)") */
  editorialTint?: string;
  /** Optional video start offset in frames */
  startFrom?: number;
  /** Optional video playback rate (default 1) */
  playbackRate?: number;
  /** Theme tokens for attribution pill & glass trim (default "editorial-dark") */
  themeName?: ThemeName;
  /** Corner radius in px for pip mode (default 24) */
  borderRadius?: number;
  /** Optional container style overrides (position/size for pip mode) */
  style?: React.CSSProperties;
}

function resolveSrc(src: string): string {
  if (/^(https?:|data:|blob:|\/)/i.test(src)) {
    return src;
  }
  return staticFile(src);
}

function inferMediaType(src: string, explicit?: "image" | "video"): "image" | "video" {
  if (explicit) return explicit;
  return /\.(mp4|webm|mov)(\?|$)/i.test(src) ? "video" : "image";
}

export const MediaFrame: React.FC<MediaFrameProps> = ({
  src,
  mediaType,
  attribution,
  mode = "pip",
  startFrame = 0,
  durationInFrames = 120,
  kenBurns,
  editorialTint,
  startFrom,
  playbackRate = 1,
  themeName = "editorial-dark",
  borderRadius = 24,
  style,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const isVertical = height > width;
  const theme = THEMES[themeName] || THEMES["editorial-dark"];

  const kind = inferMediaType(src, mediaType);
  const resolvedSrc = resolveSrc(src);

  const kb: Required<KenBurnsConfig> = {
    fromScale: kenBurns?.fromScale ?? (mode === "full-bleed" ? 1.04 : 1.02),
    toScale: kenBurns?.toScale ?? (mode === "full-bleed" ? 1.13 : 1.1),
    fromX: kenBurns?.fromX ?? 0,
    toX: kenBurns?.toX ?? (mode === "full-bleed" ? -18 : -10),
    fromY: kenBurns?.fromY ?? 0,
    toY: kenBurns?.toY ?? -8,
  };

  const endFrame = startFrame + Math.max(1, durationInFrames);
  const scale = easeInOut(frame, [startFrame, endFrame], [kb.fromScale, kb.toScale], EASE.inOut);
  const tx = easeInOut(frame, [startFrame, endFrame], [kb.fromX, kb.toX], EASE.inOut);
  const ty = easeInOut(frame, [startFrame, endFrame], [kb.fromY, kb.toY], EASE.inOut);

  const mediaStyle: React.CSSProperties = {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    transform: `scale(${scale}) translate3d(${tx}px, ${ty}px, 0)`,
    transformOrigin: "center center",
    willChange: "transform",
  };

  const mediaEl =
    kind === "video" ? (
      <OffthreadVideo
        src={resolvedSrc}
        muted
        startFrom={startFrom}
        playbackRate={playbackRate}
        style={mediaStyle}
      />
    ) : (
      <Img src={resolvedSrc} style={mediaStyle} />
    );

  const attributionPill = attribution ? (
    <div
      style={{
        position: "absolute",
        right: mode === "full-bleed" ? (isVertical ? 48 : 64) : 18,
        bottom: mode === "full-bleed" ? (isVertical ? 410 : 182) : 18,
        padding: mode === "full-bleed" ? "7px 14px" : "6px 12px",
        borderRadius: 999,
        background: "rgba(7, 11, 20, 0.72)",
        border: "1px solid rgba(255, 255, 255, 0.22)",
        backdropFilter: "blur(8px)",
        boxShadow: "0 6px 20px rgba(0, 0, 0, 0.35)",
        fontFamily: theme.fontBody,
        fontSize: mode === "full-bleed" ? (isVertical ? 22 : 17) : 15,
        fontWeight: 600,
        letterSpacing: "0.02em",
        color: "#F1F5F9",
        pointerEvents: "none",
        maxWidth: mode === "full-bleed" ? (isVertical ? 820 : 680) : "85%",
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
      }}
    >
      Source: {attribution}
    </div>
  ) : null;

  if (mode === "full-bleed") {
    return (
      <AbsoluteFill style={{ overflow: "hidden", ...style }}>
        {mediaEl}

        {editorialTint && (
          <AbsoluteFill
            style={{
              background: editorialTint,
              mixBlendMode: "color",
              pointerEvents: "none",
            }}
          />
        )}

        {/* Subtle editorial legibility vignette + glass rim sheen */}
        <AbsoluteFill
          style={{
            background:
              "linear-gradient(180deg, rgba(6,10,20,0.28) 0%, transparent 24%, transparent 66%, rgba(6,10,20,0.52) 100%)",
            boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.16)",
            pointerEvents: "none",
          }}
        />

        {attributionPill}
      </AbsoluteFill>
    );
  }

  // Beveled glass PiP frame with top rim highlight & cinema drop shadow
  return (
    <div
      style={{
        position: "relative",
        width: isVertical ? 880 : 920,
        height: isVertical ? 540 : 540,
        borderRadius,
        overflow: "hidden",
        background: "#090D16",
        border: "1.5px solid rgba(255, 255, 255, 0.24)",
        boxShadow:
          "0 28px 70px rgba(0, 0, 0, 0.56), 0 8px 22px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.35)",
        ...style,
      }}
    >
      {mediaEl}

      {editorialTint && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: editorialTint,
            mixBlendMode: "color",
            pointerEvents: "none",
          }}
        />
      )}

      {/* Beveled glass rim highlight & subtle inner specular sheen */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius,
          background:
            "linear-gradient(135deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.03) 26%, transparent 55%, rgba(0,0,0,0.26) 100%)",
          boxShadow: "inset 0 0 0 1px rgba(255, 255, 255, 0.14)",
          pointerEvents: "none",
        }}
      />

      {attributionPill}
    </div>
  );
};
