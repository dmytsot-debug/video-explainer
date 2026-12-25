import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { EASE } from "./motion";

export interface OrbitCameraKeyframe {
  frame: number;
  /** Distance from target in world units */
  radius: number;
  /** Horizontal orbit angle in degrees (0 = front +Z, 90 = right +X) */
  azimuth: number;
  /** Vertical elevation angle in degrees (0 = horizon, 85 = top-down) */
  elevation: number;
  /** Look-at target [x, y, z] (defaults to [0, 0, 0]) */
  target?: [number, number, number];
  /** Vertical field of view in degrees (defaults to 40) */
  fov?: number;
  /** Easing into this keyframe (defaults to EASE.inOut — never linear!) */
  easing?: (t: number) => number;
}

export interface CameraImpact {
  frame: number;
  /** Shake amplitude (world units for 3D, px for 2.5D) */
  intensity?: number;
  /** Decay duration in frames (default 18) */
  duration?: number;
}

export interface EvaluatedOrbitCamera {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

export function evaluateOrbitCamera(
  keyframes: OrbitCameraKeyframe[],
  frame: number,
  impacts: CameraImpact[] = [],
  breath = 0.04
): EvaluatedOrbitCamera {
  if (!keyframes || keyframes.length === 0) {
    return { position: [0, 2, 6], target: [0, 0, 0], fov: 40 };
  }
  const sorted = [...keyframes].sort((a, b) => a.frame - b.frame);

  let radius = sorted[0].radius;
  let azimuth = sorted[0].azimuth;
  let elevation = sorted[0].elevation;
  let target: [number, number, number] = sorted[0].target ? [...sorted[0].target] : [0, 0, 0];
  let fov = sorted[0].fov ?? 40;

  if (frame <= sorted[0].frame) {
    // hold
  } else if (frame >= sorted[sorted.length - 1].frame) {
    const last = sorted[sorted.length - 1];
    radius = last.radius;
    azimuth = last.azimuth;
    elevation = last.elevation;
    target = last.target ? [...last.target] : [0, 0, 0];
    fov = last.fov ?? 40;
  } else {
    for (let i = 0; i < sorted.length - 1; i++) {
      const a = sorted[i];
      const b = sorted[i + 1];
      if (frame >= a.frame && frame <= b.frame) {
        const span = Math.max(1, b.frame - a.frame);
        const t = interpolate(frame, [a.frame, a.frame + span], [0, 1], {
          easing: b.easing ?? EASE.inOut,
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        radius = a.radius + (b.radius - a.radius) * t;
        azimuth = a.azimuth + (b.azimuth - a.azimuth) * t;
        elevation = a.elevation + (b.elevation - a.elevation) * t;
        const tA = a.target ?? [0, 0, 0];
        const tB = b.target ?? [0, 0, 0];
        target = [
          tA[0] + (tB[0] - tA[0]) * t,
          tA[1] + (tB[1] - tA[1]) * t,
          tA[2] + (tB[2] - tA[2]) * t,
        ];
        fov = (a.fov ?? 40) + ((b.fov ?? 40) - (a.fov ?? 40)) * t;
        break;
      }
    }
  }

  // Subtle organic cinema lens drift
  const azRad = ((azimuth + Math.sin(frame / 42) * 1.1) * Math.PI) / 180;
  const elRad = (Math.max(-85, Math.min(85, elevation + Math.cos(frame / 48) * 0.7)) * Math.PI) / 180;

  let shakeX = 0;
  let shakeY = 0;
  for (const imp of impacts) {
    const dt = frame - imp.frame;
    const dur = imp.duration ?? 18;
    if (dt >= 0 && dt <= dur) {
      const amp = (imp.intensity ?? 0.14) * Math.exp(-dt / 4.5);
      shakeX += Math.sin(dt * 2.9) * amp;
      shakeY += Math.cos(dt * 3.4) * amp * 0.8;
    }
  }

  const cosEl = Math.cos(elRad);
  const x = target[0] + radius * cosEl * Math.sin(azRad) + Math.sin(frame / 36) * breath + shakeX;
  const y = target[1] + radius * Math.sin(elRad) + Math.cos(frame / 44) * breath * 0.7 + shakeY;
  const z = target[2] + radius * cosEl * Math.cos(azRad);

  return { position: [x, y, z], target, fov };
}

export const StudioCamera3D: React.FC<{
  keyframes: OrbitCameraKeyframe[];
  impacts?: CameraImpact[];
  breath?: number;
}> = ({ keyframes, impacts = [], breath = 0.04 }) => {
  const frame = useCurrentFrame();
  const { camera } = useThree();
  const state = evaluateOrbitCamera(keyframes, frame, impacts, breath);

  camera.position.set(state.position[0], state.position[1], state.position[2]);
  if (camera instanceof THREE.PerspectiveCamera) {
    if (Math.abs(camera.fov - state.fov) > 0.01) {
      camera.fov = state.fov;
      camera.updateProjectionMatrix();
    }
  }
  camera.lookAt(state.target[0], state.target[1], state.target[2]);
  return null;
};

export const StudioLights: React.FC<{
  mood?: "studio" | "electric" | "warm" | "crimson";
}> = ({ mood = "studio" }) => {
  const rimA =
    mood === "warm"
      ? "#FBBF24"
      : mood === "crimson"
      ? "#FB7185"
      : "#38BDF8";
  const rimB =
    mood === "electric"
      ? "#60A5FA"
      : mood === "crimson"
      ? "#F59E0B"
      : "#F59E0B";

  return (
    <>
      <hemisphereLight args={["#E0F2FE", "#0F172A", 0.72]} />
      <ambientLight intensity={0.35} />
      {/* Warm crisp studio key light */}
      <directionalLight position={[6, 10, 7]} intensity={2.2} color="#FFF7ED" castShadow />
      {/* Cool cyan rim light */}
      <directionalLight position={[-8, 5, -6]} intensity={1.7} color={rimA} />
      {/* Warm amber opposing rim light */}
      <pointLight position={[6, -3, -5]} intensity={18} distance={24} color={rimB} />
      {/* Subtle front fill so matte dark PCBs & copper coils read clearly */}
      <pointLight position={[0, 4, 9]} intensity={10} distance={22} color="#E2E8F0" />
    </>
  );
};

interface ThreeStageProps {
  keyframes: OrbitCameraKeyframe[];
  impacts?: CameraImpact[];
  mood?: "studio" | "electric" | "warm" | "crimson";
  breath?: number;
  children: React.ReactNode;
}

/**
 * Stylized Studio 3D stage powered by @remotion/three.
 * Transparent background floats cleanly above <MoodBackdrop> and beneath 2D HUD / <Captions>.
 */
export const ThreeStage: React.FC<ThreeStageProps> = ({
  keyframes,
  impacts = [],
  mood = "studio",
  breath = 0.04,
  children,
}) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas
      width={width}
      height={height}
      shadows
      gl={{ antialias: true, alpha: true }}
      camera={{ fov: 40, near: 0.1, far: 200, position: [0, 3, 7] }}
      style={{ width: "100%", height: "100%" }}
    >
      <StudioCamera3D keyframes={keyframes} impacts={impacts} breath={breath} />
      <StudioLights mood={mood} />
      {children}
    </ThreeCanvas>
  );
};
