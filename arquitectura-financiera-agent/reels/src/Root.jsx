import React from "react";
import { Composition } from "remotion";
import { Reel } from "./Reel.jsx";
import { calcularTimeline, FPS } from "./timeline.js";
import ejemplo from "../ejemplos/ejemplo-2026-12-09.json";

export const Root = () => (
  <Composition
    id="Reel"
    component={Reel}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={900}
    defaultProps={{ reel: ejemplo }}
    calculateMetadata={({ props }) => ({ durationInFrames: calcularTimeline(props.reel).totalFrames })}
  />
);
