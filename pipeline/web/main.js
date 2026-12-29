import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, hash, vnoise, shake, follow } from './lib.js';
import { makePlatform, GATE_X } from './platform.js';
import { makeControlRoom, makeLogbook, makeTimetable, makeConcourse, makeWatch } from './sets.js';

// Quality profile, from the page URL (?q=hq|legacy). 'hq' is the default from 11 Dec 2026 (owner: "keep the quality high";
// reels looked choppy on Instagram): full 1080x1920 3D render (no 720p upscale) and lighter, 30 Hz grain so Instagram's
// re-encode spends its bitrate on motion, not noise. 'legacy' reproduces the Camera Three / Platform 9 renders exactly.
const QUALITY = new URLSearchParams(location.search).get('q') === 'legacy' ? 'legacy' : 'hq';
const HQ = QUALITY === 'hq';
const NP = new URLSearchParams(location.search).get('np') === '1';   // full-cut segments: no premise strip, header from frame 0
const GW = HQ ? 1080 : 720, GH = HQ ? 1920 : 1280, OW = 1080, OH = 1920, FPS = 30;
const GRAIN_K = HQ ? 0.45 : 1.0, GRAIN_HZ = HQ ? 30.0 : 0.0; // 0 = new grain on every rendered frame
const glc = document.getElementById('gl');
const ov = document.getElementById('ov'); const og = ov.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(GW, GH, false); renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
const rtMain = new THREE.WebGLRenderTarget(GW, GH, { type: THREE.HalfFloatType, samples: 4 });

// ---------------------------------------------------------------- post shader
const post = new THREE.ShaderMaterial({
  uniforms: {
    tDiffuse: { value: rtMain.texture }, time: { value: 0 }, res: { value: new THREE.Vector2(GW, GH) },
    mode: { value: 0 }, noise: { value: 0.09 }, grainK: { value: GRAIN_K }, grainHz: { value: GRAIN_HZ }, glitch: { value: 0 }, pixel: { value: 0 }, rewind: { value: 0 },
    flash: { value: 0 }, chroma: { value: 0.0012 }, exposure: { value: 1.25 }, keepY: { value: 0.55 }, vig: { value: 1 }, fade: { value: 1 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `
  precision highp float; varying vec2 vUv;
  uniform sampler2D tDiffuse; uniform float time, grainK, grainHz, mode, noise, glitch, pixel, rewind, flash, chroma, exposure, keepY, vig, fade; uniform vec2 res;
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
  vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.,1.); }
  vec3 rgb2hsv(vec3 c){ vec4 K=vec4(0.,-1./3.,2./3.,-1.); vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g)); vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r)); float d=q.x-min(q.w,q.y); float e=1.0e-10; return vec3(abs(q.z+(q.w-q.y)/(6.*d+e)), d/(q.x+e), q.x); }
  void main(){
    vec2 uv = vUv; vec2 cc = uv-0.5;
    float cctv = 1.0-mode;
    uv = 0.5 + cc*(1.0 - 0.07*cctv*dot(cc,cc)*2.0);
    // glitch: horizontal tearing by rows
    float row = floor(uv.y*48.0); float tk = floor(time*30.0);
    float gl = step(1.0-0.6*glitch, h(vec2(row, tk))) * glitch;
    uv.x += (h(vec2(row*1.7, tk))-0.5)*0.22*gl;
    // rewind: tracking bands rolling + horizontal skew
    float band = fract(uv.y*1.3 + time*2.7);
    float inBand = smoothstep(0.0,0.03,band)*(1.0-smoothstep(0.06,0.12,band));
    uv.x += rewind*(inBand*0.05*(h(vec2(floor(uv.y*200.),tk))-0.3) + 0.004*sin(uv.y*90.+time*40.));
    if(pixel>1.0){ vec2 px = res/pixel; uv = (floor(uv*px)+0.5)/px; }
    float ca = chroma*(1.0+gl*8.0+rewind*6.0);
    vec3 col; col.r=texture2D(tDiffuse, uv+vec2(ca,0.)).r; col.g=texture2D(tDiffuse,uv).g; col.b=texture2D(tDiffuse,uv-vec2(ca,0.)).b;
    col = aces(col*exposure);
    col = pow(col, vec3(1.0/2.2));
    vec3 hsv = rgb2hsv(col);
    float yd = abs(hsv.x-0.14); yd = min(yd, 1.0-yd);
    float ym = keepY*smoothstep(0.28,0.55,hsv.y)*(1.0-smoothstep(0.035,0.075,yd));
    float l = dot(col, vec3(0.299,0.587,0.114));
    vec3 tint = mix(vec3(0.80,1.0,0.86), vec3(0.98,0.93,0.84), mode);
    vec3 g = l*tint; g = mix(g, col*vec3(1.0,0.97,0.9), mode*0.35);
    col = mix(g, col, ym);
    col = (col-0.5)*1.12+0.5;
    float gt = grainHz > 0.0 ? floor(time*grainHz)/grainHz : time;
    float n = h(uv*res + vec2(fract(gt*13.1)*91.0, fract(gt*7.7)*57.0))-0.5;
    col += n*noise*grainK*(1.0+rewind*1.5);
    col *= 1.0 - cctv*0.07*(0.5+0.5*sin(vUv.y*res.y*1.6));
    float roll = smoothstep(0.0,0.08,fract(vUv.y*0.5 - time*0.13))*(1.0-smoothstep(0.08,0.16,fract(vUv.y*0.5 - time*0.13)));
    col += roll*0.025*cctv;
    col += inBand*rewind*0.35*(h(vec2(uv.x*300.,tk))-0.2);
    float vg = smoothstep(0.92, 0.25, length(cc*vec2(1.0,0.85)));
    col *= mix(1.0, vg, vig);
    col = mix(col, vec3(h(vUv*res+tk)*0.9), flash);
    if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.) col=vec3(0.);
    gl_FragColor = vec4(clamp(col,0.,1.)*fade,1.);
  }`,
  depthTest: false, depthWrite: false,
});
const quadScene = new THREE.Scene(); const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));

// ---------------------------------------------------------------- worlds
const P = makePlatform();
const C = makeConcourse();
const feedRT = {}; const feedNames = ['CAM 02', 'CAM 08', 'CAM 09', 'CAM 11'];
for (const n of feedNames) feedRT[n] = new THREE.WebGLRenderTarget(256, 144);
const CR = makeControlRoom(Object.fromEntries(feedNames.map(n => [n, feedRT[n].texture])));
const LB = makeLogbook();
const TT = makeTimetable();
const WT = makeWatch();

const cam = new THREE.PerspectiveCamera(45, GW / GH, 0.05, 400);
const feedCam = new THREE.PerspectiveCamera(50, 16 / 9, 0.05, 300);
const CAM = {
  '09': { pos: new THREE.Vector3(-57.2, 4.7, 2.9), tgt: new THREE.Vector3(0, -0.2, 6.6) },
  '08': { pos: new THREE.Vector3(57.2, 4.7, 2.9), tgt: new THREE.Vector3(-5, -0.2, 6.4) },
  '11': { pos: new THREE.Vector3(16.5, 4.7, -2.3), tgt: new THREE.Vector3(5.5, 2.2, 0.2) },
  '02': { pos: new THREE.Vector3(-12.5, 4.2, 10.8), tgt: new THREE.Vector3(0, 0.6, 3) },
  '01': { pos: new THREE.Vector3(3.6, 2.95, 2.75), tgt: new THREE.Vector3(-0.2, 1.3, -2.2) },
};
function aim(c, pos, tgt, fov, roll = 0) {
  c.position.copy(pos); c.fov = fov; c.updateProjectionMatrix(); c.up.set(0, 1, 0); c.lookAt(tgt); if (roll) c.rotateZ(roll);
}

// ---------------------------------------------------------------- engine state
let PART, TXT, INSERTS, TM, W, LINE, SHOTS, CHUNKS, DUR;
const cues = [];
const fmt = (ts) => { const s = Math.floor(ts); const hh = 3 + Math.floor(s / 3600), mm = Math.floor(s / 60) % 60, ss = s % 60; return `0${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`; };
const word = (lid, i) => W.filter(w => w.line === lid)[i];
const add = (t, kind, extra = {}) => cues.push({ t: +t.toFixed(3), kind, ...extra });

function buildChunks() {
  CHUNKS = [];
  let cur = [];
  W.forEach((w, i) => {
    cur.push(w);
    const nxt = W[i + 1];
    const brk = /[.,?!]$/.test(w.w) || cur.length >= 3 || (cur.map(x => x.w).join(' ').length > 15) || !nxt || nxt.line !== w.line;
    if (brk) { CHUNKS.push(cur); cur = []; }
  });
  CHUNKS.forEach((c, i) => { c.t0 = c[0].t0 - 0.04; const n = CHUNKS[i + 1]; c.t1 = Math.min(n ? n[0].t0 - 0.04 : 1e9, c[c.length - 1].t1 + 0.35); });
}

// ---------------------------------------------------------------- overlay helpers
const RED = '#e2342b', YEL = '#ffd21f';
function osd(lines, opts = {}) {
  og.save(); og.font = '38px "Share Tech Mono"'; og.fillStyle = 'rgba(255,255,255,0.92)'; og.shadowColor = 'rgba(0,0,0,0.9)'; og.shadowBlur = 6;
  lines.forEach((l, i) => og.fillText(l, 86, 380 + i * 48));
  if (opts.right) { og.textAlign = 'right'; og.fillStyle = opts.rightColor || RED; og.fillText(opts.right, 994, 380); }
  og.restore();
}
function recDot(t, label = 'REC') {
  if (Math.floor(t * 1.6) % 2) return;
  og.save(); og.fillStyle = RED; og.beginPath(); og.arc(880, 367, 10, 0, 7); og.fill();
  og.font = '38px "Share Tech Mono"'; og.textAlign = 'right'; og.fillText(label, 994, 380); og.restore();
}
function header(t, alpha = 1) {
  if ((t < 3.0 && !NP) || !(COVER ? TXT.coverHeader || TXT.header : TXT.header)) return;
  const label = COVER ? TXT.coverHeader || TXT.header : TXT.header;
  const a = (NP ? 1 : smooth(3.0, 3.35, t)) * alpha;
  og.save(); og.globalAlpha = a; og.font = '800 46px Montserrat'; og.textAlign = 'center'; og.letterSpacing = '3px';
  og.lineWidth = 8; og.strokeStyle = 'rgba(0,0,0,0.85)'; og.strokeText(label, OW / 2, 265);
  og.fillStyle = RED; og.fillText(label, OW / 2, 265); og.restore();
}
function premise(t) { // stranger-proof premise strip, first 3 s only (week-2 report, change 2)
  if (!TXT.premise || t >= 3.0 || NP) return;
  const a = 1 - smooth(2.7, 3.0, t);
  og.save(); og.globalAlpha = a; og.textAlign = 'center';
  og.fillStyle = 'rgba(0,0,0,0.72)'; og.fillRect(70, 150, OW - 140, 120);
  og.fillStyle = RED; og.fillRect(70, 150, 10, 120);
  og.font = '800 44px Montserrat'; og.fillStyle = '#fff';
  TXT.premise.forEach((l, i) => og.fillText(l, OW / 2, 200 + i * 52));
  og.restore();
}
function corners() { // camera frame corners
  og.save(); og.strokeStyle = 'rgba(255,255,255,0.55)'; og.lineWidth = 4; const m = 60, L = 70, top = 310, bot = 1560;
  for (const [x, y, sx, sy] of [[m, top, 1, 1], [OW - m, top, -1, 1], [m, bot, 1, -1], [OW - m, bot, -1, -1]]) { og.beginPath(); og.moveTo(x, y + sy * L); og.lineTo(x, y); og.lineTo(x + sx * L, y); og.stroke(); }
  og.restore();
}
function reticle(cx, cy, w, h, t, label) {
  og.save(); og.strokeStyle = YEL; og.lineWidth = 4; const L = 34;
  for (const [x, y, sx, sy] of [[cx - w / 2, cy - h / 2, 1, 1], [cx + w / 2, cy - h / 2, -1, 1], [cx - w / 2, cy + h / 2, 1, -1], [cx + w / 2, cy + h / 2, -1, -1]]) { og.beginPath(); og.moveTo(x, y + sy * L); og.lineTo(x, y); og.lineTo(x + sx * L, y); og.stroke(); }
  if (label) { og.font = '34px "Share Tech Mono"'; og.fillStyle = YEL; og.fillText(label, cx - w / 2, cy - h / 2 - 14); }
  og.restore();
}
function tag(g) { // a tracking box at a projected screen position (x, y = centre, px in the 1080x1920 frame)
  const col = g.color || YEL;
  og.save(); og.globalAlpha = g.alpha ?? 1; og.strokeStyle = col; og.lineWidth = 4; const L = Math.min(30, g.w / 3);
  for (const [x, y, sx, sy] of [[g.x - g.w / 2, g.y - g.h / 2, 1, 1], [g.x + g.w / 2, g.y - g.h / 2, -1, 1], [g.x - g.w / 2, g.y + g.h / 2, 1, -1], [g.x + g.w / 2, g.y + g.h / 2, -1, -1]]) { og.beginPath(); og.moveTo(x, y + sy * L); og.lineTo(x, y); og.lineTo(x + sx * L, y); og.stroke(); }
  if (g.label) {
    og.font = '32px "Share Tech Mono"'; const tw = og.measureText(g.label).width;
    const lx = Math.max(20, Math.min(OW - 20 - tw - 16, g.x - g.w / 2)), ly = g.y - g.h / 2 - 16;
    og.fillStyle = 'rgba(0,0,0,0.6)'; og.fillRect(lx - 6, ly - 30, tw + 16, 40);
    og.fillStyle = col; og.fillText(g.label, lx + 2, ly);
  }
  og.restore();
}
function captions(t) {
  const c = CHUNKS.find(c => t >= c.t0 && t < c.t1); if (!c) return;
  const pop = 1 + 0.16 * (1 - easeOut(clamp((t - c.t0) / 0.13)));
  og.save(); og.translate(OW / 2, 1290); og.scale(pop, pop);
  og.font = '900 80px Montserrat'; og.textAlign = 'left'; og.textBaseline = 'middle';
  const words = c.map(w => w.w.toUpperCase());
  const sp = og.measureText(' ').width;
  // wrap into lines of max 900px
  const lines = [[]]; let lw = 0;
  words.forEach((w, i) => { const ww = og.measureText(w).width; if (lw + ww > 900 && lines[lines.length - 1].length) { lines.push([]); lw = 0; } lines[lines.length - 1].push(i); lw += ww + sp; });
  lines.forEach((ln, li) => {
    const tot = ln.reduce((a, i) => a + og.measureText(words[i]).width, 0) + sp * (ln.length - 1);
    let x = -tot / 2; const y = (li - (lines.length - 1) / 2) * 92;
    ln.forEach(i => {
      const w = words[i], act = t >= c[i].t0 - 0.03;
      og.lineWidth = 14; og.lineJoin = 'round'; og.strokeStyle = 'rgba(0,0,0,0.95)'; og.strokeText(w, x, y);
      og.fillStyle = act ? (t < c[i].t1 + 0.05 ? YEL : '#ffffff') : 'rgba(255,255,255,0.55)';
      og.fillText(w, x, y); x += og.measureText(w).width + sp;
    });
  });
  og.restore();
}
function shareCard(t) {
  if (!TXT.share || TM.share0 == null || t < TM.share0 || t > TM.share1) return;
  const a = smooth(TM.share0, TM.share0 + 0.15, t) * (1 - smooth(TM.share1 - 0.15, TM.share1, t));
  const sl = (1 - easeOut(clamp((t - TM.share0) / 0.25))) * 60;
  og.save(); og.globalAlpha = a; og.translate(0, sl);
  const x = 120, y = 1180, w = 840, h = 190;
  og.fillStyle = 'rgba(0,0,0,0.78)'; og.beginPath(); og.roundRect(x, y, w, h, 28); og.fill();
  og.strokeStyle = YEL; og.lineWidth = 4; og.stroke();
  // paper plane icon
  og.save(); og.translate(x + 95, y + 95); og.rotate(-0.35); og.fillStyle = YEL; og.beginPath(); og.moveTo(-42, 0); og.lineTo(44, -34); og.lineTo(14, 40); og.lineTo(4, 10); og.closePath(); og.fill(); og.restore();
  og.fillStyle = '#fff'; og.font = '800 46px Montserrat'; og.fillText(TXT.share[0], x + 175, y + 82); og.fillText(TXT.share[1], x + 175, y + 140);
  og.restore();
}
function abCard(t) { // Pump 7 onwards (report, change 3): an on-screen A/B choice plus the send line, instead of the "follow for Part N" end card
  if (!TXT.ab || TM.ab0 == null || t < TM.ab0) return;
  const u = t - TM.ab0, W0 = 860, x = (OW - W0) / 2;
  og.save();
  const gr = og.createLinearGradient(0, 900, 0, OH); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.4, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0.75)');
  og.globalAlpha = smooth(0, 0.3, u); og.fillStyle = gr; og.fillRect(0, 900, OW, OH - 900);
  og.textAlign = 'left'; og.textBaseline = 'middle';
  [['A', TXT.ab.a], ['B', TXT.ab.b]].forEach(([k, txt], i) => {
    const v = clamp((u - 0.1 - i * 0.3) / 0.3), e = easeOut(v), y = 1070 + i * 150;
    og.save(); og.globalAlpha = v; og.translate((1 - e) * (i ? 90 : -90), 0);
    og.fillStyle = 'rgba(0,0,0,0.82)'; og.beginPath(); og.roundRect(x, y, W0, 126, 26); og.fill(); og.strokeStyle = YEL; og.lineWidth = 4; og.stroke();
    og.fillStyle = YEL; og.beginPath(); og.roundRect(x, y, 126, 126, 26); og.fill();
    og.font = '900 84px Montserrat'; og.fillStyle = '#000'; og.textAlign = 'center'; og.fillText(k, x + 63, y + 67);
    og.textAlign = 'left'; og.fillStyle = '#fff'; og.font = '900 54px Montserrat'; og.fillText(txt, x + 160, y + 66); og.restore();
  });
  og.textAlign = 'center'; og.lineJoin = 'round'; og.strokeStyle = 'rgba(0,0,0,0.95)'; og.lineWidth = 12;
  const line = (txt, y, font, col, t0) => { og.globalAlpha = smooth(t0, t0 + 0.25, u); og.font = font; og.strokeText(txt, OW / 2, y); og.fillStyle = col; og.fillText(txt, OW / 2, y); };
  line('COMMENT A OR B', 1412, '900 62px Montserrat', YEL, 0.75);
  TXT.ab.send.forEach((l, i) => line(l, 1496 + i * 52, '800 42px Montserrat', '#ffffff', 1.4));
  og.restore();
}
function endCard(t) {
  if (!TXT.end || t < TM.end0) return;
  const u = t - TM.end0;
  og.save(); og.fillStyle = `rgba(0,0,0,${0.55 * smooth(0, 0.3, u)})`; og.fillRect(0, 0, OW, OH);
  const lines = TXT.end;
  og.font = '900 92px Montserrat'; og.textAlign = 'center'; og.textBaseline = 'middle';
  lines.forEach((l, i) => {
    const a = smooth(0.05 + i * 0.18, 0.3 + i * 0.18, u);
    const jit = (hash(Math.floor(t * 30) + i) - 0.5) * (u < 0.5 ? 10 : 2);
    og.globalAlpha = a; og.font = i === 2 ? '900 64px Montserrat' : '900 104px Montserrat';
    const y = 860 + i * 120 + (i === 2 ? 30 : 0);
    og.lineWidth = 16; og.strokeStyle = 'rgba(0,0,0,0.95)'; og.strokeText(l, OW / 2 + jit, y);
    og.fillStyle = i === 2 ? '#ffffff' : YEL; og.fillText(l, OW / 2 + jit, y);
  });
  og.restore();
}

function warn(t, text) { // flashing red warning bar
  if (Math.floor(t * 2.5) % 2) return;
  og.save(); og.font = '800 40px Montserrat'; og.textAlign = 'center';
  og.fillStyle = 'rgba(160,0,0,0.75)'; og.fillRect(150, 1420, 780, 64);
  og.fillStyle = '#fff'; og.fillText(text, OW / 2, 1466); og.restore();
}

// ---------------------------------------------------------------- shots
function feedRender(name, ts, t) {
  if (name === 'CAM 02') { C.update(t, {}); aim(feedCam, CAM['02'].pos, CAM['02'].tgt, 46); renderer.setRenderTarget(feedRT[name]); renderer.render(C.scene, feedCam); return; }
  P.update(ts, t, { train: name === 'CAM 09', meera: false });
  const k = name.split(' ')[1];
  aim(feedCam, CAM[k].pos, CAM[k].tgt, k === '11' ? 50 : 34);
  renderer.setRenderTarget(feedRT[name]); renderer.render(P.scene, feedCam);
}

function frame(t) {
  const s = SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
  const lt = t - s.t0, sd = s.t1 - s.t0;
  const U = post.uniforms;
  U.mode.value = 0; U.noise.value = 0.085; U.glitch.value = 0; U.pixel.value = 0; U.rewind.value = 0; U.chroma.value = 0.0012; U.exposure.value = 1.25; U.keepY.value = 0.6; U.vig.value = 1; U.fade.value = 1;
  const isInsert = INSERTS.includes(s.id);
  U.flash.value = s.t0 > 0 ? (isInsert ? 0 : (lt < 0.1 ? 0.85 * (1 - lt / 0.1) : 0)) : (t < 0.13 ? 1 - t / 0.13 : 0);
  U.glitch.value = (!isInsert && lt < 0.2 && s.t0 > 0) ? 1 - lt / 0.2 : 0;
  const out = { scene: P.scene, osdL: null, osdR: null, rec: true, ptz: null, ret: null, warn: null, noCaptions: false };
  const jitter = shake(t, 0.004, 3, 1);
  PART.shot(s, t, lt, sd, out, U, jitter);

  // ---- render
  renderer.setRenderTarget(rtMain); renderer.render(out.scene, cam);
  renderer.setRenderTarget(null);
  U.time.value = t;
  renderer.render(quadScene, quadCam);

  // ---- overlay
  og.clearRect(0, 0, OW, OH);
  og.drawImage(glc, 0, 0, OW, OH);
  if (out.osdL) {
    corners();
    osd(out.osdL, out.osdR ? { right: out.osdR, rightColor: '#ffffff' } : {});
    if (out.rec && !out.osdR) recDot(t);
    if (out.ptz && !COVER) { og.save(); og.font = '34px "Share Tech Mono"'; og.fillStyle = YEL; og.shadowColor = '#000'; og.shadowBlur = 6; og.fillText(out.ptz, 86, 1520); og.restore(); }
  }
  if (out.warn && !COVER) warn(t, out.warn);
  if (out.ret) reticle(OW / 2, OH / 2 - 60, out.ret.w, out.ret.h, t, out.ret.label);
  if (out.tags) for (const g of out.tags) tag(g);
  if (out.draw) out.draw(og, t, COVER);                 // part-specific overlay (Pump 7: phone camera UI)
  header(COVER ? 99 : t);
  if (!COVER) premise(t);
  if (COVER) { coverText(); return; }
  if (t < (TM.end0 ?? TM.ab0) && !out.noCaptions) captions(t);
  shareCard(t);
  abCard(t);
  endCard(t);
}
let COVER = false;
function coverText() {
  og.save(); og.textAlign = 'center'; og.textBaseline = 'middle';
  const ys = [1230, 1385, 1515];
  TXT.cover.forEach(([txt, size, c], i) => { og.font = `${size > 60 ? 900 : 800} ${size}px Montserrat`; og.lineWidth = 18; og.lineJoin = 'round'; og.strokeStyle = 'rgba(0,0,0,0.95)'; og.strokeText(txt, OW / 2, ys[i]); og.fillStyle = c === 'Y' ? YEL : c; og.fillText(txt, OW / 2, ys[i]); });
  og.restore();
}
window.renderCover = (t) => { COVER = true; frame(t); COVER = false; return ov.toDataURL('image/jpeg', 0.93); };

window.setup = async (timingUrl, partId) => {
  const tm = await (await fetch(timingUrl)).json();
  W = tm.words; LINE = Object.fromEntries(tm.lines.map(l => [l.id, l]));
  await Promise.all(['800 46px Montserrat', '900 80px Montserrat', '38px "Share Tech Mono"', '50px Caveat'].map(f => document.fonts.load(f)));
  PART = await import(`./parts/${partId}.js`);
  TXT = PART.TXT; INSERTS = PART.INSERTS;
  const scr = (v) => { cam.updateMatrixWorld(); const p = v.clone().project(cam); return { x: (p.x + 1) / 2 * OW, y: (1 - p.y) / 2 * OH, z: p.z }; };
  const ctx = { P, C, CR, LB, TT, WT, cam, aim, CAM, feedNames, feedRender, renderer, fmt, word, GATE_X, add, LINE, scr };
  ({ SHOTS, TM, DUR } = PART.build(ctx));
  buildChunks();
  return { dur: DUR, cues, shots: SHOTS };
};
window.QUALITY = QUALITY;
window.renderAt = (t, q = 0.9) => { frame(t); return ov.toDataURL('image/jpeg', q); };
