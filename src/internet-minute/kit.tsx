import React from "react";
import { continueRender, delayRender, Easing, interpolate, random, staticFile } from "remotion";
import timing from "./timing.json";

export const FPS = 60;
export const W = 1080;
export const H = 1920;
export const DURATION = 45.7;

export const C = {
  cream: "#FFF3DF",
  ink: "#17131F",
  red: "#FF4A2E",
  blue: "#2B3FF2",
  yellow: "#FFC01F",
};

export const cue = timing;

const handle = delayRender("Police");
const face = new FontFace(
  "Bricolage",
  `url(${staticFile("internet-minute/bricolage.woff2")}) format("woff2")`,
  { weight: "200 800" },
);
face.load().then((f) => {
  document.fonts.add(f);
  continueRender(handle);
});

export const out = Easing.bezier(0.16, 1, 0.3, 1);
export const inOut = Easing.bezier(0.76, 0, 0.24, 1);
export const back = Easing.bezier(0.34, 1.5, 0.64, 1);

/** Progression 0→1 à partir de l'instant `s` (secondes). */
export const p = (t: number, s: number, d: number, easing: (n: number) => number = out) =>
  interpolate(t, [s, s + d], [0, 1], {
    easing,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const rnd = (seed: string | number) => random(seed);

/** Une ligne de texte qui monte derrière un cache, puis ressort par le haut. */
export const Line: React.FC<{
  t: number;
  at: number;
  leave?: number;
  x?: number;
  y: number;
  size: number;
  color: string;
  weight?: number;
  align?: "left" | "center";
  children: React.ReactNode;
}> = ({ t, at, leave = 999, x = 90, y, size, color, weight = 800, align = "left", children }) => {
  const a = p(t, at, 0.7);
  const b = p(t, leave, 0.4, Easing.in(Easing.cubic));
  if (a === 0 || b === 1) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: align === "center" ? 0 : x,
        width: align === "center" ? W : undefined,
        textAlign: align,
        top: y - size * 0.15,
        height: size * 1.42,
        overflow: "hidden",
        padding: `0 ${size * 0.08}px`,
        marginLeft: -size * 0.08,
        whiteSpace: "nowrap",
      }}
    >
      <div
        style={{
          fontFamily: "Bricolage",
          fontWeight: weight,
          fontSize: size,
          lineHeight: 1.3,
          letterSpacing: size > 90 ? "-0.035em" : "-0.015em",
          color,
          transform: `translateY(${(1 - a) * 112 - b * 105}%)`,
        }}
      >
        {children}
      </div>
    </div>
  );
};

/** Chiffres à chasse fixe : le compteur ne tremble pas pendant qu'il défile. */
export const Digits: React.FC<{ value: string; cell?: number }> = ({ value, cell = 0.6 }) => (
  <span style={{ display: "inline-flex", letterSpacing: 0 }}>
    {value.split("").map((c, i) => (
      <span
        key={value.length - i}
        style={{ width: i === 0 && c === "1" ? "0.46em" : /\d/.test(c) ? `${cell}em` : c === "," ? "0.28em" : "0.2em", textAlign: "center" }}
      >
        {c}
      </span>
    ))}
  </span>
);

export const group = (n: number) =>
  Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");

export const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
    {children}
  </svg>
);

/** Secteur plein, départ à midi, sens horaire. k ∈ [0,1] */
export const pie = (cx: number, cy: number, r: number, k: number) => {
  if (k <= 0) return "";
  const a = Math.min(k, 0.9999) * Math.PI * 2;
  return `M${cx} ${cy}V${cy - r}A${r} ${r} 0 ${a > Math.PI ? 1 : 0} 1 ${cx + r * Math.sin(a)} ${cy - r * Math.cos(a)}Z`;
};
