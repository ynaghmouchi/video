import React, { useContext, useMemo } from "react";
import { continueRender, delayRender, spring, staticFile } from "remotion";
import * as THREE from "three";
import { TTFLoader } from "three/examples/jsm/loaders/TTFLoader.js";
import { Font } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { HUD_LAYER } from "./post";
import { HudLayer } from "./stage";
import { FPS, V3 } from "./time";

let font: Font | undefined;
const h = delayRender("Polices");
Promise.all([
  fetch(staticFile("morocco-1777/young-serif.ttf")).then((r) => r.arrayBuffer()).then((b) => {
    font = new Font(new TTFLoader().parse(b) as never);
  }),
  ...[600, 700].map((w) =>
    new FontFace("Hanken", `url(${staticFile(`morocco-1777/hanken-grotesk-latin-${w}-normal.woff2`)})`, { weight: String(w) })
      .load().then((f) => document.fonts.add(f))),
]).then(() => continueRender(h));

type Data = { glyphs: Record<string, { ha: number }>; resolution: number };
const cache = new Map<string, THREE.BufferGeometry>();
const glyph = (c: string, size: number, depth: number, bevel: number) => {
  const k = `${c}|${size}|${depth}|${bevel}`;
  let g = cache.get(k);
  if (!g) {
    g = new TextGeometry(c, { font: font!, size, depth, curveSegments: 7, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.55, bevelSegments: 3 });
    g.computeBoundingBox();
    cache.set(k, g);
  }
  return g;
};
export const Brass: React.FC<{ color?: string; opacity?: number; roughness?: number; glow?: number }> = ({ color = "#e0a64c", opacity = 1, roughness = 0.27, glow = 0 }) => (
  <meshStandardMaterial color={color} metalness={0.92} roughness={roughness} emissive="#ff9d3a" emissiveIntensity={glow} transparent={opacity < 1} opacity={opacity} />
);

/** Lettres extrudées, chacune animée par un ressort ; centrées sur x = 0. */
export const Text3D: React.FC<{
  text: string; size: number; t: number; at: number; pos?: V3; rot?: V3; depth?: number; tracking?: number; stagger?: number;
  from?: "sol" | "face" | "none"; color?: string; opacity?: number; roughness?: number; glow?: number; /** Largeur maximale : le texte est réduit pour y tenir. */ fit?: number;
}> = ({ text, size, t, at, pos = [0, 0, 0], rot = [0, 0, 0], depth = size * 0.22, tracking = 0.02, stagger = 0.045, from = "face", color, opacity = 1, roughness, glow, fit }) => {
  const hud = useContext(HudLayer);
  const { xs, width } = useMemo(() => {
    const d = font!.data as unknown as Data;
    let x = 0;
    const xs = [...text].map((c) => {
      const at = x;
      x += ((d.glyphs[c]?.ha ?? d.resolution * 0.3) * size) / d.resolution + tracking * size;
      return at;
    });
    return { xs, width: x - tracking * size };
  }, [text, size, tracking]);
  const k = fit ? Math.min(1, fit / width) : 1;
  return (
    <group position={pos} rotation={rot} scale={k}>
      {[...text].map((c, i) => {
        if (c === " ") return null;
        const s = from === "none" ? 1 : spring({ frame: (t - at - i * stagger) * FPS, fps: FPS, config: { damping: 17, stiffness: 95, mass: 0.9 } });
        if (s <= 0.001 || opacity <= 0) return null;
        const u = 1 - s;
        return (
          <group key={i} position={[xs[i] - width / 2, from === "sol" ? -u * size * 1.4 : 0, from === "face" ? u * size * 1.6 : 0]} rotation={[from === "sol" ? 0 : -u * 1.35, from === "face" ? u * 0.5 : 0, 0]} scale={from === "face" ? Math.max(0.001, Math.min(1, s * 1.6)) : 1}>
            <mesh geometry={glyph(c, size, depth, size * 0.028)} castShadow={!hud} receiveShadow={!hud} layers={hud ? HUD_LAYER : 0}>
              <Brass color={color} opacity={opacity} roughness={roughness} glow={glow} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};
