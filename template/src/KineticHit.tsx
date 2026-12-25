import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { EASE, easeOut, springProgress } from "./motion";
import { THEMES } from "./themes";
import type { ThemeName } from "./types";

export interface KineticHitProps {
  /** Small uppercase tracked eyebrow above the main stat/headline */
  eyebrow?: string;
  /** Giant kinetic punch headline or stat (e.g. "6.5 BILLION SUNS", "48,000 RPM") */
  headline: string;
  /** Crisp supporting sublabel underneath */
  sublabel?: string;
  /** Accent color for the flash, rule, and glow (defaults to theme.accent) */
  accentColor?: string;
  /** Frame when the kinetic hit slams in (default 0) */
  enterFrame?: number;
  /** Optional custom full-bleed backdrop CSS background */
  background?: string;
  /** Theme tokens (default "editorial-dark") */
  themeName?: ThemeName;
}

export const KineticHit: React.FC<KineticHitProps> = ({
  eyebrow,
  headline,
  sublabel,
  accentColor,
  enterFrame = 0,
  background,
  themeName = "editorial-dark",
}) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const isVertical = height > width;
  const theme = THEMES[themeName] || THEMES["editorial-dark"];
  const accent = accentColor || theme.accent;

  const slam = springProgress(frame, fps, "snappy", enterFrame);
  const subFade = easeOut(frame, [enterFrame + 6, enterFrame + 16], [0, 1], EASE.out);
  const flashOpacity = easeOut(frame, [enterFrame, enterFrame + 12], [0.42, 0], EASE.out);
  const ringScale = easeOut(frame, [enterFrame, enterFrame + 22], [0.45, 1.85], EASE.out);
  const ringOpacity = easeOut(frame, [enterFrame, enterFrame + 22], [0.55, 0], EASE.out);
  const ruleWidth = easeOut(frame, [enterFrame + 3, enterFrame + 16], [0, isVertical ? 280 : 380], EASE.out);

  // Subtle camera impact micro-shake decaying within 8 frames of slam
  const age = Math.max(0, frame - enterFrame);
  const shakeDecay = easeOut(age, [0, 8], [1, 0], EASE.out);
  const shakeX = Math.sin(age * 2.8) * 6 * shakeDecay;
  const shakeY = Math.cos(age * 3.5) * 4 * shakeDecay;

  // Responsive headline font size based on character count & aspect
  const len = headline.length;
  const headlineSize = isVertical
    ? len > 20
      ? 84
      : len > 12
      ? 106
      : 132
    : len > 22
    ? 104
    : len > 13
    ? 134
    : 164;

  const slamScale = 1.28 - slam * 0.28;
  const isLightTheme = themeName === "clean-technical" || themeName === "warm-paper";

  const defaultBg = isLightTheme
    ? `radial-gradient(960px 620px at 50% 45%, ${accent}24 0%, transparent 66%), ${theme.bg}`
    : `radial-gradient(980px 640px at 50% 45%, ${accent}30 0%, rgba(10, 14, 24, 0.96) 66%), #060912`;

  return (
    <AbsoluteFill
      style={{
        background: background || defaultBg,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      {/* Expanding shockwave ring on impact */}
      <div
        style={{
          position: "absolute",
          width: isVertical ? 540 : 680,
          height: isVertical ? 540 : 680,
          borderRadius: "50%",
          border: `3px solid ${accent}`,
          opacity: ringOpacity,
          transform: `scale(${ringScale})`,
          pointerEvents: "none",
        }}
      />

      {/* Dynamic accent flash on exact hit frame */}
      {flashOpacity > 0.005 && (
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at 50% 46%, ${accent} 0%, transparent 72%)`,
            opacity: flashOpacity,
            mixBlendMode: isLightTheme ? "multiply" : "screen",
            pointerEvents: "none",
          }}
        />
      )}

      {/* Main kinetic typography block cleanly above captions */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          paddingTop: isVertical ? 150 : 20,
          paddingBottom: isVertical ? 360 : 145,
          paddingLeft: isVertical ? 60 : 120,
          paddingRight: isVertical ? 60 : 120,
          transform: `translate3d(${shakeX}px, ${shakeY}px, 0)`,
        }}
      >
        {eyebrow && (
          <div
            style={{
              fontFamily: theme.fontMono,
              fontSize: isVertical ? 26 : 24,
              fontWeight: 700,
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              color: accent,
              marginBottom: isVertical ? 20 : 16,
              opacity: Math.min(1, slam * 1.4),
              transform: `translateY(${(1 - slam) * -14}px)`,
            }}
          >
            {eyebrow}
          </div>
        )}

        <div
          style={{
            fontFamily: theme.fontDisplay,
            fontSize: headlineSize,
            fontWeight: 900,
            lineHeight: 0.98,
            letterSpacing: "-0.03em",
            color: theme.text,
            textShadow: isLightTheme
              ? `0 12px 32px ${accent}22`
              : `0 14px 48px rgba(0, 0, 0, 0.55), 0 0 42px ${accent}44`,
            opacity: Math.min(1, slam * 1.6),
            transform: `scale(${slamScale})`,
            maxWidth: isVertical ? 960 : 1620,
          }}
        >
          {headline}
        </div>

        {/* Dynamic accent rule */}
        <div
          style={{
            width: ruleWidth,
            height: 6,
            borderRadius: 999,
            background: accent,
            marginTop: isVertical ? 28 : 24,
            marginBottom: sublabel ? (isVertical ? 26 : 22) : 0,
            boxShadow: `0 0 24px ${accent}88`,
          }}
        />

        {sublabel && (
          <div
            style={{
              fontFamily: theme.fontBody,
              fontSize: isVertical ? 34 : 32,
              fontWeight: 600,
              lineHeight: 1.32,
              color: theme.textMuted,
              maxWidth: isVertical ? 840 : 1120,
              opacity: subFade,
              transform: `translateY(${(1 - subFade) * 14}px)`,
            }}
          >
            {sublabel}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
