import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Candle, Desk, Inkwell, penAt, Quill, Sheet, Stamp, Wax } from "../lib/desk";
import { shaft } from "../lib/paint";
import { Dust, Grade, Hud, Scrim, Stage, Sun } from "../lib/stage";
import { Text3D } from "../lib/text3d";
import { ease, FPS, mix, p, rel, track, V3 } from "../lib/time";

const W = 2.5, LEN = 3.75, SEAL: V3 = [0.62, 0.03, 1.36];
/** 5 — Le traité : parchemin, plume, cire. Illustration, pas un fac-similé. */
export const Scene5: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const a = rel("5a"), b = rel("5b");
  const open = mix(0.12, 1, p(t, -0.2, 2.5, ease.soft));
  const hit = b.s + 1.35;
  const ink = mix(0.3, 0.98, p(t, 1.7, b.s - 1.3, (u) => u));
  const pen = penAt(ink, W, LEN), wr = t > 1.5 && t < b.s + 0.1;
  const away = p(t, b.s - 0.15, 0.9, ease.inOut);
  const down = p(t, hit - 0.75, 0.75, ease.in), lift = p(t, hit + 0.75, 1.0, ease.inOut);
  const press = p(t, hit - 0.03, 0.3, ease.out);
  const cam = track([
    { t: 0, pos: [-1.1, 1.0, 2.5], look: [0, 0.2, -1.0], fov: 36 },
    { t: 1.9, pos: [0.2, 2.2, 4.4], look: [0, 0.3, -0.3], fov: 36 },
    { t: a.e - 1.2, pos: [1.0, 1.9, 2.7], look: [0.05, 0.42, -0.3], fov: 36 },
    { t: hit - 0.3, pos: [1.15, 1.35, 3.5], look: [0.6, 0.45, 1.3], fov: 34 },
    { t: hit + 1.3, pos: [0.85, 1.35, 2.75], look: [0.62, 0.2, 1.32], fov: 32 },
    { t: b.e + 1.6, pos: [0.64, 0.72, 1.72], look: [0.62, 0.05, 1.34], fov: 30 },
  ], t);
  const shake = Math.exp(-Math.max(0, t - hit) * 9) * (t > hit ? 0.012 * Math.sin((t - hit) * 60) : 0);
  const txt = 1 - p(t, hit - 0.75, 0.5, ease.in);
  return (
    <AbsoluteFill>
      <Stage cam={{ ...cam, pos: [cam.pos[0], cam.pos[1] + shake, cam.pos[2]] }} background="#0c0806" fog={["#0c0806", 6, 16]} env={{ intensity: 0.38 }} exposure={1.1} aperture={1.0} bloom={0.4}>
        <directionalLight position={[3, 3, 6]} intensity={0.75} color="#ffd9ae" />
        <ambientLight intensity={0.16} color="#7d94bd" />
        <Sun pos={[-5, 5.2, -3.4]} intensity={2.7} color="#ffcf96" area={4.2} />
        <Candle pos={[-1.75, 0, -1.7]} t={t} light={11} h={1.0} />
        <Desk size={20} />
        <Sheet w={W} len={LEN} open={open} ink={ink} pos={[0, 0.005, -1.95]} roll={0.24} curlTop={0.35} />
        <Inkwell pos={[1.75, 0, -1.35]} scale={1.15} />
        <Quill
          pos={[mix(pen[0], 1.75, away), 0.03 + (wr ? 0.012 * Math.abs(Math.sin(t * 17)) : 0) + mix(0, 0.42, away) + 0.7 * Math.sin(Math.PI * away) + (1 - p(t, 1.2, 0.6, ease.out)) * 0.8, mix(pen[2] - 1.95, -1.35, away)]}
          rot={[0.42 + (wr ? 0.03 * Math.sin(t * 13) : 0), -0.25, -0.42 + (wr ? 0.035 * Math.sin(t * 17) : 0)]} scale={1.05}
        />
        <Wax pos={SEAL} press={press} pour={p(t, b.s - 1.6, 1.3, ease.out)} />
        {t > hit - 0.9 && <Stamp pos={[SEAL[0] + lift * 0.9, SEAL[1] + 0.055 + (1 - down) * 1.7 + lift * 1.5, SEAL[2] - lift * 0.4]} />}
        {[-0.7, 0.3].map((x, i) => <mesh key={i} position={[x - 1.3, 1.9, -0.9]} rotation={[0.15, 0.25, 0.62]}><planeGeometry args={[1.0 + i * 0.4, 5.6]} /><meshBasicMaterial map={shaft()} color="#ffc98c" transparent opacity={0.09} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} fog={false} /></mesh>)}
        <Dust t={t} n={190} box={[4.5, 3, 5]} center={[0, 1.3, 0.4]} size={0.02} opacity={0.75} />
        <Hud>
          <Scrim pos={[0, 1.0, -6]} w={3.6} h={1.9} opacity={0.78 * p(t, a.s + 0.3, 0.8) * txt} />
          <Text3D text="1786" size={0.62} fit={1.45} t={t} at={a.s + 0.35} pos={[0, 1.0, -5.5]} opacity={txt} stagger={0.08} tracking={0.05} />
          <Text3D text="PAIX ET AMITIÉ" size={0.175} fit={1.55} t={t} at={a.s + 2.7} pos={[0, 0.62, -5.5]} opacity={txt} stagger={0.03} tracking={0.09} color="#f4e6c9" />
        </Hud>
      </Stage>
      <Grade vignette={0.7} />
    </AbsoluteFill>
  );
};
