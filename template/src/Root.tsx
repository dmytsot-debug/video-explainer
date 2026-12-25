import React from "react";
import { Composition } from "remotion";
import beatsData from "../public/narration/beats.json";
import { ExplainerVideo } from "./ExplainerVideo";
import type { BeatsManifest } from "./types";

const manifest = beatsData as BeatsManifest;
const fps = manifest.fps || 30;
const durationInFrames = Math.max(1, manifest.totalFrames || 1800);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="ExplainerLandscape"
        component={ExplainerVideo}
        durationInFrames={durationInFrames}
        fps={fps}
        width={1920}
        height={1080}
      />
      <Composition
        id="ExplainerVertical"
        component={ExplainerVideo}
        durationInFrames={durationInFrames}
        fps={fps}
        width={1080}
        height={1920}
      />
    </>
  );
};
