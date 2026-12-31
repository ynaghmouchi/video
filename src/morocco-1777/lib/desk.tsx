import React, { useMemo } from "react";
import * as THREE from "three";
import { deskWood, noise, parchment, PAL, scriptInk, SCRIPT_LINES } from "./paint";
import { Glow } from "./stage";
import { rnd, V3 } from "./time";

export const Desk: React.FC<{ size?: number; y?: number }> = ({ size = 30, y = 0 }) => {
  const tex = useMemo(() => { const t = deskWood().clone(); t.repeat.set(size / 7, size / 7); return t; }, [size]);
  return (
    <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[size, size]} /><meshStandardMaterial map={tex} bumpMap={tex} bumpScale={0.8} roughness={0.5} />
    </mesh>
  );
};

/** Feuille qui se déroule vers +z : plate jusqu'à `open`, puis enroulée en spirale. Origine au bord haut. */
export const Sheet: React.FC<{ w: number; len: number; open: number; ink?: number; pos?: V3; rot?: V3; roll?: number; curlTop?: number }> = ({ w, len, open, ink = 1, pos, rot, roll = 0.2, curlTop = 0.25 }) => {
  const NX = 24, NY = 150;
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1, NX, NY), []);
  const P = geo.attributes.position;
  const a = open * len, rest = len - a;
  const r0 = Math.max(0.03, roll * Math.sqrt(rest / len) + 0.02);
  for (let j = 0; j <= NY; j++) {
    const s = (j / NY) * len;
    for (let i = 0; i <= NX; i++) {
      const x = (i / NX - 0.5) * w;
      let y = 0.012 + 0.022 * noise(x * 1.7 + 5, s * 1.4, 3) + 0.05 * Math.max(0, Math.abs(x) / (w / 2) - 0.86) * 4 * noise(s * 2, 1, 7);
      let z = s;
      const c = curlTop - s;
      if (c > 0) { y += 0.55 * c * c / curlTop; z += 0.25 * c; }
      if (s > a) { const q = s - a, r = Math.max(0.03, r0 - 0.012 * (q / r0)), th = q / r0; y = 0.015 + r0 - r * Math.cos(th); z = a + r * Math.sin(th); }
      P.setXYZ(j * (NX + 1) + i, x, y, z);
    }
  }
  P.needsUpdate = true;
  geo.computeVertexNormals();
  const inkMat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ map: scriptInk(), transparent: true, roughness: 0.6, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const u = { reveal: { value: 0 } };
    m.userData.u = u;
    m.onBeforeCompile = (s) => {
      s.uniforms.reveal = u.reveal;
      s.fragmentShader = s.fragmentShader.replace("void main() {", "uniform float reveal;\nvoid main() {").replace("#include <map_fragment>", `#include <map_fragment>
        float ln=((1.-vMapUv.y)*1536.-(150.-52.))/84.; float li=floor(ln); float at=li+(vMapUv.x*1024.-150.)/724.;
        if(at>reveal) discard;`);
    };
    return m;
  }, []);
  inkMat.userData.u.reveal.value = ink * SCRIPT_LINES;
  return (
    <group position={pos} rotation={rot}>
      <mesh geometry={geo} castShadow receiveShadow><meshStandardMaterial map={parchment()} roughness={0.82} side={THREE.DoubleSide} /></mesh>
      {ink > 0 && <mesh geometry={geo} material={inkMat} receiveShadow />}
    </group>
  );
};
/** Position de la pointe de plume, dans le repère de la feuille. */
export const penAt = (ink: number, w: number, len: number): V3 => {
  const v = Math.min(ink * SCRIPT_LINES, SCRIPT_LINES - 0.45), l = Math.floor(v), f = v - l;
  return [((150 + f * 724) / 1024 - 0.5) * w, 0.03, ((150 + l * 84 - 6) / 1536) * len];
};

export const Quill: React.FC<{ pos: V3; rot?: V3; scale?: number }> = ({ pos, rot = [0, 0, 0], scale = 1 }) => {
  const { vane, shaft } = useMemo(() => {
    const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.12, 0.9, 0), new THREE.Vector3(0.62, 1.75, 0));
    const pos: number[] = [], col: number[] = [], idx: number[] = [], n = 90, m = 5;
    for (const side of [1, -1]) {
      const o = pos.length / 3;
      for (let i = 0; i <= n; i++) {
        const u = 0.24 + (0.76 * i) / n, p = c.getPointAt(u), tg = c.getTangentAt(u), nx = new THREE.Vector3(-tg.y, tg.x, 0);
        const f = (u - 0.24) / 0.76, notch = rnd(`q${side}${Math.floor(i / 2)}`) > 0.93 ? 0.72 : 1;
        const wd = (side > 0 ? 0.17 : 0.1) * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + f * 0.94)), 0.5) * notch * (0.96 + 0.06 * (i % 2));
        for (let j = 0; j <= m; j++) {
          const q = p.clone().addScaledVector(nx, (side * wd * j) / m).addScaledVector(tg, (wd * 0.7 * j) / m);
          q.z = 0.05 * (j / m) ** 2; pos.push(...q.toArray());
          const g = 0.92 - 0.12 * f - 0.05 * (i % 2); col.push(g, g * 0.96, g * 0.88);
        }
      }
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = o + i * (m + 1) + j, b = a + m + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    return { vane: g, shaft: new THREE.TubeGeometry(c, 40, 0.014, 7) };
  }, []);
  return (
    <group position={pos} rotation={rot} scale={scale}>
      <mesh geometry={vane} castShadow receiveShadow><meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={0.85} /></mesh>
      <mesh geometry={shaft} castShadow><meshStandardMaterial color="#e6d5b0" roughness={0.4} /></mesh>
      <mesh position={[0.003, 0.04, 0]}><coneGeometry args={[0.013, 0.1, 6]} /><meshStandardMaterial color="#20130a" /></mesh>
    </group>
  );
};
const lathe = (pts: [number, number][], n = 40) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
export const Inkwell: React.FC<{ pos: V3; scale?: number }> = ({ pos, scale = 1 }) => {
  const g = useMemo(() => lathe([[0.001, 0], [0.3, 0], [0.33, 0.03], [0.31, 0.07], [0.27, 0.1], [0.28, 0.26], [0.24, 0.33], [0.13, 0.37], [0.12, 0.42], [0.17, 0.46], [0.16, 0.48], [0.1, 0.46], [0.095, 0.36], [0.001, 0.36]]), []);
  return (
    <group position={pos} scale={scale}>
      <mesh geometry={g} castShadow receiveShadow><meshStandardMaterial color="#8f8a80" metalness={0.9} roughness={0.38} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 0.405, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.1, 24]} /><meshStandardMaterial color="#07060a" roughness={0.08} /></mesh>
    </group>
  );
};
export const flicker = (t: number) => 0.88 + 0.07 * Math.sin(t * 9.1) + 0.05 * Math.sin(t * 15.7 + 1) + 0.04 * Math.sin(t * 5.3 + 2);
export const Candle: React.FC<{ pos: V3; t: number; h?: number; light?: number; shadow?: boolean }> = ({ pos, t, h = 0.9, light = 9, shadow = false }) => {
  const g = useMemo(() => lathe([[0.001, 0], [0.42, 0], [0.45, 0.04], [0.4, 0.05], [0.16, 0.08], [0.1, 0.16], [0.13, 0.22], [0.16, 0.24], [0.001, 0.24]]), []);
  const f = flicker(t);
  return (
    <group position={pos}>
      <mesh geometry={g} castShadow receiveShadow><meshStandardMaterial color="#c08a3a" metalness={0.92} roughness={0.3} /></mesh>
      <mesh position={[0, 0.24 + h / 2, 0]} castShadow receiveShadow><cylinderGeometry args={[0.1, 0.105, h, 24]} /><meshStandardMaterial color="#efdfb8" roughness={0.55} emissive="#c9772a" emissiveIntensity={0.18} /></mesh>
      <mesh position={[0.012 * Math.sin(t * 7), 0.24 + h + 0.13, 0]} scale={[0.6, 1.5 * f, 0.6]}><sphereGeometry args={[0.07, 16, 12]} /><meshBasicMaterial color={[3.2, 1.9, 0.7]} toneMapped={false} /></mesh>
      <Glow pos={[0, 0.24 + h + 0.14, 0]} size={1.9 * f} opacity={0.5} />
      <pointLight position={[0, 0.24 + h + 0.25, 0]} color="#ffa24d" intensity={light * f} decay={2} castShadow={shadow} shadow-mapSize={[1024, 1024]} shadow-radius={5} shadow-bias={-0.002} />
    </group>
  );
};

/** Cire : disque irrégulier dont le relief (rosace à huit branches, décorative) s'imprime avec `press`. */
export const Wax: React.FC<{ pos: V3; r?: number; press: number; pour?: number }> = ({ pos, r = 0.36, press, pour = 1 }) => {
  const geo = useMemo(() => new THREE.RingGeometry(0.0001, 1, 256, 110).rotateX(-Math.PI / 2), []);
  const base = useMemo(() => geo.attributes.position.clone(), [geo]);
  const P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = base.getX(i), z = base.getZ(i), q = Math.hypot(x, z), th = Math.atan2(z, x);
    const edge = 1 + 0.035 * Math.sin(th * 3 + 1) + 0.03 * Math.sin(th * 5 + 2) + 0.014 * Math.sin(th * 9);
    const dome = 0.115 * Math.pow(Math.max(0, 1 - q ** 5), 0.5) * (1 + 0.1 * Math.cos(q * 3));
    // motif : deux carrés entrecroisés, couronne perlée
    const st = (a: number) => Math.max(Math.abs(x * Math.cos(a) + z * Math.sin(a)), Math.abs(-x * Math.sin(a) + z * Math.cos(a)));
    const line = (d: number, w: number) => Math.exp(-((d / w) ** 2));
    const m1 = st(0) , m2 = st(Math.PI / 4);
    let m = Math.max(line(m1 - 0.36, 0.04), line(m2 - 0.36, 0.04), line(q - 0.17, 0.036), line(q - 0.61, 0.026));
    m = Math.max(m, line(q - 0.69, 0.03) * (0.5 + 0.5 * Math.cos(th * 28)), 1 - THREE.MathUtils.smoothstep(q, 0.06, 0.1), q < 0.36 && q > 0.17 ? 0.7 * line(Math.sin(th * 4) * q * 0.5, 0.026) : 0);
    const inside = 1 - THREE.MathUtils.smoothstep(q, 0.74, 0.78);
    const well = 0.052 + 0.034 * m, lip = 0.045 * Math.exp(-(((q - 0.81) / 0.05) ** 2));
    const y = THREE.MathUtils.lerp(dome + lip * press, well, inside * press);
    const g = r * edge * (1 + 0.05 * press) * Math.min(1, pour);
    P.setXYZ(i, x * g, (y * r) / 0.36 * Math.min(1, pour * 1.2), z * g);
  }
  P.needsUpdate = true;
  geo.computeVertexNormals();
  return pour <= 0 ? null : (
    <mesh geometry={geo} position={pos} castShadow receiveShadow>
      <meshPhysicalMaterial color={PAL.wax} roughness={0.36} clearcoat={0.5} clearcoatRoughness={0.25} side={THREE.DoubleSide} />
    </mesh>
  );
};
export const Stamp: React.FC<{ pos: V3; r?: number }> = ({ pos, r = 0.27 }) => {
  const g = useMemo(() => lathe([[0.001, 0], [r, 0], [r * 1.02, 0.03], [r, 0.09], [r * 0.6, 0.14], [r * 0.32, 0.2], [r * 0.32, 0.3], [r * 0.42, 0.33], [0.001, 0.34]]), [r]);
  const h = useMemo(() => lathe([[0.001, 0.3], [r * 0.4, 0.33], [r * 0.34, 0.45], [r * 0.52, 0.72], [r * 0.58, 0.9], [r * 0.42, 1.06], [0.001, 1.12]]), [r]);
  return (
    <group position={pos}>
      <mesh geometry={g} castShadow receiveShadow><meshStandardMaterial color="#c9923f" metalness={0.95} roughness={0.24} /></mesh>
      <mesh geometry={h} castShadow receiveShadow><meshPhysicalMaterial map={deskWood()} color="#b07a4e" roughness={0.35} clearcoat={0.6} /></mesh>
    </group>
  );
};
