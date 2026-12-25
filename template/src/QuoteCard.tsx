import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { EASE, easeOut, springProgress } from "./motion";
import { THEMES } from "./themes";
import type { ThemeName } from "./types";

export interface QuoteCardProps {
  quote: string;
  author: string;
  roleOrSource?: string;
  /** Frame when the card springs in (default 0) */
  enterFrame?: number;
  /** Accent color override (defaults to theme.accent) */
  accentColor?: string;
  /** Optional 0..1 word-synced progress driving the accent bar fill */
  accentProgress?: number;
  /** Theme tokens (default "editorial-dark") */
  themeName?: ThemeName;
  /** Optional style overrides for the outer card */
  style?: React.CSSProperties;
}

export const QuoteCard: React.FC<QuoteCardProps> = ({
  quote,
  author,
  roleOrSource,
  enterFrame = 0,
  accentColor,
  accentProgress,
  themeName = "editorial-dark",
  style,
}) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const isVertical = height > width;
  const theme = THEMES[themeName] || THEMES["editorial-dark"];
  const accent = accentColor || theme.accent;

  const enter = springProgress(frame, fps, "gentle", enterFrame);
  const glyphSpring = springProgress(frame, fps, "bouncy", enterFrame + 3);
  const metaFade = easeOut(frame, [enterFrame + 8, enterFrame + 20], [0, 1], EASE.out);

  const barFill =
    typeof accentProgress === "number"
      ? Math.max(0.08, Math.min(1, accentProgress))
      : easeOut(frame, [enterFrame + 4, enterFrame + 26], [0.08, 1], EASE.out);

  const translateY = (1 - enter) * 34;
  const scale = 0.94 + enter * 0.06;
  const glyphRotate = (1 - glyphSpring) * -14;

  const isLightTheme = themeName === "clean-technical" || themeName === "warm-paper";

  return (
    <AbsoluteFill
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        paddingTop: isVertical ? 185 : 56,
        paddingBottom: isVertical ? 415 : 190,
        paddingLeft: isVertical ? 56 : 160,
        paddingRight: isVertical ? 56 : 160,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          maxWidth: isVertical ? 940 : 1260,
          borderRadius: isVertical ? 28 : 26,
          padding: isVertical ? "56px 52px 48px 64px" : "52px 64px 46px 76px",
          background: isLightTheme
            ? "rgba(255, 255, 255, 0.92)"
            : "linear-gradient(145deg, rgba(16, 23, 40, 0.92) 0%, rgba(9, 14, 26, 0.88) 100%)",
          border: `1.5px solid ${isLightTheme ? "rgba(15, 23, 42, 0.14)" : "rgba(255, 255, 255, 0.18)"}`,
          boxShadow: isLightTheme
            ? "0 28px 64px rgba(15, 23, 42, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.9)"
            : "0 32px 80px rgba(0, 0, 0, 0.52), inset 0 1px 0 rgba(255, 255, 255, 0.22)",
          backdropFilter: "blur(14px)",
          opacity: Math.min(1, enter * 1.4),
          transform: `translateY(${translateY}px) scale(${scale})`,
          overflow: "hidden",
          ...style,
        }}
      >
        {/* Word-synced vertical accent bar */}
        <div
          style={{
            position: "absolute",
            left: isVertical ? 24 : 30,
            top: 34,
            bottom: 34,
            width: 6,
            borderRadius: 999,
            background: isLightTheme ? "rgba(15, 23, 42, 0.1)" : "rgba(255, 255, 255, 0.12)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: "100%",
              height: `${barFill * 100}%`,
              borderRadius: 999,
              background: accent,
              boxShadow: `0 0 18px ${accent}88`,
            }}
          />
        </div>

        {/* Animated quotation glyph */}
        <div
          style={{
            fontFamily: "Georgia, serif",
            fontSize: isVertical ? 112 : 120,
            lineHeight: 0.72,
            fontWeight: 700,
            color: accent,
            opacity: 0.92,
            marginBottom: isVertical ? 16 : 12,
            transformOrigin: "left bottom",
            transform: `scale(${0.6 + glyphSpring * 0.4}) rotate(${glyphRotate}deg)`,
            textShadow: `0 0 28px ${accent}55`,
          }}
        >
          “
        </div>

        {/* Quote body */}
        <div
          style={{
            fontFamily: theme.fontDisplay,
            fontSize: isVertical ? 44 : 46,
            fontWeight: 700,
            lineHeight: 1.28,
            letterSpacing: "-0.015em",
            color: theme.text,
            marginBottom: isVertical ? 32 : 28,
          }}
        >
          {quote}
        </div>

        {/* Attribution footer */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            opacity: metaFade,
            transform: `translateY(${(1 - metaFade) * 10}px)`,
          }}
        >
          <div
            style={{
              width: 34,
              height: 3,
              borderRadius: 999,
              background: accent,
            }}
          />
          <div>
            <div
              style={{
                fontFamily: theme.fontBody,
                fontSize: isVertical ? 28 : 25,
                fontWeight: 800,
                color: theme.text,
              }}
            >
              {author}
            </div>
            {roleOrSource && (
              <div
                style={{
                  fontFamily: theme.fontBody,
                  fontSize: isVertical ? 22 : 20,
                  fontWeight: 500,
                  color: theme.textMuted,
                  marginTop: 2,
                }}
              >
                {roleOrSource}
              </div>
            )}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
