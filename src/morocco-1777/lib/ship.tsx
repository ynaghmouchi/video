/** Trois-mâts marchand du XVIIIe siècle, type générique : coque lofée, voiles carrées gonflées, gréement. */
import React, { useMemo } from "react";
import * as THREE from "three";
import { Kit, material, Model } from "./build";
import { V3 } from "./time";

const L = 4.6, B = 0.62;
const beam = (u: number) => B * Math.pow(Math.sin(Math.PI * Math.min(1, 0.2 + u * 0.8) ** 1.25), 0.55) * (u > 0.97 ? 0.3 : 1);
const sheer = (u: number) => 0.62 + 0.42 * (2 * u - 1) ** 2 + (u < 0.27 ? 0.26 : 0) + (u > 0.8 ? 0.1 : 0);
const X = (u: number, v: number) => -L / 2 + u * L + (u - 0.5) * 0.5 * v + (u > 0.9 ? (u - 0.9) * 1.6 * v : 0);

const hullGeo = (v0: number, v1: number, out: number, nv: number) => {
  const nu = 64, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (const side of [1, -1]) {
    const o = pos.length / 3;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = v0 + ((v1 - v0) * j) / nv;
      const taper = Math.pow(v, 0.42) * (1 - 0.13 * Math.max(0, v - 0.6) * 2.5);
      const b = beam(u) * taper * (u > 0.75 ? Math.pow(Math.max(0, 1 - (u - 0.75) / 0.25), 0.55 - 0.25 * v) : 1);
      pos.push(X(u, v), -0.42 + v * (sheer(u) + 0.42), side * (b + out * (b > 0.02 ? 1 : 0)));
      uv.push(u * 4, v * 1.4);
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a = o + i * (nv + 1) + j, b = a + nv + 1;
      if (side > 0) idx.push(a, b, a + 1, b, b + 1, a + 1); else idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
const MASTS = [{ x: 1.25, h: 3.3 }, { x: 0.0, h: 3.75 }, { x: -1.3, h: 2.75 }];
type SailDef = { x: number; y: number; w: number; h: number; top: number };
const SAILS: SailDef[] = MASTS.flatMap(({ x, h }, m) =>
  [[0.27, 0.27, 1.0], [0.56, 0.24, 0.8], [0.81, 0.16, 0.58]].slice(m === 2 ? 1 : 0).map(([y, hh, w]) => ({ x, y: 0.55 + h * y, w: (m === 2 ? 1.25 : 1.65) * w, h: h * hh, top: 0.82 })));

const hull = () => {
  const k = new Kit();
  k.add("wood", hullGeo(0, 1, 0, 14), [0, 0, 0], { keepUV: true, tint: "#b88a5c" });
  k.add("wood", hullGeo(0.0, 0.46, 0.012, 8), [0, 0, 0], { keepUV: true, tint: "#4b3426" });
  k.add("wood", hullGeo(0.66, 0.74, 0.02, 2), [0, 0, 0], { keepUV: true, tint: "#d8b26a" });
  k.add("wood", hullGeo(0.95, 1.0, 0.024, 2), [0, 0, 0], { keepUV: true, tint: "#5a3b25" });
  // pont
  for (let i = 0; i < 30; i++) {
    const u = 0.015 + (i / 30) * 0.95, b = beam(u) * (u > 0.75 ? Math.pow(1 - (u - 0.75) / 0.25, 0.32) : 1);
    k.box("wood", L / 29, 0.03, b * 1.86, [X(u + 0.016, 0.85), sheer(u) - 0.14, 0], { uv: 1.6, tint: "#d9bd90" });
  }
  // tableau arrière et fenêtres du château
  const s = new THREE.Shape([[-0.42, -0.1], [0.42, -0.1], [0.5, 0.75], [0.36, 1.16], [-0.36, 1.16], [-0.5, 0.75]].map(([a, b]) => new THREE.Vector2(a, b)));
  k.add("wood", new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }), [-L / 2 - 0.25, 0.14, 0], { rot: [0, Math.PI / 2, 0.02], uv: 1.2, tint: "#8d6238" });
  for (const z of [-0.27, -0.09, 0.09, 0.27]) { k.box("brass", 0.03, 0.24, 0.14, [-L / 2 - 0.27, 0.76, z]); k.box("dark", 0.04, 0.19, 0.1, [-L / 2 - 0.275, 0.785, z]); }
  k.box("brass", 0.04, 0.05, 0.86, [-L / 2 - 0.27, 1.06, 0]); k.box("brass", 0.04, 0.04, 0.98, [-L / 2 - 0.27, 0.66, 0]);
  // mâts, hunes, vergues
  for (const [m, { x, h }] of MASTS.entries()) {
    k.bar("wood", [x, 0.2, 0], [x - 0.08, 0.5 + h, 0], 0.055, 0.02, { uv: 1.5, tint: "#c39a66" }, 10);
    k.cyl("wood", 0.13, 0.17, 0.05, [x - 0.03, 0.5 + h * 0.52, 0], { tint: "#7a5534" });
    for (const s of SAILS.filter((q) => q.x === x)) k.bar("wood", [x + 0.06, s.y + s.h * 0.5, -s.w * 0.6], [x + 0.06, s.y + s.h * 0.5, s.w * 0.6], 0.026, 0.026, { uv: 2, tint: "#8f673f" }, 8);
    // haubans et enfléchures
    for (const z of [-1, 1]) {
      const top: V3 = [x - 0.03, 0.5 + h * 0.52, z * 0.13], b = B * 0.99, ys = 0.62;
      for (let i = 0; i < 4; i++) k.bar("rope", [x - 0.32 + i * 0.13, ys, z * b], top, 0.008, 0.006, {}, 4);
      for (let i = 1; i < 9; i++) { const q = i / 9.5; k.bar("rope", [x - 0.32 * (1 - q) - 0.03 * q, ys + (top[1] - ys) * q, z * (b + (0.13 - b) * q)], [x + 0.07 * (1 - q) - 0.03 * q, ys + (top[1] - ys) * q, z * (b + (0.13 - b) * q)], 0.004, 0.004, {}, 3); }
      k.bar("rope", [x - 0.5, 0.65, z * b * 0.95], [x - 0.07, 0.45 + h * 0.98, 0], 0.005, 0.005, {}, 3);
    }
    if (m < 2) k.bar("rope", [x - 0.05, 0.45 + h * 0.95, 0], [m === 0 ? 3.35 : MASTS[m - 1].x, m === 0 ? 1.45 : 1.2, 0], 0.006, 0.006, {}, 3);
  }
  k.bar("wood", [1.9, 0.95, 0], [3.4, 1.5, 0], 0.05, 0.022, { uv: 1.5, tint: "#b98d5a" }, 8);
  k.bar("wood", [-1.35, 0.95, 0], [-2.65, 1.15, 0], 0.03, 0.02, { tint: "#a87d4f" }, 6);
  k.bar("wood", [-1.35, 2.05, 0], [-2.5, 2.5, 0], 0.024, 0.016, { tint: "#a87d4f" }, 6);
  // chaloupe et écoutilles
  k.add("wood", new THREE.SphereGeometry(0.3, 12, 6, 0, 7, Math.PI / 2, Math.PI / 2), [0.62, 0.78, 0], { scale: [1.2, 0.6, 0.55], tint: "#e0c79a" });
  k.box("wood", 0.32, 0.07, 0.34, [-0.5, 0.52, 0], { uv: 2, tint: "#7d5a39" });
  for (const x of [-0.9, -0.45, 0.45, 0.9]) for (const z of [-1, 1]) k.box("dark", 0.13, 0.12, 0.03, [x, 0.36, z * B * 0.975]);
  return k.build();
};
/** Voile unité : plan [−½,½]², gonflée vers +z, reprise par échelle à chaque image. */
const sailGeo = (top: number) => {
  const g = new THREE.PlaneGeometry(1, 1, 14, 12), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), v = y + 0.5, w = 1 + (top - 1) * v;
    P.setXYZ(i, x * w, y + 0.1 * (1 - v) * (1 - (2 * x) ** 2), Math.cos(Math.PI * x) * Math.sin(Math.PI * Math.min(1, 0.12 + v * 0.88)) ** 0.8);
  }
  g.computeVertexNormals();
  g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(P.count * 3).map((_, i) => [1, 0.95, 0.85][i % 3] * (0.86 + 0.14 * Math.cos(x5(P.getX(Math.floor(i / 3)))))), 3));
  return g;
};
const x5 = (x: number) => x * Math.PI * 2 * 5; // coutures des laizes
const triGeo = (a: V3, b: V3, c: V3, belly: number) => {
  const pos: number[] = [], uv: number[] = [], n = 8;
  const pt = (i: number, j: number) => { const u = i / n, v = j / n, w = 1 - u - v, s = 27 * u * v * Math.max(0, w); return [0, 1, 2].map((q) => a[q] * w + b[q] * u + c[q] * v + (q === 2 ? s * belly : 0)); };
  for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) {
    const t = [pt(i, j), pt(i + 1, j), pt(i, j + 1)]; if (i + j < n - 1) t.push(pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1));
    for (const q of t) { pos.push(...q); uv.push(q[0], q[1]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(pos.map((_, i) => [1, 0.94, 0.83][i % 3]), 3)); g.computeVertexNormals();
  return g;
};
let parts: ReturnType<typeof hull> | undefined;
export const Ship: React.FC<{ t: number; pos: V3; heading?: number; scale?: number; wind?: number; furled?: boolean; pitch?: number; roll?: number }> = ({ t, pos, heading = 0, scale = 1, wind = 1, furled = false, pitch = 0, roll = 0 }) => {
  parts ??= hull();
  const sail = useMemo(() => sailGeo(0.82), []);
  const jibs = useMemo(() => [triGeo([3.3, 1.5, 0], [1.75, 1.15, 0.02], [1.2, 3.1, 0], 0.17), triGeo([2.75, 1.3, 0], [1.45, 1.1, 0.02], [1.18, 2.45, 0], 0.13), triGeo([-1.4, 0.98, 0], [-2.55, 1.18, 0.05], [-1.42, 2.5, 0], 0.12)], []);
  return (
    <group position={pos} rotation={[0, heading, 0]} scale={scale}>
      <group rotation={[roll, 0, pitch]}>
        <Model parts={parts} />
        {SAILS.map((s, i) => {
          const belly = (0.24 + 0.05 * Math.sin(t * 1.7 + i * 1.3) + 0.02 * Math.sin(t * 5.1 + i)) * wind * s.w * 0.62;
          return furled ? (
            <mesh key={i} material={material("sail")} geometry={sail} position={[s.x + 0.09, s.y + s.h * 0.42, 0]} rotation={[0, Math.PI / 2, 0]} scale={[s.w * 1.1, 0.16, 0.09]} castShadow />
          ) : (
            <mesh key={i} material={material("sail")} geometry={sail} position={[s.x + 0.07, s.y, 0]} rotation={[0, Math.PI / 2, 0]} scale={[s.w * 1.16, s.h, Math.max(0.02, belly)]} castShadow receiveShadow />
          );
        })}
        {!furled && jibs.map((g, i) => <mesh key={i} geometry={g} material={material("sail")} scale={[1, 1, wind * (1 + 0.2 * Math.sin(t * 2 + i))]} castShadow />)}
      </group>
    </group>
  );
};
