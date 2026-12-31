/** Textures procédurales, peintes une fois sur canvas 2D (déterministes, aucun fichier image). */
import { random } from "remotion";
import * as THREE from "three";
import * as topojson from "topojson-client";
import type { MultiPolygon, Polygon } from "geojson";
import land50 from "world-atlas/land-50m.json";
import land110 from "world-atlas/land-110m.json";
import states from "us-atlas/states-10m.json";

export const PAL = {
  night: "#0a0d14",
  ink: "#2b1d12",
  brass: "#d9a24a",
  parchment: "#e6d2a6",
  terracotta: "#a9502f",
  plaster: "#ead9ba",
  zellige: "#1f6b62",
  indigo: "#23466b",
  wax: "#8e1a17",
};

const memo = <T,>(f: () => T) => {
  let v: T | undefined;
  return () => (v ??= f());
};
type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;
export const paint = (w: number, h: number, draw: Draw, srgb = true) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 4;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

const hash = (x: number, y: number, s: number) => {
  let h = (x * 374761393 + y * 668265263 + s * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
/** Bruit de valeur, périodique sur `per`. */
export const noise = (x: number, y: number, s = 0, per = 1024) => {
  const xi = Math.floor(x), yi = Math.floor(y);
  const f = (v: number) => v * v * (3 - 2 * v);
  const u = f(x - xi), v = f(y - yi);
  const w = (n: number) => ((n % per) + per) % per;
  const a = hash(w(xi), w(yi), s), b = hash(w(xi + 1), w(yi), s);
  const c = hash(w(xi), w(yi + 1), s), d = hash(w(xi + 1), w(yi + 1), s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
export const fbm = (x: number, y: number, s = 0, o = 4, per = 1024) => {
  let r = 0, a = 0.5;
  for (let i = 0; i < o; i++) {
    r += a * noise(x, y, s + i, per);
    x *= 2; y *= 2; per *= 2; a *= 0.5;
  }
  return r;
};
/** Multiplie l'image par un champ de bruit (salissures, grain). */
const grain = (g: CanvasRenderingContext2D, w: number, h: number, f: (x: number, y: number) => number) => {
  const im = g.getImageData(0, 0, w, h);
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i += 4) {
      const k = f(x, y);
      im.data[i] *= k; im.data[i + 1] *= k; im.data[i + 2] *= k;
    }
  g.putImageData(im, 0, 0);
};

/* ---------------------------------------------------------------- géographie */
type Topo = Parameters<typeof topojson.feature>[0];
type Rings = number[][][];
const ringsOf = (geo: Polygon | MultiPolygon): Rings =>
  geo.type === "Polygon" ? (geo.coordinates as Rings) : (geo.coordinates.flat() as Rings);
const landOf = (t: unknown) => {
  const topo = t as Topo;
  const f = topojson.feature(topo, topo.objects.land as never) as unknown as { features?: { geometry: Polygon | MultiPolygon }[]; geometry?: Polygon | MultiPolygon };
  return (f.features ? f.features.map((x) => x.geometry) : [f.geometry!]).flatMap(ringsOf);
};
export const land = memo(() => landOf(land50));
export const landCoarse = memo(() => landOf(land110));

/**
 * Les treize colonies, approchées par les États actuels correspondants :
 * Maine rattaché au Massachusetts, Virginie-Occidentale à la Virginie, Vermont
 * (alors disputé) à New York. Les revendications vers l'ouest ne sont pas montrées.
 */
const COLONIES: [string, string[]][] = [
  ["Géorgie", ["13"]], ["Caroline du Sud", ["45"]], ["Caroline du Nord", ["37"]], ["Virginie", ["51", "54"]],
  ["Maryland", ["24"]], ["Delaware", ["10"]], ["Pennsylvanie", ["42"]], ["New Jersey", ["34"]],
  ["New York", ["36", "50"]], ["Connecticut", ["09"]], ["Rhode Island", ["44"]], ["Massachusetts", ["25", "23"]],
  ["New Hampshire", ["33"]],
];
export const colonies = memo(() => {
  const topo = states as unknown as Topo;
  const all = (topo.objects.states as unknown as { geometries: { id: string }[] }).geometries;
  return COLONIES.map(([name, ids]) => ({
    name,
    rings: ringsOf(topojson.merge(topo as never, all.filter((s) => ids.includes(s.id)) as never) as MultiPolygon)
      .filter((r) => r.length > 12),
  }));
});

const trace = (g: CanvasRenderingContext2D, rings: Rings, fx: (lon: number) => number, fy: (lat: number) => number) => {
  g.beginPath();
  for (const r of rings) {
    r.forEach(([lon, lat], i) => (i ? g.lineTo(fx(lon), fy(lat)) : g.moveTo(fx(lon), fy(lat))));
    g.closePath();
  }
};

/* ---------------------------------------------------------------- globe */
const GW = 4096, GH = 2048;
const gx = (lon: number) => ((lon + 180) / 360) * GW;
const gy = (lat: number) => ((90 - lat) / 180) * GH;
export const globeMap = memo(() =>
  paint(GW, GH, (g, w, h) => {
    g.fillStyle = "#28558c";
    g.fillRect(0, 0, w, h);
    // filets de côte, comme sur les globes gravés
    for (const [lw, c] of [[46, "#306097"], [30, "#3d70a3"], [16, "#5588af"], [7, "#83abba"]] as const) {
      trace(g, land(), gx, gy);
      g.lineWidth = lw; g.strokeStyle = c; g.lineJoin = "round"; g.stroke();
    }
    g.strokeStyle = "rgba(226,190,120,.30)"; g.lineWidth = 2;
    for (let lon = -180; lon <= 180; lon += 15) { g.beginPath(); g.moveTo(gx(lon), 0); g.lineTo(gx(lon), h); g.stroke(); }
    for (let lat = -75; lat <= 75; lat += 15) { g.beginPath(); g.moveTo(0, gy(lat)); g.lineTo(w, gy(lat)); g.stroke(); }
    trace(g, land(), gx, gy);
    g.fillStyle = "#d3b27a"; g.fill("evenodd");
    g.save(); g.clip("evenodd");
    for (let i = 0; i < 2600; i++) {
      const x = random(`gx${i}`) * w, y = random(`gy${i}`) * h, r = 10 + random(`gr${i}`) * 60;
      g.fillStyle = random(`gc${i}`) > 0.5 ? "rgba(122,74,34,.07)" : "rgba(255,232,180,.08)";
      g.beginPath(); g.ellipse(x, y, r * 1.6, r, random(`ga${i}`) * 3, 0, 7); g.fill();
    }
    g.restore();
    trace(g, land(), gx, gy);
    g.strokeStyle = "#5b3617"; g.lineWidth = 3; g.stroke();
    grain(g, w, h, (x, y) => 0.8 + 0.36 * fbm(x / 60, y / 60, 3));
  }),
);
export const globeBump = memo(() =>
  paint(GW / 2, GH / 2, (g, w, h) => {
    g.fillStyle = "#404040"; g.fillRect(0, 0, w, h);
    g.filter = "blur(2px)";
    trace(g, land(), (l) => gx(l) / 2, (l) => gy(l) / 2);
    g.fillStyle = "#b0b0b0"; g.fill("evenodd");
    g.filter = "none";
    grain(g, w, h, (x, y) => 0.72 + 0.5 * fbm(x / 14, y / 14, 9));
  }, false),
);

/* ---------------------------------------------------------------- carte nord-américaine */
export const MAP = { lon0: -94, lon1: -56, lat0: 24, lat1: 51 };
const KX = Math.cos((38 * Math.PI) / 180);
/** Projection plate carrée au 38e parallèle, unités de scène : 1 = 2,2°. */
export const project = (lon: number, lat: number): [number, number] => [((lon + 75) * KX) / 2.2, (lat - 38) / 2.2];
export const americaMap = memo(() => {
  const w = 2048, h = Math.round((w * (MAP.lat1 - MAP.lat0)) / ((MAP.lon1 - MAP.lon0) * KX));
  const fx = (lon: number) => ((lon - MAP.lon0) / (MAP.lon1 - MAP.lon0)) * w;
  const fy = (lat: number) => ((MAP.lat1 - lat) / (MAP.lat1 - MAP.lat0)) * h;
  return paint(w, h, (g) => {
    g.fillStyle = "#a9b9a4"; g.fillRect(0, 0, w, h);
    // loxodromies depuis une rose des vents
    const cx = fx(-64.5), cy = fy(31);
    g.strokeStyle = "rgba(70,45,25,.35)"; g.lineWidth = 1.6;
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 3000, cy + Math.sin(a) * 3000); g.stroke();
    }
    for (let i = 7; i > 0; i--) {
      trace(g, land(), fx, fy);
      g.lineJoin = "round"; g.lineWidth = i * 11; g.strokeStyle = i % 2 ? "#93a893" : "#b3c0a8"; g.stroke();
    }
    trace(g, land(), fx, fy);
    g.fillStyle = "#e3cb98"; g.fill("evenodd"); g.strokeStyle = "#4a2d17"; g.lineWidth = 4; g.stroke();
    // rose des vents
    g.save(); g.translate(cx, cy);
    for (let i = 0; i < 16; i++) {
      g.save(); g.rotate((i * Math.PI) / 8);
      const L = i % 4 === 0 ? 150 : i % 2 === 0 ? 105 : 66;
      g.fillStyle = "#6e2a17"; g.beginPath(); g.moveTo(0, -L); g.lineTo(L * 0.13, -L * 0.2); g.lineTo(0, 0); g.fill();
      g.fillStyle = "#e8d6a8"; g.beginPath(); g.moveTo(0, -L); g.lineTo(-L * 0.13, -L * 0.2); g.lineTo(0, 0); g.fill();
      g.restore();
    }
    g.strokeStyle = "#5a3219"; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 82, 0, 7); g.stroke();
    g.restore();
    // cadre gradué
    g.strokeStyle = "#4a2d17"; g.lineWidth = 8; g.strokeRect(26, 26, w - 52, h - 52);
    for (let i = 0; i < 48; i++) {
      g.fillStyle = i % 2 ? "#4a2d17" : "#e3cb98";
      g.fillRect(40 + (i * (w - 80)) / 48, 40, (w - 80) / 48, 14); g.fillRect(40 + (i * (w - 80)) / 48, h - 54, (w - 80) / 48, 14);
    }
    grain(g, w, h, (x, y) => {
      const e = Math.min(x, y, w - x, h - y) / 150;
      return (0.72 + 0.42 * fbm(x / 130, y / 130, 5)) * (0.94 + 0.1 * noise(x / 2.2, y / 2.2, 8)) * (0.6 + 0.4 * Math.min(1, e));
    });
  });
});

/** Carte marine de l'Atlantique, pour la fusion carte → océan de la scène 4. */
export const seaChart = memo(() =>
  paint(2048, 2048, (g, w, h) => {
    g.fillStyle = "#dcc594"; g.fillRect(0, 0, w, h);
    g.lineWidth = 2;
    for (const [cx, cy] of [[1024, 1100], [300, 500], [1700, 1650]])
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * Math.PI * 2;
        g.strokeStyle = i % 8 === 0 ? "rgba(140,45,25,.6)" : "rgba(80,50,25,.38)";
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 3000, cy + Math.sin(a) * 3000); g.stroke();
      }
    for (const [cx, cy, R] of [[1024, 1100, 120], [300, 500, 70], [1700, 1650, 70]]) {
      g.save(); g.translate(cx, cy);
      for (let i = 0; i < 8; i++) {
        g.save(); g.rotate((i * Math.PI) / 4); const L = i % 2 ? R * 0.7 : R;
        g.fillStyle = "#7c2f1a"; g.beginPath(); g.moveTo(0, -L); g.lineTo(L * 0.18, -L * 0.2); g.lineTo(0, 0); g.fill();
        g.fillStyle = "#30445a"; g.beginPath(); g.moveTo(0, -L); g.lineTo(-L * 0.18, -L * 0.2); g.lineTo(0, 0); g.fill();
        g.restore();
      }
      g.restore();
    }
    grain(g, w, h, (x, y) => (0.74 + 0.42 * fbm(x / 128, y / 128, 21, 4, 16)) * (0.94 + 0.1 * noise(x / 2, y / 2, 4)));
  }),
);

/* ---------------------------------------------------------------- matières */
export const wood = memo(() =>
  paint(1024, 1024, (g, w, h) => {
    g.fillStyle = "#c79a6c"; g.fillRect(0, 0, w, h);
    grain(g, w, h, (x, y) => {
      const plank = Math.floor(y / 128), sx = x + hash(plank, 3, 1) * 900;
      const v = 0.52 + 0.5 * fbm(sx / 210, (y + plank * 77) / 7, plank, 4) + 0.22 * Math.sin((y + 26 * fbm(sx / 180, y / 60, 6)) / 3.4) * 0.3;
      const seam = y % 128 < 3 ? 0.35 : 1;
      return v * seam * (0.82 + 0.34 * hash(plank, 9, 2));
    });
  }),
);
export const deskWood = memo(() =>
  paint(1024, 1024, (g, w, h) => {
    g.fillStyle = "#6e4c33"; g.fillRect(0, 0, w, h);
    grain(g, w, h, (x, y) => {
      const r = fbm(x / 256, y / 38, 2, 4, 4) * 15;
      return 0.55 + 0.35 * (0.5 + 0.5 * Math.sin(r * 6.28)) + 0.4 * fbm(x / 128, y / 4, 11, 3, 8);
    });
  }),
);
export const plaster = memo(() =>
  paint(1024, 1024, (g, w, h) => {
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h);
    grain(g, w, h, (x, y) => {
      const a = fbm(x / 128, y / 128, 31, 5, 8), b = noise(x / 4, y / 4, 7, 256), c = fbm(x / 32, y / 128, 13, 3, 8);
      return Math.min(1, 0.74 + 0.27 * a + 0.06 * b + 0.12 * c);
    });
  }),
);
export const plasterBump = memo(() =>
  paint(512, 512, (g, w, h) => {
    g.fillStyle = "#fff"; g.fillRect(0, 0, w, h);
    grain(g, w, h, (x, y) => 0.3 + 0.5 * fbm(x / 32, y / 32, 41, 5, 16) + 0.2 * noise(x / 3, y / 3, 2, 170));
  }, false),
);
/** Appareil de pierre, assises irrégulières. */
export const stone = memo(() =>
  paint(1024, 1024, (g, w, h) => {
    g.fillStyle = "#8a7254"; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 12; r++) {
      const y = (r * h) / 12; let x = -random(`so${r}`) * 90;
      for (let i = 0; x < w; i++) {
        const bw = 78 + random(`sw${r}-${i}`) * 90, l = 58 + random(`sl${r}-${i}`) * 18;
        g.fillStyle = `hsl(${32 + random(`sh${r}-${i}`) * 8} 34% ${l}%)`;
        g.beginPath(); g.roundRect(x + 3, y + 3, bw - 6, h / 12 - 6, 9); g.fill();
        x += bw;
      }
    }
    grain(g, w, h, (x, y) => 0.62 + 0.42 * fbm(x / 64, y / 64, 17, 5, 16) + 0.14 * noise(x / 3, y / 3, 5));
  }),
);
export const parchment = memo(() =>
  paint(1024, 1536, (g, w, h) => {
    g.fillStyle = "#ecd9ae"; g.fillRect(0, 0, w, h);
    grain(g, w, h, (x, y) => {
      const e = Math.min(x, w - x, y, h - y) / 170, f = Math.min(1, e + 0.35 * fbm(x / 60, y / 60, 2));
      return (0.76 + 0.36 * fbm(x / 170, y / 170, 51, 5)) * (0.95 + 0.08 * noise(x / 2, y / 2, 3)) * (0.66 + 0.34 * f);
    });
  }),
);
/** Écriture volontairement illisible : une évocation, pas un document. Encre dans l'alpha. */
export const SCRIPT_LINES = 11;
export const scriptInk = memo(() =>
  paint(1024, 1536, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = "#2a170b"; g.lineCap = "round"; g.lineJoin = "round";
    for (let r = 0; r < SCRIPT_LINES; r++) {
      const y = 150 + r * 84; let x = 150; const end = r === SCRIPT_LINES - 1 ? 560 : w - 150 - random(`e${r}`) * 50;
      while (x < end) {
        const n = 2 + Math.floor(random(`n${r}${x}`) * 7);
        g.beginPath(); g.moveTo(x, y);
        for (let i = 0; i < n; i++) {
          const s = random(`k${r}${x}${i}`), up = s > 0.8 ? 40 : s > 0.68 ? -26 : 15, dx = 11 + random(`d${r}${x}${i}`) * 7;
          g.bezierCurveTo(x + dx * 0.2, y - up, x + dx * 0.9, y - up, x + dx * 0.62, y - 2);
          x += dx; g.quadraticCurveTo(x - dx * 0.2, y + 3, x, y - 3);
        }
        g.lineWidth = 3.2 + random(`w${r}${x}`) * 1.4; g.stroke();
        x += 20 + random(`g${r}${x}`) * 14;
      }
    }
  }),
);
/** Panneau de zellige : étoiles à huit branches et croix. */
export const zellige = memo(() =>
  paint(1024, 1024, (g, w, h) => {
    g.fillStyle = "#e9dfc6"; g.fillRect(0, 0, w, h);
    const n = 4, s = w / n;
    const star = (cx: number, cy: number, R: number, c: string) => {
      g.fillStyle = c;
      for (const a of [0, Math.PI / 4]) { g.save(); g.translate(cx, cy); g.rotate(a); g.fillRect(-R, -R, 2 * R, 2 * R); g.restore(); }
    };
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= n; j++) {
        const cx = i * s, cy = j * s, alt = (i % n + (j % n)) % 2;
        star(cx, cy, s * 0.335, "#e9dfc6"); star(cx, cy, s * 0.31, alt ? "#1c5d57" : "#1f3f6e");
        star(cx, cy, s * 0.2, "#e9dfc6"); star(cx, cy, s * 0.175, "#b9803a"); star(cx, cy, s * 0.08, "#1b2a33");
        if (i < n && j < n) {
          g.save(); g.translate(cx + s / 2, cy + s / 2); g.rotate(Math.PI / 4);
          g.fillStyle = "#8b3a22"; g.fillRect(-s * 0.11, -s * 0.11, s * 0.22, s * 0.22);
          g.fillStyle = "#e9dfc6"; g.fillRect(-s * 0.05, -s * 0.05, s * 0.1, s * 0.1); g.restore();
        }
      }
    grain(g, w, h, (x, y) => 0.8 + 0.28 * fbm(x / 32, y / 32, 61, 4, 32));
  }),
);
/** Le détroit au loin : ciel de fin de jour, rive opposée, mer. Horizon à mi-hauteur. */
export const strait = memo(() =>
  paint(1024, 1024, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h / 2);
    s.addColorStop(0, "#6f9bb8"); s.addColorStop(0.7, "#e9d3a8"); s.addColorStop(1, "#ffd9a0");
    g.fillStyle = s; g.fillRect(0, 0, w, h / 2);
    for (const [y, c, a, seed] of [[22, "#c9ac96", 26, 3], [10, "#a58c84", 18, 9]] as const) {
      g.fillStyle = c; g.beginPath(); g.moveTo(0, h / 2);
      for (let x = 0; x <= w; x += 4) g.lineTo(x, h / 2 - y * 0.5 - a * fbm(x / 130, 1, seed, 4, 64));
      g.lineTo(w, h / 2); g.fill();
    }
    const m = g.createLinearGradient(0, h / 2, 0, h);
    m.addColorStop(0, "#d9b98a"); m.addColorStop(0.05, "#6f9aa6"); m.addColorStop(0.3, "#2f6f86"); m.addColorStop(1, "#1d4f68");
    g.fillStyle = m; g.fillRect(0, h / 2, w, h / 2);
    for (let i = 0; i < 900; i++) {
      const k = random(`dy${i}`) ** 2, l = 6 + 50 * k * random(`dl${i}`);
      g.fillStyle = `rgba(255,226,170,${0.35 * (1 - k)})`;
      g.fillRect(w * (0.5 + (random(`dx${i}`) - 0.5) * (0.25 + k)) - l / 2, h / 2 + 2 + k * h * 0.4, l, 1 + 3 * k);
    }
  }),
);
/** Toile à voile : laizes cousues, usure légère. */
export const canvasCloth = memo(() =>
  paint(512, 512, (g, w, h) => {
    g.fillStyle = "#f4e6c8"; g.fillRect(0, 0, w, h);
    grain(g, w, h, (x, y) => (x % 64 < 2 ? 0.8 : 1) * (0.86 + 0.16 * fbm(x / 64, y / 64, 71, 4, 8)) * (0.96 + 0.05 * noise(x / 2, y / 2, 5)));
  }),
);
export const soft = memo(() =>
  paint(256, 256, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.25, "rgba(255,255,255,.45)");
    r.addColorStop(0.6, "rgba(255,255,255,.09)"); r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r; g.fillRect(0, 0, w, w);
  }),
);
export const shaft = memo(() =>
  paint(256, 256, (g, w, h) => {
    const im = g.createImageData(w, h);
    for (let y = 0, i = 0; y < h; y++)
      for (let x = 0; x < w; x++, i += 4) {
        const u = x / w, v = y / h, e = Math.sin(Math.PI * u) ** 1.6 * (1 - v) ** 0.9 * Math.min(1, v * 8) * (0.6 + 0.6 * noise(u * 9, 3, 4));
        im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = e * 255;
      }
    g.putImageData(im, 0, 0);
  }),
);
