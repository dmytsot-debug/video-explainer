import React, { useMemo } from "react";
import { createTikTokStyleCaptions, type Caption } from "@remotion/captions";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { easeOut } from "./motion";
import { THEMES } from "./themes";
import type { ThemeName } from "./types";

interface CaptionsProps {
  captions: Caption[];
  themeName: ThemeName;
}

export const Captions: React.FC<CaptionsProps> = ({ captions, themeName }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const isVertical = height > width;
  const theme = THEMES[themeName] || THEMES["editorial-dark"];

  const { pages } = useMemo(() => {
    if (!captions || captions.length === 0) {
      return { pages: [] };
    }
    return createTikTokStyleCaptions({
      captions,
      combineTokensWithinMilliseconds: isVertical ? 950 : 1250,
    });
  }, [captions, isVertical]);

  const currentMs = (frame / fps) * 1000;

  const activePage = pages.find(
    (page, idx) => {
      const nextStart = pages[idx + 1]?.startMs ?? Infinity;
      const pageEnd = Math.min(nextStart, page.startMs + page.durationMs + 220);
      return currentMs >= page.startMs - 40 && currentMs <= pageEnd;
    }
  );

  if (!activePage) {
    return null;
  }

  const pageAgeFrames = Math.max(0, ((currentMs - activePage.startMs) / 1000) * fps);
  const entranceOpacity = easeOut(pageAgeFrames, [0, 5], [0, 1]);
  const entranceY = easeOut(pageAgeFrames, [0, 6], [8, 0]);

  return (
    <div
      style={{
        position: "absolute",
        left: isVertical ? 56 : 140,
        right: isVertical ? 56 : 140,
        bottom: isVertical ? 220 : 40,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
        opacity: entranceOpacity,
        transform: `translateY(${entranceY}px)`,
      }}
    >
      <div
        style={{
          background: theme.captionBg,
          border: `1px solid ${theme.surfaceBorder}`,
          borderRadius: isVertical ? 20 : 16,
          padding: isVertical ? "18px 26px" : "14px 28px",
          maxWidth: isVertical ? 940 : 1320,
          textAlign: "center",
          lineHeight: 1.35,
          boxShadow: "0 14px 36px rgba(0, 0, 0, 0.28)",
          backdropFilter: "blur(8px)",
        }}
      >
        {activePage.tokens.map((token, idx) => {
          const isActive = currentMs >= token.fromMs && currentMs <= token.toMs + 60;
          return (
            <span
              key={`${token.fromMs}-${idx}`}
              style={{
                display: "inline",
                fontFamily: theme.fontBody,
                fontSize: isVertical ? 42 : 34,
                fontWeight: isActive ? 800 : 600,
                color: isActive ? theme.captionActiveText : theme.captionText,
                background: isActive ? theme.captionActive : "transparent",
                borderRadius: 8,
                padding: isActive ? "2px 8px" : "2px 2px",
                margin: "0 1px",
                whiteSpace: "pre-wrap",
              }}
            >
              {token.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};
