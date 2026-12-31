import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Globe } from "../lib/globe";
import { Dust, Glow, Grade, Hud, Scrim, Stage } from "../lib/stage";
import { Text3D } from "../lib/text3d";
import { ease, FPS, mix, p, rel, track } from "../lib/time";

/** 1 — L'accroche : le globe s'éveille, l'Atlantique se tend d'un fil d'or, on plonge vers le Maroc. */
export const Scene1: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const a = rel("1a"), b = rel("1b");
  const us = p(t, a.s + 1.35, 0.7, ease.out);
  const ma = p(t, a.s + 3.1, 0.7, ease.out);
  const arc = p(t, a.s + 3.6, 1.5, ease.soft);
  const zoom = p(t, a.e - 0.35, 2.4, ease.inOut);
  const lon = mix(mix(130, -42, p(t, -0.5, 2.6, ease.out)), -9, zoom);
  const light = p(t, -0.4, 2.2, ease.soft);
  const cam = track([
    { t: 0, pos: [0.9, 0.5, 13.2], look: [0, 0.1, 0] },
    { t: 3.4, pos: [0.2, 0.35, 11.6], look: [0, 0.05, 0] },
    { t: a.e - 0.3, pos: [0, 0.5, 10.6], look: [0, 0.1, 0] },
    { t: b.e + 0.6, pos: [0, 1.15, 6.9], look: [0, 1.2, 0] },
    { t: b.e + 2.2, pos: [0, 1.2, 6.3], look: [0, 1.25, 0] },
  ], t);
  return (
    <AbsoluteFill>
      <Stage cam={cam} background="#07090f" env={{ intensity: mix(0.1, 0.42, light) }} exposure={1.1} bloom={0.45}>
        <ambientLight intensity={0.12} color="#7f9cc9" />
        <directionalLight position={[-7, 2.5, -3.5]} intensity={2.6} color="#7ea6e0" />
        <spotLight castShadow position={[mix(9, 5, light), 5, 6.5]} intensity={330 * light} angle={0.45} penumbra={0.8} color="#ffc27a" shadow-mapSize={[1024, 1024]} shadow-bias={-0.0005} shadow-normalBias={0.02} />
        <Glow pos={[0, 0, -4]} size={15} color="#2f4f7a" opacity={0.42} />
        <Globe lon={lon} us={us} ma={ma} arc={arc} />
        <Dust t={t} n={150} box={[8, 11, 8]} center={[0, 0, 2]} size={0.045} opacity={0.5} />
        <Hud>
          <Scrim pos={[0, 1.05, -5.4]} w={3.4} h={1.9} opacity={0.6 * p(t, b.s + 0.6, 0.6)} />
          <Text3D text="MAROC" size={0.47} t={t} at={b.s + 0.72} pos={[0, 1.16, -5]} fit={1.5} tracking={0.03} stagger={0.06} glow={0.06} />
          <Text3D text="1777" size={0.4} t={t} at={b.s + 1.2} pos={[0, 0.72, -5]} fit={1.12} tracking={0.1} stagger={0.07} color="#f1e2c4" />
        </Hud>
      </Stage>
      <Grade vignette={0.7} />
    </AbsoluteFill>
  );
};
