import React from "react";
import { useCurrentFrame } from "remotion";

export interface ParticleFieldProps {
  mode: "sparks" | "swirl" | "flow" | "debris";
  count?: number;
  originX?: number;
  originY?: number;
  triggerFrame?: number;
  color?: string;
  secondaryColor?: string;
  spread?: number;
  speed?: number;
  seed?: number;
}

function hash(n: number): number {
  const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Zero-dependency deterministic SVG physics particle system (no Math.random()).
 */
export const ParticleField: React.FC<ParticleFieldProps> = ({
  mode,
  count = 28,
  originX = 960,
  originY = 540,
  triggerFrame = 0,
  color = "#FBBF24",
  secondaryColor = "#38BDF8",
  spread = 220,
  speed = 1,
  seed = 1,
}) => {
  const frame = useCurrentFrame();
  const local = frame - triggerFrame;
  if (local < 0) return null;

  const items = Array.from({ length: count }, (_, i) => {
    const r1 = hash(seed * 1000 + i * 17 + 1);
    const r2 = hash(seed * 1000 + i * 31 + 2);
    const r3 = hash(seed * 1000 + i * 47 + 3);
    const c = i % 3 === 0 ? secondaryColor : color;

    if (mode === "sparks") {
      const cycle = 36;
      const age = ((local + Math.floor(r1 * cycle)) % cycle) / cycle;
      const angle = -Math.PI * 0.85 + r2 * Math.PI * 0.7;
      const dist = spread * (0.45 + r3 * 0.75) * age * speed;
      const x = originX + Math.cos(angle) * dist;
      const y = originY + Math.sin(angle) * dist + 140 * age * age;
      const opacity = Math.sin(age * Math.PI) * 0.9;
      return <circle key={i} cx={x} cy={y} r={2.5 + r3 * 3.5} fill={c} opacity={opacity} />;
    }

    if (mode === "swirl") {
      const baseAngle = r1 * Math.PI * 2;
      const radius = 60 + r2 * spread;
      const ang = baseAngle + (local * 0.045 * speed) / (0.4 + r2 * 0.8);
      const x = originX + Math.cos(ang) * radius;
      const y = originY + Math.sin(ang) * radius * 0.36;
      return <circle key={i} cx={x} cy={y} r={2 + r3 * 3.2} fill={c} opacity={0.45 + r3 * 0.45} />;
    }

    if (mode === "flow") {
      const u = ((local * 0.025 * speed + r1) % 1 + 1) % 1;
      const x = originX - spread + u * spread * 2;
      const y = originY + (r2 - 0.5) * 90 + Math.sin(u * Math.PI * 3 + r3 * 6) * 18;
      return <circle key={i} cx={x} cy={y} r={3 + r3 * 3} fill={c} opacity={Math.sin(u * Math.PI) * 0.8} />;
    }

    // debris radial shockwave burst
    const age = Math.min(1, local / 48);
    const angle = r1 * Math.PI * 2;
    const dist = spread * (0.35 + r2 * 0.95) * (1 - (1 - age) ** 3) * speed;
    const x = originX + Math.cos(angle) * dist;
    const y = originY + Math.sin(angle) * dist;
    const opacity = (1 - age) * 0.9;
    return <circle key={i} cx={x} cy={y} r={2.5 + r3 * 5} fill={c} opacity={opacity} />;
  });

  return <g>{items}</g>;
};
