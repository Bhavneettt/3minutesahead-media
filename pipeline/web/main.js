import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, hash, vnoise, shake, follow } from './lib.js';
import { makePlatform, GATE_X } from './platform.js';
import { makeControlRoom, makeLogbook, makeTimetable, makeConcourse } from './sets.js';

const GW = 720, GH = 1280, OW = 1080, OH = 1920, FPS = 30;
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
    mode: { value: 0 }, noise: { value: 0.09 }, glitch: { value: 0 }, pixel: { value: 0 }, rewind: { value: 0 },
    flash: { value: 0 }, chroma: { value: 0.0012 }, exposure: { value: 1.25 }, keepY: { value: 0.55 }, vig: { value: 1 }, fade: { value: 1 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `
  precision highp float; varying vec2 vUv;
  uniform sampler2D tDiffuse; uniform float time, mode, noise, glitch, pixel, rewind, flash, chroma, exposure, keepY, vig, fade; uniform vec2 res;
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
    float n = h(uv*res + vec2(fract(time*13.1)*91.0, fract(time*7.7)*57.0))-0.5;
    col += n*noise*(1.0+rewind*1.5);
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

// ---------------------------------------------------------------- timeline
let TM, W, LINE, SHOTS, CHUNKS, DUR;
const cues = [];
const fmt = (ts) => { const s = Math.floor(ts); const hh = 3 + Math.floor(s / 3600), mm = Math.floor(s / 60) % 60, ss = s % 60; return `0${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`; };
const word = (lid, i) => W.filter(w => w.line === lid)[i];

function buildTimeline() {
  const T = (id) => LINE[id];
  const b = [0, T('L3').t0, T('L4').t0, 12.45, T('L5').t0, T('L6').t0, T('L7').t0, T('L8').t0, T('L9').t0, T('L11').t0, T('L12').t0, T('L13').t0];
  DUR = T('L13').t1 + 4.6;
  const meeraDelta = -0.4;
  SHOTS = [
    { id: 'A_arrive', t0: b[0], t1: b[1] },
    { id: 'B_cam08', t0: b[1], t1: b[2] },
    { id: 'C_ctrl_write', t0: b[2], t1: b[3] },
    { id: 'D_logbook', t0: b[3], t1: b[4] },
    { id: 'E_timetable', t0: b[4], t1: b[5] },
    { id: 'F_stairs', t0: b[5], t1: b[6] },
    { id: 'G_pov', t0: b[6], t1: b[7] },
    { id: 'H_rewind', t0: b[7], t1: b[8] },
    { id: 'I_playback', t0: b[8], t1: b[9] },
    { id: 'J_zoom', t0: b[9], t1: b[10] },
    { id: 'K_ctrl_stand', t0: b[10], t1: b[11] },
    { id: 'M_concourse', t0: b[11], t1: DUR },
  ];
  // key moments
  const doorsW = word('L9', 5);          // "doors"
  TM = {
    doors: doorsW.t0,
    mopFall: word('L13', 9).t1 + 0.12,   // after "wasn't."
    share0: T('L13').t1 + 0.5, share1: T('L13').t1 + 2.1,
    end0: T('L13').t1 + 2.1,
    gateGrab: T('L6').t0 + 2.35,
    clock: word('L7', 7).t0,
    tunnel: word('L7', 2).t0,
    meeraHere: word('L11', 5).t0,
  };
  // cues for the sound design
  const add = (t, kind, extra = {}) => cues.push({ t: +t.toFixed(3), kind, ...extra });
  add(0, 'static', { d: 0.14 });
  add(0, 'train_arrive', { d: 6.8 });
  add(0, 'tunnel_bed', { d: b[1] });
  SHOTS.slice(1).forEach(s => {
    const ins = ['D_logbook', 'E_timetable', 'G_pov'].includes(s.id);
    add(s.t0, ins ? 'cut_soft' : 'static', { d: ins ? 0.05 : 0.1 });
  });
  add(9.55, 'glitch_flash', { d: 0.22 });
  add(b[2], 'room_hum', { d: b[3] - b[2] });
  add(b[3], 'pen_write', { d: 14.9 - 12.6, t0w: 12.6 });
  add(b[4], 'torch_click', {});
  add(b[4], 'room_hum', { d: b[5] - b[4], gain: 0.5 });
  add(b[5], 'footsteps_stairs', { d: 2.2 });
  add(TM.gateGrab, 'gate_rattle', {});
  add(b[5], 'station_bed', { d: b[7] - b[5] });
  add(b[6] + 1.2, 'wind_tunnel', { d: 2.4 });
  for (let k = 0; k < 6; k++) add(TM.clock - 0.6 + k * 1.0, 'clock_tick', {});
  add(b[7], 'rewind', { d: b[8] - b[7] });
  add(b[7] + (b[8] - b[7]) * 0.62, 'train_pass_rev', { d: 0.8 });
  add(b[8], 'playback_bed', { d: b[9] - b[8] });
  add(TM.doors - 0.9, 'door_chime', {});
  add(TM.doors, 'door_open', {});
  add(T('L10').t0 + 1.9, 'step_in', {});
  for (let k = 0; k < 10; k++) add(b[9] + 0.3 + k * 0.3, 'frame_step', {});
  add(b[9] + 0.1, 'zoom_servo', { d: 1.2 });
  add(TM.meeraHere, 'hit_low', {});
  add(b[10], 'room_hum', { d: b[11] - b[10] });
  add(b[10] + 0.45, 'chair_roll', {});
  add(b[11], 'concourse_bed', { d: DUR - b[11] });
  add(b[11] + 0.1, 'ptz_servo', { d: 1.4 });
  add(TM.mopFall + 0.5, 'mop_clatter', {});
  add(TM.mopFall + 1.2, 'light_buzz', { d: 0.9 });
  add(TM.end0, 'sting', {});
  add(0, 'drone', { d: DUR });
  window.cues = cues; window.DUR = DUR; window.SHOTS = SHOTS;

  // caption chunks
  CHUNKS = [];
  let cur = [];
  W.forEach((w, i) => {
    cur.push(w);
    const nxt = W[i + 1];
    const brk = /[.,?!]$/.test(w.w) || cur.length >= 3 || (cur.map(x => x.w).join(' ').length > 15) || !nxt || nxt.line !== w.line;
    if (brk) { CHUNKS.push(cur); cur = []; }
  });
  CHUNKS.forEach((c, i) => { c.t0 = c[0].t0 - 0.04; const n = CHUNKS[i + 1]; c.t1 = Math.min(n ? n[0].t0 - 0.04 : 1e9, c[c.length - 1].t1 + 0.35); });
  // Meera path shift handled in platform via delta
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
  if (t < 3.0) return;
  const a = smooth(3.0, 3.35, t) * alpha;
  og.save(); og.globalAlpha = a; og.font = '800 46px Montserrat'; og.textAlign = 'center'; og.letterSpacing = '3px';
  og.lineWidth = 8; og.strokeStyle = 'rgba(0,0,0,0.85)'; og.strokeText('PLATFORM 9  -  PART 1', OW / 2, 265);
  og.fillStyle = RED; og.fillText('PLATFORM 9  -  PART 1', OW / 2, 265); og.restore();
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
  if (t < TM.share0 || t > TM.share1) return;
  const a = smooth(TM.share0, TM.share0 + 0.15, t) * (1 - smooth(TM.share1 - 0.15, TM.share1, t));
  const sl = (1 - easeOut(clamp((t - TM.share0) / 0.25))) * 60;
  og.save(); og.globalAlpha = a; og.translate(0, sl);
  const x = 120, y = 1180, w = 840, h = 190;
  og.fillStyle = 'rgba(0,0,0,0.78)'; og.beginPath(); og.roundRect(x, y, w, h, 28); og.fill();
  og.strokeStyle = YEL; og.lineWidth = 4; og.stroke();
  // paper plane icon
  og.save(); og.translate(x + 95, y + 95); og.rotate(-0.35); og.fillStyle = YEL; og.beginPath(); og.moveTo(-42, 0); og.lineTo(44, -34); og.lineTo(14, 40); og.lineTo(4, 10); og.closePath(); og.fill(); og.restore();
  og.fillStyle = '#fff'; og.font = '800 46px Montserrat'; og.fillText('SEND THIS TO SOMEONE', x + 175, y + 82); og.fillText('WHO TAKES THE LAST TRAIN', x + 175, y + 140);
  og.restore();
}
function endCard(t) {
  if (t < TM.end0) return;
  const u = t - TM.end0;
  og.save(); og.fillStyle = `rgba(0,0,0,${0.55 * smooth(0, 0.3, u)})`; og.fillRect(0, 0, OW, OH);
  const lines = ['WHERE DID', 'MEERA GO?', 'FOLLOW FOR PART 2'];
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
  let scene = P.scene; const U = post.uniforms;
  U.mode.value = 0; U.noise.value = 0.085; U.glitch.value = 0; U.pixel.value = 0; U.rewind.value = 0; U.chroma.value = 0.0012; U.exposure.value = 1.25; U.keepY.value = 0.6; U.vig.value = 1; U.fade.value = 1;
  // transition burst at the start of CCTV shots
  const isInsert = ['D_logbook', 'E_timetable', 'G_pov'].includes(s.id);
  U.flash.value = s.t0 > 0 ? (isInsert ? 0 : (lt < 0.1 ? 0.85 * (1 - lt / 0.1) : 0)) : (t < 0.13 ? 1 - t / 0.13 : 0);
  U.glitch.value = (!isInsert && lt < 0.2 && s.t0 > 0) ? 1 - lt / 0.2 : 0;
  let osdL = null, osdR = null, rec = true, recLabel = 'REC', ret = null, ptz = null;
  const jitter = shake(t, 0.004, 3, 1);

  if (s.id === 'A_arrive') {
    const ts = 177.0 + t;
    P.update(ts, t, { train: true });
    const zoom = 1 + 0.06 * t + 0.75 * easeInOut(smooth(4.9, 6.9, t));
    const tg = CAM['09'].tgt.clone().lerp(new THREE.Vector3(-22.6, 2.2, 7.25), easeInOut(smooth(4.9, 6.9, t)) * 0.85);
    const rumble = P.frontX(ts) < 0 && P.frontX(ts) > -21.5 ? 0.06 : 0.02;
    aim(cam, CAM['09'].pos.clone().add(shake(t, rumble * (1 - smooth(6.2, 6.8, t)), 18, 2)), tg, 44 / zoom);
    osdL = ['CAM 09   PLATFORM 9', fmt(ts)];
    if (t > 4.9 && t < 7.2) ptz = `ZOOM ${zoom.toFixed(1)}x`;
    U.exposure.value = 1.25 + (P.frontX(ts) < 60 ? 0.12 : 0);
  }
  else if (s.id === 'B_cam08') {
    const ts = 183.6 + lt;
    const flashTo09 = t > 9.55 && t < 9.77;
    if (flashTo09) {
      P.update(ts, t, { train: true });
      aim(cam, CAM['09'].pos, new THREE.Vector3(-22.6, 1.6, 6.5), 26);
      U.glitch.value = 0.9; U.noise.value = 0.2; osdL = ['CAM 09   PLATFORM 9', fmt(ts)];
    } else {
      P.update(ts, t, { train: false });
      const z = 1 + 0.35 * easeInOut(clamp(lt / sd));
      aim(cam, CAM['08'].pos.clone().add(jitter), CAM['08'].tgt.clone().add(new THREE.Vector3(0, 0, lt * 0.25)), 46 / z);
      osdL = ['CAM 08   PLATFORM 9', fmt(ts)];
    }
  }
  else if (s.id === 'C_ctrl_write' || s.id === 'K_ctrl_stand') {
    scene = CR.scene;
    const ts = s.id === 'C_ctrl_write' ? 244 + lt : 600 + lt;
    for (const n of feedNames) feedRender(n, ts, t);
    renderer.setRenderTarget(null);
    if (s.id === 'C_ctrl_write') {
      CR.update(t, { writing: 1 });
      const z = 1 + 0.25 * easeInOut(clamp(lt / sd));
      aim(cam, CAM['01'].pos, CAM['01'].tgt.clone().add(new THREE.Vector3(0.3, -0.4, 0.6)), 52 / z);
    } else {
      const st = smooth(0.35, 1.3, lt); const lean = smooth(1.6, 3.0, lt);
      CR.update(t, { stand: st, lean });
      const z = 1 + 0.9 * easeInOut(smooth(1.2, sd, lt));
      const tg = CAM['01'].tgt.clone().lerp(new THREE.Vector3(-1.3, 2.55, -2.8), easeInOut(smooth(1.2, sd, lt)));
      aim(cam, CAM['01'].pos.clone().add(jitter), tg, 52 / z);
      if (lt > 1.2) ptz = `ZOOM ${z.toFixed(1)}x`;
    }
    osdL = ['CAM 01   CONTROL RM', fmt(ts)];
    U.keepY.value = 0.2;
  }
  else if (s.id === 'D_logbook') {
    scene = LB.scene; U.mode.value = 1; U.noise.value = 0.05; U.vig.value = 1.2; U.exposure.value = 1.15;
    const prog = clamp((t - 12.6) / (14.85 - 12.6));
    LB.update(t, prog);
    const hh = shake(t, 0.012, 1.3, 4);
    const pen = new THREE.Vector3(lerp(0.0, 0.62, prog), 0.0, -0.32);
    aim(cam, new THREE.Vector3(0.18, 0.95, 0.55).add(hh).add(new THREE.Vector3(0, -0.12 * easeInOut(clamp(lt / sd)), 0)), pen, 42);
    rec = false;
  }
  else if (s.id === 'E_timetable') {
    scene = TT.scene; U.mode.value = 1; U.noise.value = 0.06; U.vig.value = 1.3; U.exposure.value = 1.2;
    const k1 = smooth(0.0, 1.9, lt), k2 = smooth(1.95, 3.2, lt);
    const ay = lerp(lerp(0.36, -0.09, easeInOut(k1)), -0.33, easeInOut(k2));
    const ax = lerp(-0.12, 0.02, k1) + vnoise(t * 0.9, 6) * 0.03;
    const camP = new THREE.Vector3(0.05, 0.05, lerp(1.25, 0.72, easeInOut(smooth(1.9, sd, lt)))).add(shake(t, 0.018, 1.1, 8));
    TT.update(camP, new THREE.Vector3(ax, ay, 0), t);
    aim(cam, camP, new THREE.Vector3(ax * 0.7, ay * 0.85, 0), 40, vnoise(t * 0.7, 3) * 0.02);
    rec = false;
  }
  else if (s.id === 'F_stairs') {
    const ts = 540 + lt;
    const grab = TM.gateGrab;
    P.update(ts, t, {
      train: false, narr: (n, tt) => {
        const sx = lerp(1.5, GATE_X - 0.55, clamp((tt - s.t0) / (grab - 0.25 - s.t0)));
        const y = Math.max(0, 6 * (8 - sx) / 12);
        n.root.position.set(sx, y, 0.15); n.root.rotation.y = Math.PI / 2;
        if (tt < grab - 0.25) n.walk((tt - s.t0) * 1.9, 1, 0.45);
        else {
          n.reset();
          const r = smooth(grab - 0.25, grab, tt);
          n.armL.up.rotation.x = n.armR.up.rotation.x = -1.9 * r; n.armL.lo.rotation.x = n.armR.lo.rotation.x = -0.4 * r;
          n.head.rotation.x = -0.05; n.chest.rotation.x = 0.1 * r;
          if (tt > grab && tt < grab + 0.5) { n.root.position.x += Math.sin(tt * 60) * 0.02; }
        }
      }
    });
    P.gate.position.z = (t > grab && t < grab + 0.5) ? Math.sin(t * 70) * 0.025 * (1 - (t - grab) / 0.5) : 0;
    const follow = clamp((t - s.t0) / (grab - s.t0));
    const tg = new THREE.Vector3(lerp(3.5, 7.6, follow), lerp(3.2, 1.4, follow), 0.15);
    aim(cam, CAM['11'].pos.clone().add(jitter), tg, lerp(44, 34, easeInOut(follow)));
    osdL = ['CAM 11   PF 9 STAIRS', fmt(ts)]; ptz = follow < 1 ? '◄ PTZ TRACK' : null;
  }
  else if (s.id === 'G_pov') {
    const ts = 552 + lt;
    P.update(ts, t, { train: false });
    U.mode.value = 1; U.noise.value = 0.07; U.vig.value = 1.25; U.exposure.value = 1.35; U.keepY.value = 0.75;
    const breath = new THREE.Vector3(vnoise(t * 0.8, 1) * 0.03, Math.sin(t * 1.7) * 0.012 + vnoise(t * 0.6, 2) * 0.02, vnoise(t * 0.7, 3) * 0.03);
    const push = easeInOut(smooth(0.1, 0.75, lt));
    const pos = new THREE.Vector3(lerp(7.85, 8.5, push), 1.66, 0.35).add(breath);
    const T1 = TM.tunnel - s.t0, T2 = TM.clock - s.t0;
    const a1 = easeInOut(smooth(T1 - 0.2, T1 + 0.9, lt)), a2 = easeInOut(smooth(T2 - 0.35, T2 + 0.45, lt));
    let tg = new THREE.Vector3(40, 1.3, 0.8).lerp(new THREE.Vector3(60, 1.4, 7.4), a1).lerp(new THREE.Vector3(15, 4.15, 2.4), a2);
    let fov = lerp(lerp(58, 30, a1), 17, a2);
    aim(cam, pos, tg, fov, vnoise(t * 0.5, 5) * 0.03);
    rec = false;
  }
  else if (s.id === 'H_rewind') {
    const u = clamp(lt / sd);
    const ts = 194 + 358 * Math.pow(1 - u, 3);
    P.update(ts, t, { train: true, meera: true });
    aim(cam, CAM['09'].pos, CAM['09'].tgt, 44);
    U.rewind.value = 1; U.noise.value = 0.13;
    osdL = ['CAM 09   PLATFORM 9', fmt(ts)]; rec = false; osdR = '◀◀ x32';
  }
  else if (s.id === 'I_playback') {
    const ts = 200 + (t - TM.doors);
    P.update(ts, t, { train: true, meera: true });
    const mp = P.meera.root.position;
    const fz = smooth(31.0, 33.6, t);
    const tg = CAM['09'].tgt.clone().lerp(new THREE.Vector3(mp.x, 1.1, mp.z), easeInOut(fz));
    const z0 = 1 + 0.25 * smooth(TM.doors - 0.5, TM.doors + 1, t);
    aim(cam, CAM['09'].pos.clone().add(jitter), tg, 44 / (z0 + 1.3 * easeInOut(fz)));
    osdL = ['CAM 09   PLATFORM 9', fmt(ts)]; rec = false; osdR = '▶ PLAYBACK';
    U.glitch.value = Math.max(U.glitch.value, lt < 0.25 ? 0.6 : 0);
    if (fz > 0.05) ptz = `ZOOM ${(z0 + 1.3 * easeInOut(fz)).toFixed(1)}x`;
  }
  else if (s.id === 'J_zoom') {
    const step = Math.floor(lt / 0.3);
    const ts = 202.25 + step * 0.1;
    P.update(ts, t, { train: true, meera: true });
    const mp = P.meera.root.position;
    const zf = easeOut(clamp(lt / 1.3));
    const zoom = lerp(2.6, 9.5, zf);
    aim(cam, CAM['09'].pos, new THREE.Vector3(mp.x, 1.25 + 0.15 * zf, mp.z), 44 / zoom);
    const px = lt < 0.45 ? 18 : lt < 0.95 ? 10 : lt < 1.45 ? 5 : 0;
    U.pixel.value = px; U.noise.value = 0.1; U.chroma.value = 0.002;
    U.flash.value = [0.45, 0.95, 1.45].some(k => lt > k && lt < k + 0.05) ? 0.25 : U.flash.value;
    osdL = ['CAM 09   PLATFORM 9', fmt(ts)]; rec = false; osdR = `❚❚ FRAME +${step}`;
    ptz = `ZOOM ${zoom.toFixed(1)}x` + (px ? '  ENHANCING' : '');
    ret = { w: lerp(520, 380, zf), h: lerp(880, 760, zf), label: TM.meeraHere <= t ? 'ID?  M. — CLEANING' : '' };
  }
  else if (s.id === 'M_concourse') {
    scene = C.scene;
    const ts = 610 + lt;
    C.update(t, { mopFall: TM.mopFall, lightOut: TM.mopFall + 2.1 });
    const pan = easeInOut(smooth(0.0, 1.45, lt));
    const zz = easeInOut(smooth(1.55, 2.4, lt));
    const tg = new THREE.Vector3(-4, 0.8, 1.5).lerp(new THREE.Vector3(3.2, 0.55, 6.4), pan);
    const knock = t > TM.mopFall + 0.5 && t < TM.mopFall + 0.8 ? shake(t, 0.03, 30, 9) : new THREE.Vector3();
    aim(cam, CAM['02'].pos.clone().add(jitter).add(knock), tg, lerp(50, 50 / 3.2, zz));
    osdL = ['CAM 02   CONCOURSE', fmt(ts)]; osdR = null;
    if (pan > 0.02 && pan < 0.98) ptz = '► PTZ PAN';
    if (zz > 0.02) ptz = `ZOOM ${(1 + 2.2 * zz).toFixed(1)}x`;
    U.keepY.value = 0.75;
    if (t > TM.end0) { U.fade.value = 1 - 0.35 * smooth(TM.end0, TM.end0 + 0.5, t); }
  }

  // ---- render
  renderer.setRenderTarget(rtMain); renderer.render(scene, cam);
  renderer.setRenderTarget(null);
  U.time.value = t;
  renderer.render(quadScene, quadCam);

  // ---- overlay
  og.clearRect(0, 0, OW, OH);
  og.drawImage(glc, 0, 0, OW, OH);
  if (osdL) {
    corners();
    osd(osdL, osdR ? { right: osdR, rightColor: '#ffffff' } : {});
    if (rec && !osdR) recDot(t);
    if (ptz && !COVER) { og.save(); og.font = '34px "Share Tech Mono"'; og.fillStyle = YEL; og.shadowColor = '#000'; og.shadowBlur = 6; og.fillText(ptz, 86, 1520); og.restore(); }
  }
  if (ret) reticle(OW / 2, OH / 2 - 60, ret.w, ret.h, t, ret.label);
  header(COVER ? 99 : t);
  if (COVER) { coverText(); return; }
  if (t < TM.end0) captions(t);
  shareCard(t);
  endCard(t);
}
let COVER = false;
function coverText() {
  og.save(); og.textAlign = 'center'; og.textBaseline = 'middle';
  const L = [['THE TRAIN', '900 132px Montserrat', '#ffffff'], ['AT 3:03', '900 172px Montserrat', YEL], ['WASN\'T ON THE TIMETABLE', '800 54px Montserrat', '#ffffff']];
  L.forEach(([txt, f, c], i) => { og.font = f; const y = [1230, 1385, 1515][i]; og.lineWidth = 18; og.lineJoin = 'round'; og.strokeStyle = 'rgba(0,0,0,0.95)'; og.strokeText(txt, OW / 2, y); og.fillStyle = c; og.fillText(txt, OW / 2, y); });
  og.restore();
}
window.renderCover = (t) => { COVER = true; frame(t); COVER = false; return ov.toDataURL('image/jpeg', 0.93); };

window.setup = async (timingUrl) => {
  const tm = await (await fetch(timingUrl)).json();
  W = tm.words; LINE = Object.fromEntries(tm.lines.map(l => [l.id, l]));
  await Promise.all(['800 46px Montserrat', '900 80px Montserrat', '38px "Share Tech Mono"', '50px Caveat'].map(f => document.fonts.load(f)));
  buildTimeline();
  return { dur: DUR, cues, shots: SHOTS };
};
window.renderAt = (t, q = 0.9) => { frame(t); return ov.toDataURL('image/jpeg', q); };
window.renderOnly = (t) => { frame(t); return true; };
