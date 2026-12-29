"""Pump 7 full cut: Parts 1-5 back to back, under 3:00.

Usage (from pipeline/, after the five reels exist in ../reels):
  for p in 2 3 4 5; do node render.js p7_part$p --from 0 --to 3.4 --out nopremise.mp4 --nopremise; done
  python3 make_fullcut_p7.py
Each of Parts 1-4 is cut where its A/B card starts (reel length - 5 s); Part 5 runs in full, A/B card included.
Parts 2-5 open on a re-render of their first 3.4 s without the premise strip (and with the PUMP 7 header from frame 0),
so the strip shows once, not four times. Audio is each reel's own mix, with 0.1 s fades at the joins.
Encode: 30 fps, CRF 17, capped at 6 Mbps (about twice the bitrate per frame of the Platform 9 cut's 3.4 Mbps), so the file
stays under GitHub's 100 MB limit for the raw URL Instagram fetches.
"""
import json, os, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
REELS = os.path.join(HERE, '..', 'reels')
AB = 5.0                                     # every Pump 7 part ends on a 5 s A/B card
JOIN = 3.4                                   # the reel header has fully faded in by 3.35 s, so the re-rendered opening runs to 3.4 s


def dur(path):
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], capture_output=True, text=True).stdout)


def f(x):  # snap to the 60 fps source frame grid
    return round(x * 60) / 60


vseg, aseg = [], []                          # (file, start, end)
for p in range(1, 6):
    reel = os.path.join(REELS, f'p7-part{p:02d}.mp4')
    end = f(dur(reel) - (AB if p < 5 else 0) - (0.02 if p == 5 else 0))
    if p > 1:
        np_ = os.path.join(HERE, 'build', f'p7_part{p}', 'nopremise.mp4')
        assert os.path.exists(np_), f'render {np_} first (see usage)'
        vseg += [(np_, 0, JOIN), (reel, JOIN, end)]
    else:
        vseg += [(reel, 0, end)]
    aseg.append((reel, 0, end))
total = sum(b - a for _, a, b in aseg)
print('parts', [(os.path.basename(r), round(b, 3)) for r, a, b in aseg])
print('total', round(total, 2), 's')
assert total < 180, 'full cut must stay under 3:00'

inputs, fc = [], []
for i, (src, a, b) in enumerate(vseg):
    inputs += ['-ss', f'{a:.4f}', '-t', f'{b - a:.4f}', '-i', src]
    fc.append(f'[{i}:v]setpts=PTS-STARTPTS,fps=60[v{i}]')
n = len(vseg)
for j, (src, a, b) in enumerate(aseg):
    inputs += ['-ss', f'{a:.4f}', '-t', f'{b - a:.4f}', '-i', src]
    fc.append(f'[{n + j}:a]asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st={b - a - 0.1:.3f}:d=0.1[a{j}]')
fc.append(''.join(f'[v{i}]' for i in range(n)) + f'concat=n={n}:v=1:a=0[vc]')
fc.append(''.join(f'[a{j}]' for j in range(len(aseg))) + f'concat=n={len(aseg)}:v=0:a=1[ac]')
fc.append('[vc]fps=30[v]')
fc.append('[ac]loudnorm=I=-14:TP=-1.5:LRA=11[a]')
out = os.path.join(REELS, 'p7-full-cut.mp4')
cmd = ['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', ';'.join(fc), '-map', '[v]', '-map', '[a]',
       '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-maxrate', '6M', '-bufsize', '12M', '-profile:v', 'high', '-level:v', '4.2', '-pix_fmt', 'yuv420p', '-r', '30',
       '-x264-params', 'keyint=60:min-keyint=15', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out]
subprocess.run(cmd, check=True)
subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration,size:stream=r_frame_rate,bit_rate', '-of', 'compact', out])
assert os.path.getsize(out) < 95e6, 'over 95 MB: lower -maxrate'
