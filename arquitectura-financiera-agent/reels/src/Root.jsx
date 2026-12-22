import React from "react";
import { Composition } from "remotion";
import { Reel } from "./Reel.jsx";
import { Semanal } from "./Semanal.jsx";
import { calcularTimeline, FPS } from "./timeline.js";
import { calcular, FPS as FPS_S } from "./semanal-lib.js";
import { SemanalV2 } from "./SemanalV2.jsx";
import { calcularV2 } from "./v2-lib.js";
import semanalV2Ejemplo from "../ejemplos/semanal-v2-ejemplo.json";
import { Yt, Miniatura, Miniatura3 } from "./Yt.jsx";
import { construir, FPS as FPS_Y } from "./yt-lib.js";
import ejemplo from "../ejemplos/ejemplo-2026-12-09.json";
import semanalEjemplo from "../ejemplos/semanal-ejemplo.json";

export const Root = () => (
  <>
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
    <Composition
      id="Semanal"
      component={Semanal}
      width={1080}
      height={1920}
      fps={FPS_S}
      durationInFrames={1800}
      defaultProps={{ semanal: semanalEjemplo, manifest: null, voz: true }}
      calculateMetadata={({ props }) => ({ durationInFrames: calcular(props.semanal, props.manifest, { voz: props.voz }).totalFrames })}
    />
    <Composition
      id="SemanalV2"
      component={SemanalV2}
      width={1080}
      height={1920}
      fps={FPS_S}
      durationInFrames={1800}
      defaultProps={{ plan: semanalV2Ejemplo, manifest: null, assets: null }}
      calculateMetadata={({ props }) => ({ durationInFrames: calcularV2(props.plan, props.manifest).totalFrames })}
    />
    <Composition id="YtWide" component={Yt} width={1920} height={1080} fps={FPS_Y} durationInFrames={300}
      defaultProps={{ tl: { layout: "wide", total: 10, escenas: [], palabras: [], audio: [], outro: null }, etiquetaIA: true }}
      calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil(props.tl.total * FPS_Y) })} />
    <Composition id="YtTall" component={Yt} width={1080} height={1920} fps={FPS_Y} durationInFrames={300}
      defaultProps={{ tl: { layout: "tall", total: 10, escenas: [], palabras: [], audio: [], outro: null }, etiquetaIA: true }}
      calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil(props.tl.total * FPS_Y) })} />
    <Composition id="YtMiniatura3" component={Miniatura3} width={1280} height={720} fps={30} durationInFrames={1} />
    <Composition id="YtMiniatura" component={Miniatura} width={1280} height={720} fps={30} durationInFrames={1} />
  </>
);
