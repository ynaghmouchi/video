"""Voix off : Supertonic 3 (fr), plusieurs prises par passage, la meilleure est retenue.

  pip install sherpa-onnx==2.0.4 soundfile numpy scipy
  python voice.py <dossier supertonic-3> <dossier sherpa-onnx-whisper-small>
Écrit public/morocco-1777/voix.wav et src/morocco-1777/timing.json
"""
import sys, re, json, difflib, pathlib
from concurrent.futures import ThreadPoolExecutor
import numpy as np, sherpa_onnx as so, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly
from narration import N, TAIL
ROOT = pathlib.Path(__file__).resolve().parents[2]
TTS, ASR = (pathlib.Path(p) for p in sys.argv[1:3])
SID, SR = 9, 48000
f = lambda n: str(TTS / n)
def engine():
    return so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(num_threads=1, supertonic=so.OfflineTtsSupertonicModelConfig(
        duration_predictor=f("duration_predictor.int8.onnx"), text_encoder=f("text_encoder.int8.onnx"),
        vector_estimator=f("vector_estimator.int8.onnx"), vocoder=f("vocoder.int8.onnx"), tts_json=f("tts.json"),
        unicode_indexer=f("unicode_indexer.bin"), voice_style=f("voice.bin")))))
def listener():
    return so.OfflineRecognizer.from_whisper(encoder=str(ASR/"small-encoder.int8.onnx"), decoder=str(ASR/"small-decoder.int8.onnx"),
        tokens=str(ASR/"small-tokens.txt"), language="fr", num_threads=1)
words = lambda x: re.sub(r"[^a-z0-9àâéèêëîïôùûç ]", " ", x.lower().replace("iii", "3").replace("trois", "3").replace("treize", "13")).split()
def liveliness(y, sr):
    y = resample_poly(y, 160, 441) if sr == 44100 else y; o = []
    for i in range(0, len(y) - 1024, 256):
        w = y[i:i+1024] - y[i:i+1024].mean()
        if np.sqrt((w**2).mean()) < .02: continue
        a = np.correlate(w, w, "full")[1023:]; k = np.argmax(a[40:230]) + 40
        if a[k] > .45*a[0]: o.append(16000/k)
    v = 12*np.log2(np.array(o)/np.median(o)); return v[abs(v) < 12].std()
def takes(item):
    k, txt, sub, _, speed = item; tts, asr = engine(), listener(); best = None
    for ds, steps in ((0, 28), (0, 16), (.02, 20), (-.03, 24), (.04, 16), (-.05, 20)):
        g = so.GenerationConfig(); g.sid, g.speed, g.num_steps, g.extra = SID, speed + ds, steps, {"lang": "fr"}
        a = tts.generate(txt, g); y = np.array(a.samples, "f4")
        q = asr.create_stream(); q.accept_waveform(a.sample_rate, np.concatenate([y, np.zeros(20000, "f4")])); asr.decode_stream(q)
        r = difflib.SequenceMatcher(None, words(sub), words(q.result.text)).ratio(); v = liveliness(y, a.sample_rate)
        if best is None or r + .04*v > best[0]: best = (r + .04*v, r, v, y, a.sample_rate, q.result.text)
    return best
with ThreadPoolExecutor(4) as ex: res = list(ex.map(takes, N))
track, pos, cues = np.zeros(SR*120), 0., []
for (k, _, sub, gap, _), (_, r, v, y, sr, heard) in zip(N, res):
    y = resample_poly(y, 160, 147) if sr == 44100 else y
    i = np.where(np.abs(y) > .012*np.abs(y).max())[0]; y = y[max(0, i[0]-700):i[-1]+2600].copy()
    y[:300] *= np.linspace(0, 1, 300); y[-1800:] *= np.linspace(1, 0, 1800)**2
    y *= .1/np.sqrt((y[np.abs(y) > .01]**2).mean())
    pos += gap; s = int(pos*SR); track[s:s+len(y)] += y; e = pos + len(y)/SR
    cues.append(dict(id=k, scene=int(k[0]), text=sub, start=round(pos, 3), end=round(e, 3))); pos = e
    print(k, f"{r:.2f} {v:.1f} {len(y)/SR:.2f}s", heard)
dur = np.ceil((pos + TAIL)*60)/60
track = sosfilt(butter(2, 65, "hp", fs=SR, output="sos"), track[:int(round(dur*SR))])
# compression douce puis crête à -3 dB
env = np.sqrt(sosfilt(butter(1, 12, "lp", fs=SR, output="sos"), track**2).clip(1e-9)); track *= (np.maximum(env, .09)/.09)**-.35
track *= .7/np.abs(track).max()
sf.write(ROOT/"public/morocco-1777/voix.wav", track, SR, subtype="PCM_24")
(ROOT/"src/morocco-1777/timing.json").write_text(json.dumps(dict(duration=round(float(dur), 4), lines=cues), ensure_ascii=False, indent=2)+"\n")
print("durée", dur)
