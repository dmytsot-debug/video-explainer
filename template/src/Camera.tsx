import React, { createContext, useContext } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { EASE } from "./motion";
import type { CameraImpact } from "./ThreeStage";

export interface CameraKeyframe {
  frame: number;
  /** World-space focal X (0 = center of world) */
  x: number;
  /** World-space focal Y (0 = center of world) */
  y: number;
  /** Camera zoom factor (1.0 = establishing shot, >1.5 = macro close-up, <1.0 = wide) */
  zoom: number;
  /** Subtle cinematic roll in degrees (typically -3 to +3) */
  rotate?: number;
  /** 2.5D perspective pitch tilt in degrees (-18 to +18) */
  tiltX?: number;
  /** 2.5D perspective yaw tilt in degrees (-18 to +18) */
  tiltY?: number;
  /** Easing into this keyframe from the previous keyframe (defaults to EASE.inOut, never linear) */
  easing?: (t: number) => number;
}

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
  rotate: number;
  tiltX: number;
  tiltY: number;
  perspective: number;
  width: number;
  height: number;
  isVertical: boolean;
}

const CameraContext = createContext<CameraState>({
  x: 0,
  y: 0,
  zoom: 1,
  rotate: 0,
  tiltX: 0,
  tiltY: 0,
  perspective: 1400,
  width: 1920,
  height: 1080,
  isVertical: false,
});

export function useCameraState(): CameraState {
  return useContext(CameraContext);
}

export function evaluateCamera(
  keyframes: CameraKeyframe[],
  frame: number,
  breathPx = 3,
  impacts: CameraImpact[] = []
): { x: number; y: number; zoom: number; rotate: number; tiltX: number; tiltY: number } {
  if (!keyframes || keyframes.length === 0) {
    return { x: 0, y: 0, zoom: 1, rotate: 0, tiltX: 0, tiltY: 0 };
  }
  const sorted = [...keyframes].sort((a, b) => a.frame - b.frame);

  let x = sorted[0].x;
  let y = sorted[0].y;
  let zoom = sorted[0].zoom;
  let rotate = sorted[0].rotate ?? 0;
  let tiltX = sorted[0].tiltX ?? 0;
  let tiltY = sorted[0].tiltY ?? 0;

  if (frame <= sorted[0].frame) {
    // Hold
  } else if (frame >= sorted[sorted.length - 1].frame) {
    const last = sorted[sorted.length - 1];
    x = last.x;
    y = last.y;
    zoom = last.zoom;
    rotate = last.rotate ?? 0;
    tiltX = last.tiltX ?? 0;
    tiltY = last.tiltY ?? 0;
  } else {
    for (let i = 0; i < sorted.length - 1; i++) {
      const a = sorted[i];
      const b = sorted[i + 1];
      if (frame >= a.frame && frame <= b.frame) {
        const span = Math.max(1, b.frame - a.frame);
        const easing = b.easing ?? EASE.inOut;
        const t = interpolate(frame, [a.frame, a.frame + span], [0, 1], {
          easing,
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        x = a.x + (b.x - a.x) * t;
        y = a.y + (b.y - a.y) * t;
        zoom = a.zoom + (b.zoom - a.zoom) * t;
        rotate = (a.rotate ?? 0) + ((b.rotate ?? 0) - (a.rotate ?? 0)) * t;
        tiltX = (a.tiltX ?? 0) + ((b.tiltX ?? 0) - (a.tiltX ?? 0)) * t;
        tiltY = (a.tiltY ?? 0) + ((b.tiltY ?? 0) - (a.tiltY ?? 0)) * t;
        break;
      }
    }
  }

  let shakeX = 0;
  let shakeY = 0;
  for (const imp of impacts) {
    const dt = frame - imp.frame;
    const dur = imp.duration ?? 18;
    if (dt >= 0 && dt <= dur) {
      const amp = (imp.intensity ?? 14) * Math.exp(-dt / 4.5);
      shakeX += Math.sin(dt * 2.8) * amp;
      shakeY += Math.cos(dt * 3.3) * amp * 0.8;
    }
  }

  const bx = Math.sin(frame / 44) * breathPx;
  const by = Math.cos(frame / 53) * breathPx * 0.7;
  const bRot = Math.sin(frame / 68) * (breathPx > 0 ? 0.18 : 0);

  return {
    x: x + bx + shakeX,
    y: y + by + shakeY,
    zoom,
    rotate: rotate + bRot,
    tiltX,
    tiltY,
  };
}

interface CameraRigProps {
  keyframes: CameraKeyframe[];
  verticalKeyframes?: CameraKeyframe[];
  verticalZoomScale?: number;
  breathPx?: number;
  perspective?: number;
  impacts?: CameraImpact[];
  children: React.ReactNode;
}

export const CameraRig: React.FC<CameraRigProps> = ({
  keyframes,
  verticalKeyframes,
  verticalZoomScale = 0.62,
  breathPx = 3,
  perspective = 1400,
  impacts = [],
  children,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const isVertical = height > width;

  const activeTrack = isVertical && verticalKeyframes ? verticalKeyframes : keyframes;
  const raw = evaluateCamera(activeTrack, frame, breathPx, impacts);
  const zoom = isVertical && !verticalKeyframes ? raw.zoom * verticalZoomScale : raw.zoom;

  return (
    <CameraContext.Provider
      value={{
        x: raw.x,
        y: raw.y,
        zoom,
        rotate: raw.rotate,
        tiltX: raw.tiltX,
        tiltY: raw.tiltY,
        perspective,
        width,
        height,
        isVertical,
      }}
    >
      <AbsoluteFill style={{ overflow: "hidden" }}>{children}</AbsoluteFill>
    </CameraContext.Provider>
  );
};

interface ParallaxLayerProps {
  depth?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

export const ParallaxLayer: React.FC<ParallaxLayerProps> = ({
  depth = 1,
  style,
  children,
}) => {
  const cam = useCameraState();
  const layerZoom = 1 + (cam.zoom - 1) * depth;
  const tx = -cam.x * depth;
  const ty = -cam.y * depth;
  const rot = cam.rotate * Math.min(1, depth);
  const rx = cam.tiltX * Math.min(1, depth);
  const ry = cam.tiltY * Math.min(1, depth);

  return (
    <AbsoluteFill
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        pointerEvents: "none",
        ...style,
      }}
    >
      <div
        style={{
          position: "relative",
          width: 1920,
          height: 1080,
          flexShrink: 0,
          transformOrigin: "center center",
          transform: `perspective(${cam.perspective}px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${layerZoom}) rotate(${rot}deg) translate3d(${tx}px, ${ty}px, 0)`,
          willChange: "transform",
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};
