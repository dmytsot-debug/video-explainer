import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { EASE, easeInOut, easeOut, springProgress } from "./motion";
import { THEMES } from "./themes";

const INK = "#1E1B18";

export interface EditorialBackdropProps {
  scene?: "studio" | "lab" | "chalkboard" | "library";
  accent?: string;
}

/**
 * Multi-plane warm archival cream paper backdrop (Vox / Storyset Editorial Ink)
 * with sunlit window washes, gentle botanical silhouettes, drafting margin ticks,
 * and subtle organic parallax drift.
 */
export const EditorialBackdrop: React.FC<EditorialBackdropProps> = ({
  scene = "studio",
  accent = "#D95530",
}) => {
  const frame = useCurrentFrame();
  const driftX = Math.sin(frame / 110) * 10;
  const driftY = Math.cos(frame / 135) * 6;

  const baseBg =
    scene === "lab"
      ? "linear-gradient(155deg, #F6F3EA 0%, #E7EFEA 100%)"
      : scene === "library"
      ? "linear-gradient(155deg, #FAF3E3 0%, #EFE2C9 100%)"
      : scene === "chalkboard"
      ? "linear-gradient(155deg, #F8F3E8 0%, #EAE1CF 100%)"
      : "linear-gradient(155deg, #FAF5E8 0%, #F1E6D2 100%)";

  return (
    <AbsoluteFill style={{ background: baseBg, overflow: "hidden" }}>
      {/* Soft sunlit editorial arch / window wash */}
      <svg
        viewBox="0 0 1920 1080"
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
      >
        <g transform={`translate(${driftX * 0.4}, ${driftY * 0.3})`}>
          <path
            d="M 1180 1080 L 1180 330 C 1180 160, 1520 160, 1520 330 L 1520 1080 Z"
            fill={accent}
            opacity="0.06"
          />
          <circle cx="240" cy="210" r="240" fill="#F4B840" opacity="0.1" />
        </g>

        {/* Subtle editorial drafting grid dots */}
        <defs>
          <pattern id="inkDots" width="48" height="48" patternUnits="userSpaceOnUse">
            <circle cx="24" cy="24" r="1.4" fill="#8C7B65" opacity="0.22" />
          </pattern>
        </defs>
        <rect width="1920" height="1080" fill="url(#inkDots)" />

        {/* Subtle horizon floor band grounding the host character */}
        <line x1="0" y1="900" x2="1920" y2="900" stroke={INK} strokeWidth="2.4" opacity="0.12" />
        <rect x="0" y="900" width="1920" height="180" fill="#E3D5BC" opacity="0.34" />

        {/* Botanical silhouettes framing corners delicately */}
        <g transform={`translate(${driftX * 0.9}, 0)`} opacity="0.18">
          <path
            d="M -20 905 C 20 800, 62 745, 92 670"
            fill="none"
            stroke="#2A6F5B"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <ellipse cx="48" cy="790" rx="34" ry="13" transform="rotate(-38 48 790)" fill="#2A6F5B" />
          <ellipse cx="78" cy="730" rx="30" ry="11" transform="rotate(-52 78 730)" fill="#2A6F5B" />
          <ellipse cx="22" cy="835" rx="28" ry="11" transform="rotate(-20 22 835)" fill="#2A6F5B" />
        </g>

        <g transform={`translate(${-driftX * 0.7}, 0)`} opacity="0.15">
          <path
            d="M 1930 905 C 1880 790, 1848 728, 1825 650"
            fill="none"
            stroke="#2A6F5B"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <ellipse cx="1872" cy="775" rx="36" ry="13" transform="rotate(34 1872 775)" fill="#2A6F5B" />
          <ellipse cx="1842" cy="712" rx="30" ry="11" transform="rotate(48 1842 712)" fill="#2A6F5B" />
        </g>

        {/* Quiet archival registration ticks */}
        <g stroke={INK} strokeWidth="1.5" opacity="0.18">
          <line x1="64" y1="54" x2="92" y2="54" />
          <line x1="64" y1="54" x2="64" y2="82" />
          <line x1="1856" y1="54" x2="1828" y2="54" />
          <line x1="1856" y1="54" x2="1856" y2="82" />
        </g>
      </svg>
    </AbsoluteFill>
  );
};

export interface EditorialBoardProps {
  title?: string;
  badge?: string;
  accent?: string;
  enterFrame?: number;
  width?: number;
  height?: number;
  x?: number;
  y?: number;
  rotate?: number;
  children?: React.ReactNode;
}

/**
 * Pinned cream-paper editorial presentation board with crisp ink outline,
 * offset print shadow, masking-tape corners, and animated highlighter underline.
 */
export const EditorialBoard: React.FC<EditorialBoardProps> = ({
  title,
  badge,
  accent = "#D95530",
  enterFrame = 0,
  width = 1040,
  height = 660,
  x = 680,
  y = 140,
  rotate = 0,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = THEMES["warm-paper"];
  const enter = springProgress(frame, fps, "snappy", enterFrame);
  const underline = easeInOut(frame, [enterFrame + 6, enterFrame + 22], [0, 1], EASE.out);

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width,
        height,
        transform: `translateY(${(1 - enter) * 32}px) rotate(${rotate + (1 - enter) * 1.5}deg) scale(${0.95 + enter * 0.05})`,
        opacity: Math.min(1, enter * 1.45),
      }}
    >
      {/* Offset archival ink print shadow */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: "translate(12px, 12px)",
          borderRadius: 24,
          background: INK,
          opacity: 0.16,
        }}
      />

      {/* Main cream board */}
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          borderRadius: 24,
          background: "#FFFDF7",
          border: `3.5px solid ${INK}`,
          padding: "32px 38px",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          boxSizing: "border-box",
        }}
      >
        {(title || badge) && (
          <div style={{ marginBottom: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
              {title && (
                <div
                  style={{
                    fontFamily: theme.fontDisplay,
                    fontSize: 40,
                    fontWeight: 700,
                    color: INK,
                    lineHeight: 1.1,
                  }}
                >
                  {title}
                </div>
              )}
              {badge && (
                <div
                  style={{
                    padding: "6px 14px",
                    borderRadius: 999,
                    background: "#F4B840",
                    border: `2.5px solid ${INK}`,
                    fontFamily: theme.fontMono,
                    fontSize: 16,
                    fontWeight: 800,
                    color: INK,
                    whiteSpace: "nowrap",
                  }}
                >
                  {badge}
                </div>
              )}
            </div>
            {/* Animated hand-drawn highlighter underline */}
            <svg width="320" height="14" viewBox="0 0 320 14" style={{ marginTop: 6, overflow: "visible" }}>
              <path
                d="M 2 9 Q 84 4, 162 9 T 318 7"
                fill="none"
                stroke={accent}
                strokeWidth="7"
                strokeLinecap="round"
                opacity="0.55"
                strokeDasharray="340"
                strokeDashoffset={340 * (1 - underline)}
              />
            </svg>
          </div>
        )}

        <div style={{ position: "relative", flex: 1, minHeight: 0 }}>{children}</div>
      </div>

      {/* Playful corner masking-tape strips */}
      <div
        style={{
          position: "absolute",
          left: 38,
          top: -12,
          width: 78,
          height: 24,
          background: "#F4B840",
          opacity: 0.78,
          border: `1.5px solid ${INK}33`,
          transform: "rotate(-6deg)",
          borderRadius: 3,
        }}
      />
      <div
        style={{
          position: "absolute",
          right: 44,
          top: -12,
          width: 78,
          height: 24,
          background: "#2A6F5B",
          opacity: 0.55,
          border: `1.5px solid ${INK}33`,
          transform: "rotate(5deg)",
          borderRadius: 3,
        }}
      />
    </div>
  );
};

export const InkHighlighter: React.FC<{
  width: number;
  height?: number;
  color?: string;
  triggerFrame: number;
}> = ({ width, height = 18, color = "#F4B840", triggerFrame }) => {
  const frame = useCurrentFrame();
  const p = easeOut(frame, [triggerFrame, triggerFrame + 14], [0, 1], EASE.dramatic);
  return (
    <div
      style={{
        width: width * p,
        height,
        borderRadius: 6,
        background: color,
        opacity: 0.58,
      }}
    />
  );
};

export const InkCalloutArrow: React.FC<{
  d: string;
  color?: string;
  triggerFrame: number;
  strokeWidth?: number;
}> = ({ d, color = INK, triggerFrame, strokeWidth = 4 }) => {
  const frame = useCurrentFrame();
  const p = easeInOut(frame, [triggerFrame, triggerFrame + 16], [0, 1], EASE.out);
  if (p <= 0.01) return null;
  const id = `arrow-${d.length}-${color.replace("#", "")}`;
  return (
    <svg
      viewBox="0 0 1920 1080"
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
    >
      <defs>
        <marker
          id={id}
          viewBox="0 0 10 10"
          refX="7"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 0 L 10 5 L 0 10 z" fill={color} />
        </marker>
      </defs>
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray="600"
        strokeDashoffset={600 * (1 - p)}
        markerEnd={p > 0.72 ? `url(#${id})` : undefined}
      />
    </svg>
  );
};

export interface EditorialStatStampProps {
  eyebrow?: string;
  headline: string;
  sublabel?: string;
  accent?: string;
  enterFrame?: number;
}

/**
 * Full-bleed warm-paper editorial stat stamp with serif headline,
 * highlighter wash, ink double-rule, and damped impact shake.
 */
export const EditorialStatStamp: React.FC<EditorialStatStampProps> = ({
  eyebrow,
  headline,
  sublabel,
  accent = "#D95530",
  enterFrame = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = THEMES["warm-paper"];
  const slam = springProgress(frame, fps, "snappy", enterFrame);
  const subFade = easeOut(frame, [enterFrame + 6, enterFrame + 16], [0, 1], EASE.out);
  const wash = easeOut(frame, [enterFrame + 2, enterFrame + 18], [0, 1], EASE.dramatic);
  const age = Math.max(0, frame - enterFrame);
  const shakeDecay = easeOut(age, [0, 8], [1, 0], EASE.out);
  const sx = Math.sin(age * 2.8) * 5 * shakeDecay;
  const sy = Math.cos(age * 3.4) * 3.5 * shakeDecay;

  const headlineSize = headline.length > 16 ? 112 : headline.length > 10 ? 138 : 162;

  return (
    <AbsoluteFill
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        paddingBottom: 140,
        paddingLeft: 120,
        paddingRight: 120,
        textAlign: "center",
        transform: `translate3d(${sx}px, ${sy}px, 0)`,
      }}
    >
      {eyebrow && (
        <div
          style={{
            padding: "8px 20px",
            borderRadius: 999,
            border: `2.5px solid ${INK}`,
            background: "#FFFDF7",
            fontFamily: theme.fontMono,
            fontSize: 20,
            fontWeight: 800,
            letterSpacing: "0.14em",
            color: INK,
            marginBottom: 24,
            opacity: Math.min(1, slam * 1.4),
            transform: `translateY(${(1 - slam) * -12}px)`,
          }}
        >
          {eyebrow}
        </div>
      )}

      <div style={{ position: "relative", display: "inline-block", padding: "0 26px" }}>
        {/* Sweeping marker wash behind serif headline */}
        <div
          style={{
            position: "absolute",
            left: 0,
            bottom: 16,
            height: 44,
            width: `${wash * 100}%`,
            background: "#F4B840",
            opacity: 0.55,
            borderRadius: 8,
            transform: "rotate(-1deg)",
          }}
        />
        <div
          style={{
            position: "relative",
            fontFamily: theme.fontDisplay,
            fontSize: headlineSize,
            fontWeight: 700,
            lineHeight: 0.98,
            color: INK,
            letterSpacing: "-0.02em",
            transform: `scale(${1.22 - slam * 0.22})`,
            opacity: Math.min(1, slam * 1.6),
          }}
        >
          {headline}
        </div>
      </div>

      {/* Double editorial ink rule */}
      <div
        style={{
          marginTop: 22,
          width: 420 * wash,
          height: 8,
          borderTop: `3.5px solid ${accent}`,
          borderBottom: `2px solid ${INK}`,
        }}
      />

      {sublabel && (
        <div
          style={{
            marginTop: 22,
            maxWidth: 1180,
            fontFamily: theme.fontBody,
            fontSize: 32,
            fontWeight: 600,
            color: "#3F3A34",
            opacity: subFade,
            transform: `translateY(${(1 - subFade) * 12}px)`,
          }}
        >
          {sublabel}
        </div>
      )}
    </AbsoluteFill>
  );
};

export interface EditorialQuoteNoteProps {
  quote: string;
  author: string;
  roleOrSource?: string;
  accent?: string;
  enterFrame?: number;
  accentProgress?: number;
}

/**
 * Warm archival index-card quote note with offset ink shadow and serif typography.
 */
export const EditorialQuoteNote: React.FC<EditorialQuoteNoteProps> = ({
  quote,
  author,
  roleOrSource,
  accent = "#D95530",
  enterFrame = 0,
  accentProgress,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = THEMES["warm-paper"];
  const enter = springProgress(frame, fps, "gentle", enterFrame);
  const bar =
    typeof accentProgress === "number"
      ? Math.max(0.08, Math.min(1, accentProgress))
      : easeOut(frame, [enterFrame + 4, enterFrame + 24], [0.08, 1], EASE.out);

  return (
    <AbsoluteFill
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        paddingBottom: 150,
        paddingLeft: 160,
        paddingRight: 160,
      }}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          maxWidth: 1180,
          opacity: Math.min(1, enter * 1.45),
          transform: `translateY(${(1 - enter) * 28}px) rotate(-0.6deg) scale(${0.95 + enter * 0.05})`,
        }}
      >
        {/* Offset print shadow */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            transform: "translate(14px, 14px)",
            borderRadius: 24,
            background: INK,
            opacity: 0.16,
          }}
        />
        <div
          style={{
            position: "relative",
            borderRadius: 24,
            background: "#FFFDF7",
            border: `3.5px solid ${INK}`,
            padding: "52px 62px 46px 76px",
          }}
        >
          {/* Vertical marker bar */}
          <div
            style={{
              position: "absolute",
              left: 30,
              top: 38,
              bottom: 38,
              width: 8,
              borderRadius: 999,
              background: "#E7DEC8",
              overflow: "hidden",
            }}
          >
            <div style={{ width: "100%", height: `${bar * 100}%`, background: accent }} />
          </div>

          <div
            style={{
              fontFamily: theme.fontDisplay,
              fontSize: 108,
              lineHeight: 0.65,
              color: accent,
              marginBottom: 14,
            }}
          >
            “
          </div>

          <div
            style={{
              fontFamily: theme.fontDisplay,
              fontSize: 46,
              fontWeight: 700,
              lineHeight: 1.28,
              color: INK,
              marginBottom: 28,
            }}
          >
            {quote}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 34, height: 3.5, background: accent, borderRadius: 999 }} />
            <div>
              <div style={{ fontFamily: theme.fontBody, fontSize: 26, fontWeight: 800, color: INK }}>
                {author}
              </div>
              {roleOrSource && (
                <div style={{ fontFamily: theme.fontBody, fontSize: 20, fontWeight: 500, color: "#57534E" }}>
                  {roleOrSource}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
