import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Desk, Inkwell, Quill, Sheet } from "../lib/desk";
import { americaMap, colonies, MAP, noise, plaster, plasterBump, project } from "../lib/paint";
import { Dust, Grade, Stage, Sun } from "../lib/stage";
import { Text3D } from "../lib/text3d";
import { ease, FPS, p, rel, rnd, track } from "../lib/time";

const TINTS = ["#a35a3c", "#c79c5e", "#b57d4e", "#944a35", "#d3b077", "#7f3e30", "#bb8a56", "#d8bd88", "#9d583d", "#c9a265", "#844534", "#ae704a", "#cdab6d"];
const Relief: React.FC<{ rise: (i: number) => number }> = ({ rise }) => {
  const geos = useMemo(() => colonies().map(({ rings }) => {
    const shapes = rings.map((r) => new THREE.Shape(r.filter((_, i) => i % 2 === 0 || r.length < 60).map(([a, b]) => new THREE.Vector2(...project(a, b)))));
    const g = new THREE.ExtrudeGeometry(shapes, { depth: 0.2, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 2 });
    return g.rotateX(-Math.PI / 2);
  }), []);
  // Appalaches : pitons taillés, à la manière des cartes en relief
  const peaks = useMemo(() => Array.from({ length: 95 }, (_, i) => {
    const u = rnd(`m${i}`), [x, y] = project(-84.6 + 15.5 * u + (rnd(`n${i}`) - 0.5) * 1.7, 34.6 + 10.3 * u ** 1.15 + (rnd(`o${i}`) - 0.5) * 1.7);
    return { x, z: -y, s: 0.05 + rnd(`s${i}`) * 0.085, r: rnd(`r${i}`) * 3 };
  }), []);
  const cone = useMemo(() => {
    const g = new THREE.ConeGeometry(1, 1.35, 7, 3), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const k = 0.8 + 0.45 * noise(P.getX(i) * 2 + 9, P.getZ(i) * 2 + P.getY(i) * 3, 4); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); }
    const n = g.toNonIndexed(); n.computeVertexNormals(); return n;
  }, []);
  const up = rise(6);
  return (
    <>
      {geos.map((g, i) => {
        const k = rise(i);
        return (
          <mesh key={i} geometry={g} position={[0, -0.24 + 0.27 * k, 0]} castShadow receiveShadow>
            <meshStandardMaterial color={TINTS[i]} map={plaster()} bumpMap={plasterBump()} bumpScale={1} roughness={0.72} emissive="#ff8a30" emissiveIntensity={0.55 * Math.sin(Math.PI * Math.min(1, Math.max(0, k)))} />
          </mesh>
        );
      })}
      {peaks.map((q, i) => (
        <mesh key={i} geometry={cone} position={[q.x, 0.03 + 0.2 * up + q.s * 0.55, q.z]} rotation={[0, q.r, 0]} scale={q.s} castShadow receiveShadow>
          <meshStandardMaterial color="#a88655" roughness={0.9} />
        </mesh>
      ))}
    </>
  );
};
/** 2 — 1776 : une carte ancienne prend du relief, treize pièces s'y dressent. */
export const Scene2: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const a = rel("2a"), b = rel("2b");
  const paper = useMemo(() => {
    const [x0, y0] = project(MAP.lon0, MAP.lat0), [x1, y1] = project(MAP.lon1, MAP.lat1);
    const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0, 60, 60).translate((x0 + x1) / 2, (y0 + y1) / 2, 0).rotateX(-Math.PI / 2), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const e = Math.max(Math.abs(P.getX(i)) / 6.8, Math.abs(P.getZ(i)) / 6.3); P.setY(i, 0.02 * noise(P.getX(i) * 1.3 + 40, P.getZ(i) * 1.3 + 40, 2) + 0.32 * Math.max(0, e - 0.9) * noise(P.getX(i) * 0.6 + 40, P.getZ(i) * 0.6 + 40, 6) * 6); }
    g.computeVertexNormals(); return g;
  }, []);
  const rise = (i: number) => p(t, a.s + 1.75 + i * 0.15, 0.75, ease.out);
  const cam = track([
    { t: 0, pos: [0.3, 5.0, 3.2], look: [0.3, 0, -0.2], fov: 40 },
    { t: 1.7, pos: [1.9, 3.7, 8.2], look: [1.05, 0.15, 0.7], fov: 38 },
    { t: 3.6, pos: [1.3, 5.2, 8.2], look: [0.75, 0, 0.5], fov: 38 },
    { t: b.s + 0.4, pos: [0.9, 7.0, 6.4], look: [0.75, 0, -0.5], fov: 38 },
    { t: b.e - 0.7, pos: [3.4, 3.6, 2.6], look: [3.2, 0, -1.5], fov: 38 },
    { t: b.e + 0.85, pos: [3.9, 0.45, 0.9], look: [4.1, 0, -0.35], fov: 38 },
  ], t);
  return (
    <AbsoluteFill>
      <Stage cam={cam} background="#120c08" fog={["#120c08", 10, 26]} env={{ intensity: 0.45 }} exposure={1.05} aperture={1.1}>
        <directionalLight position={[3, 5, 9]} intensity={1.5} color="#ffdcae" />
        <ambientLight intensity={0.35} color="#8fa3c4" />
        <Sun pos={[-6, 6.5, 2.5]} intensity={4.2} color="#ffcb8a" area={7.5} />
        <Desk y={-0.03} />
        <mesh geometry={paper} receiveShadow><meshStandardMaterial map={americaMap()} roughness={0.9} side={THREE.DoubleSide} /></mesh>
        <Relief rise={rise} />
        <Text3D text="1776" size={0.98} t={t} at={a.s + 0.25} pos={[1.08, 0.05 - 1.1 * p(t, a.e - 1.3, 0.9, ease.in), 1.95]} fit={2.25} color="#efbd68" glow={0.1} rot={[-0.1, 0.1, 0]} from="sol" stagger={0.09} depth={0.32} tracking={0.05} />
        <Sheet w={1.9} len={2.7} open={0.8} roll={0.12} pos={[3.5, 0.06, -4.1]} rot={[0, -0.2, 0]} ink={0.95} curlTop={0.5} />
        <Quill pos={[4.35, 0.14, -1.95]} rot={[1.25, 0.2, -0.5]} scale={0.85} />
        <Inkwell pos={[5.2, 0.03, -3.5]} scale={1.05} />
        <Dust t={t} n={140} box={[9, 5, 10]} center={[1, 2.6, 1]} size={0.035} opacity={0.6} />
      </Stage>
      <Grade />
    </AbsoluteFill>
  );
};
