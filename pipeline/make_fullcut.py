"""Platform 9 full cut: Parts 1-5 back to back, under 3:00.

Usage: python3 make_fullcut.py   (from pipeline/, after the five reels exist in ../reels)
Cuts each part's share card + end card (Parts 1-4), and three shots that only repeat what the viewer already knows:
  Part 1 E_timetable ("Then I checked the timetable..."), Part 3 G_last + H_tonight (the 24 s / 25 s comparison),
  Part 4 C_wall ("So I checked the cameras."). Part 5 keeps its share card and the season end card.
Cut points are shot boundaries from build/<id>/cues.json (regenerate with: python3 tts.py parts/<id>.json && node render.js <id> --stills 0.5).
Bitrate is capped at ~3.4 Mbps so the file stays well under GitHub's 100 MB limit (same as the Camera Three full cut).
"""
import json, os, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
REELS = os.path.join(HERE, '..', 'reels')


def shots(p):
    return {s['id']: (s['t0'], s['t1']) for s in json.load(open(os.path.join(HERE, f'build/p9_part{p}/cues.json')))['shots']}


def line_end(p, lid):
    return {l['id']: l['t1'] for l in json.load(open(os.path.join(HERE, f'build/p9_part{p}/timing.json')))['lines']}[lid]


def f(x):  # snap to the 30 fps frame grid
    return round(x * 30) / 30


S = {p: shots(p) for p in range(1, 6)}
share0 = {1: line_end(1, 'L13') + 0.5, 2: line_end(2, 'L14') + 0.85, 3: line_end(3, 'L12') + 0.7, 4: line_end(4, 'L14') + 0.7}
segs = [
    (1, 0, S[1]['E_timetable'][0]), (1, S[1]['E_timetable'][1], share0[1]),
    (2, 0, share0[2]),
    (3, 0, S[3]['G_last'][0]), (3, S[3]['H_tonight'][1], share0[3]),
    (4, 0, S[4]['C_wall'][0]), (4, S[4]['C_wall'][1], share0[4]),
    (5, 0, json.load(open(os.path.join(HERE, 'build/p9_part5/cues.json')))['dur']),
]
segs = [(p, f(a), f(b)) for p, a, b in segs]
total = sum(b - a for _, a, b in segs)
print('segments', segs)
print('total', round(total, 2), 's')
assert total < 180, 'full cut must stay under 3:00'

inputs, fc, cat = [], [], ''
for i, (p, a, b) in enumerate(segs):
    d = b - a
    inputs += ['-ss', f'{a:.4f}', '-t', f'{d:.4f}', '-i', os.path.join(REELS, f'p9-part{p:02d}.mp4')]
    fc.append(f'[{i}:v]setpts=PTS-STARTPTS[v{i}]')
    fc.append(f'[{i}:a]asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st={d - 0.1:.3f}:d=0.1[a{i}]')
    cat += f'[v{i}][a{i}]'
fc.append(f'{cat}concat=n={len(segs)}:v=1:a=1[v][a0]')
fc.append('[a0]loudnorm=I=-14:TP=-1.5:LRA=11[a]')
out = os.path.join(REELS, 'p9-full-cut.mp4')
cmd = ['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', ';'.join(fc), '-map', '[v]', '-map', '[a]',
       '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-maxrate', '3.4M', '-bufsize', '6.8M', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-r', '30',
       '-ar', '48000', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', out]
subprocess.run(cmd, check=True)
subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration,size', '-of', 'compact', out])
