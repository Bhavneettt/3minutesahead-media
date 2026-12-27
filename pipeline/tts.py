"""Generate narration for a part: one wav per line, trimmed, plus word timings.

Usage: python3 tts.py parts/p9_part1.json
Writes build/<id>/voice.wav and build/<id>/timing.json
"""
import json, os, re, sys
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

HERE = os.path.dirname(os.path.abspath(__file__))
SR = 24000

SPOKEN = {"3:03": "three oh three", "3:04": "three oh four", "11:40": "eleven forty", "3:02": "three oh two", "3:12": "three twelve", "3:13": "three thirteen",
          "20": "twenty", "9": "nine", "3:33,": "three thirty three", "3:33": "three thirty three", "3.33": "three point three three", "4": "four"}


def weight(word):
    w = re.sub(r"[^\w:'.]", "", word).strip(".")
    w = SPOKEN.get(w, w)
    # syllable-ish weight: vowel groups + a little for length
    v = len(re.findall(r"[aeiouy]+", w.lower()))
    return max(1, v) + 0.15 * len(w)


def trim(y, thr=0.006):
    a = np.abs(y)
    idx = np.where(a > thr)[0]
    if len(idx) == 0:
        return y
    s = max(0, idx[0] - int(0.02 * SR))
    e = min(len(y), idx[-1] + int(0.06 * SR))
    return y[s:e]


def pauses(y, min_len=0.11, thr=0.012):
    """Return midpoints (s) of internal silent stretches."""
    hop = int(0.01 * SR)
    env = np.array([np.abs(y[i:i + hop]).max() for i in range(0, len(y) - hop, hop)])
    quiet = env < thr
    out, start = [], None
    for i, q in enumerate(quiet):
        if q and start is None:
            start = i
        if not q and start is not None:
            if (i - start) * 0.01 >= min_len and start > 5:
                out.append(((start + i) / 2 * 0.01, (i - start) * 0.01, start * 0.01, i * 0.01))
            start = None
    return out


def segment_words(show):
    """Split display text into punctuation segments -> list of lists of words."""
    segs, cur = [], []
    for w in show.split():
        cur.append(w)
        if re.search(r"[.,?!]$", w):
            segs.append(cur)
            cur = []
    if cur:
        segs.append(cur)
    return segs


def main(path):
    part = json.load(open(path))
    out_dir = os.path.join(HERE, "build", part["id"])
    os.makedirs(out_dir, exist_ok=True)
    k = Kokoro(os.path.join(HERE, "models/kokoro-v1.0.onnx"), os.path.join(HERE, "models/voices-v1.0.bin"))
    audio, words, lines = [], [], []
    t = 0.0
    for ln in part["lines"]:
        y, sr = k.create(ln["say"], voice=part["voice"], speed=part.get("speed", 1.0), lang="en-us")
        assert sr == SR
        y = trim(np.asarray(y, dtype=np.float32))
        dur = len(y) / SR
        segs = segment_words(ln["show"])
        ps = pauses(y)
        # choose the len(segs)-1 longest pauses as segment boundaries
        bounds = []
        if len(segs) > 1:
            tot = sum(weight(w) for sg in segs for w in sg)
            acc, last = 0.0, 0.0
            for sg in segs[:-1]:
                acc += sum(weight(w) for w in sg)
                e = dur * acc / tot
                cands = [p for p in ps if abs(p[0] - e) < 0.7 and p[2] > last]
                if cands:
                    p = max(cands, key=lambda p: p[1] - 0.25 * abs(p[0] - e))
                    bounds.append((p[2], p[3])); last = p[3]
                else:
                    bounds.append((e, e)); last = e
        seg_spans = []
        if bounds:
            s = 0.0
            for b in bounds:
                seg_spans.append((s, b[0]))
                s = b[1]
            seg_spans.append((s, dur))
        else:
            tot = sum(weight(w) for sg in segs for w in sg)
            s = 0.0
            for sg in segs:
                d = dur * sum(weight(w) for w in sg) / tot
                seg_spans.append((s, s + d))
                s += d
        for sg, (a, b) in zip(segs, seg_spans):
            tot = sum(weight(w) for w in sg)
            x = a
            for w in sg:
                d = (b - a) * weight(w) / tot
                words.append({"w": w, "t0": round(t + x, 3), "t1": round(t + x + d, 3), "line": ln["id"]})
                x += d
        lines.append({"id": ln["id"], "t0": round(t, 3), "t1": round(t + dur, 3), "show": ln["show"]})
        audio.append(y)
        gap = ln.get("gap", 0.25)
        audio.append(np.zeros(int(gap * SR), dtype=np.float32))
        t += dur + gap
    full = np.concatenate(audio)
    sf.write(os.path.join(out_dir, "voice.wav"), full, SR)
    json.dump({"duration": round(t, 3), "lines": lines, "words": words}, open(os.path.join(out_dir, "timing.json"), "w"), indent=1)
    for l in lines:
        print(f'{l["id"]:>4} {l["t0"]:6.2f}-{l["t1"]:6.2f}  {l["show"]}')
    print("total", round(t, 2))


if __name__ == "__main__":
    main(sys.argv[1])
