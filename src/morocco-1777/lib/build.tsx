/** Petit atelier de maquettiste : on empile des volumes, on les fusionne par matière. */
import React from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvasCloth, deskWood, plaster, plasterBump, stone, wood, zellige } from "./paint";
import { rnd, V3 } from "./time";

export type Mat = "plaster" | "stone" | "wood" | "dark" | "tile" | "cloth" | "brass" | "rope" | "zellige" | "red" | "sail";
const MATS: Record<Mat, () => THREE.Material> = {
  plaster: () => new THREE.MeshStandardMaterial({ map: plaster(), bumpMap: plasterBump(), bumpScale: 1.2, roughness: 0.93, vertexColors: true }),
  stone: () => new THREE.MeshStandardMaterial({ map: stone(), bumpMap: stone(), bumpScale: 1.6, roughness: 0.95, vertexColors: true }),
  wood: () => new THREE.MeshStandardMaterial({ map: wood(), bumpMap: wood(), bumpScale: 0.8, roughness: 0.75, vertexColors: true }),
  dark: () => new THREE.MeshStandardMaterial({ color: "#120d0a", roughness: 1, vertexColors: true }),
  tile: () => new THREE.MeshStandardMaterial({ color: "#1f6f5f", roughness: 0.32, metalness: 0.05, vertexColors: true }),
  cloth: () => new THREE.MeshStandardMaterial({ map: plaster(), roughness: 1, side: THREE.DoubleSide, vertexColors: true }),
  brass: () => new THREE.MeshStandardMaterial({ color: "#c8923f", metalness: 0.9, roughness: 0.35, vertexColors: true }),
  rope: () => new THREE.MeshStandardMaterial({ color: "#6d5535", roughness: 1, vertexColors: true }),
  zellige: () => new THREE.MeshStandardMaterial({ map: zellige(), roughness: 0.28, vertexColors: true }),
  sail: () => new THREE.MeshStandardMaterial({ map: canvasCloth(), roughness: 1, side: THREE.DoubleSide, vertexColors: true, emissive: "#ffb060", emissiveMap: canvasCloth(), emissiveIntensity: 0.2 }),
  red: () => new THREE.MeshStandardMaterial({ color: "#8e2f1c", roughness: 0.8, vertexColors: true }),
};
const mats = new Map<Mat, THREE.Material>();
export const material = (m: Mat) => {
  if (!mats.has(m)) mats.set(m, MATS[m]());
  return mats.get(m)!;
};
export const desk = () => deskWood();

const M = new THREE.Matrix4();
type Opt = { rot?: V3; tint?: string; uv?: number; ao?: [number, number]; keepUV?: boolean; scale?: V3 };
export class Kit {
  parts = new Map<Mat, THREE.BufferGeometry[]>();
  private stack: THREE.Matrix4[] = [new THREE.Matrix4()];
  at(pos: V3, ry: number, f: () => void, s = 1) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s));
    this.stack.push(this.stack[this.stack.length - 1].clone().multiply(m));
    f();
    this.stack.pop();
    return this;
  }
  add(mat: Mat, src: THREE.BufferGeometry, pos: V3 = [0, 0, 0], { rot = [0, 0, 0], tint = "#ffffff", uv = 0.35, ao, keepUV, scale = [1, 1, 1] }: Opt = {}) {
    let g = src.index ? src.toNonIndexed() : src.clone();
    g.applyMatrix4(M.compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale)));
    g.applyMatrix4(this.stack[this.stack.length - 1]);
    for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    const P = g.attributes.position, N = g.attributes.normal, n = P.count;
    const U = keepUV && g.attributes.uv ? g.attributes.uv : new THREE.BufferAttribute(new Float32Array(n * 2), 2);
    const C = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
    const c = new THREE.Color(tint);
    for (let i = 0; i < n; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      if (!keepUV) {
        const nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i)), nz = Math.abs(N.getZ(i));
        if (ny > nx && ny > nz) U.setXY(i, x * uv, z * uv);
        else if (nx > nz) U.setXY(i, z * uv, y * uv);
        else U.setXY(i, x * uv, y * uv);
      }
      // occlusion simulée : le pied des volumes est plus sombre
      const k = ao ? 0.5 + 0.5 * Math.min(1, Math.max(0, (y - ao[0]) / (ao[1] - ao[0]))) : 1;
      C.setXYZ(i, c.r * k, c.g * k, c.b * k);
    }
    g.setAttribute("uv", U);
    g.setAttribute("color", C);
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat)!.push(g);
    g = g as THREE.BufferGeometry;
    return this;
  }
  box(mat: Mat, w: number, h: number, d: number, pos: V3, o?: Opt) {
    return this.add(mat, new THREE.BoxGeometry(w, h, d), [pos[0], pos[1] + h / 2, pos[2]], o);
  }
  cyl(mat: Mat, r0: number, r1: number, h: number, pos: V3, o?: Opt, n = 14) {
    return this.add(mat, new THREE.CylinderGeometry(r1, r0, h, n), [pos[0], pos[1] + h / 2, pos[2]], o);
  }
  /** Cylindre entre deux points : espars, cordages, tringles. */
  bar(mat: Mat, a: V3, b: V3, r: number, r2 = r, o: Opt = {}, n = 6) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    return this.add(mat, new THREE.CylinderGeometry(r2, r, d.length(), n), A.add(B).multiplyScalar(0.5).toArray() as V3, { ...o, rot: [e.x, e.y, e.z] });
  }
  build() {
    return [...this.parts].map(([m, gs]) => [m, mergeGeometries(gs)!] as const);
  }
}
export type Built = ReturnType<Kit["build"]>;
export const Model: React.FC<{ parts: Built; pos?: V3; rot?: V3; scale?: number; cast?: boolean; receive?: boolean }> = ({ parts, pos, rot, scale = 1, cast = true, receive = true }) => (
  <group position={pos} rotation={rot} scale={scale}>
    {parts.map(([m, g]) => <mesh key={m} geometry={g} material={material(m)} castShadow={cast} receiveShadow={receive} />)}
  </group>
);

/* ------------------------------------------------ vocabulaire d'architecture */
/** Arc outrepassé (en fer à cheval), légèrement brisé. `w` : passage au sol, `h` : hauteur à la clé. */
export const horseshoe = <T extends THREE.Path>(s: T, x: number, w: number, h: number): T => {
  const r = w * 0.58, cy = h - r * 1.06, a = Math.acos(Math.min(1, w / 2 / r));
  s.moveTo(x - w / 2, 0);
  s.lineTo(x - w / 2, cy - r * Math.sin(a));
  for (let i = 0; i <= 28; i++) {
    const q = Math.PI + a - (i / 28) * (Math.PI + 2 * a);
    s.lineTo(x + r * Math.cos(q), cy + r * Math.sin(q) * (Math.sin(q) > 0 ? 1.06 : 1));
  }
  s.lineTo(x + w / 2, 0);
  s.lineTo(x - w / 2, 0);
  return s;
};
export const archWall = (w: number, h: number, d: number, aw: number, ah: number) => {
  const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(([x, y]) => new THREE.Vector2(x, y)));
  s.holes.push(horseshoe(new THREE.Path(), 0, aw, ah));
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -d / 2);
};
/** Bandeau suivant l'arc : l'encadrement sculpté. */
export const archTrim = (aw: number, ah: number, band: number, d: number) => {
  const s = horseshoe(new THREE.Shape(), 0, aw + band * 2, ah + band);
  s.holes.push(horseshoe(new THREE.Path(), 0, aw, ah));
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }).translate(0, 0, -d / 2);
};
export const crenels = (k: Kit, w: number, d: number, y: number, tint: string, step = 0.32, mat: Mat = "plaster") => {
  const row = (n: number, L: number, f: (i: number) => V3) => { for (let i = 0; i < n; i++) { const [x, , z] = f(-L / 2 + (i + 0.5) * (L / n)); k.box(mat, step * 0.55, step * 0.62, step * 0.4, [x, y, z], { tint }); k.add(mat, new THREE.ConeGeometry(step * 0.3, step * 0.26, 4), [x, y + step * 0.75, z], { tint, rot: [0, Math.PI / 4, 0] }); } };
  const nx = Math.max(2, Math.round(w / step)), nz = Math.max(2, Math.round(d / step));
  row(nx, w, (a) => [a, 0, d / 2]); row(nx, w, (a) => [a, 0, -d / 2]);
  row(nz, d, (a) => [w / 2, 0, a]); row(nz, d, (a) => [-w / 2, 0, a]);
};
export const tower = (k: Kit, w: number, h: number, pos: V3, tint = "#d9a574") => {
  k.add("plaster", new THREE.CylinderGeometry(w * 0.66, w * 0.78, h, 4, 5), [pos[0], pos[1] + h / 2, pos[2]], { rot: [0, Math.PI / 4, 0], tint, ao: [pos[1] - 0.3, pos[1] + h * 0.7] });
  k.at(pos, 0, () => {
    k.box("plaster", w * 1.04, w * 0.09, w * 1.04, [0, h, 0], { tint });
    crenels(k, w * 0.92, w * 0.92, h + w * 0.09, tint, w * 0.23);
    for (const s of [1, -1]) { k.box("dark", w * 0.09, w * 0.26, 0.02, [0, h * 0.66, s * w * 0.49]); k.box("dark", 0.02, w * 0.26, w * 0.09, [s * w * 0.49, h * 0.66, 0]); }
  });
};
/** Minaret à plan carré, lanternon et tuiles vertes : type courant du Maroc, sans modèle précis. */
export const minaret = (k: Kit, w: number, h: number, pos: V3, tint = "#e2b98a") =>
  k.at(pos, 0, () => {
    k.box("plaster", w, h, w, [0, 0, 0], { tint, ao: [0, h * 0.6] });
    for (const [x, z, r] of [[0, w / 2, 0], [0, -w / 2, 0], [w / 2, 0, Math.PI / 2], [-w / 2, 0, Math.PI / 2]] as const)
      for (const y of [0.34, 0.6]) {
        k.add("dark", new THREE.ShapeGeometry(horseshoe(new THREE.Shape(), 0, w * 0.22, w * 0.5)), [x * 1.012, h * y, z * 1.012], { rot: [0, z < 0 ? Math.PI : x < 0 ? -r : r, 0] });
        k.add("plaster", archTrim(w * 0.3, w * 0.6, w * 0.05, 0.04), [x, h * y - 0.02, z], { rot: [0, r, 0], tint: "#f3dcb6" });
      }
    k.box("tile", w * 1.03, h * 0.055, w * 1.03, [0, h * 0.84, 0]);
    k.box("plaster", w * 1.09, h * 0.02, w * 1.09, [0, h * 0.97, 0], { tint });
    crenels(k, w, w, h * 0.99, tint, w * 0.24);
    k.box("plaster", w * 0.5, h * 0.2, w * 0.5, [0, h, 0], { tint });
    k.add("tile", new THREE.SphereGeometry(w * 0.27, 14, 8, 0, 7, 0, Math.PI / 2), [0, h * 1.2, 0]);
    k.bar("brass", [0, h * 1.2 + w * 0.2, 0], [0, h * 1.2 + w * 0.72, 0], w * 0.018);
    for (const [y, r] of [[0.36, 0.075], [0.5, 0.055], [0.61, 0.038]]) k.add("brass", new THREE.SphereGeometry(w * r, 10, 8), [0, h * 1.2 + w * y, 0]);
  });
const WASH = ["#fff3dc", "#f6e2c0", "#eccb9c", "#f9ead0", "#e3b988", "#fbeedb"];
export const house = (k: Kit, w: number, h: number, d: number, pos: V3, seed: string, ry = 0) =>
  k.at(pos, ry, () => {
    const tint = WASH[Math.floor(rnd(seed) * WASH.length)], r = (n: string) => rnd(seed + n);
    k.box("plaster", w, h, d, [0, 0, 0], { tint, ao: [0, h * 0.75] });
    for (const [bw, bd, x, z] of [[w + 0.06, 0.09, 0, d / 2], [w + 0.06, 0.09, 0, -d / 2], [0.09, d, w / 2, 0], [0.09, d, -w / 2, 0]]) k.box("plaster", bw, 0.17, bd, [x, h, z], { tint });
    // ouvertures en façade, volets et poutres saillantes
    const n = Math.max(1, Math.round(w / 0.55));
    for (let f = 0; f < Math.max(1, Math.floor(h / 0.75)); f++)
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + ((i + 0.5) * w) / n, y = 0.22 + f * 0.75;
        if (f === 0 && i === Math.floor(r("p") * n)) {
          k.add("plaster", archTrim(0.24, 0.5, 0.05, 0.05), [x, 0, d / 2], { tint: "#fff6e4" });
          k.add("wood", new THREE.ShapeGeometry(horseshoe(new THREE.Shape(), 0, 0.24, 0.5)), [x, 0, d / 2 + 0.012], { tint: r("c") > 0.5 ? "#4f8f9a" : "#8a6a4a", uv: 1.2 });
        } else if (r(`f${f}${i}`) > 0.25) {
          k.box("dark", 0.15, 0.25, 0.02, [x, y, d / 2]);
          k.box("wood", 0.2, 0.03, 0.05, [x, y - 0.03, d / 2 + 0.01]);
          if (r(`v${f}${i}`) > 0.4) k.box("wood", 0.08, 0.26, 0.025, [x - 0.12, y, d / 2 + 0.02], { tint: "#6fa3a6", uv: 1.5, rot: [0, -0.4, 0] });
        }
      }
    for (let i = 0; i < n * 2; i++) k.box("wood", 0.035, 0.035, 0.12, [-w / 2 + ((i + 0.5) * w) / (n * 2), h - 0.1, d / 2 + 0.03], { uv: 1.4 });
    if (r("t") > 0.55) k.box("plaster", w * 0.42, h * 0.32, d * 0.5, [w * 0.2 * (r("s") > 0.5 ? 1 : -1), h, -d * 0.12], { tint, ao: [h - 0.2, h + 0.3] });
    if (r("m") > 0.6) k.add("cloth", new THREE.PlaneGeometry(w * 0.6, 0.45, 6, 3), [0, 0.68, d / 2 + 0.2], { rot: [-1.15, 0, 0], tint: r("k") > 0.5 ? "#b8552f" : "#d8b45a" });
  });
export const palm = (k: Kit, h: number, pos: V3, seed: string) =>
  k.at(pos, rnd(seed) * 6, () => {
    let a: V3 = [0, 0, 0];
    for (let i = 1; i <= 7; i++) { const b: V3 = [0.012 * i * i * h * 0.3, (i / 7) * h, 0]; k.bar("wood", a, b, 0.055 - i * 0.003, 0.05 - i * 0.003, { tint: "#9a7a55", uv: 2 }); a = b; }
    for (let i = 0; i < 13; i++) {
      const g = new THREE.PlaneGeometry(0.95, 0.17, 8, 2), P = g.attributes.position;
      const droop = 0.35 + rnd(`${seed}${i}`) * 0.7;
      for (let j = 0; j < P.count; j++) { const u = P.getX(j) / 0.95 + 0.5, v = P.getY(j); P.setXYZ(j, u * 0.95, 0.34 * Math.sin(u * 1.9) - droop * u * u * 0.8 - Math.abs(v) * 0.5, v * Math.sin(Math.PI * Math.min(1, u * 0.92 + 0.08)) * 1.3); }
      g.computeVertexNormals();
      k.add("cloth", g, a, { rot: [0, (i / 13) * 6.28 + rnd(`${seed}r${i}`) * 0.4, 0], tint: rnd(`${seed}g${i}`) > 0.5 ? "#4c5f2c" : "#647035" });
    }
  });
export const crate = (k: Kit, s: number, pos: V3, ry = 0) =>
  k.at(pos, ry, () => {
    k.box("wood", s, s, s, [0, 0, 0], { uv: 1.1, tint: "#d9b98f" });
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box("wood", s * 0.12, s * 1.02, s * 0.12, [x * s * 0.46, 0, z * s * 0.46], { uv: 2, tint: "#a98860" });
    for (const y of [0, 0.9]) for (const z of [-1, 1]) { k.box("wood", s, s * 0.12, s * 0.06, [0, y * s, z * s * 0.5], { uv: 2, tint: "#a98860" }); k.box("wood", s * 0.06, s * 0.12, s, [z * s * 0.5, y * s, 0], { uv: 2, tint: "#a98860" }); }
  });
export const barrel = (k: Kit, r: number, h: number, pos: V3) => {
  const pts = Array.from({ length: 9 }, (_, i) => new THREE.Vector2(r * (0.8 + 0.2 * Math.sin((Math.PI * i) / 8)), (h * i) / 8));
  pts.push(new THREE.Vector2(0.001, h * 0.97));
  k.add("wood", new THREE.LatheGeometry(pts, 18), pos, { uv: 1.6, tint: "#c79d6c" });
  for (const y of [0.14, 0.34, 0.66, 0.86]) k.add("dark", new THREE.TorusGeometry(r * (0.81 + 0.19 * Math.sin(Math.PI * y)), r * 0.035, 5, 20), [pos[0], pos[1] + h * y, pos[2]], { rot: [Math.PI / 2, 0, 0], tint: "#ffffff" });
};
export const jar = (k: Kit, s: number, pos: V3, tint = "#c4683d") => {
  const pts = [[0.001, 0], [0.16, 0], [0.3, 0.25], [0.34, 0.5], [0.27, 0.78], [0.13, 0.95], [0.12, 1.04], [0.17, 1.1], [0.1, 1.08]].map(([x, y]) => new THREE.Vector2(x * s, y * s));
  k.add("plaster", new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(20), 20), pos, { tint });
};
export const sack = (k: Kit, s: number, pos: V3, ry = 0) => {
  k.add("cloth", new THREE.SphereGeometry(s, 14, 10), [pos[0], pos[1] + s * 0.62, pos[2]], { scale: [1, 0.72, 0.78], rot: [0, ry, 0], tint: "#d8bd8c" });
  k.add("cloth", new THREE.ConeGeometry(s * 0.3, s * 0.45, 8), [pos[0] + s * 0.1, pos[1] + s * 1.35, pos[2]], { rot: [Math.PI, 0, 0.3], tint: "#cbb07f" });
};
