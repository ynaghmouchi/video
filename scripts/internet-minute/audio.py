"""Bande-son de « Une minute sur Internet » : voix (Piper fr_FR-tom), musique, bruitages.

  pip install "sherpa-onnx==1.12.29" soundfile numpy scipy
  python audio.py <dossier vits-piper-fr_FR-tom-medium>
Écrit public/internet-minute/mix.wav et src/internet-minute/timing.json
"""
import sys, json, pathlib
import numpy as np, sherpa_onnx as so, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly
from lines import L

ROOT = pathlib.Path(__file__).resolve().parents[2]
SR, DUR, SPEED = 44100, 45.7, 1.07
LEAD, IN_GAP, SCENE_GAP = 0.75, 0.2, 0.62
N = int(SR * DUR)
rng = np.random.default_rng(7)

# ---------- voix
d = sys.argv[1].rstrip("/") + "/"
tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(vits=so.OfflineTtsVitsModelConfig(
    model=d + "fr_FR-tom-medium.onnx", tokens=d + "tokens.txt", data_dir=d + "espeak-ng-data"), num_threads=4)))
voice, cues, pos, prev = np.zeros(N), {}, LEAD, None
for k, x in L:
    a = tts.generate(x, sid=0, speed=SPEED)
    y = np.array(a.samples)
    assert a.sample_rate == SR
    i = np.where(np.abs(y) > .012 * np.abs(y).max())[0]
    y = y[max(0, i[0] - 500):i[-1] + 1800]
    y[-400:] *= np.linspace(1, 0, 400)
    if prev:
        pos += SCENE_GAP if prev != k[0] else IN_GAP
    if k == "6c": pos += .25
    s = int(pos * SR); assert s + len(y) < N, "voix trop longue"
    voice[s:s + len(y)] += y / np.sqrt(np.mean(y ** 2)) * .11
    cues[k] = dict(s=round(pos, 3), e=round(pos + len(y) / SR, 3))
    pos += len(y) / SR; prev = k[0]
voice = sosfilt(butter(2, 75, "hp", fs=SR, output="sos"), voice)
print("fin de la voix", round(pos, 2)); print(cues)
(ROOT / "src/internet-minute/timing.json").write_text(json.dumps(cues, indent=2) + "\n")
S = lambda k: cues[k]["s"]
E_ = lambda k: cues[k]["e"]

# ---------- outils
mus, fx = np.zeros((N, 2)), np.zeros((N, 2))
def put(bus, t, y, g=1., pan=0.):
    s = int(t * SR)
    if s >= N or s < 0: return
    y = y[:N - s]
    bus[s:s + len(y), 0] += y * g * np.sqrt((1 - pan) / 2) * 1.414
    bus[s:s + len(y), 1] += y * g * np.sqrt((1 + pan) / 2) * 1.414
T = lambda n: np.arange(int(n * SR)) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def filt(y, f, kind): return sosfilt(butter(2, f, kind, fs=SR, output="sos"), y)
def pluck(m, l=.5):
    t = T(l); f = hz(m)
    return (np.sin(2*np.pi*f*t) + .35*np.sin(4*np.pi*f*t)*np.exp(-t*9) + .12*np.sin(8*np.pi*f*t)*np.exp(-t*20)) * np.exp(-t*7) * np.minimum(t/.003, 1)
def bass(m, l=.45):
    t = T(l); f = hz(m)
    return (np.sin(2*np.pi*f*t) + .3*np.sin(4*np.pi*f*t)) * np.exp(-t*5) * np.minimum(t/.006, 1)
def pad(ms, l):
    t = T(l); y = sum(np.sin(2*np.pi*hz(m)*t + p) + .5*np.sin(2*np.pi*hz(m)*1.004*t) for p, m in enumerate(ms))
    return y * np.minimum(t/.4, 1) * np.minimum((l - t)/.4, 1) / len(ms)
def kick():
    t = T(.3); return np.sin(2*np.pi*(48*t + 5*(1-np.exp(-t*28)))) * np.exp(-t*13)
def tick(f=2300):
    t = T(.06); return (np.sin(2*np.pi*f*t) + .5*rng.standard_normal(len(t))) * np.exp(-t*130)
def pop(f=600):
    t = T(.12); return np.sin(2*np.pi*(f*t + f*1.2*t*t*4)) * np.exp(-t*38)
def whoosh(l=.8):
    n = rng.standard_normal(int(l*SR)); u = np.linspace(0, 1, len(n))
    lo, hi = filt(n, 700, "lp"), filt(n, [900, 4500], "bp")
    return (lo*(1-u) + hi*u) * np.sin(np.pi*u**1.4)**2
def thud():
    t = T(.7); return np.sin(2*np.pi*(42*t + 4*(1-np.exp(-t*18))))*np.exp(-t*6) + .3*filt(rng.standard_normal(len(t)), 500, "lp")*np.exp(-t*25)

# ---------- musique : 120 bpm, une seconde = deux temps, donc le tic tombe sur la pulsation
STOP = S("6c")                      # tout s'arrête : « cette minute n'a pas existé »
chords = [[57,60,64,67],[53,57,60,64],[48,55,60,64],[55,59,62,67]]
g0 = S("2a") - .4
for b in range(int(STOP * 4)):
    t = b / 4; ch = chords[int(t // 2) % 4]
    if b % 4 == 0: put(fx, t, tick(2300 if (b//4) % 2 else 1800), .11, .15 if (b//4) % 2 else -.15)
    if t < g0: continue
    dark = S("5a") - .3 < t < S("5b")          # respiration sur la question
    late = t > S("6a") - .3
    if b % 2 == 0 and not dark and not late: put(mus, t, kick(), .30)
    if b % 4 == 2 and not dark and not late: put(mus, t, filt(tick(5000), 3000, "hp"), .16)
    if b % 8 in (0, 3, 6) and not dark: put(mus, t, bass(ch[0]-12), .26)
    if not dark or b % 2 == 0:
        put(mus, t, pluck(ch[[0,2,1,3,2,1,3,2][b % 8]] + 12), .10 if not late else .07, .45*np.sin(b*1.7))
for k in range(int(STOP // 2) + 1):
    l = min(2.4, STOP - 2*k)
    if l > .9: put(mus, 2*k, pad([m for m in chords[k % 4]], l), .075)

# ---------- bruitages, calés sur les mêmes repères que l'image
for k in "23456": put(fx, S(k + "a") - .62, whoosh(.85), .16)
for i in range(12): put(fx, i*.05, tick(2600 + i*60), .05)
for i in range(10): put(fx, S("2a") + .05 + i*.055, tick(3400 + 300*(i % 3)), .10, .1)
for i in range(10): put(fx, S("3b") + .1 + i*.06, pop(420 + i*45), .09, -.5 + i/9)
put(fx, S("4a") + .35, thud(), .5)
put(fx, S("4b"), pop(380), .14)
for i in range(14): put(fx, S("4b") + 1.95 + 1.1*(i/13)**.7, pop(500 + i*70), .06, rng.uniform(-.6, .6))
for i in range(20): put(fx, S("5a") - .1 + i*.035, pop(500 + 25*i), .035, -.4 + .8*i/19)
for i in range(17): put(fx, S("5b") + .95 + i*.035, pop(700 + 40*i), .05, -.3)
for i in range(20): put(fx, S("5c") + .05 + i*.045, pop(300 + 8*i), .05, rng.uniform(-.5, .5))
for i in range(30): put(fx, S("6a") + .7 + i*.055, tick(1700 + 30*i), .045, np.sin(i/30*4.6)*.6)
put(fx, S("6b") + .3, pop(260), .16)
put(fx, STOP, thud(), .22)

# réverbération légère, ducking, mastering
ir = rng.standard_normal((int(1.6*SR), 2)) * np.exp(-T(1.6)*4.2)[:, None]; ir /= np.sqrt((ir**2).sum(0))
from scipy.signal import fftconvolve
wet = np.stack([filt(fftconvolve(mus[:, c] + .7*fx[:, c], ir[:, c])[:N], 3500, "lp") for c in (0, 1)], 1)
env = filt(np.abs(voice), 5, "lp"); duck = 1 - .5*np.clip(env/.05, 0, 1)
bed = (mus + .16*wet) * duck[:, None] + fx * (1 - .35*np.clip(env/.05, 0, 1))[:, None]
mix = bed*.8 + voice[:, None]*1.45
mix[-int(.25*SR):] *= np.linspace(1, 0, int(.25*SR))[:, None]
mix = np.tanh(mix*1.15); mix *= .63/np.abs(mix).max()
sf.write(ROOT / "public/internet-minute/mix.wav", mix, SR, subtype="PCM_16")
