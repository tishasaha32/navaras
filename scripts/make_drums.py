"""Tabla and mridangam strokes for the website's tāla metronome, from CC0 Freesound recordings
(downloaded with the user's OK on 2026-12-10), built the same way as the Teentaal & Adi Talam video:
  tabla: mmiron "tabla bols" pack - na (130421), tun (130416), ghe_2 (130405), ke (130413), te (130429),
         te_middlefinger (130415), re (130427)
  mridangam: ajaysm - "Mridangam Jati" (194579), "Mridangam-Tishra" (176272), "Mridangam-Khanda" (176276)
Writes WAVs to OUT; they're converted to mp3 afterwards."""
import os, sys, json, wave, numpy as np
D, OUT = sys.argv[1], sys.argv[2]
SR = 44100
def load(p):
    w = wave.open(p); return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
def write(path, x):
    w = wave.open(path, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()
def save_peak(name, x, peak_db):
    write(os.path.join(OUT, 'tabla', name + '.wav'), x / (np.abs(x).max() + 1e-12) * 10 ** (peak_db / 20))
def fade(x, out_s=0.25, in_s=0.002):
    x = x.copy(); n_in = int(in_s * SR); n_out = min(len(x) // 2, int(out_s * SR))
    x[:n_in] *= np.linspace(0, 1, n_in); x[-n_out:] *= np.linspace(1, 0, n_out) ** 2; return x
def trim_onset(x, thr=0.02):
    i = int(np.argmax(np.abs(x) > thr * np.abs(x).max())); return x[max(0, i - int(0.002 * SR)):]
def mix(*xs):
    n = max(len(x) for x in xs); y = np.zeros(n)
    for x in xs: y[:len(x)] += x
    return y
N_ = lambda x: x / (np.abs(x).max() + 1e-12)

# ---------- tabla (natural pitch, as recorded) ----------
na = trim_onset(load(f'{D}/tb_na.wav'))
tun = trim_onset(load(f'{D}/tb_tun.wav'))[:int(1.2 * SR)]
ghe = trim_onset(load(f'{D}/tb_ghe2.wav'))[:int(1.1 * SR)]
save_peak('dha', fade(mix(N_(na), 0.85 * N_(ghe)), 0.4), -6)    # dhā = nā + ghe together
save_peak('dhin', fade(mix(N_(tun), 0.85 * N_(ghe)), 0.4), -6)  # dhin = tun + ghe
save_peak('tin', fade(tun, 0.45), -7)                           # khālī: no bass
save_peak('tun', fade(tun, 0.45), -7)
save_peak('na', fade(na, 0.3), -7)
save_peak('ge', fade(ghe, 0.4), -6)
ke = trim_onset(load(f'{D}/tb_ke.wav'))
save_peak('ke', fade(ke, 0.01), -8)
save_peak('kat', fade(ke, 0.01), -7)
save_peak('ti', fade(trim_onset(load(f'{D}/tb_te_mid.wav')), 0.08), -3)  # tirakiṭa: ti ra ke te
save_peak('ra', fade(trim_onset(load(f'{D}/tb_re.wav')), 0.08), -3)
save_peak('te', fade(trim_onset(load(f'{D}/tb_te.wav')), 0.06), -5)

# ---------- mridangam: clean single strokes cut from the solo recordings ----------
hop = int(0.005 * SR)
cands = []
for src in ['md_jati', 'md_tishra', 'md_khanda']:
    a = load(f'{D}/{src}.wav')
    env = np.array([np.sqrt((a[i:i + hop] ** 2).mean()) + 1e-9 for i in range(0, len(a) - hop, hop)]); db = 20 * np.log10(env)
    peak = db.max(); ons = []
    for i in range(6, len(db)):  # a jump of more than 9 dB within 30 ms
        if db[i] - db[i - 6:i].min() > 9 and db[i] > peak - 30 and (not ons or i - ons[-1] > 12): ons.append(i)
    for k, i in enumerate(ons):
        j = ons[k + 1] if k + 1 < len(ons) else len(db)
        pk = i + int(np.argmax(db[i:min(j, i + 10)]))
        start = max(0, i - 2) * hop; end = (j - 3) * hop
        x = a[start:end]
        if len(x) < 0.15 * SR: continue
        L = min(8192, len(x)); X = np.abs(np.fft.rfft(x[:L] * np.hanning(L))) ** 2; f = np.fft.rfftfreq(L, 1 / SR)
        tot = X.sum() + 1e-12
        rel = lambda t0, t1: db[pk + int(t0 / 0.005): pk + int(t1 / 0.005)].mean() - db[pk] if pk + int(t1 / 0.005) < j else -60
        cands.append(dict(src=src, t=round(start / SR, 3), dur=round(len(x) / SR, 3), pk=round(float(db[pk]), 1),
                          bass=float(X[(f > 40) & (f < 160)].sum() / tot), cen=float((f * X).sum() / tot),
                          d15=float(rel(0.10, 0.15)), d30=float(rel(0.25, 0.30))))
loud = [c for c in cands if c['pk'] > -32]
bass = [c for c in loud if c['bass'] > 0.35 and c['dur'] >= 0.25]
right = [c for c in loud if c['bass'] < 0.2]
ringing = sorted([c for c in right if c['dur'] >= 0.25 and c['d15'] > -16], key=lambda c: c['cen'])
dry = sorted([c for c in right if c['d15'] < -20], key=lambda c: c['d15'])
third = max(1, len(ringing) // 3)
pick = {
    'tham': min(bass, key=lambda c: c['d15']),                      # bass that stops quickly
    'dheem': max(bass, key=lambda c: c['d30'] + 10 * c['dur']),     # bass that keeps ringing
    'ka': (dry or sorted(right, key=lambda c: c['d15']))[0],         # driest slap
    'dhi': max(ringing[:third], key=lambda c: c['dur'] + c['pk'] / 40),           # darker ring
    'nam': max(ringing[third:2 * third], key=lambda c: c['dur'] + c['pk'] / 40),
    'chapu': max(ringing[2 * third:], key=lambda c: c['dur'] + c['pk'] / 40),     # brightest ring
}
print('mridangam: strokes', len(cands), 'bass', len(bass), 'ringing', len(ringing), 'dry', len(dry))
for k, c in pick.items():
    a = load(f"{D}/{c['src']}.wav")
    x = a[int(c['t'] * SR):int((c['t'] + min(c['dur'], 0.9)) * SR)]
    e = np.array([np.sqrt((x[i:i + 220] ** 2).mean()) for i in range(0, len(x) - 220, 110)])
    first = int(np.argmax(e > e.max() * 10 ** (-15 / 20)))  # start 5 ms before the hit
    x = fade(x[max(0, first * 110 - int(0.005 * SR)):], 0.08)
    # level by body loudness (first 100 ms) and soft-limit peaks at -1.5 dBFS
    x = x / (np.sqrt((x[:int(0.1 * SR)] ** 2).mean()) + 1e-12) * 10 ** (-14.0 / 20)
    ceil = 10 ** (-1.5 / 20); x = ceil * np.tanh(x / ceil)
    write(os.path.join(OUT, 'mridangam', k + '.wav'), x)
    print(f"  {k:6} {c['src']:10} t={c['t']:7.2f} dur={len(x)/SR:.2f}s bass={c['bass']:.2f} cen={c['cen']:5.0f}")
