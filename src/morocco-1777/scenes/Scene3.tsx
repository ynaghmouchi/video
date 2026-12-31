import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Model } from "../lib/build";
import { moleModel, portModel, skiffModel } from "../lib/port";
import { Ship } from "../lib/ship";
import { Dust, Glow, Grade, Stage, Sun } from "../lib/stage";
import { FPS, rel, track, V3 } from "../lib/time";
import { Ocean, Sky, waterY } from "../lib/water";

const SUN: V3 = [-0.86, 0.34, 0.4];
/** 3 — Le Maroc : diorama d'un port, travelling entre môle, navires et remparts. */
export const Scene3: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const a = rel("3a");
  const cam = track([
    { t: 0, pos: [-12.6, 1.95, 2.9], look: [-5.0, 1.75, 1.2], fov: 46 },
    { t: 1.7, pos: [-7.5, 1.9, 2.75], look: [-1.6, 1.8, 0.9], fov: 46 },
    { t: 4.2, pos: [-4.6, 2.3, 6.6], look: [-1.6, 1.9, -2.6], fov: 45 },
    { t: a.e + 1, pos: [0.8, 3.4, 12.4], look: [-0.5, 2.1, -3], fov: 42 },
  ], t);
  const bob = (x: number, z: number) => waterY(x, z, t, 0.45);
  return (
    <AbsoluteFill>
      <Stage cam={cam} background="#e9b277" fog={["#e8b684", 14, 46]} env={{ intensity: 0.45, cool: "#9db7d8" }} exposure={0.95} aperture={0.75}>
        <Sky t={t} sun={SUN} top="#2f5f8c" mid="#a9aaa6" low="#f0b478" />
        <hemisphereLight args={["#a9c3e0", "#8a5a3a", 0.85]} />
        <Sun pos={[-15, 6.4, 7.5]} target={[-1, 1, -3]} intensity={4.6} color="#ffbf78" area={12} radius={3} />
        <Ocean t={t} sun={SUN} amp={0.45} size={90} seg={150} ripple={0.8} far={[16, 48]} colors={{ haze: "#efbd88", sky: "#86a1b4", deep: "#0f3c46", shallow: "#3c8580" }} />
        <Model parts={portModel()} />
        <Model parts={moleModel()} pos={[-7.4, 0, 2.4]} rot={[0, Math.PI / 2 - 0.12, 0]} />
        <Ship t={t} pos={[-0.6, 0.1 + bob(-1, 1.6), 1.7]} heading={0.06} scale={0.82} furled pitch={0.012 * Math.sin(t * 0.9)} roll={0.02 * Math.sin(t * 1.1)} />
        <Ship t={t} pos={[5.6, 0.1 + bob(5, 2.6), 2.2]} heading={Math.PI - 0.1} scale={0.74} furled wind={0.5} roll={0.02 * Math.sin(t * 1.2 + 1)} />
        {([[-4.6, 1.5, 0.5], [2.9, 4.2, -0.4], [-2.6, 4.3, 0.9]] as V3[]).map(([x, z, r], i) => <Model key={i} parts={skiffModel()} pos={[x, 0.02 + bob(x, z), z]} rot={[0.05 * Math.sin(t + i), r, 0.04 * Math.sin(t * 1.3 + i)]} />)}
        <Glow pos={[-26, 9, 2]} size={30} color="#ffb765" opacity={0.5} />
        <Dust t={t} n={110} box={[18, 6, 12]} center={[-1, 3, 1]} size={0.04} opacity={0.5} />
      </Stage>
      <Grade vignette={0.5} />
    </AbsoluteFill>
  );
};
