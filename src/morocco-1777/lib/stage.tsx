import React, { createContext, useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { rnd, V3 } from "./time";
import { HUD_LAYER, Post } from "./post";
import { paint, soft } from "./paint";

export type Cam = { pos: V3; look: V3; fov?: number; roll?: number };

const Camera: React.FC<Cam> = ({ pos, look, fov = 38, roll = 0 }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.position.set(...pos);
  camera.up.set(0, 1, 0);
  camera.lookAt(...look);
  camera.rotateZ(roll);
  if (camera.fov !== fov || camera.near !== 0.05) {
    camera.fov = fov;
    camera.near = 0.05;
    camera.far = 400;
    camera.updateProjectionMatrix();
  }
  camera.updateMatrixWorld();
  return null;
};

export const HudLayer = createContext(false);
/** Tout ce qui est placé ici vit dans le repère de la caméra (x droite, y haut, -z devant). */
export const Hud: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const camera = useThree((s) => s.camera);
  useCurrentFrame();
  return (
    <group position={camera.position.toArray() as V3} quaternion={camera.quaternion.clone()}>
      <HudLayer.Provider value={true}>
        <directionalLight layers={HUD_LAYER} position={[-2, 3, 4]} intensity={2.2} color="#ffe2b4" />
        {children}
      </HudLayer.Provider>
    </group>
  );
};

/** Éclairage d'image : petit studio de panneaux, préfiltré une fois. Donne leur vie aux métaux. */
const Env: React.FC<{ warm: string; cool: string; intensity: number }> = ({ warm, cool, intensity }) => {
  const { gl, scene } = useThree();
  const tex = useMemo(() => {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 16, 12), new THREE.MeshBasicMaterial({ color: "#0c0f15", side: THREE.BackSide })));
    const panel = (c: string, k: number, w: number, h: number, pos: V3) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
      m.position.set(...pos);
      m.lookAt(0, 0, 0);
      s.add(m);
    };
    panel(warm, 9, 7, 5, [7, 8, 5]);
    panel(warm, 3, 12, 2, [-3, 3, 11]);
    panel(cool, 2.4, 6, 12, [-11, 2, 0]);
    panel(cool, 1.2, 14, 4, [0, 5, -12]);
    panel("#6b4630", 0.8, 24, 24, [0, -9, 0]);
    const g = new THREE.PMREMGenerator(gl);
    const t = g.fromScene(s, 0.03).texture;
    g.dispose();
    return t;
  }, [gl, warm, cool]);
  scene.environment = tex;
  scene.environmentIntensity = intensity;
  return null;
};

export const Stage: React.FC<{
  cam: Cam;
  background: string;
  fog?: [string, number, number];
  env?: { warm?: string; cool?: string; intensity?: number };
  exposure?: number;
  /** Ouverture : 0 = tout net. La mise au point suit le point visé, `focus` la décale. */
  aperture?: number;
  focus?: number;
  bloom?: number;
  children: React.ReactNode;
}> = ({ cam, background, fog, env = {}, exposure = 1, aperture = 0, focus = 1, bloom = 0.35, children }) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas
      width={width}
      height={height}
      shadows={{ type: THREE.PCFSoftShadowMap }}
      gl={{ toneMappingExposure: exposure, antialias: true }}
      style={{ position: "absolute", inset: 0 }}
    >
      <color attach="background" args={[background]} />
      {fog && <fog attach="fog" args={fog} />}
      <Camera {...cam} />
      <Env warm={env.warm ?? "#ffc98a"} cool={env.cool ?? "#6f93c4"} intensity={env.intensity ?? 0.6} />
      {children}
      <Post focus={focus * Math.hypot(...cam.pos.map((v, i) => v - cam.look[i]))} aperture={aperture} bloom={bloom} />
    </ThreeCanvas>
  );
};

/** Soleil principal avec ombres cadrées sur une zone utile. */
export const Sun: React.FC<{ pos: V3; target?: V3; color?: string; intensity: number; area?: number; size?: number; radius?: number }> = ({
  pos, target = [0, 0, 0], color = "#ffd49a", intensity, area = 8, size = 2048, radius = 4,
}) => {
  const tgt = useMemo(() => new THREE.Object3D(), []);
  tgt.position.set(...target);
  return (
    <>
      <primitive object={tgt} />
      <directionalLight
        castShadow target={tgt} position={[target[0] + pos[0], target[1] + pos[1], target[2] + pos[2]]} color={color} intensity={intensity}
        shadow-mapSize={[size, size]} shadow-radius={radius} shadow-bias={-0.0004} shadow-normalBias={0.025}
        shadow-camera-left={-area} shadow-camera-right={area} shadow-camera-top={area} shadow-camera-bottom={-area}
        shadow-camera-near={0.1} shadow-camera-far={90}
      />
    </>
  );
};

export const Glow: React.FC<{ pos: V3; size: number; color?: string; opacity?: number; depthTest?: boolean }> = ({
  pos, size, color = "#ffc46b", opacity = 1, depthTest = true,
}) => (
  <sprite position={pos} scale={[size, size, 1]}>
    <spriteMaterial map={soft()} color={color} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} depthTest={depthTest} fog={false} />
  </sprite>
);

/** Ombre douce derrière un titre, pour le détacher d'un fond clair. À placer dans le Hud. */
export const Scrim: React.FC<{ pos: V3; w: number; h: number; opacity: number }> = ({ pos, w, h, opacity }) =>
  opacity <= 0 ? null : (
    <mesh position={pos} layers={HUD_LAYER} renderOrder={-1}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial map={soft()} color="#0a0605" transparent opacity={opacity} depthWrite={false} toneMapped={false} fog={false} />
    </mesh>
  );

/** Poussière en suspension dans la lumière. */
export const Dust: React.FC<{ n?: number; box: V3; center?: V3; t: number; size?: number; color?: string; opacity?: number; seed?: string }> = ({
  n = 160, box, center = [0, 0, 0], t, size = 0.03, color = "#ffdca8", opacity = 0.55, seed = "d",
}) => {
  const base = useMemo(() => Array.from({ length: n * 4 }, (_, i) => rnd(`${seed}${i}`)), [n, seed]);
  const geo = useMemo(() => new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)), [n]);
  const a = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < n; i++) {
    const [x, y, z, s] = base.slice(i * 4, i * 4 + 4);
    const wrap = (v: number) => (((v % 1) + 1) % 1) - 0.5;
    a.setXYZ(i,
      center[0] + box[0] * wrap(x + t * 0.012 * (s - 0.3)) + Math.sin(t * (0.3 + s) + i) * 0.04,
      center[1] + box[1] * wrap(y + t * 0.01 * (s + 0.2)),
      center[2] + box[2] * wrap(z + t * 0.008) + Math.cos(t * (0.4 + s) + i * 2) * 0.04);
  }
  a.needsUpdate = true;
  return (
    <points geometry={geo} frustumCulled={false}>
      <pointsMaterial map={soft()} size={size} color={color} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} sizeAttenuation />
    </points>
  );
};

/* ------------------------------------------------ étalonnage, par-dessus la 3D */
let grainUrl: string | undefined;
const grainTile = () => {
  if (!grainUrl) {
    const t = paint(256, 256, (g, w, h) => {
      const im = g.createImageData(w, h);
      for (let i = 0; i < w * h; i++) {
        const v = rnd(`f${i}`) * 255;
        im.data.set([v, v, v, 255], i * 4);
      }
      g.putImageData(im, 0, 0);
    });
    grainUrl = (t.image as HTMLCanvasElement).toDataURL();
  }
  return grainUrl;
};
/** Vignette et grain argentique ; léger assombrissement sous les sous-titres. */
export const Grade: React.FC<{ vignette?: number }> = ({ vignette = 0.6 }) => {
  const f = useCurrentFrame();
  const g = Math.floor(f / 2);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 78% 68% at 50% 46%, transparent 45%, rgba(6,5,8,${vignette}) 110%)` }} />
      <AbsoluteFill style={{ background: "linear-gradient(to top, rgba(8,6,8,.5) 0%, rgba(8,6,8,.36) 22%, transparent 40%)" }} />
      {/* data-URL déjà en mémoire : pas de chargement réseau à attendre */}
      {/* eslint-disable-next-line @remotion/no-background-image */}
      <AbsoluteFill style={{ backgroundImage: `url(${grainTile()})`, backgroundPosition: `${rnd(`gx${g}`) * 256}px ${rnd(`gy${g}`) * 256}px`, opacity: 0.07, mixBlendMode: "overlay" }} />
    </AbsoluteFill>
  );
};
