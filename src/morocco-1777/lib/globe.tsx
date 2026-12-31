import React, { useMemo } from "react";
import * as THREE from "three";
import { globeBump, globeMap, land, paint } from "./paint";
import { Glow } from "./stage";
import { V3 } from "./time";

export const R = 2;
const D = Math.PI / 180;
export const ll = (lon: number, lat: number, r = R): V3 => [r * Math.cos(lat * D) * Math.cos(lon * D), r * Math.sin(lat * D), -r * Math.cos(lat * D) * Math.sin(lon * D)];
/** Rotation qui amène un méridien face à la caméra (+z). */
export const face = (lon: number) => -Math.PI / 2 - lon * D;
export const US: [number, number] = [-76, 38.5];
export const MA: [number, number] = [-7.5, 32.5];

// Halo limité aux terres, fondu radial : des régions, jamais des frontières actuelles.
let halo: { us: THREE.Texture; ma: THREE.Texture } | undefined;
const haloTex = ([lon, lat]: [number, number], r: number) =>
  paint(2048, 1024, (g, w, h) => {
    const fx = (l: number) => ((l + 180) / 360) * w, fy = (l: number) => ((90 - l) / 180) * h;
    g.beginPath();
    for (const ring of land()) { ring.forEach(([a, b], i) => (i ? g.lineTo(fx(a), fy(b)) : g.moveTo(fx(a), fy(b)))); g.closePath(); }
    g.clip("evenodd");
    const q = g.createRadialGradient(fx(lon), fy(lat), 0, fx(lon), fy(lat), (r / 360) * w);
    q.addColorStop(0, "#fff"); q.addColorStop(0.55, "rgba(255,255,255,.75)"); q.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = q; g.fillRect(0, 0, w, h);
  });

export const Arc: React.FC<{ k: number; lift?: number; width?: number }> = ({ k, lift = 0.62, width = 0.011 }) => {
  const curve = useMemo(() => {
    const a = new THREE.Vector3(...ll(...MA)), b = new THREE.Vector3(...ll(...US)), w = a.angleTo(b);
    return new THREE.CatmullRomCurve3(Array.from({ length: 41 }, (_, i) => {
      const u = i / 40, s = Math.sin(w);
      return a.clone().multiplyScalar(Math.sin((1 - u) * w) / s).add(b.clone().multiplyScalar(Math.sin(u * w) / s)).setLength(R + 0.012 + lift * Math.sin(Math.PI * u) * 0.8);
    }));
  }, [lift]);
  const SEG = 160, RAD = 8;
  const geo = useMemo(() => new THREE.TubeGeometry(curve, SEG, width, RAD), [curve, width]);
  geo.setDrawRange(0, Math.floor(k * SEG) * RAD * 6);
  if (k <= 0) return null;
  return (
    <>
      <mesh geometry={geo}><meshBasicMaterial color={[2.4, 1.2, 0.36]} toneMapped={false} /></mesh>
      {k < 1 && <Glow pos={curve.getPointAt(k).toArray() as V3} size={0.6} opacity={0.95} />}
    </>
  );
};
const Pin: React.FC<{ at: [number, number]; k: number }> = ({ at, k }) => {
  const n = new THREE.Vector3(...ll(...at, 1));
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
  return k <= 0 ? null : (
    <group position={ll(...at)} quaternion={q} scale={k}>
      <mesh position={[0, 0.05, 0]} castShadow><cylinderGeometry args={[0.006, 0.003, 0.1, 8]} /><meshStandardMaterial color="#e0a64c" metalness={0.95} roughness={0.25} /></mesh>
      <mesh position={[0, 0.115, 0]} castShadow><sphereGeometry args={[0.024, 16, 12]} /><meshStandardMaterial color="#e0a64c" metalness={0.95} roughness={0.2} /></mesh>
    </group>
  );
};

/** Globe terrestre à l'ancienne, cerclé d'un méridien de laiton. */
export const Globe: React.FC<{ lon: number; tilt?: number; us: number; ma: number; arc: number }> = ({ lon, tilt = 0.32, us, ma, arc }) => {
  halo ??= { us: haloTex([-77, 39], 13), ma: haloTex([-6.5, 31.8], 9) };
  const ring = useMemo(() => {
    const s = new THREE.Shape().absarc(0, 0, R + 0.34, 0, Math.PI * 2, false);
    s.holes.push(new THREE.Path().absarc(0, 0, R + 0.14, 0, Math.PI * 2, true));
    return new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 120 }).translate(0, 0, -0.035);
  }, []);
  const ticks = useMemo(() => Array.from({ length: 72 }, (_, i) => i * 5 * D), []);
  return (
    <group>
      <group rotation={[tilt, 0, 0]}>
        <group rotation={[0, face(lon), 0]}>
          <mesh receiveShadow castShadow>
            <sphereGeometry args={[R, 128, 80]} />
            <meshPhysicalMaterial map={globeMap()} bumpMap={globeBump()} bumpScale={3} roughness={0.72} specularIntensity={0.55} clearcoat={0.12} clearcoatRoughness={0.55} />
          </mesh>
          {([[us, halo.us], [ma, halo.ma]] as const).map(([k, m], i) => k > 0 && (
            <mesh key={i}><sphereGeometry args={[R * 1.0025, 96, 60]} /><meshBasicMaterial map={m} color={[1.15, 0.5, 0.1]} transparent opacity={k * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
          ))}
          <Pin at={US} k={us} />
          <Pin at={MA} k={ma} />
          {ma > 0 && <Glow pos={ll(...MA, R + 0.05)} size={0.4 * ma} opacity={0.3 * ma} />}
          {us > 0 && <Glow pos={ll(...US, R + 0.05)} size={0.4 * us} opacity={0.26 * us} />}
          <Arc k={arc} />
        </group>
      </group>
      <group rotation={[0, 0, -0.41]} position={[0, 0, -0.1]}>
        <mesh geometry={ring} castShadow receiveShadow><meshStandardMaterial color="#c08a3a" metalness={0.95} roughness={0.32} /></mesh>
        {ticks.map((a, i) => (
          <mesh key={i} position={[Math.cos(a) * (R + (i % 2 ? 0.29 : 0.26)), Math.sin(a) * (R + (i % 2 ? 0.29 : 0.26)), 0.05]} rotation={[0, 0, a]}>
            <boxGeometry args={[i % 2 ? 0.05 : 0.1, 0.008, 0.004]} /><meshStandardMaterial color="#3a2410" roughness={0.8} />
          </mesh>
        ))}
        {[1, -1].map((s) => <mesh key={s} position={[0, s * (R + 0.4), 0]} castShadow><sphereGeometry args={[0.085, 20, 14]} /><meshStandardMaterial color="#c08a3a" metalness={0.95} roughness={0.25} /></mesh>)}
      </group>
    </group>
  );
};
