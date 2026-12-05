// Platform 9: island platform, train, stairs + gate, clock, indicator board.
// World: platform along x (-60..60), island z -5.5..5.5, top y=0. Track A z=7.25 (train side), track B z=-7.25.
import * as THREE from 'three';
import { box, boxMM, lam, emis, canvasTex, glow, Human, follow, clamp, lerp, smooth, hash, vnoise, easeInOut } from './lib.js';

const L = 60;          // half length
const EDGE = 5.5;      // platform edge |z|
const CEIL = 5.5;
const WALL = 10.5;
const TRACK_Y = -1.1;
const STAIR = { xTop: -4, xBot: 8, yTop: 6, w: 1.6 };
export const GATE_X = 8.35;

function tileTex(w, h, tile, base, grout, jitter = 10) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = grout; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += tile) for (let x = 0; x < w; x += tile) {
      const v = Math.floor((hash(x * 3.1 + y * 7.7) - 0.5) * jitter);
      g.fillStyle = shade(base, v); g.fillRect(x + 2, y + 2, tile - 4, tile - 4);
    }
  });
}
function shade(hex, v) {
  const n = parseInt(hex.slice(1), 16);
  const c = (s) => Math.max(0, Math.min(255, ((n >> s) & 255) + v));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}

export function makePlatform() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x020302);
  scene.fog = new THREE.FogExp2(0x050706, 0.016);
  const W = new THREE.Group(); scene.add(W);
  scene.add(new THREE.HemisphereLight(0x9aa6a0, 0x1a1c1a, 0.55));

  // ---------- platform slab + floor ----------
  const floorT = tileTex(256, 256, 64, '#7d7f7a', '#4d4f4b', 14); floorT.tex.wrapS = floorT.tex.wrapT = THREE.RepeatWrapping; floorT.tex.repeat.set(2 * L / 2.4, 11 / 2.4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2 * L, 2 * EDGE), lam(0xffffff, { map: floorT.tex }));
  floor.rotation.x = -Math.PI / 2; W.add(floor);
  boxMM(W, lam(0x3a3c3a), -L, TRACK_Y, -EDGE, L, -0.005, EDGE);
  // tactile strips (yellow, dotted) + white edge lines
  const tact = canvasTex(256, 64, (g) => {
    g.fillStyle = '#c9a417'; g.fillRect(0, 0, 256, 64);
    g.fillStyle = '#e6c23a'; for (let x = 8; x < 256; x += 16) for (let y = 8; y < 64; y += 16) { g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill(); }
  }); tact.tex.wrapS = THREE.RepeatWrapping; tact.tex.repeat.set(2 * L / 2, 1);
  for (const s of [1, -1]) {
    const st = new THREE.Mesh(new THREE.PlaneGeometry(2 * L, 0.6), lam(0xffffff, { map: tact.tex }));
    st.rotation.x = -Math.PI / 2; st.position.set(0, 0.006, s * 4.7); W.add(st);
    const wl = new THREE.Mesh(new THREE.PlaneGeometry(2 * L, 0.15), lam(0xe8e8e0)); wl.rotation.x = -Math.PI / 2; wl.position.set(0, 0.007, s * 5.35); W.add(wl);
  }
  // ---------- track beds ----------
  const sleeperM = lam(0x2c2a26), railM = new THREE.MeshLambertMaterial({ color: 0x9a9a98, emissive: 0x151515 });
  for (const s of [1, -1]) {
    boxMM(W, lam(0x1d1e1c), -L - 120, TRACK_Y - 0.4, s * EDGE, L + 120, TRACK_Y, s * WALL);
    const n = Math.floor((2 * L + 200) / 0.75);
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.12, 2.5), sleeperM, n);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) { m4.makeTranslation(-L - 100 + i * 0.75, TRACK_Y + 0.06, s * 7.25); inst.setMatrixAt(i, m4); }
    W.add(inst);
    for (const r of [-0.72, 0.72]) boxMM(W, railM, -L - 120, TRACK_Y + 0.12, s * 7.25 + r - 0.04, L + 120, TRACK_Y + 0.27, s * 7.25 + r + 0.04);
  }
  // ---------- walls ----------
  const wallT = tileTex(512, 256, 32, '#b9b7a8', '#8d8b80', 12); wallT.tex.wrapS = wallT.tex.wrapT = THREE.RepeatWrapping; wallT.tex.repeat.set(2 * L / 8, 1);
  for (const s of [1, -1]) {
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(2 * L, CEIL - TRACK_Y), lam(0xffffff, { map: wallT.tex }));
    wm.position.set(0, (CEIL + TRACK_Y) / 2, s * WALL); wm.rotation.y = s > 0 ? Math.PI : 0; W.add(wm);
    // dark band + station name panels + "9" roundels + lightbox ads
    const band = boxMM(W, lam(0x2b3a33), -L, 2.2, s * (WALL - 0.02), L, 2.6, s * (WALL - 0.06));
    for (let x = -50; x <= 50; x += 20) {
      const rt = canvasTex(256, 256, (g) => {
        g.fillStyle = '#1b1b1b'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill();
        g.fillStyle = '#ececec'; g.beginPath(); g.arc(128, 128, 96, 0, 7); g.fill();
        g.fillStyle = '#111'; g.font = 'bold 150px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('9', 128, 136);
      });
      const r = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), lam(0xffffff, { map: rt.tex, transparent: true }));
      r.position.set(x, 3.4, s * (WALL - 0.05)); r.rotation.y = s > 0 ? Math.PI : 0; W.add(r);
      const ad = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.9), emis(0x8c938c, 0.35));
      ad.position.set(x + 9, 1.5, s * (WALL - 0.05)); ad.rotation.y = s > 0 ? Math.PI : 0; W.add(ad);
    }
  }
  // ---------- ceiling (with stair well hole x -4..8.6, z -1.9..1.9) ----------
  const ceilM = lam(0x2b2d2b);
  boxMM(W, ceilM, -L, CEIL, -WALL, L, CEIL + 0.3, -1.9);
  boxMM(W, ceilM, -L, CEIL, 1.9, L, CEIL + 0.3, WALL);
  boxMM(W, ceilM, -L, CEIL, -1.9, STAIR.xTop, CEIL + 0.3, 1.9);
  boxMM(W, ceilM, STAIR.xBot + 0.6, CEIL, -1.9, L, CEIL + 0.3, 1.9);
  // fluorescent strips
  const tubeM = emis(0xf2fff4, 1.6);
  const tubes = [];
  for (let x = -52; x <= 52; x += 4) for (const z of [-3.4, 3.4]) {
    const tb = box(W, 1.6, 0.08, 0.18, tubeM, x, CEIL - 0.06, z); tubes.push(tb);
  }
  // flickering tube (own material)
  const flickM = emis(0xf2fff4, 1.6);
  const flickTube = box(W, 1.6, 0.08, 0.18, flickM, -16, CEIL - 0.07, 3.4);
  const flickGlow = glow(W, 0xeeffee, 2.2, -16, CEIL - 0.2, 3.4, 0.35);
  const lights = [];
  for (const x of [-46, -30, -14, 18, 34, 50]) {
    const pl = new THREE.PointLight(0xe6f2e8, 26, 26, 1.6); pl.position.set(x, CEIL - 0.4, 0); W.add(pl); lights.push(pl);
  }
  // ---------- end walls with tunnel mouths ----------
  const endM = lam(0x4a4b47), tunM = lam(0x121311, { side: THREE.BackSide });
  for (const sx of [1, -1]) {
    const x = sx * L;
    boxMM(W, endM, x, TRACK_Y - 0.4, -5.6, x + sx * 0.6, CEIL + 0.3, 5.6);
    for (const sz of [1, -1]) {
      boxMM(W, endM, x, TRACK_Y - 0.4, sz * 9.9, x + sx * 0.6, CEIL + 0.3, sz * WALL);
      boxMM(W, endM, x, 4.2, sz * 5.6, x + sx * 0.6, CEIL + 0.3, sz * 9.9);
      const tn = boxMM(W, tunM, x, TRACK_Y - 0.4, sz * 5.6, x + sx * 130, 4.2, sz * 9.9);
    }
  }
  // tunnel lights for track A, +x tunnel (train arrives from here)
  const tunLights = [];
  for (let i = 0; i < 10; i++) {
    const x = L + 6 + i * 5;
    const m = emis(0xffffff, 0);
    const b = box(W, 0.5, 0.25, 0.12, m, x, 2.6, 9.75);
    const gl = glow(W, 0xdfffe6, 2.6, x, 2.6, 9.55, 0);
    tunLights.push({ m, gl });
  }
  // ---------- columns ----------
  const colT = tileTex(64, 256, 32, '#a8a698', '#7f7d72', 10);
  const colM = lam(0xffffff, { map: colT.tex });
  for (let x = -52; x <= 52; x += 8) {
    if (x > -9 && x < 11) continue;
    box(W, 0.7, CEIL, 0.7, colM, x, CEIL / 2, 0);
  }
  // ---------- stairs (descend +x from landing x=-4,y=6 to platform x=8,y=0) ----------
  const stepM = lam(0x6d6f6a), sideM = lam(0x9a9c95), noseM = lam(0xc9a417);
  const nSteps = 30, run = (STAIR.xBot - STAIR.xTop) / nSteps, rise = STAIR.yTop / nSteps;
  for (let i = 0; i < nSteps; i++) {
    const x0 = STAIR.xTop + i * run, ytop = STAIR.yTop - i * rise;
    boxMM(W, stepM, x0, ytop - rise - 0.25, -STAIR.w, x0 + run, ytop - rise, STAIR.w);
    boxMM(W, noseM, x0 + run - 0.05, ytop - rise - 0.01, -STAIR.w, x0 + run, ytop - rise + 0.005, STAIR.w);
  }
  const slope = Math.atan2(STAIR.yTop, STAIR.xBot - STAIR.xTop);
  const slen = Math.hypot(STAIR.yTop, STAIR.xBot - STAIR.xTop);
  for (const s of [1, -1]) {
    const bal = new THREE.Mesh(new THREE.BoxGeometry(slen, 1.15, 0.12), sideM);
    bal.position.set((STAIR.xTop + STAIR.xBot) / 2, STAIR.yTop / 2 + 0.45, s * (STAIR.w + 0.08)); bal.rotation.z = -slope; W.add(bal);
    const under = new THREE.Mesh(new THREE.BoxGeometry(slen, 0.5, STAIR.w * 2 + 0.3), lam(0x55574f));
    under.position.set((STAIR.xTop + STAIR.xBot) / 2, STAIR.yTop / 2 - 0.45, 0); under.rotation.z = -slope; if (s > 0) W.add(under);
    // well walls above ceiling and landing enclosure
    boxMM(W, lam(0x8e8f88), STAIR.xTop - 12, CEIL, s * 1.9, STAIR.xBot + 0.6, 9.5, s * 2.05);
  }
  boxMM(W, lam(0x2b2d2b), STAIR.xTop - 12, 9.5, -2.05, STAIR.xBot + 0.6, 9.8, 2.05);
  boxMM(W, stepM, STAIR.xTop - 12, STAIR.yTop - 0.3, -1.9, STAIR.xTop, STAIR.yTop, 1.9); // landing floor
  boxMM(W, lam(0x8e8f88), STAIR.xTop - 12, STAIR.yTop, -1.9, STAIR.xTop - 11.8, 9.5, 1.9);
  const stairLight = new THREE.PointLight(0xe8f4ea, 10, 14, 1.6); stairLight.position.set(1, 8.8, 0); W.add(stairLight);
  box(W, 1.6, 0.08, 0.18, tubeM, 1, 9.42, 0);
  // gate at the bottom of the stairs: roller lattice
  const gateT = canvasTex(512, 512, (g) => {
    g.clearRect(0, 0, 512, 512); g.strokeStyle = '#d8d8d0'; g.lineWidth = 7;
    for (let k = -512; k < 1024; k += 46) {
      g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 512, 512); g.stroke();
      g.beginPath(); g.moveTo(k + 512, 0); g.lineTo(k, 512); g.stroke();
    }
    g.lineWidth = 12; for (let x = 0; x <= 512; x += 92) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
  });
  gateT.tex.wrapS = gateT.tex.wrapT = THREE.RepeatWrapping; gateT.tex.repeat.set(1.4, 1.0);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, STAIR.w * 2 + 0.3, 16), lam(0x3c3e3a)); drum.rotation.x = Math.PI / 2; drum.position.set(GATE_X, 2.62, 0);
  const gate = new THREE.Mesh(new THREE.PlaneGeometry(STAIR.w * 2 + 0.3, 2.7), new THREE.MeshLambertMaterial({ map: gateT.tex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, color: 0xbfbfb8 }));
  gate.rotation.y = Math.PI / 2; gate.position.set(GATE_X, 1.35, 0); W.add(gate); W.add(drum);
  boxMM(W, lam(0x555752), GATE_X - 0.08, 2.7, -STAIR.w - 0.2, GATE_X + 0.08, 2.95, STAIR.w + 0.2);
  for (const s of [1, -1]) boxMM(W, lam(0x555752), GATE_X - 0.08, 0, s * (STAIR.w + 0.05), GATE_X + 0.08, 2.95, s * (STAIR.w + 0.25));
  const gateSign = canvasTex(256, 96, (g) => { g.fillStyle = '#b01e1e'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#fff'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.fillText('NO ENTRY', 128, 44); g.font = 'bold 22px sans-serif'; g.fillText('PLATFORM CLOSED', 128, 78); });
  const gs = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.3), lam(0xffffff, { map: gateSign.tex }));
  gs.rotation.y = Math.PI / 2; gs.position.set(GATE_X + 0.03, 1.4, 0); W.add(gs);
  const gs2 = gs.clone(); gs2.rotation.y = -Math.PI / 2; gs2.position.x = GATE_X - 0.03; W.add(gs2);

  // ---------- platform clock (analog, double-faced) ----------
  const clock = canvasTex(256, 256);
  const clockG = new THREE.Group(); clockG.position.set(15, 4.15, 2.4); W.add(clockG);
  box(clockG, 0.04, 0.9, 0.04, lam(0x222222), 0, 0.85, 0);
  const cbody = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 32), lam(0x1b1b1b)); cbody.rotation.z = Math.PI / 2; clockG.add(cbody);
  for (const s of [1, -1]) {
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.56, 40), new THREE.MeshLambertMaterial({ map: clock.tex, emissive: 0x666666, emissiveMap: clock.tex }));
    f.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2; f.position.x = s * 0.085; clockG.add(f);
  }
  const clockGlow = glow(clockG, 0xffffff, 1.8, -0.2, 0, 0, 0.12);
  function drawClock(ts) { // ts seconds after 03:00:00
    const g = clock.g; const sec = Math.floor(ts % 60); const fr = ts % 60; const min = (Math.floor(ts / 60) + (fr < 0.12 ? -0.25 * (1 - fr / 0.12) * Math.sin(fr / 0.12 * Math.PI) : 0)) % 60; const hr = 3 + Math.floor(ts / 60) / 60;
    g.fillStyle = '#f1f1ea'; g.fillRect(0, 0, 256, 256);
    g.save(); g.translate(128, 128);
    for (let i = 0; i < 60; i++) { g.save(); g.rotate(i * Math.PI / 30); g.fillStyle = '#111'; const big = i % 5 === 0; g.fillRect(-(big ? 4 : 1.5), -118, big ? 8 : 3, big ? 22 : 9); g.restore(); }
    const hand = (ang, w, l, col) => { g.save(); g.rotate(ang); g.fillStyle = col; g.fillRect(-w / 2, -l, w, l + 14); g.restore(); };
    hand(hr / 12 * Math.PI * 2, 12, 62, '#111');
    hand(min / 60 * Math.PI * 2, 8, 96, '#111');
    hand(sec / 60 * Math.PI * 2, 3, 104, '#c0201c');
    g.fillStyle = '#c0201c'; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill();
    g.restore(); clock.tex.needsUpdate = true;
  }

  // ---------- indicator board (amber dot matrix, scrolling) ----------
  const board = canvasTex(512, 128);
  const boardG = new THREE.Group(); boardG.position.set(-30, 4.25, 2.6); W.add(boardG);
  box(boardG, 0.3, 0.75, 2.8, lam(0x151515), 0, 0, 0);
  box(boardG, 0.04, 0.8, 0.04, lam(0x222222), 0, 0.75, -1.0); box(boardG, 0.04, 0.8, 0.04, lam(0x222222), 0, 0.75, 1.0);
  for (const s of [1, -1]) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.62), new THREE.MeshBasicMaterial({ map: board.tex }));
    f.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2; f.position.x = s * 0.16; boardG.add(f);
  }
  glow(boardG, 0xffb000, 3.2, -0.4, 0, 0, 0.09);
  const board2 = boardG.clone(); board2.position.set(28, 4.25, 2.6); W.add(board2);
  const GARB = '#%&@$*+=?/<>0123456789ABCDEFGHJKLMNPRSTUVWXYZ';
  function drawBoard(ts, t, bo = {}) {
    const g = board.g; g.fillStyle = '#060300'; g.fillRect(0, 0, 512, 128);
    g.font = 'bold 34px "Share Tech Mono", monospace'; g.fillStyle = '#ffae1a';
    g.fillText('PLATFORM 9', 14, 44);
    const hh = Math.floor(3 + ts / 3600), mm = Math.floor((ts / 60) % 60);
    g.textAlign = 'right'; g.fillText(`0${hh}:${String(mm).padStart(2, '0')}`, 498, 44); g.textAlign = 'left';
    g.save(); g.beginPath(); g.rect(0, 64, 512, 64); g.clip();
    if (bo.flick > 0) {
      let str = ''; for (let k = 0; k < 24; k++) str += GARB[Math.floor(hash(Math.floor(t * 24) * 31 + k) * GARB.length)];
      if (hash(Math.floor(t * 24) * 7.1) < 0.8) g.fillText(str, 14, 104);
    } else if (bo.mode === 'next') {
      if ((t % 0.9) < 0.65) { g.fillText('NEXT TRAIN', 14, 104); g.textAlign = 'right'; g.fillText('03:03', 498, 104); g.textAlign = 'left'; }
    } else {
      const msg = 'SERVICE ENDED  -  LAST TRAIN DEPARTED 23:40  -  DO NOT CROSS THE YELLOW LINE  -  ';
      const w = g.measureText(msg).width; const off = (t * 110) % w;
      g.fillText(msg + msg, 14 - off, 104);
    }
    g.restore();
    // dot-matrix mask
    g.fillStyle = 'rgba(6,3,0,0.55)';
    for (let y = 0; y < 128; y += 4) g.fillRect(0, y, 512, 1.5);
    for (let x = 0; x < 512; x += 4) g.fillRect(x, 0, 1.5, 128);
    board.tex.needsUpdate = true;
  }

  // ---------- train ----------
  const train = new THREE.Group(); W.add(train);
  const bodyM = lam(0x8f9590), darkM = lam(0x2a2c2c), stripeM = lam(0x6b2a2a), roofM = lam(0x5d615f);
  const interiorM = new THREE.MeshLambertMaterial({ color: 0x111111, emissive: 0xfff1d6, emissiveIntensity: 0.55, side: THREE.BackSide });
  const winM = new THREE.MeshLambertMaterial({ color: 0x101010, emissive: 0xfff1d6, emissiveIntensity: 0.0, transparent: true, opacity: 0.25 });
  const doors = [], CARS = 4, CL = 18, GAP = 0.8;
  const zIn = 5.92, zOut = 5.72, zFar = 8.75;
  for (let c = 0; c < CARS; c++) {
    const x0 = c * (CL + GAP), car = new THREE.Group(); car.position.x = x0; train.add(car);
    boxMM(car, darkM, 0, -0.95, zOut, CL, 0.05, zFar);                // underframe
    boxMM(car, roofM, 0, 2.62, zOut, CL, 3.15, zFar);                // roof
    boxMM(car, bodyM, 0, 0.05, zFar - 0.15, CL, 2.62, zFar);         // far wall
    boxMM(car, bodyM, -0.02, 0.05, zOut, 0.12, 2.62, zFar);          // end walls
    boxMM(car, bodyM, CL - 0.12, 0.05, zOut, CL + 0.02, 2.62, zFar);
    const inner = boxMM(car, interiorM, 0.15, 0.06, zIn, CL - 0.15, 2.6, zFar - 0.16);
    // seats + poles + light strip inside
    for (let s = 0; s < 3; s++) boxMM(car, lam(0x3d4a5a), 1 + s * 6, 0.06, zFar - 0.7, 4 + s * 6, 0.55, zFar - 0.16);
    for (let s = 0; s < 6; s++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.5, 6), lam(0xcfcfcf)); p.position.set(1.8 + s * 3, 1.3, 6.9); car.add(p); }
    boxMM(car, emis(0xffffff, 1.4), 0.5, 2.52, 7.1, CL - 0.5, 2.58, 7.4);
    // platform-side skin with door openings at 3, 9, 15
    const dpos = [3, 9, 15], dw = 0.75;
    let prev = 0.12;
    const skinSeg = (a, b) => {
      boxMM(car, bodyM, a, 0.05, zOut, b, 1.0, zIn);
      boxMM(car, stripeM, a, 0.9, zOut - 0.01, b, 1.0, zIn);
      // window piers
      const n = Math.max(1, Math.round((b - a) / 1.6));
      for (let k = 0; k <= n; k++) { const px = a + (b - a) * k / n; boxMM(car, bodyM, Math.max(a, px - 0.15), 1.0, zOut, Math.min(b, px + 0.15), 2.15, zIn); }
      const wg = boxMM(car, winM, a, 1.0, zOut + 0.08, b, 2.15, zOut + 0.1);
    };
    for (const d of dpos) { skinSeg(prev, d - dw - 0.05); prev = d + dw + 0.05; }
    skinSeg(prev, CL - 0.12);
    boxMM(car, bodyM, 0.12, 2.15, zOut, CL - 0.12, 2.62, zIn);
    for (const d of dpos) {
      const leafT = canvasTex(64, 128, (g) => { g.fillStyle = '#9aa09b'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#1a1a1a'; g.fillRect(12, 18, 40, 52); g.fillStyle = '#d8b21a'; g.fillRect(0, 0, 64, 4); });
      const lm = new THREE.MeshLambertMaterial({ map: leafT.tex });
      const L1 = box(car, 0.76, 2.1, 0.06, lm, d - 0.38, 1.1, zOut - 0.05);
      const R1 = box(car, 0.76, 2.1, 0.06, lm, d + 0.38, 1.1, zOut - 0.05);
      const spill = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.4), new THREE.MeshBasicMaterial({ color: 0xfff0d0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      spill.rotation.x = -Math.PI / 2; spill.position.set(d, 0.012, 4.55); car.add(spill);
      doors.push({ L: L1, R: R1, d, spill });
    }
  }
  // cab front (faces -x, at x=0)
  const cab = new THREE.Group(); train.add(cab);
  boxMM(cab, bodyM, -0.9, -0.95, zOut, 0.0, 2.9, zFar);
  boxMM(cab, lam(0x050607), -0.92, 1.2, 6.0, -0.88, 2.25, 8.45);
  const destM = new THREE.MeshLambertMaterial({ color: 0x050505, emissive: 0x0b0b0b });
  boxMM(cab, destM, -0.93, 2.35, 6.4, -0.89, 2.72, 8.05);
  boxMM(cab, stripeM, -0.93, 0.9, zOut, -0.89, 1.0, zFar);
  const hlM = emis(0xffffff, 3);
  const hls = [];
  for (const z of [6.2, 8.3]) { box(cab, 0.06, 0.18, 0.3, hlM, -0.94, 0.55, z); hls.push(glow(cab, 0xffffff, 2.6, -1.1, 0.55, z, 0.8)); }
  const bigGlow = glow(cab, 0xf6fff4, 5.5, -1.5, 0.8, 7.25, 0.2);
  const spot = new THREE.SpotLight(0xffffff, 120, 70, 0.5, 0.6, 1.4); spot.position.set(-1, 0.8, 7.25); train.add(spot);
  const spotT = new THREE.Object3D(); spotT.position.set(-30, -0.8, 6.5); train.add(spotT); spot.target = spotT;
  const tl1 = new THREE.PointLight(0xffe9c8, 0, 12, 1.5); tl1.position.set(9, 1.8, 4.6); train.add(tl1);
  const tl2 = new THREE.PointLight(0xffe9c8, 0, 12, 1.5); tl2.position.set(27, 1.8, 4.6); train.add(tl2);
  train.position.set(400, 0, 0);

  // ---------- characters ----------
  const meera = new Human({ shirt: 0x5c6a78, pants: 0x2a2f38, skin: 0x7a5844, hair: 0x0d0d0d, vest: 0xc6d21c, bun: true, backText: 'CLEANING' });
  W.add(meera.root); meera.root.visible = false;
  const narr = new Human({ shirt: 0x26303d, pants: 0x1a1d22, skin: 0x8a6650, hair: 0x101010, lanyard: true });
  W.add(narr.root); narr.root.visible = false;

  // ---------- dust motes ----------
  const NM = 500, mp = new Float32Array(NM * 3), mseed = [];
  for (let i = 0; i < NM; i++) { mseed.push([hash(i) * 120 - 60, hash(i + 0.3) * 5, hash(i + 0.7) * 10 - 5]); }
  const motesG = new THREE.BufferGeometry(); motesG.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(motesG, new THREE.PointsMaterial({ color: 0xffffff, size: 0.035, transparent: true, opacity: 0.55, depthWrite: false }));
  W.add(motes);

  // ---------- timeline of the 3:03 (ts = seconds after 03:00:00) ----------
  const A0 = 177.0, A1 = 183.6, DOPEN = 200.0, DCLOSE = 206.2, DEP = 207.6;
  function frontX(ts) {
    if (ts < A0) return 80 + (A0 - ts) * 32;
    if (ts < A1) { const u = (ts - A0) / (A1 - A0); return -22 + 102 * Math.pow(1 - u, 2.2); }
    if (ts < DEP) return -22;
    return -22 - 1.7 * (ts - DEP) * (ts - DEP);
  }
  function doorOpen(ts) { return smooth(DOPEN, DOPEN + 1.1, ts) * (1 - smooth(DCLOSE, DCLOSE + 1.0, ts)); }
  const meeraPath = [[200.2, -11.3, 0.45], [202.55, -13.0, 4.75], [203.05, -13.0, 4.75], [203.85, -13.0, 6.45], [204.75, -12.4, 7.35]];

  const state = { ts: 0 };
  function update(ts, t, o = {}) {
    state.ts = ts;
    const showTrain = o.train !== false;
    // train
    const fx = frontX(ts);
    train.visible = showTrain && fx < 300 && fx > -170;
    train.position.x = fx;
    const moving = (ts > A0 && ts < A1) || ts > DEP;
    train.position.y = moving ? vnoise(ts * 9, 3) * 0.012 : 0;
    train.rotation.x = moving ? vnoise(ts * 5, 5) * 0.003 : 0;
    const dO = doorOpen(ts);
    for (const d of doors) { d.L.position.x = d.d - 0.38 - dO * 0.74; d.R.position.x = d.d + 0.38 + dO * 0.74; d.spill.material.opacity = dO * 0.32; }
    tl1.intensity = tl2.intensity = train.visible ? 4 + dO * 18 : 0;
    // tunnel lights: switch on far->near just before arrival, off after departure
    tunLights.forEach((l, i) => {
      let on = showTrain && ts > A0 + (9 - i) * 0.055 - 0.05 && ts < DEP + 9 ? 1 : 0;
      if (o.tunnel) on = o.tunnel(i);
      const fl = on ? 0.85 + 0.15 * hash(Math.floor(t * 30) + i) : 0;
      l.m.emissiveIntensity = 2.2 * fl; l.gl.material.opacity = 0.75 * fl;
    });
    // fluorescent flicker
    const f = hash(Math.floor(t * 30) * 0.37);
    const flick = (f > 0.82 ? 0.15 : 1) * (vnoise(t * 3, 9) > 0.55 ? 0.3 : 1);
    const tubeLv = o.tubes ?? 1;
    tubeM.emissiveIntensity = 1.6 * tubeLv;
    flickM.emissiveIntensity = 1.6 * flick * tubeLv; flickGlow.material.opacity = 0.35 * flick * tubeLv;
    lights.forEach(l => l.intensity = 26 * tubeLv * (o.lightsLevel ?? 1));
    // gate: 0 closed .. 1 rolled up
    const go = clamp(o.gateOpen ?? 0) * 0.93;
    gate.scale.y = 1 - go; gate.position.y = 2.7 - 2.7 * (1 - go) / 2;
    gateT.tex.repeat.y = 1 - go; gateT.tex.offset.y = go;
    // clock & board
    drawClock(o.clockTs ?? ts); drawBoard(ts, t, o.board || {});
    // Meera
    meera.root.visible = !!o.meera && showTrain && ts > 199 && ts < DCLOSE + 0.4;
    if (meera.root.visible) {
      const p = follow(meeraPath, ts);
      meera.root.position.set(p.x, p.x < -12.2 && p.z > 5.9 ? 0.05 : 0, p.z);
      if (p.dir !== null) meera.root.rotation.y = p.dir;
      if (p.moving) meera.walk(p.dist / 1.25, 1); else { meera.reset(); }
      if (ts > 202.6 && ts < 203.1) { meera.head.rotation.x = -0.12; }
      meera.shadow.visible = p.z < 5.4;
    }
    // narrator (stairs / gate shots)
    narr.root.visible = !!o.narr;
    if (o.narr) o.narr(narr, t);
    // motes drift
    for (let i = 0; i < NM; i++) {
      const s = mseed[i];
      mp[i * 3] = s[0] + vnoise(t * 0.2 + i, 1) * 0.6; mp[i * 3 + 1] = (s[1] + t * 0.05 * (0.5 + hash(i))) % 5; mp[i * 3 + 2] = s[2] + vnoise(t * 0.25 + i, 2) * 0.6;
    }
    motesG.attributes.position.needsUpdate = true;
  }
  return { scene, update, state, train, meera, narr, frontX, A0, A1, DOPEN, gate, clockG, boardG, STAIR };
}
