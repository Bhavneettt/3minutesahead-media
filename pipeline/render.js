// Render a part: node render.js <partId> [--stills 0.5,3,9] [--from s --to s] [--out name.mp4] [--quality hq|legacy] [--fps 60] [--nopremise]
// --quality hq (default): 60 fps, full-res render, light grain. --quality legacy: the old 30 fps / 720p-upscaled look.
// Serves the pipeline folder over http, drives web/index.html in headless Chromium,
// pipes JPEG frames into ffmpeg -> build/<id>/video.mp4 (silent), and writes cues.json.
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const { chromium } = require('playwright');
const ROOT = __dirname;
const args = process.argv.slice(2);
const id = args[0];
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const quality = opt('--quality', 'hq') === 'legacy' ? 'legacy' : 'hq';
const fps = +opt('--fps', quality === 'hq' ? 60 : 30);
const np = args.includes('--nopremise');   // full-cut openings: no premise strip, header from frame 0
const jpegQ = quality === 'hq' ? 0.97 : 0.92;
const OUT = path.join(ROOT, 'build', id);

const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

(async () => {
  await new Promise(r => srv.listen(0, r));
  const port = srv.address().port;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
  page.on('pageerror', e => console.log('[pageerror]', e.message));
  await page.goto(`http://127.0.0.1:${port}/web/index.html?q=${quality}${np ? '&np=1' : ''}`);
  await page.waitForFunction(() => window.__ready && window.setup, null, { timeout: 60000 });
  const info = await page.evaluate(([u, pid]) => window.setup(u, pid), [`/build/${id}/timing.json`, id]);
  fs.writeFileSync(path.join(OUT, 'cues.json'), JSON.stringify({ dur: info.dur, cues: info.cues, shots: info.shots }, null, 1));
  console.log('duration', info.dur.toFixed(2), 'shots', info.shots.length, 'quality', quality, fps + 'fps');

  const covers = opt('--cover', null);
  if (covers) {
    for (const s of covers.split(',').map(Number)) {
      const url = await page.evaluate((t) => window.renderCover(t), s);
      fs.writeFileSync(path.join(OUT, `cover_${s.toFixed(2)}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
    }
    await browser.close(); srv.close(); return;
  }
  const stills = opt('--stills', null);
  if (stills) {
    fs.mkdirSync(path.join(OUT, 'stills'), { recursive: true });
    for (const s of stills.split(',').map(Number)) {
      const t0 = Date.now();
      const url = await page.evaluate((t) => window.renderAt(t, 0.88), s);
      fs.writeFileSync(path.join(OUT, 'stills', `t${s.toFixed(2)}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
      console.log('still', s, (Date.now() - t0) + 'ms');
    }
    await browser.close(); srv.close(); return;
  }
  const from = +opt('--from', 0), to = +opt('--to', info.dur);
  const n0 = Math.round(from * fps), n1 = Math.round(to * fps);
  const outFile = path.join(OUT, opt('--out', 'video.mp4'));
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', quality === 'hq' ? '12' : '16', '-pix_fmt', 'yuv420p', '-r', String(fps), outFile], { stdio: ['pipe', 'inherit', 'inherit'] });
  const tStart = Date.now();
  for (let i = n0; i < n1; i++) {
    const url = await page.evaluate(([t, q]) => window.renderAt(t, q), [i / fps, jpegQ]);
    const buf = Buffer.from(url.split(',')[1], 'base64');
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if ((i - n0) % 60 === 0) { const el = (Date.now() - tStart) / 1000; console.log(`frame ${i}/${n1}  ${(el / Math.max(1, i - n0)).toFixed(2)}s/f  eta ${((n1 - i) * el / Math.max(1, i - n0) / 60).toFixed(1)}min`); }
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  console.log('wrote', outFile, ((Date.now() - tStart) / 1000).toFixed(0) + 's');
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
