import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { AnnotatedMedia, type MediaCallout } from "./AnnotatedMedia";
import { EASE, easeInOut, easeOut, springProgress } from "./motion";
import { THEMES } from "./themes";

export interface SaasBackdropProps {
  accentA?: string;
  accentB?: string;
  gridOpacity?: number;
}

/**
 * Minimal Tech / SaaS (Linear / Stripe) obsidian canvas with drifting indigo/cyan
 * aurora orbs, crisp dot/hairline grid, and subtle top-edge light sheen.
 */
export const SaasBackdrop: React.FC<SaasBackdropProps> = ({
  accentA = "#6366F1",
  accentB = "#22D3EE",
  gridOpacity = 0.055,
}) => {
  const frame = useCurrentFrame();
  const ax = 20 + Math.sin(frame / 140) * 6;
  const ay = 16 + Math.cos(frame / 170) * 5;
  const bx = 80 + Math.cos(frame / 155) * 6;
  const by = 78 + Math.sin(frame / 125) * 6;

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(1100px 680px at ${ax}% ${ay}%, ${accentA}2A 0%, transparent 62%), radial-gradient(960px 620px at ${bx}% ${by}%, ${accentB}1E 0%, transparent 62%), #05070D`,
        overflow: "hidden",
      }}
    >
      {/* Precision hairline grid */}
      <svg
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          opacity: gridOpacity,
        }}
      >
        <defs>
          <pattern
            id="linearGrid"
            width="64"
            height="64"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 64 0 L 0 0 0 64"
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="1"
            />
            <circle cx="0" cy="0" r="1.4" fill="#94A3B8" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#linearGrid)" />
      </svg>

      {/* Subtle top-edge horizon sheen */}
      <div
        style={{
          position: "absolute",
          left: "12%",
          right: "12%",
          top: 0,
          height: 2,
          background: `linear-gradient(90deg, transparent 0%, ${accentA}99 42%, ${accentB}99 62%, transparent 100%)`,
          opacity: 0.65,
        }}
      />
    </AbsoluteFill>
  );
};

export interface GlassCardProps {
  title?: string;
  eyebrow?: string;
  badge?: string;
  accent?: string;
  enterFrame?: number;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}

/**
 * Sleek Linear/Stripe dark glass card with top specular hairline,
 * colored ambient glow, and spring entrance.
 */
export const GlassCard: React.FC<GlassCardProps> = ({
  title,
  eyebrow,
  badge,
  accent = "#6366F1",
  enterFrame = 0,
  style,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = THEMES["linear-dark"];
  const enter = springProgress(frame, fps, "snappy", enterFrame);
  const y = (1 - enter) * 26;
  const scale = 0.96 + enter * 0.04;

  return (
    <div
      style={{
        position: "relative",
        borderRadius: 24,
        background: `radial-gradient(520px 180px at 50% 0%, ${accent}24 0%, transparent 72%), rgba(13, 18, 30, 0.82)`,
        border: "1px solid rgba(255, 255, 255, 0.13)",
        boxShadow:
          "0 28px 72px rgba(0, 0, 0, 0.56), inset 0 1px 0 rgba(255, 255, 255, 0.18)",
        backdropFilter: "blur(16px)",
        padding: "30px 34px",
        overflow: "hidden",
        opacity: Math.min(1, enter * 1.4),
        transform: `translateY(${y}px) scale(${scale})`,
        ...style,
      }}
    >
      {/* Top specular accent bar */}
      <div
        style={{
          position: "absolute",
          left: 28,
          right: 28,
          top: 0,
          height: 1.5,
          background: `linear-gradient(90deg, transparent 0%, ${accent}CC 50%, transparent 100%)`,
          opacity: 0.85,
        }}
      />

      {(eyebrow || title || badge) && (
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 16,
            marginBottom: children ? 22 : 0,
          }}
        >
          <div>
            {eyebrow && (
              <div
                style={{
                  fontFamily: theme.fontMono,
                  fontSize: 16,
                  fontWeight: 700,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: accent,
                  marginBottom: 6,
                }}
              >
                {eyebrow}
              </div>
            )}
            {title && (
              <div
                style={{
                  fontFamily: theme.fontDisplay,
                  fontSize: 30,
                  fontWeight: 700,
                  letterSpacing: "-0.02em",
                  color: theme.text,
                  lineHeight: 1.18,
                }}
              >
                {title}
              </div>
            )}
          </div>
          {badge && (
            <div
              style={{
                padding: "6px 14px",
                borderRadius: 999,
                background: `${accent}24`,
                border: `1px solid ${accent}66`,
                fontFamily: theme.fontMono,
                fontSize: 16,
                fontWeight: 700,
                color: theme.text,
                whiteSpace: "nowrap",
              }}
            >
              {badge}
            </div>
          )}
        </div>
      )}

      {children}
    </div>
  );
};

export interface MetricBarItem {
  label: string;
  value: number;
  maxValue: number;
  displayValue: string;
  color?: string;
  note?: string;
}

export interface AnimatedMetricBarProps {
  items: MetricBarItem[];
  startFrame: number;
  stagger?: number;
}

/**
 * Precision Linear/Stripe animated horizontal metric bars with tabular-nums
 * counters and glowing progress tips.
 */
export const AnimatedMetricBar: React.FC<AnimatedMetricBarProps> = ({
  items,
  startFrame,
  stagger = 8,
}) => {
  const frame = useCurrentFrame();
  const theme = THEMES["linear-dark"];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 26, width: "100%" }}>
      {items.map((item, idx) => {
        const trigger = startFrame + idx * stagger;
        const grow = easeOut(frame, [trigger, trigger + 22], [0, 1], EASE.dramatic);
        const fade = easeOut(frame, [trigger, trigger + 10], [0, 1], EASE.out);
        const pct = Math.max(2, Math.min(100, (item.value / Math.max(0.0001, item.maxValue)) * 100));
        const barColor = item.color || theme.accent;

        return (
          <div
            key={idx}
            style={{
              opacity: fade,
              transform: `translateX(${(1 - fade) * -14}px)`,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "baseline",
                marginBottom: 10,
                gap: 20,
              }}
            >
              <div>
                <span
                  style={{
                    fontFamily: theme.fontDisplay,
                    fontSize: 24,
                    fontWeight: 600,
                    color: theme.text,
                  }}
                >
                  {item.label}
                </span>
                {item.note && (
                  <span
                    style={{
                      fontFamily: theme.fontBody,
                      fontSize: 18,
                      color: theme.textMuted,
                      marginLeft: 14,
                    }}
                  >
                    {item.note}
                  </span>
                )}
              </div>
              <div
                style={{
                  fontFamily: theme.fontMono,
                  fontSize: 28,
                  fontWeight: 800,
                  color: barColor,
                  fontVariantNumeric: "tabular-nums",
                  textShadow: `0 0 22px ${barColor}55`,
                }}
              >
                {item.displayValue}
              </div>
            </div>

            <div
              style={{
                position: "relative",
                width: "100%",
                height: 22,
                borderRadius: 999,
                background: "rgba(255, 255, 255, 0.06)",
                border: "1px solid rgba(255, 255, 255, 0.09)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  position: "relative",
                  width: `${pct * grow}%`,
                  height: "100%",
                  borderRadius: 999,
                  background: `linear-gradient(90deg, ${barColor}99 0%, ${barColor} 100%)`,
                  boxShadow: `0 0 24px ${barColor}66`,
                }}
              >
                {/* Glowing leading cap */}
                <div
                  style={{
                    position: "absolute",
                    right: 2,
                    top: 3,
                    bottom: 3,
                    width: 8,
                    borderRadius: 999,
                    background: "#FFFFFF",
                    opacity: grow > 0.04 ? 0.85 : 0,
                  }}
                />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export interface CompareSide {
  title: string;
  tag: string;
  status: "bad" | "good" | "neutral";
  bullets: string[];
  visual?: React.ReactNode;
}

export interface ComparePanelProps {
  left: CompareSide;
  right: CompareSide;
  enterFrame: number;
  accent?: string;
}

/**
 * Side-by-side Linear-style engineering diff card with animated center divider
 * and emerald / rose status badges.
 */
export const ComparePanel: React.FC<ComparePanelProps> = ({
  left,
  right,
  enterFrame,
  accent = "#6366F1",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = THEMES["linear-dark"];
  const dividerGrow = easeInOut(frame, [enterFrame + 4, enterFrame + 18], [0, 1], EASE.out);
  const leftSpring = springProgress(frame, fps, "snappy", enterFrame);
  const rightSpring = springProgress(frame, fps, "snappy", enterFrame + 6);

  const statusColor = (status: CompareSide["status"]) =>
    status === "good" ? "#10B981" : status === "bad" ? "#F43F5E" : accent;

  const renderSide = (side: CompareSide, enter: number, dir: -1 | 1) => {
    const color = statusColor(side.status);
    return (
      <div
        style={{
          flex: 1,
          borderRadius: 24,
          background: `radial-gradient(460px 180px at 50% 0%, ${color}20 0%, transparent 72%), rgba(13, 18, 30, 0.85)`,
          border: `1px solid ${color}44`,
          boxShadow: `0 26px 68px rgba(0,0,0,0.52), inset 0 1px 0 rgba(255,255,255,0.14)`,
          padding: "30px 34px",
          display: "flex",
          flexDirection: "column",
          gap: 20,
          opacity: Math.min(1, enter * 1.4),
          transform: `translateX(${(1 - enter) * dir * 28}px)`,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <div
            style={{
              fontFamily: theme.fontDisplay,
              fontSize: 30,
              fontWeight: 700,
              color: theme.text,
              letterSpacing: "-0.02em",
            }}
          >
            {side.title}
          </div>
          <div
            style={{
              padding: "6px 14px",
              borderRadius: 999,
              background: `${color}22`,
              border: `1px solid ${color}77`,
              fontFamily: theme.fontMono,
              fontSize: 16,
              fontWeight: 700,
              color,
              whiteSpace: "nowrap",
            }}
          >
            {side.tag}
          </div>
        </div>

        {side.visual && (
          <div
            style={{
              borderRadius: 16,
              background: "rgba(5, 8, 16, 0.72)",
              border: "1px solid rgba(255,255,255,0.08)",
              padding: 16,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              minHeight: 230,
            }}
          >
            {side.visual}
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {side.bullets.map((b, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                fontFamily: theme.fontBody,
                fontSize: 22,
                fontWeight: 500,
                color: theme.textMuted,
              }}
            >
              <div
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: "50%",
                  background: color,
                  flexShrink: 0,
                  boxShadow: `0 0 10px ${color}88`,
                }}
              />
              <span>{b}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div
      style={{
        display: "flex",
        alignItems: "stretch",
        gap: 28,
        width: "100%",
        maxWidth: 1640,
      }}
    >
      {renderSide(left, leftSpring, -1)}
      <div
        style={{
          width: 2,
          borderRadius: 999,
          background: `linear-gradient(180deg, transparent 0%, rgba(255,255,255,0.28) 50%, transparent 100%)`,
          transform: `scaleY(${dividerGrow})`,
          alignSelf: "stretch",
        }}
      />
      {renderSide(right, rightSpring, 1)}
    </div>
  );
};

export interface TypographyRevealProps {
  eyebrow?: string;
  lines: string[];
  sublabel?: string;
  accent?: string;
  enterFrame?: number;
}

/**
 * Masked baseline slide-up kinetic typography reveal in crisp Linear/Stripe style.
 */
export const TypographyReveal: React.FC<TypographyRevealProps> = ({
  eyebrow,
  lines,
  sublabel,
  accent = "#6366F1",
  enterFrame = 0,
}) => {
  const frame = useCurrentFrame();
  const theme = THEMES["linear-dark"];
  const eyebrowFade = easeOut(frame, [enterFrame, enterFrame + 12], [0, 1], EASE.out);
  const subFade = easeOut(frame, [enterFrame + 12, enterFrame + 24], [0, 1], EASE.out);

  return (
    <AbsoluteFill
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        paddingBottom: 120,
        paddingLeft: 120,
        paddingRight: 120,
        textAlign: "center",
      }}
    >
      {eyebrow && (
        <div
          style={{
            fontFamily: theme.fontMono,
            fontSize: 21,
            fontWeight: 700,
            letterSpacing: "0.2em",
            textTransform: "uppercase",
            color: accent,
            marginBottom: 24,
            opacity: eyebrowFade,
            transform: `translateY(${(1 - eyebrowFade) * 12}px)`,
          }}
        >
          {eyebrow}
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "center" }}>
        {lines.map((line, idx) => {
          const p = easeOut(
            frame,
            [enterFrame + idx * 5, enterFrame + idx * 5 + 16],
            [0, 1],
            EASE.dramatic
          );
          const isAccentLine = idx === lines.length - 1 && lines.length > 1;
          return (
            <div key={idx} style={{ overflow: "hidden", paddingBottom: 6 }}>
              <div
                style={{
                  fontFamily: theme.fontDisplay,
                  fontSize: lines.length >= 3 ? 82 : 96,
                  fontWeight: 800,
                  lineHeight: 1.06,
                  letterSpacing: "-0.035em",
                  color: isAccentLine ? accent : theme.text,
                  textShadow: isAccentLine ? `0 0 42px ${accent}44` : "none",
                  transform: `translateY(${(1 - p) * 110}%)`,
                }}
              >
                {line}
              </div>
            </div>
          );
        })}
      </div>

      {sublabel && (
        <div
          style={{
            marginTop: 26,
            maxWidth: 1020,
            fontFamily: theme.fontBody,
            fontSize: 30,
            fontWeight: 500,
            lineHeight: 1.38,
            color: theme.textMuted,
            opacity: subFade,
            transform: `translateY(${(1 - subFade) * 14}px)`,
          }}
        >
          {sublabel}
        </div>
      )}
    </AbsoluteFill>
  );
};

export interface MediaViewportProps {
  src: string;
  attribution: string;
  label?: string;
  badge?: string;
  startFrame: number;
  durationInFrames: number;
  callouts?: MediaCallout[];
  kenBurns?: {
    fromScale?: number;
    toScale?: number;
    fromX?: number;
    toX?: number;
    fromY?: number;
    toY?: number;
  };
  accent?: string;
  grade?: "documentary" | "cool" | "warm";
}

/**
 * Real documentary photography framed inside a sleek full-bleed or Linear dark-glass
 * viewport with minimal top metadata bar and animated callout reticles.
 */
export const MediaViewport: React.FC<MediaViewportProps> = ({
  src,
  attribution,
  label,
  badge,
  startFrame,
  durationInFrames,
  callouts = [],
  kenBurns,
  accent = "#22D3EE",
  grade = "cool",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = THEMES["linear-dark"];
  const chipEnter = springProgress(frame, fps, "snappy", startFrame);

  return (
    <AbsoluteFill style={{ background: "#05070D" }}>
      <AnnotatedMedia
        src={src}
        attribution={attribution}
        startFrame={startFrame}
        durationInFrames={durationInFrames}
        kenBurns={kenBurns}
        grade={grade}
        callouts={callouts}
        themeName="linear-dark"
      />
      {(label || badge) && (
        <div
          style={{
            position: "absolute",
            left: 56,
            top: 42,
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "10px 18px",
            borderRadius: 999,
            background: "rgba(7, 10, 18, 0.80)",
            border: "1px solid rgba(255, 255, 255, 0.14)",
            backdropFilter: "blur(12px)",
            opacity: Math.min(1, chipEnter * 1.4),
            transform: `translateY(${(1 - chipEnter) * -10}px)`,
          }}
        >
          <div
            style={{
              width: 9,
              height: 9,
              borderRadius: "50%",
              background: accent,
              boxShadow: `0 0 12px ${accent}`,
            }}
          />
          {label && (
            <span
              style={{
                fontFamily: theme.fontMono,
                fontSize: 18,
                fontWeight: 700,
                letterSpacing: "0.08em",
                color: theme.text,
              }}
            >
              {label}
            </span>
          )}
          {badge && (
            <span
              style={{
                fontFamily: theme.fontMono,
                fontSize: 15,
                fontWeight: 700,
                color: accent,
                paddingLeft: 10,
                borderLeft: "1px solid rgba(255,255,255,0.16)",
              }}
            >
              {badge}
            </span>
          )}
        </div>
      )}
    </AbsoluteFill>
  );
};
