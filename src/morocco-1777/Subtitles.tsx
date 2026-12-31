import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { FPS, LINES } from "./lib/time";

type Chunk = { words: { w: string; at: number }[]; s: number; e: number };
/** Découpe chaque passage en groupes courts ; instants des mots estimés au prorata des syllabes écrites. */
const weight = (w: string) => {
  const n = w.replace(/[^\dA-Za-zÀ-ÿ]/g, "");
  return (/^\d{4}$/.test(n) ? 17 : /^\d+$/.test(n) ? 5 : n.length + 1.2) + (/[,;:]$/.test(w) ? 3.5 : 0);
};
const CHUNKS: Chunk[] = LINES.flatMap((l) => {
  const ws = l.text.split(" "), tot = ws.reduce((a, w) => a + weight(w), 0);
  let acc = 0;
  const timed = ws.map((w) => { const at = l.start + ((l.end - l.start) * acc) / tot; acc += weight(w); return { w, at }; });
  const out: { w: string; at: number }[][] = [[]];
  timed.forEach((x, i) => {
    const cur = out[out.length - 1], len = cur.map((c) => c.w).join(" ").length, left = timed.length - i;
    const prev = cur[cur.length - 1]?.w ?? "";
    if (cur.length && (len + x.w.length > 34 || (/[,.?]$/.test(prev) && len > 13 && left > 1))) out.push([x]);
    else cur.push(x);
  });
  return out.map((words, i) => ({ words, s: words[0].at, e: out[i + 1]?.[0].at ?? l.end + 0.28 }));
});
export const Subtitles: React.FC = () => {
  const t = useCurrentFrame() / FPS + 0.04;
  const c = CHUNKS.find((x) => t >= x.s && t < x.e);
  if (!c) return null;
  const k = interpolate(t, [c.s, c.s + 0.14], [0, 1], { extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", left: 90, right: 150, top: 1385, height: 170, display: "flex", alignItems: "center", justifyContent: "center", paddingLeft: 30 }}>
      <div style={{ fontFamily: "Hanken", fontWeight: 700, fontSize: 57, lineHeight: 1.2, letterSpacing: "-0.012em", textAlign: "center", textWrap: "balance", opacity: k, transform: `translateY(${(1 - k) * 14}px)`, textShadow: "0 2px 6px rgba(0,0,0,.75), 0 0 28px rgba(0,0,0,.55)" }}>
        {c.words.map((x, i) => (
          <React.Fragment key={i}>
            <span style={{ color: t >= x.at ? "#fff6e3" : "rgba(255,246,227,.52)" }}>{x.w}</span>{" "}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};
