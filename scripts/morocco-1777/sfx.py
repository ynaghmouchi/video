"""Bruitages : tout est modélisé à partir de bruit filtré et de résonances (vent, houle, bois, papier, plume, cire).
Aucun échantillon externe. Écrit public/morocco-1777/bruitages.wav et src/morocco-1777/events.json

  python sfx.py       (numpy, scipy, soundfile)
"""
import json, pathlib
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve, lfilter
ROOT = pathlib.Path(__file__).resolve().parents[2]
T = json.loads((ROOT/"src/morocco-1777/timing.json").read_text())
SR, DUR = 48000, T["duration"]; N = int(round(DUR*SR)); rng = np.random.default_rng(1777)
L = {l["id"]: l for l in T["lines"]}
LEAD = [0, 0, .85, .85, 1.25, .95, 1.2, .9]          # identique à lib/time.ts
S = {n: (0 if n == 1 else next(l["start"] for l in T["lines"] if l["scene"] == n) - LEAD[n]) for n in range(1, 8)}
END = {n: S.get(n+1, DUR) for n in S}
r = lambda i: L[i]["start"]
e = lambda i: L[i]["end"]
bus, events = np.zeros((N, 2)), []
filt = lambda y, f, k, o=2: sosfilt(butter(o, f, k, fs=SR, output="sos"), y)
white = lambda d: rng.standard_normal(max(1, int(d*SR)))
tt = lambda d: np.arange(int(d*SR))/SR
def pink(d):
    return lfilter([.049922, -.095993, .050612, -.004408], [1, -2.494956, 2.017265, -.522189], white(d))*3
def slow(d, rate, lo=0., hi=1.):
    n = int(d*rate)+4; k = rng.random(n); x = np.arange(int(d*SR))/SR*rate; i = x.astype(int); f = x-i; f = f*f*(3-2*f)
    return lo+(hi-lo)*(k[i]*(1-f)+k[i+1]*f)
def fade(y, a, b):
    y = y.copy(); a, b = int(a*SR), int(b*SR)
    if a: y[:a] *= np.linspace(0, 1, a)**1.5
    if b: y[-b:] *= np.linspace(1, 0, b)**1.5
    return y
def put(t, y, g=1., pan=0.):
    s = int(t*SR); o = max(0, -s); s = max(0, s); y = y[o:o+N-s]
    p = pan if np.ndim(pan) == 0 else pan[:len(y)]
    bus[s:s+len(y), 0] += y*g*np.sqrt((1-p)/2)*1.414; bus[s:s+len(y), 1] += y*g*np.sqrt((1+p)/2)*1.414
def ev(t, scene, visual, sound): events.append(dict(time=round(float(t), 3), scene=scene, visual=visual, sound=sound))
def reson(x, f, q):
    w = 2*np.pi*f/SR; R = np.exp(-w/(2*q)); return lfilter([1-R], [1, -2*R*np.cos(w), R*R], x)
# --- matières sonores
def wind(d):
    y = pink(d); return filt(y, [140, 520], "bp")*slow(d, .5, .4, 1) + .4*filt(y, [500, 1300], "bp")*slow(d, .8, 0, 1)**2
def sea(d, period=4.6):
    out = np.zeros((int(d*SR), 2)); base = pink(d)
    for c in (0, 1): out[:, c] = .32*filt(pink(d), [60, 420], "bp")
    t = -2.
    while t < d:
        w = 3.6+rng.random()*2; u = tt(w)/w; env = np.sin(np.pi*u**.7)**2.2; n = white(w)
        y = filt(n, [180, 1400], "bp")*env*.5 + filt(n, [1500, 7000], "bp")*np.clip(u-.35, 0, 1)*env*1.1
        s = int(t*SR); o = max(0, -s); s = max(0, s); y = y[o:o+len(out)-s]; p = rng.uniform(-.6, .6)
        out[s:s+len(y), 0] += y*np.sqrt((1-p)/2); out[s:s+len(y), 1] += y*np.sqrt((1+p)/2); t += period*(.7+.6*rng.random())
    return out
def creak(d, f0=38, f1=70, body=(310, 540, 890, 1420), jitter=.35):
    n = int(d*SR); x = np.zeros(n); t = 0.
    while t < d:                                   # frottement saccadé : impulsions irrégulières
        u = t/d; f = (f0+(f1-f0)*np.sin(np.pi*u)**1.3)*(1+jitter*(rng.random()-.5)); i = int(t*SR)
        if i < n: x[i] = (.4+.6*rng.random())*np.sin(np.pi*min(1, u*1.02+.01))
        t += 1/f
    x = filt(x, 2600, "lp"); return sum(reson(x, b*(1+.03*rng.random()), 14)*g for b, g in zip(body, (1, .8, .5, .25)))*60
def paper(d, dens=170, hp=1300):
    n = int(d*SR); y = np.zeros(n)
    for _ in range(int(d*dens)):
        i = int(rng.random()*n); m = int(SR*rng.uniform(.0012, .011)); g = rng.random()**3
        b = rng.standard_normal(m)*np.exp(-np.arange(m)/m*5)*g; y[i:i+m] += b[:n-i]
    rub = filt(white(d), [900, 5200], "bp")*slow(d, 7, 0, 1)**2*.09
    return filt(filt(y, hp, "hp"), 6500, "lp")*.75 + rub
def quill(d):
    y = filt(white(d), [1900, 6800], "bp"); env = np.zeros(len(y)); t = 0.
    while t < d:
        w = rng.uniform(.05, .17); i = int(t*SR); m = int(w*SR); u = np.linspace(0, 1, m)
        env[i:i+m] = (np.sin(np.pi*u**.6)*rng.uniform(.35, 1))[:max(0, len(env)-i)]; t += w*rng.uniform(.95, 1.35) + (rng.random() < .16)*rng.uniform(.08, .28)
    y = filt(y, 6000, "lp"); return y*env*(.6+.4*slow(d, 60))+reson(y*env, 2900, 5)*.4
def deep(g_noise=.25, f=44, d=2.2):
    t = tt(d); return (np.sin(2*np.pi*(f*t+7*(1-np.exp(-t*16))))*np.exp(-t*2.6) + g_noise*filt(white(d), 260, "lp")*np.exp(-t*9)*3)*np.minimum(1, t/.004)
def knock(f, d=.25):
    x = np.zeros(int(d*SR)); m = 90; x[:m] = rng.standard_normal(m)*np.hanning(m)
    return sum(reson(x, f*k, 9)*g for k, g in ((1, 1), (2.3, .5), (3.9, .2)))*9
def air(d, lo=200, hi=1800):
    u = np.linspace(0, 1, int(d*SR)); n = pink(d); return (filt(n, [lo, lo*3], "bp")*(1-u)+filt(n, [lo*2, hi], "bp")*u)*np.sin(np.pi*u)**2

# --- ton de salle continu : jamais de silence numérique
room = filt(pink(DUR), [60, 700], "bp"); put(0, fade(room, .5, 1.2), .035)
# --- 1. globe
put(0, fade(air(2.2, 120, 900), 0, .5), .55, np.linspace(-.7, .5, int(2.2*SR))); ev(0, 1, "Le globe tourne et s'éclaire", "souffle d'air")
put(0, fade(wind(S[2]+.4), .6, .8), .1)
ev(r("1a")+1.35, 1, "Lueur sur la côte américaine", "—"); ev(r("1a")+3.1, 1, "Lueur sur le Maroc", "—")
put(r("1a")+3.6, fade(air(1.6, 300, 2600), .3, .5), .22, np.linspace(.6, -.6, int(1.6*SR))); ev(r("1a")+3.6, 1, "Fil d'or entre les deux rives", "souffle")
put(r("1b")+.78, deep(.3, 41, 2.6), .62); ev(r("1b")+.78, 1, "Titre MAROC — 1777", "impact grave")
# --- 2. carte
put(S[2], fade(paper(1.3, 150), .15, .5), .55, -.2); ev(S[2], 2, "La carte ancienne", "papier")
for i in range(4): put(r("2a")+.32+i*.09, knock(120+i*9, .4), .5, -.3+i*.2)
put(r("2a")+.35, deep(.2, 47, 1.8), .42); ev(r("2a")+.25, 2, "1776 se dresse", "bois, impact grave")
for i in range(13): put(r("2a")+1.95+i*.15, knock(rng.uniform(190, 330), .22), rng.uniform(.16, .3), rng.uniform(-.5, .4))
ev(r("2a")+1.75, 2, "Les treize colonies se soulèvent une à une", "chocs de bois feutrés")
put(e("2b")-1.5, fade(air(2.1, 150, 1300), .5, .3), .4); ev(e("2b")-.7, 2, "Plongée dans la carte", "souffle")
# --- 3-4. mer
a, b = S[3]-.5, S[5]+.6
y = sea(b-a); g = np.interp(np.arange(len(y))/SR+a, [a, S[3]+1, S[4], S[4]+1.2, r("4b"), S[5]-.6, b], [0, .62, .62, .95, .85, .6, 0]); s = int(a*SR); bus[s:s+len(y)] += (y*g[:, None]*.62)[:N-s]
ev(S[3], 3, "Port marocain, passage sous l'arche", "vagues, vent maritime")
w = wind(b-a); put(a, fade(w, 1.2, 1.2)*np.interp(np.arange(len(w))/SR+a, [a, S[4], S[4]+1.5, b], [.6, .7, 1.1, .8]), .34, .3*np.sin(np.arange(len(w))/SR*.4))
for t, d, f, g, p in ((S[3]+2.3, .9, 30, .17, .4), (S[3]+4.9, 1.3, 26, .2, -.3), (S[4]+.4, 1.2, 28, .3, -.2), (S[4]+3.1, .8, 34, .22, .35), (r("4c")+.6, 1.4, 25, .24, .1), (r("4c")+3.2, .9, 32, .18, -.3)): put(t, creak(d, f, f*1.7), g, p)
ev(S[3]+4.9, 3, "Navires à quai", "bois du navire")
ev(S[4], 4, "La carte marine devient océan", "vagues, bois du navire")
put(S[4]+.1, fade(paper(1.0, 110), .1, .6), .28)
put(r("4a")+1.25, deep(.35, 38, 3), .66); ev(r("4a")+.1, 4, "20 DÉCEMBRE 1777", "impact grave")
put(r("4b")-.1, creak(3.2, 15, 34, (95, 170, 310, 620), .5), .62); put(r("4b")-.2, knock(75, .7), .8); put(r("4b")+3.0, knock(62, .9), .8); put(r("4b")+3.0, deep(.3, 36, 2), .4)
ev(r("4b")-.15, 4, "Les portes s'ouvrent", "grincement de gonds, choc de bois"); ev(r("4b")+1.75, 4, "OUVERTURE DES PORTS MAROCAINS", "—"); ev(r("4c")+2.2, 4, "Le navire passe la porte", "vagues")
# --- 5. traité
put(S[5]-.1, fade(paper(2.6, 230), .1, .7), .72, .1); ev(S[5], 5, "Le parchemin se déroule", "papier")
put(r("5a")+.45, deep(.2, 45, 2), .42); ev(r("5a")+.35, 5, "1786", "impact grave")
q = r("5b")-1.3-(S[5]+1.7); put(S[5]+1.75, fade(quill(q), .1, .2), .34, np.linspace(-.25, .3, int(q*SR))); ev(S[5]+1.7, 5, "La plume écrit", "plume sur le papier")
ev(r("5a")+2.7, 5, "PAIX ET AMITIÉ", "—")
h = r("5b")+1.35; t = tt(.6)
put(h-.03, deep(.5, 58, 1.0), .5); put(h, filt(white(.6), [250, 1500], "bp")*np.exp(-t*11)*slow(.6, 40, .2, 1), .4); put(h, knock(150, .4), .5); ev(h, 5, "Le sceau s'imprime dans la cire", "choc mat, cire écrasée")
put(h+.78, filt(white(.3), [700, 3200], "bp")*np.exp(-tt(.3)*20)*slow(.3, 90), .22); ev(h+.75, 5, "Le sceau se retire", "décollement de la cire")
# --- 6. galerie
put(S[6]-.2, fade(wind(END[6]-S[6]+.8), .8, .9), .15); ev(S[6], 6, "Traversée des arches, 1777 puis 1786", "air léger")
for t, p in ((S[6]+.75, -.2), (S[6]+1.95, .2)): put(t-.45, fade(air(.9, 170, 1100), .1, .2), .34, p)
put(r("6a")+.55, deep(.25, 43, 2.2), .45); ev(r("6a")+.45, 6, "1821 — maison de Tanger", "impact grave"); put(r("6a")+1.45, knock(240, .3), .4, -.4)
put(r("6b")-.75, fade(air(1.2, 170, 1100), .2, .3), .3); put(r("6b")+.55, deep(.25, 40, 2.4), .45); ev(r("6b")+.45, 6, "1836", "impact grave")
put(r("6b")+1.2, fade(paper(1.4, 150), .1, .4), .34, .35); put(r("6b")+1.7, fade(quill(1.7), .1, .2), .16, .35); ev(r("6b")+1.2, 6, "Le traité renouvelé se déroule", "papier, plume")
# --- 7. globe
put(S[7]-.4, fade(air(2.4, 130, 900), .4, .6), .4); put(S[7], fade(wind(DUR-S[7]), .8, 1.2), .11); ev(S[7], 7, "Retour au globe, départ du Maroc", "souffle")
put(S[7]+1.9, fade(air(2.5, 300, 2600), .4, .7), .2, np.linspace(.6, -.6, int(2.5*SR))); ev(S[7]+1.9, 7, "Le fil d'or traverse l'Atlantique", "souffle")
put(r("7b")+.5, deep(.25, 38, 3), .55); ev(r("7b")+.35, 7, "UNE AMITIÉ QUI TRAVERSE LES SIÈCLES", "impact grave")

ir = rng.standard_normal((int(1.8*SR), 2))*np.exp(-tt(1.8)*3.6)[:, None]; ir /= np.sqrt((ir**2).sum(0))
wet = np.stack([filt(fftconvolve(bus[:, c], ir[:, c])[:N], [120, 3800], "bp") for c in (0, 1)], 1)
mix = bus + .2*wet
v, _ = sf.read(ROOT/"public/morocco-1777/voix.wav"); env = sosfiltfilt(butter(1, 3, "lp", fs=SR, output="sos"), np.abs(v)); env = np.pad(env, (0, max(0, N-len(env))))[:N]
mix *= (1-.42*np.clip(env/.05, 0, 1))[:, None]            # s'efface sous la voix
mix = np.tanh(mix*.62)*.46; k = int(.6*SR); mix[-k:] *= np.linspace(1, 0, k)[:, None]
sf.write(ROOT/"public/morocco-1777/bruitages.wav", mix, SR, subtype="PCM_24")
for l in T["lines"]: events.append(dict(time=l["start"], scene=l["scene"], visual=f"Voix {l['id']} : {l['text']}", sound="narration"))
(ROOT/"src/morocco-1777/events.json").write_text(json.dumps(dict(duration=DUR, scenes=[dict(scene=n, start=round(S[n], 3), end=round(END[n], 3)) for n in S], events=sorted(events, key=lambda x: x["time"])), ensure_ascii=False, indent=2)+"\n")
print({n: round(x, 2) for n, x in S.items()}, "crête", np.abs(mix).max().round(2))
