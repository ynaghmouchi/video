import { Easing, interpolate, random } from "remotion";
import timing from "../timing.json";

export const FPS = 60;
export const DURATION = timing.duration;
export const LINES = timing.lines;
export const line = (id: string) => {
  const l = timing.lines.find((x) => x.id === id);
  if (!l) throw new Error(`Passage inconnu : ${id}`);
  return l;
};

/** Recouvrement entre deux scènes (s) : la fin de l'une continue sous le début de l'autre. */
export const OVERLAP = 0.5;

/** Débuts de scène : un peu avant la première phrase, pour laisser l'image arriver. */
const LEAD = [0, 0, 0.85, 0.85, 1.25, 0.95, 1.2, 0.9];
export const SCENES = [1, 2, 3, 4, 5, 6, 7].map((n) => {
  const first = timing.lines.find((l) => l.scene === n)!;
  const next = timing.lines.find((l) => l.scene === n + 1);
  const start = n === 1 ? 0 : first.start - LEAD[n];
  const end = next ? next.start - LEAD[n + 1] : timing.duration;
  return { n, start, end, dur: end - start };
});
/** Instant d'un passage, relatif au début de sa scène. */
export const rel = (id: string) => {
  const l = line(id);
  const s = SCENES[l.scene - 1].start;
  return { s: l.start - s, e: l.end - s };
};

export const ease = {
  out: Easing.bezier(0.16, 1, 0.3, 1),
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  soft: Easing.bezier(0.45, 0.05, 0.35, 1),
  in: Easing.bezier(0.6, 0, 0.9, 0.4),
};
export const p = (t: number, s: number, d: number, e: (n: number) => number = ease.inOut) =>
  interpolate(t, [s, s + d], [0, 1], { easing: e, extrapolateLeft: "clamp", extrapolateRight: "clamp" });
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const rnd = (seed: string | number) => random(seed);

export type V3 = [number, number, number];
/** Trajectoire de caméra : clés temporelles, interpolation monotone (Hermite) sans à-coup aux clés. */
export type Key = { t: number; pos: V3; look: V3; fov?: number };
const hermite = (ks: number[], vs: number[], t: number) => {
  const n = ks.length;
  if (t <= ks[0]) return vs[0];
  if (t >= ks[n - 1]) return vs[n - 1];
  let i = 0;
  while (t > ks[i + 1]) i++;
  const slope = (j: number) => (vs[j + 1] - vs[j]) / (ks[j + 1] - ks[j]);
  const tan = (j: number) => {
    if (j === 0) return slope(0) * 0.6;
    if (j === n - 1) return slope(n - 2) * 0.6;
    const a = slope(j - 1), b = slope(j);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const h = ks[i + 1] - ks[i];
  const u = (t - ks[i]) / h;
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * vs[i] + (u3 - 2 * u2 + u) * h * tan(i) + (-2 * u3 + 3 * u2) * vs[i + 1] + (u3 - u2) * h * tan(i + 1);
};
export const track = (keys: Key[], t: number) => {
  const ks = keys.map((k) => k.t);
  const ax = (f: (k: Key) => number) => hermite(ks, keys.map(f), t);
  return {
    pos: [ax((k) => k.pos[0]), ax((k) => k.pos[1]), ax((k) => k.pos[2])] as V3,
    look: [ax((k) => k.look[0]), ax((k) => k.look[1]), ax((k) => k.look[2])] as V3,
    fov: ax((k) => k.fov ?? 38),
  };
};
