import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { archTrim, archWall, crenels, horseshoe, jar, Kit, Model } from "../lib/build";
import { Quill, Sheet, Wax } from "../lib/desk";
import { shaft, strait } from "../lib/paint";
import { Ship } from "../lib/ship";
import { Dust, Glow, Grade, Stage, Sun } from "../lib/stage";
import { Text3D } from "../lib/text3d";
import { ease, FPS, p, rel, track, V3 } from "../lib/time";

const STEP = 6.5, GATES = [0, -STEP, -2 * STEP, -3 * STEP, -4 * STEP];
const HW = 2.1, H = 5.2;
const useGallery = () => useMemo(() => {
  const k = new Kit(), WHITE = "#fdf3e0";
  // sol et socle de zellige, murs chaulés, arcs successifs : évocation de Tanger
  k.box("zellige", HW * 2, 0.1, STEP * 4.6, [0, -0.1, -STEP * 2], { uv: 0.42, tint: "#cfc2a6" });
  for (const z of GATES) {
    k.add("plaster", archWall(HW * 2 + 0.6, H + 0.9, 0.62, 2.3, 3.9), [0, 0, z], { tint: z === 0 ? "#e2a878" : WHITE, uv: 0.3, ao: [-0.4, 3.4] });
    for (const s of [1, -1]) {
      k.add("plaster", archTrim(2.3, 3.9, 0.17, 0.12), [0, 0, z + s * 0.34], { tint: "#f4d8a9" });
      k.add("tile", archTrim(2.66, 4.08, 0.05, 0.1), [0, 0, z + s * 0.33]);
      for (const x of [-1, 1]) k.box("zellige", 0.66, 1.1, 0.05, [x * 1.66, 0, z + s * 0.33], { uv: 0.6 });
    }
    k.at([0, H + 0.9, z], 0, () => crenels(k, HW * 2, 0.5, 0, WHITE, 0.4));
  }
  GATES.slice(0, 4).forEach((z, i) => {
    const mid = z - STEP / 2;
    for (const s of [-1, 1]) {
      // murs latéraux percés : le soleil y entre
      k.at([s * (HW + 0.25), 0, mid], Math.PI / 2, () => {
        const sh = new THREE.Shape([[-STEP / 2, 0], [STEP / 2, 0], [STEP / 2, H - (s < 0 ? 1.2 : 0)], [-STEP / 2, H - (s < 0 ? 1.2 : 0)]].map(([x, y]) => new THREE.Vector2(x, y)));
        for (const x of [-1.5, 1.5]) { const pa = new THREE.Path(); horseshoe(pa, x, 1.0, 2.0); pa.curves.forEach((c) => { const l = c as THREE.LineCurve; l.v1 = l.v1.clone().add(new THREE.Vector2(0, 1.35)); l.v2 = l.v2.clone().add(new THREE.Vector2(0, 1.35)); }); sh.holes.push(pa); }
        k.add("plaster", new THREE.ExtrudeGeometry(sh, { depth: 0.4, bevelEnabled: false }), [0, 0, -0.2], { tint: WHITE, uv: 0.3, ao: [-0.4, 3] });
        k.box("zellige", STEP - 0.6, 1.1, 0.46, [0, 0, 0], { uv: 0.6 });
        k.box("tile", STEP - 0.6, 0.06, 0.5, [0, 1.1, 0]);
      });
      jar(k, 0.95, [s * 1.62, 0, z - 0.85], i % 2 ? "#c4683d" : "#3f7f86");
    }
    // solives de cèdre
    for (let j = 0; j < 6; j++) k.box("wood", HW * 2 + 0.5, 0.16, 0.13, [0, H - 0.35, z - 0.9 - j * 0.95], { uv: 0.8, tint: "#a7774a" });
    // tringles des dates et socle d'exposition
    for (const x of [-0.62, 0.62]) k.bar("brass", [x, 3.62, mid - 1], [x, H - 0.3, mid - 1], 0.012);
    const px = i % 2 ? 0.84 : -0.84;
    k.box("stone", 1.0, 0.14, 1.0, [px, 0, mid - 1.1], { uv: 0.9 }); k.box("plaster", 0.8, 0.72, 0.8, [px, 0.14, mid - 1.1], { tint: "#f4e0bd" }); k.box("wood", 0.94, 0.07, 0.94, [px, 0.86, mid - 1.1], { uv: 1, tint: "#a7774a" });
  });
  // lanternes
  for (const z of GATES.slice(0, 4)) k.at([0, 4.05, z - 5.4], 0, () => {
    k.bar("brass", [0, 0.45, 0], [0, 0.85, 0], 0.01); k.add("brass", new THREE.ConeGeometry(0.17, 0.2, 8), [0, 0.4, 0]); k.add("brass", new THREE.ConeGeometry(0.17, 0.16, 8), [0, -0.06, 0], { rot: [Math.PI, 0, 0] });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; k.bar("brass", [Math.cos(a) * 0.16, 0.02, Math.sin(a) * 0.16], [Math.cos(a) * 0.16, 0.31, Math.sin(a) * 0.16], 0.009); }
  });
  return k.build();
}, []);
/** Maison à patio, volumes blancs : évoque la propriété de Tanger, sans la reproduire. */
const useHouse = () => useMemo(() => {
  const k = new Kit(), T = "#fff4df";
  const wing = (w: number, h: number, d: number, pos: V3, n: number) => {
    k.box("plaster", w, h, d, pos, { tint: T, ao: [pos[1] - 0.1, pos[1] + h * 0.7], uv: 1 });
    k.box("tile", w + 0.04, 0.025, d + 0.04, [pos[0], pos[1] + h, pos[2]]); k.box("plaster", w + 0.02, 0.05, d + 0.02, [pos[0], pos[1] + h + 0.02, pos[2]], { tint: T });
    for (let f = 0; f < 2; f++) for (let i = 0; i < n; i++) { const x = pos[0] - w / 2 + ((i + 0.5) * w) / n, y = pos[1] + 0.08 + f * h * 0.47; k.box("dark", 0.055, 0.1, 0.01, [x, y, pos[2] + d / 2]); for (const s of [-1, 1]) k.box("wood", 0.028, 0.105, 0.012, [x + s * 0.043, y, pos[2] + d / 2 + 0.004], { tint: "#5f9a86", uv: 3 }); }
  };
  wing(0.78, 0.52, 0.22, [0, 0, -0.24], 4); wing(0.22, 0.44, 0.5, [-0.28, 0, 0.1], 1); wing(0.22, 0.38, 0.5, [0.28, 0, 0.1], 1);
  k.add("plaster", archWall(0.36, 0.34, 0.06, 0.15, 0.25), [0, 0, 0.31], { tint: T, uv: 1 }); k.add("plaster", archTrim(0.15, 0.25, 0.02, 0.02), [0, 0, 0.35], { tint: "#f2cf95" });
  k.add("tile", new THREE.ConeGeometry(0.2, 0.12, 4), [-0.28, 0.55, 0.1], { rot: [0, Math.PI / 4, 0] });
  return k.build();
}, []);

const YEARS = ["1777", "1786", "1821", "1836"];
/** 6 — L'héritage : la caméra traverse les arches, chaque travée est une date. */
export const Scene6: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const a = rel("6a"), b = rel("6b");
  const gallery = useGallery(), maison = useHouse();
  const cam = track([
    { t: 0, pos: [0, 2.0, 4.6], look: [0, 2.35, -4], fov: 46 },
    { t: 1.0, pos: [0.1, 2.0, 0.6], look: [-0.1, 2.3, -8], fov: 46 },
    { t: 1.9, pos: [0.1, 1.95, -5.2], look: [0, 2.3, -13], fov: 46 },
    { t: a.s + 1.7, pos: [0.2, 1.95, -10.7], look: [-0.1, 2.05, -17.6], fov: 45 },
    { t: a.e - 0.1, pos: [0.08, 1.95, -11.9], look: [-0.14, 2.0, -18], fov: 44 },
    { t: b.s + 1.6, pos: [-0.16, 1.95, -17.3], look: [0.1, 2.05, -24.2], fov: 44 },
    { t: b.e + 0.1, pos: [-0.05, 1.95, -18.6], look: [0.1, 2.05, -25], fov: 44 },
    { t: b.e + 0.95, pos: [0, 2.3, -24.6], look: [0, 2.6, -34], fov: 48 },
  ], t);
  const on = [0.1, 0.8, a.s + 0.45, b.s + 0.45];
  const night = p(t, b.e - 0.4, 1.2, ease.soft);
  const at = (i: number, dy = 0.93): V3 => [i % 2 ? 0.84 : -0.84, dy, -i * STEP - STEP / 2 - 1.1];
  return (
    <AbsoluteFill>
      <Stage cam={cam} background="#e7b77e" fog={["#e9bd89", 9, 34]} env={{ intensity: 0.5, cool: "#a9c0dd" }} exposure={0.92} aperture={0.5} bloom={0.4}>
        <hemisphereLight args={["#cfdcf0", "#b0774a", 1.15]} />
        <Sun pos={[-8, 7.5, 3.2]} target={[0, 0.5, cam.pos[2] - 5]} intensity={4.4} color="#ffca8b" area={9} />
        <Model parts={gallery} />
        {YEARS.map((y, i) => {
          const z = -i * STEP - STEP / 2 - 1;
          if (cam.pos[2] < z - 0.3) return null;
          return <Text3D key={y} text={y} size={0.62} t={t} at={on[i]} pos={[0, 2.98, z]} from={i < 2 ? "none" : "face"} stagger={0.08} tracking={0.05} depth={0.2} color="#efc069" glow={0.05 + 0.25 * Math.exp(-Math.max(0, t - on[i]) * 2) * (t > on[i] ? 1 : 0)} />;
        })}
        <Ship t={t} pos={at(0, 1.0)} heading={0.9} scale={0.17} />
        <Sheet w={0.52} len={0.78} open={0.86} roll={0.05} curlTop={0.1} ink={1} pos={[at(1)[0], 0.94, at(1)[2] - 0.4]} rot={[0.12, 0, 0]} />
        <Wax pos={[at(1)[0] + 0.13, 0.97, at(1)[2] + 0.12]} r={0.07} press={1} />
        <Model parts={maison} pos={at(2)} rot={[0, 0.5, 0]} scale={0.98 * p(t, a.s + 1.2, 0.9, ease.out) + 0.001} />
        <Sheet w={0.56} len={0.82} open={0.2 + 0.72 * p(t, b.s + 1.2, 1.6, ease.soft)} roll={0.06} curlTop={0.12} ink={p(t, b.s + 1.6, 2.6, (u) => u)} pos={[at(3)[0], 0.94, at(3)[2] - 0.42]} rot={[0.12, 0, 0]} />
        <Quill pos={[at(3)[0] + 0.2, 0.98, at(3)[2] + 0.05]} rot={[0.35, -0.3, -0.5]} scale={0.42} />
        <Wax pos={[at(3)[0] + 0.14, 0.97, at(3)[2] + 0.13]} r={0.075} press={1} pour={p(t, b.s + 2.9, 0.5, ease.out)} />
        {GATES.slice(0, 4).flatMap((z, i) => [-1.5, 1.5].map((d) => (
          <mesh key={`${i}${d}`} position={[-0.9, 2.0, z - STEP / 2 + d]} rotation={[0, 0.15, 0.86]}><planeGeometry args={[0.95, 4.4]} /><meshBasicMaterial map={shaft()} color="#ffd9a0" transparent opacity={0.17} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} fog={false} /></mesh>
        )))}
        {GATES.slice(0, 4).map((z) => <Glow key={z} pos={[0, 4.2, z - 5.4]} size={0.9} opacity={0.6} />)}
        {/* au bout de la galerie, la nuit du globe */}
        <mesh position={[0, 1.9, GATES[4] - 2.5]}><planeGeometry args={[12, 12]} /><meshBasicMaterial map={strait()} color={new THREE.Color("#ffffff").lerp(new THREE.Color("#07090f"), night)} fog={false} /></mesh>
        <Glow pos={[0, 2.3, GATES[4] - 1.6]} size={6} opacity={0.3 * (1 - night)} />
        <Dust t={t} n={200} box={[4, 4.4, 30]} center={[0, 2.3, -13]} size={0.03} opacity={0.7} />
      </Stage>
      <Grade vignette={0.5} />
    </AbsoluteFill>
  );
};
