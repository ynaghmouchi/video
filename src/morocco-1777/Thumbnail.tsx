import React from "react";
import { AbsoluteFill } from "remotion";
import { Globe } from "./lib/globe";
import { Glow, Grade, Hud, Stage } from "./lib/stage";
import { Text3D } from "./lib/text3d";
import { Ship } from "./lib/ship";

export const Thumbnail: React.FC = () => (
  <AbsoluteFill>
    <Stage cam={{ pos: [0, 0.9, 8.4], look: [0, 0.75, 0], fov: 40 }} background="#07090f" env={{ intensity: 0.5 }} exposure={1.2}>
      <ambientLight intensity={0.2} color="#7f9cc9" />
      <directionalLight position={[-7, 2.5, -3.5]} intensity={3} color="#7ea6e0" />
      <spotLight castShadow position={[5, 5, 6.5]} intensity={380} angle={0.5} penumbra={0.8} color="#ffc27a" shadow-mapSize={[2048, 2048]} shadow-normalBias={0.02} />
      <Glow pos={[0, 0, -4]} size={15} color="#3a5f90" opacity={0.5} />
      <Globe lon={-38} us={1} ma={1.2} arc={1} />
      <Hud>
        <Text3D text="MAROC" size={0.6} fit={1.95} t={9} at={0} pos={[0, 1.5, -6]} tracking={0.02} glow={0.08} />
        <Text3D text="1777" size={0.86} fit={2.0} t={9} at={0} pos={[0, 0.83, -6]} tracking={0.03} color="#f6e8cb" />
      </Hud>
      <Ship t={1} pos={[0.1, -0.35, 3.1]} heading={0.45} scale={0.3} />
    </Stage>
    <Grade vignette={0.6} />
  </AbsoluteFill>
);
