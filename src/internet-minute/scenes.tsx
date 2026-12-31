import React from "react";
import { Easing } from "remotion";
import { back, C, cue, Digits, group, H, inOut, Line, mix, p, pie, rnd, Svg, W } from "./kit";

type S = React.FC<{ t: number }>;
const TAU = Math.PI * 2;

/* 1. Le cadran ----------------------------------------------------------- */
export const Dial: S = ({ t }) => {
  const sweep = p(t, cue["1b"].s - 0.1, cue["1b"].e - cue["1b"].s + 0.2, inOut);
  const cx = 540;
  const cy = 900;
  const beat = 1 + 0.012 * Math.exp(-(t % 1) * 9);
  return (
    <>
      <Svg>
        <g transform={`translate(${cx} ${cy}) scale(${beat})`}>
          {Array.from({ length: 60 }, (_, i) => {
            const k = p(t, i * 0.01, 0.5, back);
            const big = i % 5 === 0;
            const on = sweep * 60 > i;
            const near = Math.max(0, 1 - Math.abs(sweep * 60 - i) / 3) * (sweep > 0 && sweep < 1 ? 1 : 0);
            const len = (big ? 74 : 44) * k + near * 34;
            return (
              <rect
                key={i}
                x={big ? -8 : -5}
                y={-452}
                width={big ? 16 : 10}
                height={Math.max(0, len)}
                rx={5}
                fill={on ? C.red : C.ink}
                transform={`rotate(${i * 6})`}
              />
            );
          })}
        </g>
      </Svg>
      <Line t={t} at={cue["1a"].s - 0.3} y={625} size={210} color={C.ink} align="center">Une</Line>
      <Line t={t} at={cue["1a"].s - 0.15} y={800} size={210} color={C.ink} align="center">minute</Line>
      <Line t={t} at={cue["1c"].s + 0.35} y={1035} size={104} color={C.red} align="center">sur Internet</Line>
    </>
  );
};

/* 2. On cherche ---------------------------------------------------------- */
// 158 points par seconde : un point = 1 000 recherches, à l'échelle réelle.
const DOTS = Array.from({ length: 7 * 158 }, (_, i) => ({
  born: cue["2a"].s - 0.3 + Math.floor(i / 158) + rnd(`b${i}`),
  a: rnd(`a${i}`) * TAU,
  far: 380 + rnd(`d${i}`) * 900,
  r: 5 + rnd(`r${i}`) * 7,
}));
export const Search: S = ({ t }) => {
  const s = cue["2a"].s;
  const label = "On cherche";
  const typed = Math.floor(Math.max(0, (t - s - 0.05) / 0.055));
  const lens = p(t, s - 0.35, 0.8, back);
  const cx = 500 + 34 * Math.sin((t - s) * 1.5);
  const cy = 800 + 24 * Math.cos((t - s) * 1.9);
  const n = 9_500_000 * p(t, s, 2.1, Easing.out(Easing.cubic));
  const pulse = 1 + 0.03 * Math.exp(-((t - s + 0.3) % 1) * 7);
  const dots = DOTS.filter((d) => t > d.born && t < d.born + 1.7).map((d, i) => {
    const k = (t - d.born) / 1.7;
    const dist = d.far * Easing.out(Easing.quad)(k);
    return (
      <circle
        key={i}
        cx={540 + Math.cos(d.a) * dist}
        cy={800 + Math.sin(d.a) * dist}
        r={d.r * Math.min(1, k * 8) * Math.min(1, (1 - k) * 3)}
      />
    );
  });
  return (
    <>
      <Svg>
        <defs>
          <clipPath id="lens"><circle cx={cx} cy={cy} r={262} /></clipPath>
        </defs>
        <g fill={C.cream}>{dots}</g>
        <g transform={`translate(${cx} ${cy}) scale(${lens * pulse}) translate(${-cx} ${-cy})`}>
          <line x1={cx + 200} y1={cy + 200} x2={cx + 375} y2={cy + 375} stroke={C.ink} strokeWidth={74} strokeLinecap="round" />
          <circle cx={cx} cy={cy} r={262} fill={C.cream} />
          <g clipPath="url(#lens)" fill={C.red}>
            <g transform={`translate(${cx} ${cy}) scale(2.6) translate(-540 -800)`}>{dots}</g>
          </g>
          <circle cx={cx} cy={cy} r={275} fill="none" stroke={C.ink} strokeWidth={42} />
        </g>
        {/* dégagement du texte : les points passent derrière */}
        <rect x={0} y={1245} width={W} height={H} fill={C.red} opacity={p(t, s - 0.1, 0.5)} />
        <rect x={0} y={0} width={W} height={390} fill={C.red} opacity={p(t, s - 0.1, 0.5)} />
      </Svg>
      <div style={{ position: "absolute", left: 90, top: 200, fontFamily: "Bricolage", fontWeight: 800, fontSize: 150, letterSpacing: "-0.035em", lineHeight: 1.1, color: C.cream, whiteSpace: "nowrap", display: "flex", alignItems: "center" }}>
        {label.slice(0, typed)}
        <span style={{ width: 12, height: 130, marginLeft: 12, background: C.ink, opacity: typed < label.length || (t * 2) % 1 < 0.5 ? 1 : 0 }} />
      </div>
      <Line t={t} at={s - 0.1} x={84} y={1270} size={186} color={C.cream}><Digits value={group(n)} cell={0.595} /></Line>
      <Line t={t} at={s + 1.2} y={1480} size={76} color={C.cream} weight={600}>recherches sur Google</Line>
      <Line t={t} at={cue["2b"].s + 0.05} y={1625} size={92} color={C.ink}>158 000 par seconde</Line>
    </>
  );
};

/* 3. On filme ------------------------------------------------------------ */
const CARD = [C.cream, C.red, C.yellow, "#8E9BFF", C.ink];
const PLAY = [C.red, C.cream, C.ink, C.blue, C.yellow];
export const Film: S = ({ t }) => {
  const s = cue["3a"].s;
  const b = cue["3b"].s;
  const n = 14_000 * p(t, s + 0.6, 1.6, Easing.out(Easing.cubic));
  const go = (t - s + 0.6) * 230;
  const days = 9.7 * p(t, b + 0.5, 2.9, Easing.bezier(0.4, 0, 0.3, 1));
  return (
    <>
      <Svg>
        {t < b + 0.6 && (
          <g transform="rotate(-8 540 800)">
            {Array.from({ length: 5 }, (_, c) =>
              Array.from({ length: 9 }, (__, r) => {
                const w = 300, h = 172, span = 9 * 200;
                const y = ((((r * 200 - go * (c % 2 ? 1.35 : 1)) % span) + span) % span) - 60;
                const id = (r * 2 + c * 3) % 5;
                const k = p(t, s - 0.5 + (c + r) * 0.035, 0.6, back) * (1 - p(t, b - 0.1 + rnd(`o${c}${r}`) * 0.25, 0.35, Easing.in(Easing.cubic)));
                const x = -240 + c * 325 + w / 2;
                const len = 0.25 + 0.75 * (((((t - s) * 0.35 + rnd(`l${c}${r}`)) % 1) + 1) % 1);
                return (
                  <g key={`${c}-${r}`} transform={`translate(${x} ${y + h / 2}) scale(${Math.max(0, k)})`}>
                    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={26} fill={CARD[id]} />
                    <path d="M-20-34L36-4L-20 26Z" fill={PLAY[id]} stroke={PLAY[id]} strokeWidth={10} strokeLinejoin="round" />
                    <rect x={-w / 2 + 24} y={h / 2 - 28} width={(w - 48) * len} height={9} rx={4} fill={PLAY[id]} />
                  </g>
                );
              }),
            )}
          </g>
        )}
        <rect y={0} width={W} height={400} fill={C.blue} />
        <rect y={1215} width={W} height={H} fill={C.blue} />
        {t > b &&
          Array.from({ length: 10 }, (_, i) => {
            const k = p(t, b + 0.1 + i * 0.06, 0.5, back);
            const cx = 174 + (i % 5) * 183;
            const cy = 700 + Math.floor(i / 5) * 210;
            const f = Math.max(0, Math.min(1, days - i));
            return (
              <g key={i} transform={`translate(${cx} ${cy}) scale(${k})`}>
                <circle r={80} fill="none" stroke={C.cream} strokeWidth={7} />
                <path d={pie(0, 0, 66, f)} fill={f >= 1 ? C.cream : C.yellow} />
              </g>
            );
          })}
      </Svg>
      <Line t={t} at={s - 0.15} y={200} size={150} color={C.cream}>On filme</Line>
      <Line t={t} at={s + 0.45} leave={b - 0.1} x={80} y={1250} size={250} color={C.cream}><Digits value={group(n)} cell={0.6} /></Line>
      <Line t={t} at={s + 1.6} leave={b - 0.05} y={1530} size={80} color={C.yellow} weight={700}>vidéos sur YouTube</Line>
      <Line t={t} at={b + 2.0} y={1190} size={250} color={C.yellow}>10 jours</Line>
      <Line t={t} at={b + 0.35} y={1490} size={76} color={C.cream} weight={600}>si chacune dure 1 minute</Line>
    </>
  );
};

/* 4. On transporte -------------------------------------------------------- */
const Reel: React.FC<{ hole: number; spin?: number }> = ({ hole, spin = 0 }) => (
  <g transform={`rotate(${spin})`}>
    <circle r={100} fill={C.ink} />
    <circle r={12 * hole} fill={C.yellow} />
    {[0, 1, 2, 3, 4].map((i) => (
      <circle key={i} cx={58 * Math.sin((i * TAU) / 5)} cy={-58 * Math.cos((i * TAU) / 5)} r={24 * hole} fill={C.yellow} />
    ))}
  </g>
);
export const Carry: S = ({ t }) => {
  const s = cue["4a"].s;
  const b = cue["4b"].s;
  const hit = s + 0.35;
  const fall = p(t, s - 0.25, 0.6, Easing.in(Easing.quad));
  const load = p(t, hit, 1.7, Easing.out(Easing.cubic));
  const wob = t > hit ? Math.exp(-(t - hit) * 2.4) * Math.sin((t - hit) * 13) : 0;
  const up = p(t, b - 0.1, 0.7, inOut);
  const R = mix(mix(110, 318, load), 200, up);
  const sag = (t > hit ? 70 + 210 * load + 75 * wob : 0) * (1 - up);
  const wire = 960;
  const cy = mix(mix(-200, wire + sag - R, fall), 760, up);
  const sq = 1 + 0.07 * wob * (1 - up);
  const zoom = p(t, b + 1.85, 1.5, inOut);
  const cell = 460 * Math.pow(22 / 460, zoom);
  const spin = (t - b) * 60;
  return (
    <>
      <Svg>
        <defs>
          <pattern id="reels" width={230} height={230} patternUnits="userSpaceOnUse"
            patternTransform={`translate(540 760) scale(${cell / 230}) translate(-115 -115)`}>
            <g transform={`translate(115 115)`}><Reel hole={1} spin={spin} /></g>
          </pattern>
        </defs>
        {up < 1 && (
          <path
            d={`M${-40 - 700 * up} ${wire}C300 ${wire} 330 ${wire + sag} 540 ${wire + sag}S780 ${wire} ${1120 + 700 * up} ${wire}`}
            fill="none" stroke={C.ink} strokeWidth={14} opacity={(1 - up) * p(t, s - 0.4, 0.3)}
          />
        )}
        {zoom === 0 ? (
          <g transform={`translate(540 ${cy}) scale(${(R / 100) * sq} ${R / 100 / sq})`}>
            <Reel hole={up} spin={spin * up} />
          </g>
        ) : (
          <rect x={0} y={mix(560, 420, zoom)} width={W} height={mix(400, 690, zoom)} fill="url(#reels)" />
        )}
      </Svg>
      {t < b + 0.3 && t > hit && (
        <div style={{ position: "absolute", left: 0, width: W, top: cy - 150, textAlign: "center", fontFamily: "Bricolage", fontWeight: 800, color: C.yellow, transform: `scale(${(R / 318) * (1 - up)})`, transformOrigin: "50% 150px" }}>
          <div style={{ fontSize: 230, lineHeight: 1, letterSpacing: "-0.02em", display: "flex", justifyContent: "center" }}>
            <Digits value={(16.7 * load).toFixed(1).replace(".", ",")} cell={0.6} />
          </div>
          <div style={{ fontSize: 84, lineHeight: 1.1, letterSpacing: "-0.02em" }}>pétaoctets</div>
        </div>
      )}
      <Line t={t} at={s - 0.15} y={200} size={138} color={C.ink}>On transporte</Line>
      <Line t={t} at={b + 0.4} leave={b + 1.8} y={1150} size={170} color={C.ink}>1 film = 5 Go</Line>
      <Line t={t} at={b + 2.1} y={1150} size={210} color={C.ink}>3 millions</Line>
      <Line t={t} at={b + 2.3} y={1370} size={150} color={C.ink}>de films,</Line>
      <Line t={t} at={b + 2.6} y={1560} size={96} color={C.blue} weight={800}>chaque minute</Line>
    </>
  );
};

/* 5. Sur 100 octets ------------------------------------------------------- */
const LANES = 10;
export const Bytes: S = ({ t }) => {
  const s = cue["5a"].s;
  const m = cue["5b"].s + 0.85;
  const f = cue["5c"].s - 0.05;
  const run = Math.max(0, t - (f + 1.4)) * 0.05 + 0.75 * p(t, cue["6a"].s - 0.75, 1.1, Easing.in(Easing.quad));
  const ph = p(t, m - 0.15, 0.6, back);
  const lanes = p(t, f + 0.1, 0.9, inOut);
  const lx = (l: number) => 90 + l * 100;
  // Les câbles convergent vers le bas de l'écran, d'où part la scène suivante.
  const at = (l: number, u: number) => {
    const y = 1290 + u * 640;
    const k = p(u, 0.5, 0.5, Easing.inOut(Easing.cubic));
    return [mix(lx(l), 540, k), y];
  };
  return (
    <>
      <Svg>
        {Array.from({ length: LANES }, (_, l) => (
          <polyline key={l} fill="none" stroke={C.yellow} strokeWidth={5} opacity={0.45 * lanes}
            points={Array.from({ length: 33 }, (__, i) => at(l, (i / 32) * lanes).join(",")).join(" ")} />
        ))}
        {ph > 0 && (
          <g transform={`translate(235 660) scale(${ph})`}>
            <rect x={-125} y={-215} width={250} height={430} rx={42} fill="none" stroke={C.cream} strokeWidth={10} />
            <rect x={-32} y={-192} width={64} height={12} rx={6} fill={C.cream} />
          </g>
        )}
        {Array.from({ length: 100 }, (_, i) => {
          const c = i % 10;
          const r = Math.floor(i / 10);
          const k = p(t, s - 0.3 + (c + r) * 0.045, 0.5, back);
          let x = 540 + (c - 4.5) * 80;
          let y = 860 + (r - 4.5) * 80;
          let size = 62;
          const mobile = i < 17;
          let color = C.cream;
          if (mobile) {
            const q = p(t, m + i * 0.035, 0.75, inOut);
            const gx = 235 + ((i % 3) - 1) * 70;
            const gy = 660 - 142 + Math.floor(i / 3) * 60;
            x = mix(x, gx, q);
            y = mix(y, gy, q) - Math.sin(q * Math.PI) * 130;
            size = mix(62, 46, q);
            color = p(t, m + i * 0.035, 0.2) > 0.5 ? C.red : C.cream;
          } else {
            const j = i - 17;
            // Tant que le mobile occupe le haut, le reste descend d'un cran.
            const down = p(t, m, 0.9, inOut);
            y += down * 330;
            x = 540 + (x - 540) * mix(1, 0.94, down);
            const q = p(t, f + (j % 13) * 0.03, 0.8, inOut);
            const l = j % LANES;
            const u = (((Math.floor(j / LANES) + (l % 2) * 0.5) / 9) + run) ;
            const [ex, ey] = at(l, Math.min(u, 1.02));
            x = mix(x, ex, q);
            y = mix(y, ey, q);
            size = mix(62, 34, q);
            color = q > 0.4 ? C.yellow : C.cream;
          }
          size *= Math.max(0, k);
          return <rect key={i} x={x - size / 2} y={y - size / 2} width={size} height={size} rx={size * 0.22} fill={color} />;
        })}
      </Svg>
      <Line t={t} at={s - 0.1} y={200} size={138} color={C.cream}>Sur 100 octets</Line>
      <Line t={t} at={m + 0.6} x={430} y={450} size={300} color={C.red}>17</Line>
      <Line t={t} at={m + 0.85} x={440} y={780} size={84} color={C.cream} weight={600}>par le mobile</Line>
      <Line t={t} at={f + 0.75} x={90} y={925} size={260} color={C.yellow}>83</Line>
      <Line t={t} at={f + 1.05} x={440} y={985} size={76} color={C.cream} weight={600}>par les</Line>
      <Line t={t} at={f + 1.15} x={440} y={1080} size={76} color={C.cream} weight={600}>lignes fixes</Line>
    </>
  );
};

/* 6. Au bout du fil -------------------------------------------------------- */
// 82 points pour 8,2 milliards d'humains, rangés par angle : 60 en ligne, 22 non.
const PEOPLE = Array.from({ length: 82 }, (_, i) => {
  const r = Math.sqrt((i + 0.6) / 82) * 322;
  const a = i * 2.399963;
  return { x: r * Math.sin(a), y: -r * Math.cos(a), a: ((a % TAU) + TAU) % TAU };
})
  .sort((u, v) => u.a - v.a)
  .map((d, i) => ({ ...d, on: i < 60 }));
const SHARE = 60 / 82;
export const People: S = ({ t }) => {
  const s = cue["6a"].s;
  const b = cue["6b"].s;
  const e = cue["6c"].s;
  const cx = 540;
  const cy = 860;
  const sweep = SHARE * p(t, s + 0.6, 1.8, inOut);
  const off = p(t, b + 0.3, 0.7);
  const gone = p(t, e, 1.6, Easing.inOut(Easing.quad));
  const cord = p(t, s - 0.45, 0.8, inOut);
  const swap = b + 0.15;
  return (
    <>
      <Svg>
        <path d={`M540 -10C540 110 985 60 985 300S900 520 ${cx + 300} ${cy - 300}`} pathLength={1} fill="none" stroke={C.yellow}
          strokeWidth={9} strokeLinecap="round" strokeDasharray={`${cord} 2`} strokeDashoffset={-gone * 1.02} opacity={gone >= 1 ? 0 : 1} />
        <g transform={`translate(${cx} ${cy})`}>
          {Array.from({ length: 60 }, (_, i) => {
            const k = p(t, s - 0.2 + i * 0.008, 0.5, back);
            const lit = sweep * 60 > i;
            // La minute s'efface, trait après trait.
            const alive = 1 - p(t, e + ((59 - i) / 60) * 1.2, 0.2);
            return (
              <rect key={i} x={i % 5 ? -5 : -8} y={-432} width={i % 5 ? 10 : 16} height={(i % 5 ? 36 : 58) * Math.max(0, k) * alive} rx={5}
                fill={lit ? C.yellow : C.cream} opacity={lit ? mix(1, 0.4, off) : 0.4} transform={`rotate(${i * 6})`} />
            );
          })}
          {PEOPLE.map((d, i) => {
            const k = p(t, s - 0.1 + Math.hypot(d.x, d.y) * 0.0014, 0.5, back);
            const lit = d.on ? p(t, s + 0.6 + (d.a / TAU / SHARE) * 1.5, 0.35, back) : 0;
            const fade = d.on ? 1 - 0.75 * off - 0.25 * gone : 1;
            const call = d.on ? 0 : off;
            const r = 26 * Math.max(0, k) * (1 + 0.14 * call);
            return (
              <g key={i} transform={`translate(${d.x} ${d.y})`} opacity={fade}>
                <circle r={r} fill="none" stroke={call > 0.5 ? C.red : C.cream} strokeWidth={mix(4, 8, call)} opacity={d.on ? 0.5 : mix(0.5, 1, call)} />
                <circle r={r * lit} fill={C.yellow} />
              </g>
            );
          })}
        </g>
      </Svg>
      <Line t={t} at={s - 0.1} y={200} size={128} color={C.cream}>Au bout du fil</Line>
      <Line t={t} at={s + 0.7} leave={swap} x={80} y={1310} size={340} color={C.yellow}>6</Line>
      <Line t={t} at={s + 0.95} leave={swap + 0.03} x={330} y={1385} size={118} color={C.cream}>milliards</Line>
      <Line t={t} at={s + 1.25} leave={swap + 0.06} x={330} y={1525} size={84} color={C.cream} weight={600}>de personnes</Line>
      <Line t={t} at={swap + 0.4} x={80} y={1310} size={340} color={C.red}>2,2</Line>
      <Line t={t} at={swap + 0.7} x={600} y={1385} size={104} color={C.cream}>milliards</Line>
      <Line t={t} at={swap + 0.95} x={600} y={1515} size={84} color={C.cream} weight={600}>hors ligne.</Line>
    </>
  );
};
