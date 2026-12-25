import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { springProgress } from "./motion";

export type HostPreset = "maya" | "alex" | "sam";

export type HostPose =
  | "explaining"
  | "pointing-right"
  | "pointing-left"
  | "holding-card"
  | "thinking"
  | "celebrating"
  | "surprised";

export type HostExpression =
  | "smile"
  | "curious"
  | "focused"
  | "amazed"
  | "serious"
  | "happy";

export type HostGaze = "viewer" | "right" | "left" | "up";

export interface EditorialHostProps {
  preset?: HostPreset;
  pose?: HostPose;
  expression?: HostExpression;
  gaze?: HostGaze;
  /** Normalized 0..1 voice energy for smooth syllable lip sync & hand bounce */
  voiceEnergy?: number;
  enterFrame?: number;
  scale?: number;
  /** Grounded floor-center X anchor in viewport px (default 330) */
  x?: number;
  /** Grounded floor-center Y anchor in viewport px (default 948) */
  y?: number;
  flipX?: boolean;
  /** Override sweater/jacket accent color (shadow auto-derives cleanly!) */
  accentColor?: string;
  /** Optional short label rendered on the card during "holding-card" pose */
  cardLabel?: string;
}

const INK = "#1E1B18";

interface PaletteConfig {
  skin: string;
  skinShadow: string;
  hair: string;
  hairHighlight: string;
  sweater: string;
  collar: string;
  pants: string;
  pantsShadow: string;
  shoes: string;
  glasses?: boolean;
}

const PRESETS: Record<HostPreset, PaletteConfig> = {
  maya: {
    skin: "#DDA07A",
    skinShadow: "#BF805B",
    hair: "#2A201D",
    hairHighlight: "#4D3D37",
    sweater: "#D95530",
    collar: "#FAF5E8",
    pants: "#2C3E4C",
    pantsShadow: "#202E39",
    shoes: "#231F1D",
    glasses: true,
  },
  alex: {
    skin: "#EAB996",
    skinShadow: "#CE9772",
    hair: "#3D2B1F",
    hairHighlight: "#604635",
    sweater: "#2A6F5B",
    collar: "#FAF5E8",
    pants: "#2A2E38",
    pantsShadow: "#1E222A",
    shoes: "#3E2D24",
    glasses: false,
  },
  sam: {
    skin: "#9B6748",
    skinShadow: "#7E5035",
    hair: "#1E1917",
    hairHighlight: "#38302C",
    sweater: "#D49B27",
    collar: "#FAF5E8",
    pants: "#334155",
    pantsShadow: "#243040",
    shoes: "#1E1B18",
    glasses: false,
  },
};

/** Darkens a #RRGGBB hex color cleanly so overridden sweaters always get matching shadows. */
function shadeHex(hex: string, factor = 0.2): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "#000000";
  const r = Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * (1 - factor)));
  const g = Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * (1 - factor)));
  const b = Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * (1 - factor)));
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

/**
 * High-craft Path A modular Editorial Ink character rig (Vox / Storyset aesthetic).
 * Clean anatomical proportions, clearly framed jawline & neck, separated tapered legs
 * with grounded shoes, auto-derived sweater shadows, natural blinks, gaze tracking,
 * and voice-reactive lip sync & gesturing.
 */
export const EditorialHost: React.FC<EditorialHostProps> = ({
  preset = "maya",
  pose = "explaining",
  expression = "smile",
  gaze = "viewer",
  voiceEnergy = 0,
  enterFrame = 0,
  scale = 1,
  x = 330,
  y = 948,
  flipX = false,
  accentColor,
  cardLabel = "KEY IDEA",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = PRESETS[preset] || PRESETS.maya;
  const sweaterColor = accentColor || p.sweater;
  const sweaterShadow = shadeHex(sweaterColor, 0.22);

  const enter = springProgress(frame, fps, "gentle", enterFrame);
  const clampedEnergy = Math.max(0, Math.min(1, voiceEnergy));

  // Subtle living breathing, head sway, and voice-synced gesture bounce
  const breatheY = Math.sin(frame / 22) * 3;
  const bodyScaleY = 1 + Math.sin(frame / 22) * 0.008;
  const headTilt =
    pose === "thinking"
      ? -5 + Math.sin(frame / 28) * 1.4
      : pose === "surprised"
      ? 2.5 + Math.sin(frame / 18) * 1.2
      : Math.sin(frame / 30) * 1.9 + clampedEnergy * 1.4;
  const gestureBob = Math.sin(frame / 7) * clampedEnergy * 5.5;

  // Natural automatic eye blinks every ~105 frames
  const blinkPhase = (frame + (preset === "alex" ? 37 : preset === "sam" ? 64 : 0)) % 105;
  const isBlinking = blinkPhase >= 98 && blinkPhase <= 102;

  // Pupil gaze offset
  const gazeX = gaze === "right" ? 4.8 : gaze === "left" ? -4.8 : 0;
  const gazeY = gaze === "up" ? -2.8 : 0.4;

  // Voice-reactive lip sync (smooth organic mouth shape)
  const talkOpen =
    clampedEnergy > 0.14
      ? Math.min(1, (clampedEnergy - 0.12) * 1.55) * (0.55 + 0.45 * Math.abs(Math.sin(frame * 0.72)))
      : 0;

  // Eyebrow heights & tilt by expression
  const browL =
    expression === "amazed"
      ? { dy: -7, rot: -6 }
      : expression === "curious"
      ? { dy: -5, rot: -8 }
      : expression === "focused" || expression === "serious"
      ? { dy: 2, rot: 7 }
      : expression === "happy"
      ? { dy: -4, rot: -4 }
      : { dy: -1, rot: -2 };
  const browR =
    expression === "amazed"
      ? { dy: -7, rot: 6 }
      : expression === "curious"
      ? { dy: 1, rot: 3 }
      : expression === "focused" || expression === "serious"
      ? { dy: 2, rot: -7 }
      : expression === "happy"
      ? { dy: -4, rot: 4 }
      : { dy: -1, rot: 2 };

  // Dynamic arms + hands rendered with clean Bezier anatomy in local character coords
  // Origin (0,0) = shoes on floor; hips ~ -176; shoulders ~ -345; head center ~ -456
  const renderSleeve = (d: string, color: string, width = 38) => (
    <g>
      <path d={d} fill="none" stroke={INK} strokeWidth={width + 7} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );

  const renderArms = () => {
    switch (pose) {
      case "pointing-right":
        return (
          <g>
            {/* Left arm resting warmly at hip */}
            {renderSleeve("M -62 -334 C -94 -282, -88 -226, -64 -194", sweaterShadow, 36)}
            <ellipse cx="-60" cy="-182" rx="16" ry="15" fill={p.skin} stroke={INK} strokeWidth="3.2" />
            {/* Right arm confidently extending & pointing right */}
            <g transform={`translate(0, ${-gestureBob * 0.6})`}>
              {renderSleeve("M 58 -332 C 110 -318, 152 -334, 192 -356", sweaterColor, 38)}
              <path d="M 178 -366 L 194 -336" stroke={p.collar} strokeWidth="11" strokeLinecap="round" />
              <g transform="translate(206, -360) rotate(-22)">
                <path
                  d="M -14 -12 C -2 -18, 14 -16, 20 -6 L 40 -6 C 46 -6, 47 3, 40 5 L 18 6 C 16 16, 2 20, -12 15 C -18 11, -20 -6, -14 -12 Z"
                  fill={p.skin}
                  stroke={INK}
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                />
              </g>
            </g>
          </g>
        );

      case "pointing-left":
        return (
          <g transform="scale(-1, 1)">
            {renderSleeve("M -62 -334 C -94 -282, -88 -226, -64 -194", sweaterShadow, 36)}
            <ellipse cx="-60" cy="-182" rx="16" ry="15" fill={p.skin} stroke={INK} strokeWidth="3.2" />
            <g transform={`translate(0, ${-gestureBob * 0.6})`}>
              {renderSleeve("M 58 -332 C 110 -318, 152 -334, 192 -356", sweaterColor, 38)}
              <path d="M 178 -366 L 194 -336" stroke={p.collar} strokeWidth="11" strokeLinecap="round" />
              <g transform="translate(206, -360) rotate(-22)">
                <path
                  d="M -14 -12 C -2 -18, 14 -16, 20 -6 L 40 -6 C 46 -6, 47 3, 40 5 L 18 6 C 16 16, 2 20, -12 15 C -18 11, -20 -6, -14 -12 Z"
                  fill={p.skin}
                  stroke={INK}
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                />
              </g>
            </g>
          </g>
        );

      case "thinking":
        return (
          <g>
            {renderSleeve("M -60 -334 C -96 -272, -48 -248, 42 -258", sweaterShadow, 36)}
            {renderSleeve("M 58 -330 C 106 -292, 92 -360, 34 -398", sweaterColor, 36)}
            <g transform="translate(24, -402) rotate(-18)">
              <path
                d="M -15 -7 C -10 -18, 8 -20, 15 -9 C 20 0, 12 13, -4 13 C -15 13, -20 2, -15 -7 Z"
                fill={p.skin}
                stroke={INK}
                strokeWidth="3.2"
              />
            </g>
          </g>
        );

      case "holding-card":
        return (
          <g>
            {renderSleeve("M -62 -330 C -104 -276, -100 -240, -64 -244", sweaterShadow, 36)}
            {renderSleeve("M 62 -330 C 104 -276, 100 -240, 64 -244", sweaterColor, 36)}
            <g transform={`translate(0, ${-248 - gestureBob * 0.35}) rotate(-2)`}>
              <rect x="-78" y="-46" width="162" height="90" rx="12" fill={INK} opacity="0.16" />
              <rect x="-81" y="-50" width="162" height="90" rx="12" fill="#FFFDF7" stroke={INK} strokeWidth="3.5" />
              <rect x="-81" y="-50" width="162" height="17" rx="9" fill={sweaterColor} stroke={INK} strokeWidth="3" />
              <text
                x="0"
                y="8"
                textAnchor="middle"
                fill={INK}
                fontSize="20"
                fontWeight="800"
                fontFamily="JetBrains Mono, Consolas, monospace"
              >
                {cardLabel}
              </text>
              <line x1="-50" y1="22" x2="50" y2="22" stroke="#9C8D79" strokeWidth="3" strokeLinecap="round" />
            </g>
            <ellipse cx="-78" cy="-248" rx="15" ry="17" fill={p.skin} stroke={INK} strokeWidth="3.2" />
            <ellipse cx="78" cy="-248" rx="15" ry="17" fill={p.skin} stroke={INK} strokeWidth="3.2" />
          </g>
        );

      case "celebrating":
        return (
          <g transform={`translate(0, ${-gestureBob * 0.75})`}>
            {renderSleeve("M -58 -334 C -114 -372, -134 -434, -120 -480", sweaterShadow, 36)}
            {renderSleeve("M 58 -334 C 114 -372, 134 -434, 120 -480", sweaterColor, 36)}
            <ellipse cx="-122" cy="-494" rx="17" ry="18" fill={p.skin} stroke={INK} strokeWidth="3.2" />
            <ellipse cx="122" cy="-494" rx="17" ry="18" fill={p.skin} stroke={INK} strokeWidth="3.2" />
          </g>
        );

      case "surprised":
        return (
          <g>
            {renderSleeve("M -58 -334 C -116 -324, -142 -356, -138 -388", sweaterShadow, 36)}
            {renderSleeve("M 58 -334 C 116 -324, 142 -356, 138 -388", sweaterColor, 36)}
            <circle cx="-140" cy="-402" r="18" fill={p.skin} stroke={INK} strokeWidth="3.2" />
            <circle cx="140" cy="-402" r="18" fill={p.skin} stroke={INK} strokeWidth="3.2" />
          </g>
        );

      case "explaining":
      default:
        return (
          <g>
            {renderSleeve("M -60 -334 C -104 -288, -108 -240, -82 -210", sweaterShadow, 36)}
            <g transform={`translate(-80, ${-198 + gestureBob * 0.35}) rotate(-18)`}>
              <ellipse cx="0" cy="0" rx="17" ry="14" fill={p.skin} stroke={INK} strokeWidth="3.2" />
            </g>
            <g transform={`translate(0, ${-gestureBob * 0.75})`}>
              {renderSleeve("M 56 -332 C 108 -304, 136 -312, 162 -340", sweaterColor, 38)}
              <path d="M 148 -352 L 172 -328" stroke={p.collar} strokeWidth="10" strokeLinecap="round" />
              <g transform="translate(174, -352) rotate(-30)">
                <path
                  d="M -16 -9 C -7 -20, 12 -20, 19 -7 C 24 2, 15 16, -2 16 C -16 16, -22 2, -16 -9 Z"
                  fill={p.skin}
                  stroke={INK}
                  strokeWidth="3.2"
                />
              </g>
            </g>
          </g>
        );
    }
  };

  // Hair silhouettes cleanly separated behind neck/shoulders (NEVER resembling a beard!)
  const renderBackHair = () => {
    if (preset === "maya") {
      return (
        <g>
          {/* Stylish wavy bob sweeping outward behind ears and neck */}
          <path
            d="M -60 -472 C -78 -446, -86 -406, -90 -374 C -82 -356, -68 -350, -54 -356 L -54 -420 Z"
            fill={p.hair}
            stroke={INK}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path
            d="M 60 -472 C 78 -446, 86 -406, 90 -374 C 82 -356, 68 -350, 54 -356 L 54 -420 Z"
            fill={p.hair}
            stroke={INK}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          {/* Chic playful ponytail / hair puff behind crown */}
          <circle cx="-62" cy="-470" r="24" fill={p.hair} stroke={INK} strokeWidth="3.5" />
          <circle cx="-54" cy="-458" r="7" fill="#F4B840" stroke={INK} strokeWidth="2.4" />
        </g>
      );
    }
    return null;
  };

  const renderFrontHair = () => {
    if (preset === "maya") {
      return (
        <g>
          <path
            d="M -59 -468 C -62 -528, 60 -532, 62 -466 C 46 -488, 18 -496, -12 -484 C -30 -478, -46 -474, -59 -468 Z"
            fill={p.hair}
            stroke={INK}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          {/* Soft side-swept hair strands */}
          <path
            d="M -56 -474 C -68 -456, -72 -434, -64 -416"
            fill="none"
            stroke={p.hair}
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M -30 -512 C -4 -522, 24 -518, 42 -502"
            fill="none"
            stroke={p.hairHighlight}
            strokeWidth="5.5"
            strokeLinecap="round"
          />
        </g>
      );
    }
    if (preset === "alex") {
      return (
        <path
          d="M -59 -466 C -64 -522, -16 -536, 24 -526 C 54 -518, 68 -490, 60 -462 C 44 -480, 14 -486, -14 -480 C -32 -476, -48 -472, -59 -466 Z"
          fill={p.hair}
          stroke={INK}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      );
    }
    return (
      <path
        d="M -59 -470 C -64 -532, 62 -534, 62 -466 C 50 -484, 28 -492, 0 -492 C -28 -492, -48 -486, -59 -470 Z"
        fill={p.hair}
        stroke={INK}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
    );
  };

  // Mouth reacts smoothly to expression + live voiceEnergy
  const renderMouth = () => {
    if (talkOpen > 0.12) {
      const h = 5.5 + talkOpen * 13;
      const w = 12 + (1 - talkOpen * 0.2) * 5;
      return (
        <g transform="translate(0, -422)">
          <ellipse cx="0" cy="2" rx={w} ry={h} fill="#6F2B28" stroke={INK} strokeWidth="2.8" />
          <path
            d={`M ${-w + 4} ${2 - h * 0.42} Q 0 ${2 - h * 0.12} ${w - 4} ${2 - h * 0.42}`}
            stroke="#FFFDF7"
            strokeWidth="3.8"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      );
    }
    if (expression === "amazed") {
      return <ellipse cx="0" cy="-421" rx="9" ry="11" fill="#6F2B28" stroke={INK} strokeWidth="3" />;
    }
    if (expression === "serious" || expression === "focused") {
      return <path d="M -13 -420 Q 0 -423 13 -419" fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />;
    }
    if (expression === "curious") {
      return <path d="M -11 -421 Q 2 -415 14 -424" fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />;
    }
    if (expression === "happy") {
      return (
        <path
          d="M -18 -425 Q 0 -404 18 -425 Z"
          fill="#FFFDF7"
          stroke={INK}
          strokeWidth="3"
          strokeLinejoin="round"
        />
      );
    }
    return <path d="M -15 -424 Q 0 -410 15 -424" fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />;
  };

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: 0,
        height: 0,
        pointerEvents: "none",
        transform: `translateY(${(1 - enter) * 44 + breatheY}px) scale(${(flipX ? -1 : 1) * scale * (0.94 + enter * 0.06)}, ${scale * (0.94 + enter * 0.06) * bodyScaleY})`,
        transformOrigin: "0 0",
        opacity: Math.min(1, enter * 1.45),
      }}
    >
      <svg
        width="560"
        height="660"
        viewBox="-280 -590 560 660"
        style={{ position: "absolute", left: -280, top: -590, overflow: "visible" }}
      >
        {/* Grounded archival oval shadow */}
        <ellipse cx="0" cy="4" rx="108" ry="16" fill={INK} opacity="0.12" />

        {/* === SEPARATED TAPERED EDITORIAL LEGS & SHOES === */}
        {/* Left leg */}
        <path
          d="M -60 -184 L -62 -20 L -14 -20 L -6 -134 L -6 -184 Z"
          fill={p.pantsShadow}
          stroke={INK}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* Right leg */}
        <path
          d="M 6 -184 L 6 -134 L 14 -20 L 62 -20 L 60 -184 Z"
          fill={p.pants}
          stroke={INK}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* Left shoe */}
        <path
          d="M -66 -22 L -16 -22 L -12 -6 C -12 -1, -18 2, -26 2 L -74 2 C -84 2, -84 -12, -66 -22 Z"
          fill={p.shoes}
          stroke={INK}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* Right shoe */}
        <path
          d="M 16 -22 L 66 -22 C 84 -12, 84 2, 74 2 L 26 2 C 18 2, 12 -1, 12 -6 Z"
          fill={p.shoes}
          stroke={INK}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* Belt & brass buckle */}
        <rect x="-64" y="-186" width="128" height="15" rx="4" fill={INK} />
        <rect x="-11" y="-184" width="22" height="11" rx="3" fill="#F4B840" />

        {/* === TORSO / TAILORED EDITORIAL SWEATER === */}
        <path
          d="M -68 -180 C -78 -246, -86 -312, -68 -350 C -50 -368, 50 -368, 68 -350 C 86 -312, 78 -246, 68 -180 Z"
          fill={sweaterColor}
          stroke={INK}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* Auto-matched cel-shadow band */}
        <path
          d="M -68 -180 C -78 -246, -86 -312, -68 -350 C -54 -358, -40 -360, -30 -360 C -44 -304, -44 -238, -36 -180 Z"
          fill={sweaterShadow}
          opacity="0.72"
        />
        {/* Crisp ivory collar V */}
        <path
          d="M -28 -362 L 0 -322 L 28 -362 Z"
          fill={p.collar}
          stroke={INK}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path d="M -66 -192 L 66 -192" stroke={INK} strokeWidth="2.8" opacity="0.45" />

        {/* === SLENDER VISIBLE NECK === */}
        <path
          d="M -18 -398 L -18 -356 Q 0 -346 18 -356 L 18 -398 Z"
          fill={p.skin}
          stroke={INK}
          strokeWidth="3.5"
        />
        <path d="M -18 -384 Q 0 -370 18 -384 L 18 -398 L -18 -398 Z" fill={p.skinShadow} opacity="0.55" />

        {/* === ANIMATED HEAD GROUP === */}
        <g transform={`translate(0, -388) rotate(${headTilt}) translate(0, 388)`}>
          {renderBackHair()}

          {/* Ears */}
          <ellipse cx="-57" cy="-448" rx="10" ry="14" fill={p.skin} stroke={INK} strokeWidth="3.2" />
          <ellipse cx="57" cy="-448" rx="10" ry="14" fill={p.skin} stroke={INK} strokeWidth="3.2" />

          {/* Clean organic face / jawline (clearly framed against warm background!) */}
          <path
            d="M -54 -462 C -54 -514, 54 -514, 54 -462 C 54 -416, 33 -388, 0 -388 C -33 -388, -54 -416, -54 -462 Z"
            fill={p.skin}
            stroke={INK}
            strokeWidth="3.5"
          />
          {/* Subtle warm cheek blush */}
          <ellipse cx="-28" cy="-432" rx="10" ry="5.5" fill="#E07A5F" opacity="0.32" />
          <ellipse cx="28" cy="-432" rx="10" ry="5.5" fill="#E07A5F" opacity="0.32" />

          {/* Minimal editorial nose */}
          <path
            d="M 2 -452 C 8 -445, 9 -438, 2 -436"
            fill="none"
            stroke={p.skinShadow}
            strokeWidth="3.2"
            strokeLinecap="round"
          />

          {/* Eyes (auto-blink + gaze tracking) */}
          {isBlinking ? (
            <g>
              <path d="M -30 -450 Q -21 -444 -12 -450" fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
              <path d="M 12 -450 Q 21 -444 30 -450" fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
            </g>
          ) : (
            <g>
              <ellipse cx="-21" cy="-452" rx="9.5" ry="10.5" fill="#FFFDF7" stroke={INK} strokeWidth="2.8" />
              <ellipse cx="21" cy="-452" rx="9.5" ry="10.5" fill="#FFFDF7" stroke={INK} strokeWidth="2.8" />
              <circle cx={-21 + gazeX} cy={-452 + gazeY} r="4.4" fill={INK} />
              <circle cx={21 + gazeX} cy={-452 + gazeY} r="4.4" fill={INK} />
              <circle cx={-22.5 + gazeX} cy={-454 + gazeY} r="1.6" fill="#FFFFFF" />
              <circle cx={19.5 + gazeX} cy={-454 + gazeY} r="1.6" fill="#FFFFFF" />
            </g>
          )}

          {/* Expressive Eyebrows */}
          <g transform={`translate(-21, ${-469 + browL.dy}) rotate(${browL.rot})`}>
            <path d="M -11 0 Q 0 -3 11 0" fill="none" stroke={p.hair} strokeWidth="4.4" strokeLinecap="round" />
          </g>
          <g transform={`translate(21, ${-469 + browR.dy}) rotate(${browR.rot})`}>
            <path d="M -11 0 Q 0 -3 11 0" fill="none" stroke={p.hair} strokeWidth="4.4" strokeLinecap="round" />
          </g>

          {/* Signature thin brass editorial glasses for Maya */}
          {p.glasses && (
            <g fill="none" stroke="#9A6B2F" strokeWidth="2.8">
              <circle cx="-21" cy="-452" r="17" />
              <circle cx="21" cy="-452" r="17" />
              <path d="M -4 -453 Q 0 -456 4 -453" />
              <line x1="-38" y1="-453" x2="-52" y2="-450" />
              <line x1="38" y1="-453" x2="52" y2="-450" />
            </g>
          )}

          {/* Voice-reactive Mouth */}
          {renderMouth()}

          {/* Hair Cap */}
          {renderFrontHair()}
        </g>

        {/* === ARTICULATED GESTURING ARMS === */}
        {renderArms()}
      </svg>
    </div>
  );
};
