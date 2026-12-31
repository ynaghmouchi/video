/** Port marocain : évocation artistique, sans modèle historique précis. */
import * as THREE from "three";
import { archTrim, archWall, barrel, Built, crate, crenels, house, jar, Kit, minaret, palm, sack, tower } from "./build";
import { rnd } from "./time";

const OCHRE = "#dba878";
let port: Built | undefined;
export const portModel = () => {
  if (port) return port;
  const k = new Kit();
  // quai
  k.box("stone", 24, 1.4, 3.4, [0, -0.9, -1.7], { uv: 0.42, ao: [-0.2, 0.45] });
  k.box("stone", 24.2, 0.1, 0.36, [0, 0.46, -0.16], { uv: 0.5, tint: "#efe0c4" });
  for (let i = 0; i < 13; i++) k.cyl("stone", 0.1, 0.075, 0.26, [-10.8 + i * 1.8, 0.55, -0.2], { tint: "#7a6a56" });
  // rempart, porte, tours
  k.at([0, 0.5, -3.4], 0, () => {
    const wall = (x0: number, x1: number) => { const w = x1 - x0; k.box("plaster", w, 2.1, 0.55, [(x0 + x1) / 2, 0, 0], { tint: OCHRE, ao: [0.4, 2.1], uv: 0.3 }); k.at([(x0 + x1) / 2, 2.1, 0], 0, () => crenels(k, w, 0.42, 0, OCHRE, 0.34)); };
    wall(-12, -1.35); wall(1.35, 12);
    k.add("plaster", archWall(2.9, 3.0, 0.95, 1.15, 2.0), [0, 0, 0], { tint: "#e3b483", ao: [0.4, 2.6], uv: 0.3 });
    k.add("plaster", archTrim(1.15, 2.0, 0.16, 0.12), [0, 0, 0.5], { tint: "#f7e3bf" });
    k.add("tile", archTrim(1.5, 2.17, 0.05, 0.1), [0, 0, 0.5]);
    k.box("tile", 2.7, 0.09, 0.08, [0, 2.62, 0.48]);
    k.at([0, 3.0, 0], 0, () => crenels(k, 2.8, 0.85, 0, "#e3b483", 0.34));
    for (const s of [-1, 1]) k.add("wood", new THREE.BoxGeometry(0.58, 1.7, 0.06), [s * 0.82, 0.86, -0.55], { rot: [0, s * 1.2, 0], uv: 0.9, tint: "#a77b50" });
  });
  tower(k, 1.5, 3.3, [-7.2, 0.5, -3.3]); tower(k, 1.35, 2.9, [-2.9, 0.5, -3.3], "#e0ad7b"); tower(k, 1.6, 3.6, [4.1, 0.5, -3.3]); tower(k, 1.4, 3.0, [9.3, 0.5, -3.3]);
  // médina en gradins
  for (let row = 0; row < 5; row++) {
    const z = -5 - row * 1.35, y = 1.0 + row * 0.72;
    k.box("plaster", 26, y + 1, 1.5, [0, -1, z - 0.1], { tint: "#c9986a" });
    let x = -12.4 + rnd(`rx${row}`);
    for (let i = 0; x < 12; i++) {
      const s = `h${row}-${i}`, w = 0.95 + rnd(s + "w") * 0.95, h = 1.3 + rnd(s + "h") * 1.25;
      if (!(row === 2 && x > -2.6 && x < -0.4) && !(row === 3 && x > 2.2 && x < 4)) house(k, w, h, 1.15, [x + w / 2, y, z + rnd(s + "z") * 0.2], s);
      x += w + (rnd(s + "g") > 0.72 ? 0.28 : 0.02);
    }
  }
  minaret(k, 0.95, 5.0, [-1.5, 2.2, -7.6]);
  minaret(k, 0.7, 3.6, [6.4, 3.0, -9.2], "#efd2a6");
  k.at([3.1, 2.9, -8.9], 0, () => { k.box("plaster", 1.6, 1.5, 1.4, [0, 0, 0], { tint: "#fbeedb", ao: [0, 1.2] }); k.add("tile", new THREE.ConeGeometry(1.2, 0.8, 4), [0, 1.9, 0], { rot: [0, Math.PI / 4, 0] }); });
  // marchandises
  const goods: [number, number][] = [[-8.6, -1.1], [-5.4, -1.3], [-3.6, -0.9], [2.4, -1.1], [5.6, -1.2], [7.4, -0.9]];
  goods.forEach(([x, z], i) => k.at([x, 0.5, z], rnd(`gr${i}`) * 0.7 - 0.35, () => {
    crate(k, 0.44, [0, 0, 0]); crate(k, 0.38, [0.5, 0, 0.1], 0.4); crate(k, 0.34, [0.1, 0.44, 0], 0.5);
    barrel(k, 0.19, 0.46, [-0.52, 0, 0.12]); barrel(k, 0.17, 0.42, [-0.42, 0, -0.32]);
    sack(k, 0.23, [0.15, 0, 0.52], 0.3); sack(k, 0.2, [0.55, 0, 0.55], 1.1);
    jar(k, 0.52, [-0.95, 0, 0.18]); jar(k, 0.42, [-1.12, 0, -0.2], "#8f4a2c");
    k.add("rope", new THREE.TorusGeometry(0.15, 0.035, 6, 20), [0.95, 0.035, 0.42], { rot: [Math.PI / 2, 0, 0] }); k.add("rope", new THREE.TorusGeometry(0.13, 0.035, 6, 20), [0.96, 0.095, 0.42], { rot: [Math.PI / 2, 0, 0] });
  }));
  // étals de toile contre le rempart
  for (const [x, c] of [[-5.4, "#b5502d"], [2.6, "#d2a243"], [6.8, "#3f6f73"]] as const) k.at([x, 0.5, -2.75], 0, () => {
    for (const s of [-1, 1]) k.bar("wood", [s * 0.75, 0, 0.55], [s * 0.75, 1.05, 0.55], 0.025, 0.025, { uv: 2 });
    k.add("cloth", new THREE.PlaneGeometry(1.7, 0.95, 8, 4), [0, 1.2, 0.18], { rot: [-1.15, 0, 0], tint: c });
    k.box("wood", 1.4, 0.4, 0.4, [0, 0, 0.35], { uv: 1.2 });
    for (let i = 0; i < 5; i++) jar(k, 0.24, [-0.55 + i * 0.27, 0.4, 0.35], i % 2 ? "#c4683d" : "#d8a05a");
  });
  palm(k, 3.0, [-4.35, 0.5, -2.4], "p1"); palm(k, 2.5, [1.95, 0.5, -2.5], "p2"); palm(k, 3.3, [8.3, 0.5, -2.3], "p3"); palm(k, 2.6, [-9.3, 0.5, -2.2], "p4");
  return (port = k.build());
};
/** Môle au premier plan : une arche que la caméra laisse derrière elle. */
let mole: Built | undefined;
export const moleModel = () => {
  if (mole) return mole;
  const k = new Kit();
  k.box("stone", 3.4, 1.6, 1.8, [0, -1.0, 0], { uv: 0.5 });
  k.add("plaster", archWall(3.2, 3.4, 0.7, 1.7, 2.4), [0, 0.6, 0], { tint: "#d09a68", ao: [0.6, 3.2] });
  k.add("plaster", archTrim(1.7, 2.4, 0.14, 0.82), [0, 0.6, 0], { tint: "#f0d3a5" });
  k.at([0, 4.0, 0], 0, () => crenels(k, 3.1, 0.6, 0, "#d09a68", 0.36));
  return (mole = k.build());
};
/** Barque de pêche. */
let skiff: Built | undefined;
export const skiffModel = () => {
  if (skiff) return skiff;
  const k = new Kit();
  k.add("wood", new THREE.SphereGeometry(0.5, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), [0, 0.2, 0], { scale: [1.5, 0.62, 0.52], tint: "#6c9aa0", uv: 1 });
  k.add("wood", new THREE.TorusGeometry(0.5, 0.035, 6, 26), [0, 0.2, 0], { rot: [Math.PI / 2, 0, 0], scale: [1.5, 0.52, 1], tint: "#e6cda0" });
  for (const x of [-0.3, 0.2]) k.box("wood", 0.13, 0.03, 0.46, [x, 0.13, 0], { uv: 2 });
  k.bar("wood", [-0.6, 0.2, 0.2], [0.65, 0.3, -0.1], 0.016, 0.016, { uv: 2 });
  return (skiff = k.build());
};
