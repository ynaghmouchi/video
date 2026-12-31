import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Globe } from "../lib/globe";
import { Dust, Glow, Grade, Hud, Stage } from "../lib/stage";
import { Text3D } from "../lib/text3d";
import { ease, FPS, mix, p, rel, SCENES, track } from "../lib/time";

/** 7 — Conclusion : on part du Maroc, le fil d'or rejoint l'autre rive, la caméra recule. */
export const Scene7: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const a = rel("7a"), b = rel("7b"), end = SCENES[6].dur;
  const back = p(t, 0.6, a.e, ease.inOut);
  const lon = mix(-8, -34, back) + 9 * p(t, a.e, end - a.e, ease.soft);
  const cam = track([
    { t: 0, pos: [0, 0.9, 4.1], look: [0, 0.62, 0] },
    { t: 1.5, pos: [0, 0.9, 5.2], look: [0, 0.6, 0] },
    { t: a.e, pos: [0, 0.7, 10.6], look: [0, 0.35, 0] },
    { t: end + 0.2, pos: [0, 0.75, 13.6], look: [0, 1.15, 0] },
  ], t);
  const txt = b.s + 0.35;
  return (
    <AbsoluteFill>
      <Stage cam={cam} background="#07090f" env={{ intensity: 0.42 }} exposure={1.1} bloom={0.45}>
        <ambientLight intensity={0.12} color="#7f9cc9" />
        <directionalLight position={[-7, 2.5, -3.5]} intensity={2.6} color="#7ea6e0" />
        <spotLight castShadow position={[5, 5, 6.5]} intensity={330} angle={0.45} penumbra={0.8} color="#ffc27a" shadow-mapSize={[1024, 1024]} shadow-bias={-0.0005} shadow-normalBias={0.02} />
        <Glow pos={[0, 0, -4]} size={15} color="#2f4f7a" opacity={0.42} />
        <Globe lon={lon} us={p(t, 3.9, 0.8, ease.out)} ma={1 + 0.35 * p(t, b.s, 1.5)} arc={p(t, 1.9, 2.5, ease.soft)} />
        <Dust t={t + 40} n={170} box={[8, 12, 9]} center={[0, 0, 2]} size={0.045} opacity={0.55} />
        <Hud>
          <Text3D text="UNE AMITIÉ" size={0.265} fit={1.72} t={t} at={txt} pos={[0, 1.38, -5.6]} stagger={0.04} tracking={0.03} glow={0.05} />
          <Text3D text="QUI TRAVERSE" size={0.205} fit={1.72} t={t} at={txt + 0.45} pos={[0, 1.1, -5.6]} stagger={0.035} tracking={0.04} color="#f1e2c4" />
          <Text3D text="LES SIÈCLES" size={0.265} fit={1.72} t={t} at={txt + 0.9} pos={[0, 0.77, -5.6]} stagger={0.04} tracking={0.03} glow={0.05} />
        </Hud>
      </Stage>
      <Grade vignette={0.7} />
      <AbsoluteFill style={{ background: "#05060a", opacity: p(t, end - 0.5, 0.5, ease.soft) }} />
    </AbsoluteFill>
  );
};
