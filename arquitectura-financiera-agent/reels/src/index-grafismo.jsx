import React from "react";
import { registerRoot, Composition } from "remotion";
import { TituloFinStreak, MiniaturaFinStreak } from "./GrafismoPrueba.jsx";
const R = () => (<>
  <Composition id="TituloFinStreak" component={TituloFinStreak} width={1080} height={1920} fps={30} durationInFrames={90} />
  <Composition id="MiniaturaFinStreak" component={MiniaturaFinStreak} width={1280} height={720} fps={30} durationInFrames={30} />
</>);
registerRoot(R);
