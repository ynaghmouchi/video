import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { archTrim, archWall, crenels, Kit, Model, tower } from "../lib/build";
import { portModel, skiffModel } from "../lib/port";
import { Ship } from "../lib/ship";
import { shaft } from "../lib/paint";
import { Glow, Grade, Hud, Scrim, Stage, Sun } from "../lib/stage";
import { Text3D } from "../lib/text3d";
import { ease, FPS, mix, p, rel, track, V3 } from "../lib/time";
import { Ocean, Sky, waterY } from "../lib/water";

const SUN: V3 = [0.1, 0.17, -1];
const GZ = -30, AW = 5.6, AH = 7.4;
const useGate = () => useMemo(() => {
  const k = new Kit(), T = "#9a6238";
  k.at([0, -0.6, GZ], 0, () => {
    k.add("plaster", archWall(15, 10.4, 1.6, AW, AH + 0.6), [0, 0, 0], { tint: T, uv: 0.16, ao: [-0.4, 7] });
    k.add("plaster", archTrim(AW, AH + 0.6, 0.5, 0.3), [0, 0, 0.85], { tint: "#c39a68", uv: 0.3 });
    k.add("tile", archTrim(AW + 1.1, AH + 1.12, 0.13, 0.24), [0, 0, 0.85]);
    k.add("plaster", archTrim(AW + 1.5, AH + 1.3, 0.2, 0.2), [0, 0, 0.85], { tint: "#a97b4c" });
    k.add("zellige", new THREE.BoxGeometry(9.6, 0.62, 0.12), [0, 9.72, 0.82], { uv: 0.42 });
    for (const y of [9.35, 10.08]) k.box("plaster", 10, 0.1, 0.2, [0, y, 0.84], { tint: "#b98f5e" });
    k.at([0, 10.4, 0], 0, () => crenels(k, 14.6, 1.3, 0, T, 0.72));
    k.box("stone", 3.9, 1.6, 2.4, [-4.9, 0, 0.3], { uv: 0.35 }); k.box("stone", 3.9, 1.6, 2.4, [4.9, 0, 0.3], { uv: 0.35 });
    for (const s of [-1, 1]) k.box("plaster", 30, 7, 1.3, [s * 22, 0, 0], { tint: T, uv: 0.16, ao: [-0.4, 6] });
  });
  tower(k, 4.2, 11, [-9, -0.6, GZ], T); tower(k, 4.2, 11, [9, -0.6, GZ], T);
  const leaf = new Kit();
  // vantail : charnière en x = 0, s'étend vers +x
  leaf.box("wood", AW * 0.62, AH + 0.8, 0.16, [AW * 0.31, 0, 0], { uv: 0.32, tint: "#a9743f" });
  for (let r = 0; r < 9; r++) {
    leaf.box("wood", AW * 0.6, 0.16, 0.06, [AW * 0.31, 0.35 + r * 0.9, 0.1], { uv: 0.7, tint: "#74481f" });
    for (let c = 0; c < 6; c++) leaf.add("brass", new THREE.SphereGeometry(0.07, 10, 6), [0.3 + c * 0.55, 0.43 + r * 0.9, 0.14]);
  }
  leaf.add("brass", new THREE.TorusGeometry(0.24, 0.04, 8, 24), [AW * 0.55, 3.2, 0.22]);
  return { gate: k.build(), leaf: leaf.build() };
}, []);

/** 4 — La décision : la carte devient mer, le navire avance, les portes s'ouvrent. Traversée symbolique. */
export const Scene4: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const a = rel("4a"), b = rel("4b"), c = rel("4c");
  const { gate, leaf } = useGate();
  const open = p(t, b.s - 0.15, 3.3, ease.inOut);
  const z = mix(6, -39, p(t, -1.5, c.e + 2.6, (u) => u * 0.8 + 0.2 * u * u));
  const y = waterY(0, z, t), pitch = (waterY(0, z - 1.6, t) - waterY(0, z + 1.6, t)) / 3.2;
  const calm = p(t, 0.2, 2.6, ease.soft);
  const cam = track([
    { t: 0, pos: [3.4, 8.6, 9.8], look: [0, 0.4, 3.4], fov: 38 },
    { t: 1.4, pos: [4.6, 4.2, 8.0], look: [0, 1.6, 0.4], fov: 38 },
    { t: a.e, pos: [3.3, 2.1, 3.4], look: [-0.1, 3.6, -13], fov: 40 },
    { t: b.s + 1.6, pos: [1.7, 2.3, -2.4], look: [0, 4.0, -26], fov: 41 },
    { t: b.e + 0.3, pos: [0.7, 2.7, -10.5], look: [0, 3.8, -34], fov: 41 },
    { t: c.e + 0.6, pos: [0.1, 3.4, -26], look: [0, 3.0, -50], fov: 42 },
  ], t);
  const date = 1 - p(t, b.s + 1.3, 0.5, ease.in), ports = 1 - p(t, c.s + 1.1, 0.6, ease.in);
  return (
    <AbsoluteFill>
      <Stage cam={cam} background="#d99a5b" fog={["#e0a368", 20, 78]} env={{ intensity: 0.55, warm: "#ffc07a" }} exposure={0.95} aperture={0.3} focus={Math.hypot(cam.pos[0], cam.pos[1] - 2, cam.pos[2] - z) / Math.hypot(...cam.pos.map((v, i) => v - cam.look[i])) * 1.15} bloom={0.4}>
        <Sky t={t} sun={SUN} top="#274a70" mid="#b0765a" low="#f3a45c" />
        <hemisphereLight args={["#8fa6c8", "#6a4430", 0.95]} />
        <Sun pos={[4, 9, -16]} target={[0, 0, z]} intensity={3.6} color="#ffb768" area={9} />
        <directionalLight position={[-6, 6, 12]} intensity={0.7} color="#9db4d8" />
        <Ocean t={t} sun={SUN} size={170} seg={260} center={[0, -30]} far={[26, 80]} reveal={[0, z + 1, mix(2.2, 90, calm), mix(1.4, 9, calm)]} chartScale={0.045}
          colors={{ haze: "#eeb074", sky: "#7a8fa3", deep: "#0b2f3b", shallow: "#2f7674" }} />
        <Ship t={t} pos={[0, 0.12 + y * 0.85, z]} heading={Math.PI / 2} pitch={pitch * 0.8} roll={0.035 * Math.sin(t * 1.2)} scale={1.05} />
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.62, y * 0.85 + 0.04, z + 2.9]} rotation={[-Math.PI / 2, 0, s * 0.13]}><planeGeometry args={[0.5, 5]} /><meshBasicMaterial map={shaft()} color="#fff2dc" transparent opacity={0.28 * calm} depthWrite={false} /></mesh>
        ))}
        {t > 1 && (
          <>
            <Model parts={gate} />
            <group position={[-AW * 0.62, -0.6, GZ - 0.95]} rotation={[0, open * 1.72, 0]}><Model parts={leaf} /></group>
            <group position={[AW * 0.62, -0.6, GZ - 0.95]} scale={[-1, 1, 1]} rotation={[0, -open * 1.72, 0]}><Model parts={leaf} /></group>
            <Model parts={portModel()} pos={[0.6, 0, GZ - 26]} scale={1.35} cast={false} />
            {([[-3.4, GZ - 13, 0.4], [3.9, GZ - 16, 2.4]] as V3[]).map(([x, zz, r], i) => <Model key={i} parts={skiffModel()} pos={[x, 0.05 + waterY(x, zz, t) * 0.7, zz]} rot={[0, r, 0]} cast={false} />)}
            {open > 0 && [-1.1, 0.2, 1.3].map((x, i) => (
              <mesh key={i} position={[x * 1.6, 3.1, GZ + 4.2]} rotation={[-0.95, 0, x * 0.07]}><planeGeometry args={[2.6 + i * 0.4, 11]} /><meshBasicMaterial map={shaft()} color="#ffc77f" transparent opacity={0.3 * open} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} fog={false} /></mesh>
            ))}
            <Glow pos={[0.5, 4.2, GZ - 5]} size={14 * open} color="#ff9a45" opacity={0.42 * open * (1 - 0.7 * p(t, c.s, 2.5))} />
          </>
        )}
        <Hud>
          <Scrim pos={[0, 1.4, -6.5]} w={4.2} h={2.1} opacity={Math.max(0.5 * p(t, a.s, 0.8) * date, 0.85 * p(t, b.s + 1.6, 0.6) * ports)} />
          <Text3D text="20 DÉCEMBRE" size={0.262} fit={1.86} t={t} at={a.s + 0.1} pos={[0, 1.66, -6]} opacity={date} tracking={0.03} stagger={0.045} color="#f4e6c9" />
          <Text3D text="1777" size={0.72} fit={1.86} t={t} at={a.s + 1.15} pos={[0, 0.98, -6]} opacity={date} tracking={0.04} stagger={0.09} glow={0.05} />
          <Text3D text="OUVERTURE DES" size={0.2} fit={1.72} t={t} at={b.s + 1.75} pos={[0, 1.5, -6]} opacity={ports} glow={0.16} tracking={0.08} stagger={0.02} color="#f4e6c9" />
          <Text3D text="PORTS MAROCAINS" size={0.2} fit={1.86} t={t} at={b.s + 2.1} pos={[0, 1.24, -6]} opacity={ports} glow={0.16} tracking={0.08} stagger={0.02} color="#f4e6c9" />
        </Hud>
      </Stage>
      <Grade vignette={0.55} />
    </AbsoluteFill>
  );
};
