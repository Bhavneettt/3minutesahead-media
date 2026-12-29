"""Original sound design for a part, driven by build/<id>/cues.json, mixed under the narration.

Usage: python3 sfx.py p9_part1  -> build/<id>/mix.wav
Every sound here is synthesised from scratch (no samples, no real metro chimes).
"""
import json, os, sys
import numpy as np
import soundfile as sf
from scipy import signal

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(9)


def N(d): return max(1, int(d * SR))
def tt(d): return np.arange(N(d)) / SR
def white(d): return rng.standard_normal(N(d))
def brown(d):
    x = np.cumsum(rng.standard_normal(N(d))); x = signal.sosfilt(signal.butter(1, 20, 'hp', fs=SR, output='sos'), x)
    return x / (np.abs(x).max() + 1e-9)
def filt(x, kind, f, order=2):
    return signal.sosfilt(signal.butter(order, f, kind, fs=SR, output='sos'), x)
def norm(x, g=1.0): return x / (np.abs(x).max() + 1e-9) * g
def adsr(d, a=0.01, r=0.1, curve=1.0):
    n = N(d); e = np.ones(n); na = min(n, N(a)); nr = min(n - na, N(r))
    e[:na] = np.linspace(0, 1, na) ** curve
    if nr > 0: e[n - nr:] = np.linspace(1, 0, nr) ** curve
    return e
def decay(d, tau): return np.exp(-tt(d) / tau)
def reverb(x, size=0.7, mix=0.3):
    ir = rng.standard_normal(N(size)) * np.exp(-tt(size) / (size / 5)); ir = filt(ir, 'lp', 5000); ir /= np.abs(ir).sum() ** 0.5 * 4
    y = signal.fftconvolve(x, ir)[:len(x) + N(size)]
    out = np.zeros(len(y)); out[:len(x)] = x * (1 - mix); return out + y * mix


class Bus:
    def __init__(self, dur):
        self.L = np.zeros(N(dur + 3)); self.R = np.zeros(N(dur + 3))
    def add(self, x, t, g=1.0, pan=0.0):
        i = N(t) if t > 0 else 0
        x = np.asarray(x)[: len(self.L) - i] * g
        self.L[i:i + len(x)] += x * np.sqrt(0.5 * (1 - pan)); self.R[i:i + len(x)] += x * np.sqrt(0.5 * (1 + pan))


# ------------------------------------------------------------------ sound makers
def s_static(d):
    x = filt(white(d), 'bp', [900, 9000]) * adsr(d, 0.002, d * 0.6)
    cr = (rng.random(N(d)) > 0.997) * rng.standard_normal(N(d)) * 4
    return norm(x + cr, 0.5)

def s_cut_soft(d=0.12):
    return norm(filt(white(0.12), 'bp', [300, 3000]) * decay(0.12, 0.02), 0.25)

def s_glitch(d):
    t = tt(d); sq = np.sign(np.sin(2 * np.pi * 118 * t)) * 0.5 + np.sign(np.sin(2 * np.pi * 1730 * t)) * 0.2
    gate = (np.floor(t * 40) % 2 == 0).astype(float)
    return norm((sq + filt(white(d), 'hp', 2000) * 0.6) * gate * adsr(d, 0.003, 0.03), 0.55)

def s_horn():
    d = 0.75; t = tt(d)
    x = sum(signal.sawtooth(2 * np.pi * f * t * (1 + 0.003 * np.sin(2 * np.pi * 5 * t))) for f in (277.2, 349.6))
    x = filt(x, 'lp', 1800) * adsr(d, 0.04, 0.25)
    return reverb(norm(x, 0.6), 1.6, 0.45)

def s_train_arrive(d):
    t = tt(d)
    # approach: far -> loud around 3.5-4.5s (passing the camera side), then idle once stopped at ~6.6s
    amp = np.interp(t, [0, 0.6, 2.5, 4.2, 6.0, 6.6, d], [0.15, 0.4, 0.85, 1.0, 0.55, 0.22, 0.12])
    rum = filt(brown(d), 'lp', 220) * 1.4 + filt(white(d), 'bp', [200, 1400]) * 0.25
    x = rum * amp
    # wheel clacks: pairs, rate falls as the train brakes
    speed = np.interp(t, [0, 3.0, 6.6], [30, 18, 0])
    pos = np.cumsum(speed) / SR
    k = np.floor(pos / 9.0)                          # one bogie pair per 9 m
    hits = np.where(np.diff(k, prepend=0) > 0)[0]
    clack = filt(white(0.05), 'bp', [400, 2500]) * decay(0.05, 0.008)
    for h in hits:
        for off in (0, 0.11):
            i = h + N(off)
            if i + len(clack) < len(x): x[i:i + len(clack)] += clack * 0.6 * amp[h]
    # brake squeal
    sq_t = t; f = 2350 + 160 * np.sin(2 * np.pi * 3.1 * sq_t) + 80 * np.sin(2 * np.pi * 11 * sq_t)
    sq = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.interp(t, [0, 3.8, 4.6, 6.2, 6.6], [0, 0, 0.16, 0.2, 0])
    x += sq
    # air brake release
    hiss = filt(white(1.4), 'hp', 2500) * decay(1.4, 0.35) * 0.35
    i = N(6.65); x[i:i + len(hiss)] += hiss[:len(x) - i]
    return reverb(norm(x, 0.9), 1.4, 0.35)

def s_train_depart(d):
    """Pulls away towards the camera: rumble and clacks build to a pass at the end."""
    t = tt(d)
    amp = np.interp(t, [0, 0.4, d * 0.7, d * 0.92, d], [0.12, 0.25, 0.75, 1.0, 0.6])
    x = (filt(brown(d), 'lp', 220) * 1.4 + filt(white(d), 'bp', [200, 1400]) * 0.3) * amp
    speed = np.interp(t, [0, d], [0, 34])
    pos = np.cumsum(speed) / SR
    k = np.floor(pos / 9.0)
    hits = np.where(np.diff(k, prepend=0) > 0)[0]
    clack = filt(white(0.05), 'bp', [400, 2500]) * decay(0.05, 0.008)
    for h in hits:
        for off in (0, 0.11):
            i = h + N(off)
            if i + len(clack) < len(x): x[i:i + len(clack)] += clack * 0.7 * amp[h]
    return reverb(norm(x, 0.9), 1.4, 0.3)

def s_bed_wind(d, lo=180, hi=900):
    t = tt(d); x = filt(white(d), 'bp', [lo, hi]) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.23 * t + 1) * np.sin(2 * np.pi * 0.07 * t))
    return norm(x, 0.35) * adsr(d, 0.3, 0.3)

def s_hum(d, base=50):
    t = tt(d)
    x = sum(np.sin(2 * np.pi * base * h * t) / h for h in (1, 2, 3, 4, 6)) * 0.4
    fan = filt(white(d), 'lp', 900) * 0.25
    return norm(x + fan, 0.3) * adsr(d, 0.05, 0.05)

def s_fluoro(d):
    t = tt(d); x = signal.sawtooth(2 * np.pi * 100 * t) * 0.3 + np.sin(2 * np.pi * 200 * t) * 0.2
    return norm(filt(x, 'bp', [90, 3000]), 0.12) * adsr(d, 0.05, 0.05)

def s_pen(d):
    t = tt(d); strokes = (np.sin(2 * np.pi * 3.7 * t + np.sin(2 * np.pi * 1.3 * t) * 2) > -0.2).astype(float)
    strokes = filt(strokes, 'lp', 30)
    x = filt(white(d), 'bp', [1800, 7000]) * strokes * (0.6 + 0.4 * rng.random(N(d)))
    return norm(x, 0.35)

def s_click(f=2400, g=0.4):
    d = 0.05; return norm(np.sin(2 * np.pi * f * tt(d)) * decay(d, 0.006) + filt(white(d), 'hp', 3000) * decay(d, 0.002), g)

def s_step(heavy=1.0):
    d = 0.25; t = tt(d)
    thump = np.sin(2 * np.pi * 70 * t) * decay(d, 0.03)
    scuff = filt(white(d), 'bp', [500, 4000]) * decay(d, 0.015)
    return norm(thump * heavy + scuff * 0.7, 0.5)

def s_footsteps(d, every=0.36):
    out = np.zeros(N(d + 0.3)); k = 0
    while k * every < d:
        st = s_step(0.8 + 0.4 * rng.random()); i = N(k * every + rng.random() * 0.02)
        out[i:i + len(st)] += st * (0.7 + 0.3 * rng.random()); k += 1
    return reverb(out, 1.2, 0.35)

def s_metal_hit(g=1.0):
    d = 0.9; t = tt(d); x = np.zeros(N(d))
    for f, tau in ((410, 0.25), (1133, 0.18), (1871, 0.12), (2954, 0.08), (4120, 0.05)):
        x += np.sin(2 * np.pi * f * (1 + 0.002 * rng.standard_normal()) * t) * np.exp(-t / tau) * (0.5 + 0.5 * rng.random())
    x += filt(white(d), 'hp', 1500) * decay(d, 0.01) * 2
    return norm(x, 0.5 * g)

def s_gate_rattle():
    out = np.zeros(N(1.4))
    for k, (dt, g) in enumerate([(0, 1), (0.07, 0.7), (0.16, 0.8), (0.25, 0.5), (0.36, 0.45), (0.5, 0.3)]):
        h = s_metal_hit(g); i = N(dt); out[i:i + len(h)] += h[:len(out) - i]
    return reverb(out, 1.8, 0.4)

def s_clock_tick():
    d = 0.08; t = tt(d)
    return norm(np.sin(2 * np.pi * 3100 * t) * decay(d, 0.01) + np.sin(2 * np.pi * 1200 * t) * decay(d, 0.02) * 0.6, 0.45)

def s_rewind(d):
    t = tt(d); f = 900 + 700 * np.sin(2 * np.pi * 9 * t) + 1400 * t / d
    chirp = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) * 0.25
    x = filt(chirp, 'bp', [500, 5000]) + filt(white(d), 'hp', 3000) * 0.3
    return norm(x * adsr(d, 0.02, 0.1), 0.45)

def s_whoosh_rev(d):
    x = filt(brown(d) + white(d) * 0.2, 'lp', 1800) * np.linspace(0, 1, N(d)) ** 2.5
    return norm(x, 0.8)

def s_bell(f, d=1.3):
    t = tt(d)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.5) + 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t / 0.18) + 0.2 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t / 0.07)
    return x * adsr(d, 0.004, 0.05)

def s_chime():
    out = np.zeros(N(2.4))
    for k, f in enumerate((733, 617, 466)):        # original, deliberately slightly "off" interval set
        b = s_bell(f * (1 + 0.004 * (k - 1))); i = N(k * 0.36); out[i:i + len(b)] += b
    return reverb(norm(out, 0.45), 1.6, 0.4)

def s_door_open():
    d = 1.3; hiss = filt(white(d), 'bp', [2000, 9000]) * np.interp(tt(d), [0, 0.05, 0.4, 1.3], [0, 1, 0.5, 0])
    slide = filt(brown(d), 'lp', 400) * np.interp(tt(d), [0, 0.2, 1.0, 1.2, 1.3], [0, 1, 1, 0.3, 0]) * 0.8
    thunk = np.zeros(N(d)); th = s_step(1.4); i = N(1.05); thunk[i:i + len(th)] += th[:len(thunk) - i]
    return reverb(norm(hiss * 0.6 + slide + thunk * 0.7, 0.6), 1.4, 0.35)

def s_servo(d, f0=180, f1=260):
    t = tt(d); f = np.interp(t, [0, d], [f0, f1])
    x = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) * (0.7 + 0.3 * np.sin(2 * np.pi * 31 * t))
    return norm(filt(x, 'bp', [150, 2500]) * adsr(d, 0.05, 0.15), 0.25)

def s_boom(d=3.0, f0=90, f1=32):
    t = tt(d); f = np.interp(t, [0, 0.4, d], [f0, f1 + 10, f1])
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * decay(d, 0.9)
    x += filt(white(d), 'lp', 600) * decay(d, 0.08) * 0.8
    return reverb(norm(x, 0.95), 2.5, 0.35)

def s_chair():
    d = 0.7; x = filt(brown(d), 'bp', [200, 1500]) * np.interp(tt(d), [0, 0.1, 0.5, 0.7], [0, 1, 0.6, 0]) * (0.7 + 0.3 * np.sin(2 * np.pi * 23 * tt(d)))
    return norm(x, 0.4)

def s_clatter():
    out = np.zeros(N(1.6))
    for dt, g, f in ((0.0, 1.0, 1), (0.21, 0.55, 1.1), (0.31, 0.3, 0.95), (0.37, 0.15, 1.05)):
        d = 0.5; t = tt(d); x = np.zeros(N(d))
        for p, tau in ((620, 0.06), (1090, 0.04), (1730, 0.03), (2810, 0.02)):
            x += np.sin(2 * np.pi * p * f * t) * np.exp(-t / tau)
        x += filt(white(d), 'bp', [800, 6000]) * decay(d, 0.006) * 3
        i = N(dt); out[i:i + N(d)] += x * g
    return reverb(norm(out, 0.75), 2.2, 0.45)

def s_buzz(d):
    t = tt(d); x = signal.sawtooth(2 * np.pi * 100 * t) * ((rng.random(N(d)) > 0.4).astype(float))
    x = filt(filt(x, 'lp', 60) * 0 + x, 'bp', [100, 4000])
    gate = np.repeat((rng.random(int(d * 24) + 2) > 0.45).astype(float), SR // 24)[:N(d)]
    return norm(x * gate, 0.3)

def s_drone(d, end_swell=None):
    t = tt(d)
    x = (np.sin(2 * np.pi * 55 * t) + 0.7 * np.sin(2 * np.pi * 55.4 * t + 1) + 0.4 * np.sin(2 * np.pi * 77.8 * t)) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.11 * t))
    x += filt(white(d), 'bp', [60, 300]) * 0.5
    env = np.ones(N(d)) * 0.55
    if end_swell: env *= np.interp(t, [0, end_swell - 3, end_swell, d], [1, 1, 1.9, 1.2])
    return norm(x, 0.22) * env * adsr(d, 0.5, 1.0)

def s_sting():
    d = 3.6; t = tt(d)
    boom = s_boom(3.0, 70, 28)
    cl = sum(signal.sawtooth(2 * np.pi * f * t) for f in (233.1, 246.9, 329.6, 349.2)) * np.exp(-t / 1.1)
    cl = filt(cl, 'lp', 2200) * 0.25
    out = np.zeros(len(boom) + N(1)); out[:len(boom)] += boom; out[:len(cl)] += reverb(cl, 1.5, 0.5)[:len(cl)]
    return out

def s_riser(d=1.8):
    x = filt(white(d), 'bp', [400, 6000]) * np.linspace(0, 1, N(d)) ** 3
    return norm(x, 0.45)


# ---- Part 2 additions
def s_gate_roll(d):
    t = tt(d); x = np.zeros(N(d))
    rate = np.interp(t, [0, 0.3, d - 0.3, d], [6, 22, 22, 4])        # lattice slats passing the drum
    ph = np.cumsum(rate) / SR; hits = np.where(np.diff(np.floor(ph), prepend=0) > 0)[0]
    for h in hits:
        m = s_metal_hit(0.25 + 0.2 * rng.random())[:N(0.25)]
        x[h:h + len(m)] += m[:len(x) - h]
    motor = filt(signal.sawtooth(2 * np.pi * 95 * t), 'bp', [80, 900]) * 0.25 * adsr(d, 0.1, 0.2)
    return reverb(norm(x + motor, 0.7), 1.6, 0.4)

def s_warn_beep(d, period=0.8):
    out = np.zeros(N(d + 0.3)); k = 0
    while k * period < d:
        bd = 0.18; tb = tt(bd); bp = np.sign(np.sin(2 * np.pi * 1450 * tb)) * adsr(bd, 0.005, 0.02)
        i = N(k * period); out[i:i + N(bd)] += filt(bp, 'lp', 4000) * 0.4; k += 1
    return reverb(out, 1.5, 0.45)

def s_board_flip(d):
    t = tt(d); x = np.zeros(N(d))
    for k in range(int(d * 70)):
        i = int(rng.random() * (N(d) - 400)); c = s_click(900 + rng.random() * 2500, 0.3); x[i:i + len(c)] += c[:len(x) - i]
    buzz = filt(signal.sawtooth(2 * np.pi * 120 * t), 'bp', [100, 3000]) * 0.15 * (rng.random(N(d)) > 0.3)
    return norm(x + buzz, 0.5)

def s_board_hum(d):
    t = tt(d); return norm(filt(signal.sawtooth(2 * np.pi * 100 * t), 'bp', [200, 2500]) + filt(white(d), 'bp', [3000, 6000]) * 0.3, 0.1) * adsr(d, 0.1, 0.1)

def s_heartbeat(d, bpm0=60, bpm1=100):
    out = np.zeros(N(d + 1)); t = 0.0
    while t < d:
        bpm = bpm0 + (bpm1 - bpm0) * (t / d) ** 1.5
        for off, g in ((0, 1.0), (0.16, 0.7)):
            bd = 0.18; tb = tt(bd); beat = np.sin(2 * np.pi * 48 * tb) * np.exp(-tb / 0.05) + np.sin(2 * np.pi * 95 * tb) * np.exp(-tb / 0.02) * 0.4
            i = N(t + off); out[i:i + N(bd)] += beat * g
        t += 60.0 / bpm
    return norm(filt(out, 'lp', 300), 0.8) * np.interp(np.arange(len(out)) / SR, [0, 1.5, d], [0.2, 0.6, 1.0])

def s_whoosh(d=0.4):
    x = filt(white(d), 'bp', [300, 3000]) * np.sin(np.linspace(0, np.pi, N(d))) ** 2
    return norm(x, 0.45)

def s_watch_beep():
    d = 0.09; return norm(np.sin(2 * np.pi * 4000 * tt(d)) * adsr(d, 0.002, 0.01), 0.35)

def s_clock_jump():
    d = 0.6; t = tt(d)
    x = np.sin(2 * np.pi * 180 * t) * np.exp(-t / 0.06) + s_metal_hit(0.5)[:N(d)] * 0.5 + filt(white(d), 'bp', [500, 3000]) * np.exp(-t / 0.01)
    return reverb(norm(x, 0.8), 1.8, 0.4)

def s_breath(d):
    out = np.zeros(N(d + 1)); t = 0.0; k = 0
    while t < d:
        per = max(0.55, 1.3 - 0.7 * t / d)
        for off, dur, lo, hi, g in ((0, per * 0.45, 400, 2400, 1.0), (per * 0.5, per * 0.42, 300, 1800, 0.7)):
            seg = filt(white(dur), 'bp', [lo, hi]) * np.sin(np.linspace(0, np.pi, N(dur))) ** 1.5 * g
            i = N(t + off); out[i:i + len(seg)] += seg[:len(out) - i]
        t += per; k += 1
    return norm(out, 0.35) * np.interp(np.arange(len(out)) / SR, [0, d], [0.5, 1.0])

def s_relay(g=1.0):
    d = 0.9; t = tt(d)
    thunk = np.sin(2 * np.pi * 90 * t) * np.exp(-t / 0.04) + filt(white(d), 'bp', [200, 1500]) * np.exp(-t / 0.015)
    hum = filt(signal.sawtooth(2 * np.pi * 100 * t), 'bp', [100, 1200]) * np.interp(t, [0, 0.05, 0.9], [0, 0.25, 0.08])
    x = norm(thunk + hum, 1.0)
    x = filt(x, 'lp', 900 + 3000 * g)
    return reverb(x, 2.2, 0.55 - 0.25 * g)

def s_wind_gust(d):
    x = filt(brown(d) + white(d) * 0.3, 'bp', [80, 1500]) * np.interp(tt(d), [0, d * 0.35, d], [0, 1, 0])
    return norm(x, 0.8)

def s_power_down():
    d = 1.6; t = tt(d)
    f = np.interp(t, [0, d], [120, 30]); x = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.5)
    clunk = np.sin(2 * np.pi * 70 * t) * np.exp(-t / 0.08) * 1.5
    return reverb(norm(filt(x, 'lp', 1500) + clunk, 0.8), 2.5, 0.4)

def s_echo(voice, src0, src1, delays):
    seg = voice[N(src0):N(src1)]
    out = np.zeros(N(src1 - src0 + max(delays) + 3))
    for k, dl in enumerate(delays):
        e = seg if k == 0 else signal.resample_poly(seg, 26, 25)    # the second echo comes back slightly lower
        e = filt(filt(e, 'lp', 2600 - 900 * k), 'hp', 250)
        e = reverb(e, 2.4, 0.65) * (0.55 if k == 0 else 0.42)
        i = N(dl); out[i:i + len(e)] += e[:len(out) - i]
    return out


# ---- Pump 7 additions
def s_crickets(d):
    t = tt(d); out = np.zeros(N(d))
    for f, rate, ph, g in ((4350, 2.1, 0.0, 1.0), (4720, 1.7, 0.4, 0.7), (3980, 2.6, 0.75, 0.5)):
        trill = 0.5 + 0.5 * np.sin(2 * np.pi * 38 * t + ph * 9)
        chirp = np.clip(np.sin(2 * np.pi * rate * (t + ph)) * 3 - 0.6, 0, 1)
        out += np.sin(2 * np.pi * f * t) * trill * chirp * g * (0.7 + 0.3 * np.sin(2 * np.pi * 0.17 * t + ph * 6))
    return norm(out, 0.12) * adsr(d, 0.4, 0.15)

def s_engine(d, f0, f1):
    """A small petrol engine: firing pulses, exhaust body and a little valve tick."""
    t = tt(d); f = np.interp(t, [0, d], [f0, f1]) * (1 + 0.012 * np.sin(2 * np.pi * 1.7 * t) + 0.006 * np.sin(2 * np.pi * 5.3 * t))
    ph = np.cumsum(f) / SR
    x = signal.sawtooth(2 * np.pi * ph) * 0.5 + np.sin(2 * np.pi * ph * 0.5) * 0.7 + np.sin(2 * np.pi * ph * 2) * 0.25
    x = filt(x, 'lp', 420) + filt(white(d), 'bp', [120, 900]) * (0.12 + 0.1 * (np.sin(2 * np.pi * ph) > 0.6))
    tick = filt(white(d), 'bp', [2500, 6000]) * (np.sin(2 * np.pi * ph * 0.5) > 0.96) * 0.35
    return x + tick

def s_car_roll(d):
    t = tt(d); x = s_engine(d, 46, 27) * np.interp(t, [0, d * 0.6, d], [0.9, 1.0, 0.6])
    tyre = filt(white(d), 'bp', [250, 1800]) * np.interp(t, [0, d * 0.75, d * 0.95, d], [0.5, 0.35, 0.0, 0.0])
    f = 1900 + 90 * np.sin(2 * np.pi * 7 * t); br = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.interp(t, [0, d * 0.62, d * 0.8, d * 0.88, d], [0, 0, 0.05, 0, 0])
    return norm(x + tyre + br, 0.7) * adsr(d, 0.03, 0.08)

def s_meter_tick(d, k0):
    """The litre counter: a soft tick per digit and the pump motor, quiet until k0 (when he looks at it)."""
    t = tt(d); x = np.zeros(N(d + 0.2)); g = np.interp(t, [0, max(0.01, k0 - 0.3), k0 + 0.1, d], [0.25, 0.35, 1.0, 1.0]); k = 0.0
    while k < d - 0.05:
        c = s_click(1250 + 120 * (int(k * 11) % 2), 0.5); i = N(k); x[i:i + len(c)] += c * g[min(i, len(g) - 1)]; k += 0.092
    motor = filt(signal.sawtooth(2 * np.pi * 98 * t), 'bp', [90, 700]) * 0.22 * g * adsr(d, 0.1, 0.05)
    x[:N(d)] += motor; return norm(x, 0.5)

def s_meter_beep():
    out = np.zeros(N(1.0))
    for k in range(2):
        b = np.sin(2 * np.pi * 1870 * tt(0.13)) * adsr(0.13, 0.004, 0.02); i = N(k * 0.2); out[i:i + len(b)] += b
    clunk = s_step(1.6); out[:len(clunk)] += clunk * 1.4
    return reverb(norm(out, 0.5), 0.9, 0.25)

def s_truck_pass(d):
    t = tt(d); u = t / d; amp = np.exp(-((u - 0.5) / 0.17) ** 2); dop = np.interp(u, [0, 0.42, 0.58, 1], [1.08, 1.06, 0.93, 0.92])
    ph = np.cumsum(34 * dop) / SR
    x = filt(signal.sawtooth(2 * np.pi * ph) + 0.6 * signal.sawtooth(2 * np.pi * ph * 2.01), 'lp', 380) + filt(white(d), 'bp', [180, 2200]) * 0.45
    return norm(x * amp, 0.6), u


def s_printer(d):
    """A thermal receipt printer: stepper whine in line-feed bursts, paper hiss, a cutter snap at the end."""
    t = tt(d); x = np.zeros(N(d + 0.4))
    gate = ((np.floor(t * 11) % 3) != 2).astype(float); gate = filt(gate, 'lp', 60)
    f = 820 + 240 * np.sin(2 * np.pi * 0.7 * t)
    step = signal.square(2 * np.pi * np.cumsum(f) / SR) * 0.35 + signal.sawtooth(2 * np.pi * np.cumsum(f * 0.5) / SR) * 0.25
    body = filt(step, 'bp', [300, 4500]) * gate + filt(white(d), 'bp', [2500, 8000]) * 0.18 * gate
    x[:N(d)] += body * adsr(d, 0.02, 0.05)
    snap = filt(white(0.06), 'hp', 1500) * decay(0.06, 0.01) * 2.5 + np.sin(2 * np.pi * 900 * tt(0.06)) * decay(0.06, 0.015)
    i = N(d + 0.08); x[i:i + len(snap)] += snap[:len(x) - i]
    return reverb(norm(x, 0.5), 0.6, 0.2)

def s_window_motor(d):
    """A car's power window going down: a strained small motor, glass rubbing in the seal."""
    t = tt(d); f = np.interp(t, [0, 0.15, d], [70, 118, 108])
    m = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) * 0.5 + np.sin(2 * np.pi * np.cumsum(f * 2) / SR) * 0.3
    rub = filt(white(d), 'bp', [900, 3200]) * (0.25 + 0.15 * np.sin(2 * np.pi * 6 * t))
    x = filt(m, 'bp', [80, 1600]) + rub
    thunk = np.zeros(N(d + 0.3)); th = s_step(0.8); thunk[N(d):N(d) + len(th)] += th[:len(thunk) - N(d)]
    out = np.zeros(N(d + 0.3)); out[:N(d)] = x * adsr(d, 0.05, 0.08); out += thunk * 0.8
    return reverb(norm(out, 0.5), 0.7, 0.2)

def s_date_roll(d):
    """Archive dates spinning past: fast soft ticks that slow at the end."""
    t = tt(d); rate = np.interp(t, [0, d * 0.75, d], [26, 22, 4]); ph = np.cumsum(rate) / SR
    hits = np.where(np.diff(np.floor(ph), prepend=0) > 0)[0]; x = np.zeros(N(d + 0.2))
    for h in hits:
        c = s_click(1500 + rng.random() * 400, 0.3); x[h:h + len(c)] += c[:len(x) - h]
    return norm(x, 0.4)

def s_paper(d):
    """Thermal slips shuffled on a counter."""
    t = tt(d); env = np.clip(np.sin(2 * np.pi * 1.6 * t) * 2 - 0.4, 0, 1) ** 1.5
    return norm(filt(white(d), 'bp', [1200, 7000]) * filt(env, 'lp', 20), 0.3)

def s_car_door(close=True):
    """A small car's door: latch click + creak (open) or a padded thunk (close)."""
    if close:
        d = 0.7; t = tt(d); x = np.sin(2 * np.pi * 62 * t) * decay(d, 0.06) * 1.4 + filt(white(d), 'bp', [150, 1200]) * decay(d, 0.03)
        lat = s_click(1900, 0.5); x[:len(lat)] += lat * 0.6
        return reverb(norm(x, 0.8), 0.9, 0.25)
    d = 0.9; t = tt(d); lat = s_click(1500, 0.6); x = np.zeros(N(d)); x[:len(lat)] += lat
    f = np.interp(t, [0, d], [380, 260]); cr = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) * np.interp(t, [0, 0.1, 0.6, d], [0, 0.35, 0.2, 0])
    x += filt(cr, 'bp', [300, 2500]) * (0.6 + 0.4 * np.sin(2 * np.pi * 13 * t))
    return reverb(norm(x, 0.5), 1.0, 0.3)

def s_creak(d=1.1):
    t = tt(d); f = np.interp(t, [0, d * 0.4, d], [180, 240, 150]) * (1 + 0.04 * np.sin(2 * np.pi * 7 * t))
    x = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) * (np.sin(2 * np.pi * 21 * t) > -0.3)
    return reverb(norm(filt(x, 'bp', [200, 3000]) * adsr(d, 0.05, 0.3), 0.45), 1.2, 0.35)

def s_cloth(d=0.8):
    x = filt(white(d), 'bp', [500, 5000]) * np.sin(np.linspace(0, np.pi, N(d))) ** 2 * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * tt(d)))
    return norm(x, 0.4)


def main(pid):
    out_dir = os.path.join(HERE, 'build', pid)
    cue = json.load(open(os.path.join(out_dir, 'cues.json')))
    dur = cue['dur']
    voice, vsr = sf.read(os.path.join(out_dir, 'voice.wav'))
    voice = signal.resample_poly(voice, SR, vsr)
    sfx, beds = Bus(dur), Bus(dur)
    for c in cue['cues']:
        k, t, d = c['kind'], c['t'], c.get('d', 0.3)
        if k == 'static': sfx.add(s_static(max(d, 0.08)), t, 0.55)
        elif k == 'cut_soft': sfx.add(s_cut_soft(), t, 0.5)
        elif k == 'glitch_flash': sfx.add(s_glitch(d), t, 0.6)
        elif k == 'train_arrive': sfx.add(s_train_arrive(d), t, 0.42); sfx.add(s_horn(), t + 0.12, 0.38)
        elif k == 'tunnel_bed': beds.add(s_bed_wind(d), t, 0.6)
        elif k == 'room_hum': beds.add(s_hum(d), t, 0.55 * c.get('gain', 1))
        elif k == 'pen_write': sfx.add(s_pen(d), c.get('t0w', t), 0.5)
        elif k == 'torch_click': sfx.add(s_click(1800, 0.6), t + 0.05, 0.8)
        elif k == 'footsteps_stairs': sfx.add(s_footsteps(d, 0.3), t + 0.05, 0.75)
        elif k == 'gate_rattle': sfx.add(s_gate_rattle(), t, 0.85)
        elif k == 'station_bed': beds.add(s_bed_wind(d, 120, 600) + s_fluoro(d)[:N(d)], t, 0.55)
        elif k == 'wind_tunnel': sfx.add(s_bed_wind(d, 80, 400) * np.interp(tt(d), [0, d / 2, d], [0, 1, 0]), t, 0.9)
        elif k == 'clock_tick': sfx.add(s_clock_tick(), t, 0.7, 0.2)
        elif k == 'rewind': sfx.add(s_rewind(d), t, 0.36)
        elif k == 'train_pass_rev': sfx.add(s_whoosh_rev(d), t, 0.7)
        elif k == 'playback_bed': beds.add(filt(white(d), 'hp', 4000) * 0.08 + s_hum(d, 60) * 0.5, t, 0.5)
        elif k == 'door_chime': sfx.add(s_chime(), t, 0.55)
        elif k == 'door_open': sfx.add(s_door_open(), t, 0.5)
        elif k == 'step_in': sfx.add(s_step(0.6), t, 0.35); sfx.add(s_step(0.6), t + 0.4, 0.3)
        elif k == 'frame_step': sfx.add(s_click(1600, 0.25), t, 0.35)
        elif k in ('zoom_servo', 'ptz_servo'): sfx.add(s_servo(d), t, 0.4)
        elif k == 'hit_low': sfx.add(s_boom(2.5, 85, 34), t - 0.05, 0.45 * c.get('gain', 1))
        elif k == 'chair_roll': sfx.add(s_chair(), t, 0.7)
        elif k == 'concourse_bed': beds.add(s_hum(d, 50) * 0.6 + s_bed_wind(d, 200, 1200)[:N(d)] * 0.6, t, 0.6)
        elif k == 'mop_clatter': sfx.add(s_clatter(), t, 0.95)
        elif k == 'light_buzz': sfx.add(s_buzz(d), t, 0.55)
        elif k == 'sting': sfx.add(s_riser(1.8), t - 1.8, 0.35); sfx.add(s_sting(), t, 0.9)
        elif k == 'drone': beds.add(s_drone(d, end_swell=dur - 4), t, 0.6)
        elif k == 'gate_roll': sfx.add(s_gate_roll(d), t, 0.6)
        elif k == 'warn_beep': sfx.add(s_warn_beep(d), t, 0.28)
        elif k == 'footsteps': sfx.add(s_footsteps(d, c.get('every', 0.5)), t, 0.55)
        elif k == 'board_flip': sfx.add(s_board_flip(d), t, 0.55)
        elif k == 'board_hum': beds.add(s_board_hum(d), t, 0.5)
        elif k == 'heartbeat': sfx.add(s_heartbeat(d, c.get('bpm0', 60), c.get('bpm1', 100)), t, 0.48)
        elif k == 'whoosh': sfx.add(s_whoosh(d), t, 0.6)
        elif k == 'watch_beep': sfx.add(s_watch_beep(), t, 0.6)
        elif k == 'clock_jump': sfx.add(s_clock_jump(), t, 0.75)
        elif k == 'breath': sfx.add(s_breath(d), t, 0.45)
        elif k == 'relay_thunk': sfx.add(s_relay(c.get('gain', 1)), t, 0.25 + 0.55 * c.get('gain', 1))
        elif k == 'wind_gust': sfx.add(s_wind_gust(d), t, 0.6)
        elif k == 'power_down': sfx.add(s_power_down(), t, 0.7)
        elif k == 'train_depart': sfx.add(s_train_depart(d), t, 0.5)
        elif k == 'crickets': beds.add(s_crickets(d), t, 0.35, -0.3)
        elif k == 'forecourt_bed': beds.add(s_bed_wind(d, 90, 500) * 0.7 + s_fluoro(d)[:N(d)], t, 0.42)
        elif k == 'car_roll': sfx.add(s_car_roll(d), t, 0.62)
        elif k == 'car_idle': beds.add(norm(s_engine(d, 27, 27), 0.5) * adsr(d, 0.05, 0.12), t, 0.6)
        elif k == 'meter_tick': sfx.add(s_meter_tick(d, c.get('k0', 0)), t, 0.6)
        elif k == 'meter_beep': sfx.add(s_meter_beep(), t, 0.6)
        elif k == 'truck_pass':
            x, u = s_truck_pass(d); i = N(t); n = min(len(x), len(sfx.L) - i)
            sfx.L[i:i + n] += x[:n] * 0.4 * np.sqrt(1 - u[:n]); sfx.R[i:i + n] += x[:n] * 0.4 * np.sqrt(u[:n])
        elif k == 'printer': sfx.add(s_printer(d), t, 0.65, -0.15)
        elif k == 'window_motor': sfx.add(s_window_motor(d), t, 0.7)
        elif k == 'date_roll': sfx.add(s_date_roll(d), t, 0.45)
        elif k == 'paper': sfx.add(s_paper(d), t, 0.5)
        elif k == 'car_door': sfx.add(s_car_door(c.get('close', True)), t, 0.6 * c.get('gain', 1))
        elif k == 'creak': sfx.add(s_creak(), t, 0.5)
        elif k == 'cloth': sfx.add(s_cloth(d), t, 0.6)
        elif k == 'echo': sfx.add(s_echo(voice, c['src0'], c['src1'], c['delays']), c['src0'], 1.0)
    # ducking: beds + sfx dip under the voice
    venv = np.abs(np.pad(voice, (0, max(0, len(sfx.L) - len(voice))))[:len(sfx.L)])
    venv = filt(venv, 'lp', 4)
    venv = np.clip(venv / (np.percentile(venv[venv > 1e-4], 90) + 1e-9), 0, 1)
    duck_b = 1 - 0.55 * venv; duck_s = 1 - 0.5 * venv
    L = beds.L * duck_b + sfx.L * duck_s; R = beds.R * duck_b + sfx.R * duck_s
    v = np.zeros(len(L)); v[:len(voice)] = voice[:len(L)] / (np.abs(voice).max() + 1e-9) * 0.82
    # slight "radio/room" colour on the voice: gentle low cut + presence
    v = filt(v, 'hp', 90) + filt(v, 'bp', [2500, 5000]) * 0.15
    if os.environ.get('NOVOICE'): v = v * 0
    L += v; R += v
    mix = np.stack([L, R], 1)[: N(dur + 0.2)]
    mix = np.tanh(mix * 1.1) / np.tanh(1.1)
    sf.write(os.path.join(out_dir, 'mix.wav'), mix.astype(np.float32), SR)
    print('mix', mix.shape[0] / SR, 's')


if __name__ == '__main__':
    main(sys.argv[1])
