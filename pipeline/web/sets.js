// Control room, logbook insert, timetable insert, concourse.
import * as THREE from 'three';
import { box, boxMM, lam, emis, canvasTex, glow, Human, clamp, lerp, smooth, hash, vnoise, easeInOut, blobShadow } from './lib.js';

// ---------------------------------------------------------------- control room
export function makeControlRoom(feeds) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020302);
  scene.fog = new THREE.FogExp2(0x040504, 0.04);
  scene.add(new THREE.HemisphereLight(0x8fa49a, 0x111111, 0.35));
  const wallT = canvasTex(256, 256, (g) => { g.fillStyle = '#5b605a'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(0,0,0,${hash(i) * 0.08})`; g.fillRect(hash(i + 1) * 256, hash(i + 2) * 256, 3, 3); } });
  wallT.tex.wrapS = wallT.tex.wrapT = THREE.RepeatWrapping; wallT.tex.repeat.set(3, 1.5);
  boxMM(scene, lam(0xffffff, { map: wallT.tex, side: THREE.BackSide }), -4, 0, -3, 4, 3.2, 3);
  const floorT = canvasTex(256, 256, (g) => { g.fillStyle = '#34372f'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#26281f'; g.lineWidth = 3; for (let x = 0; x <= 256; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(256, x); g.stroke(); } });
  floorT.tex.wrapS = floorT.tex.wrapT = THREE.RepeatWrapping; floorT.tex.repeat.set(4, 3);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), lam(0xffffff, { map: floorT.tex })); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.002; scene.add(fl);
  // monitor wall
  const noiseC = canvasTex(160, 90);
  const monitors = [];
  const labels = ['CAM 02', 'CAM 08', 'CAM 03', 'CAM 11', 'CAM 09', 'CAM 05', 'CAM 06', 'CAM 01', 'CAM 10'];
  boxMM(scene, lam(0x161716), -2.0, 0.9, -2.98, 2.0, 3.05, -2.86);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const i = r * 3 + c;
    const x = -1.3 + c * 1.3, y = 2.55 - r * 0.72;
    box(scene, 1.24, 0.68, 0.1, lam(0x0b0b0b), x, y, -2.84);
    const src = feeds[labels[i]];
    const m = new THREE.MeshBasicMaterial({ map: src || noiseC.tex, color: 0xd5ffe0 });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.6), m); s.position.set(x, y, -2.785); scene.add(s);
    monitors.push({ m, label: labels[i], mesh: s });
  }
  const wallGlow = new THREE.PointLight(0xb8ffd0, 9, 7, 1.4); wallGlow.position.set(0, 1.9, -2.2); scene.add(wallGlow);
  glow(scene, 0xccffdd, 6, 0, 1.9, -2.7, 0.12);
  // desk
  boxMM(scene, lam(0x3b3a36), -2.6, 0.72, -2.2, 2.6, 0.78, -1.3);
  boxMM(scene, lam(0x222220), -2.55, 0, -2.15, -2.45, 0.72, -1.35); boxMM(scene, lam(0x222220), 2.45, 0, -2.15, 2.55, 0.72, -1.35);
  box(scene, 0.45, 0.03, 0.16, lam(0x1a1a1a), -0.6, 0.8, -1.75); box(scene, 0.45, 0.03, 0.16, lam(0x1a1a1a), 1.1, 0.8, -1.75);
  const book = box(scene, 0.42, 0.04, 0.3, lam(0x8a1414), 0.15, 0.8, -1.55);
  const bookPg = box(scene, 0.38, 0.01, 0.27, lam(0xe0ddd0), 0.15, 0.825, -1.55);
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 12), lam(0xdcdcdc)); mug.position.set(0.75, 0.83, -1.5); scene.add(mug);
  // lamp
  const lampG = new THREE.Group(); lampG.position.set(-1.0, 0.78, -1.9); scene.add(lampG);
  box(lampG, 0.18, 0.03, 0.18, lam(0x222222), 0, 0.015, 0);
  const arm = box(lampG, 0.03, 0.45, 0.03, lam(0x222222), 0.05, 0.24, 0.05); arm.rotation.x = 0.3;
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.16, 16, 1, true), lam(0x2a2a2a, { side: THREE.DoubleSide })); shade.position.set(0.05, 0.47, 0.18); shade.rotation.x = 0.5; lampG.add(shade);
  const lampL = new THREE.PointLight(0xffd9a0, 5, 3.2, 1.5); lampL.position.set(-0.9, 1.15, -1.65); scene.add(lampL);
  glow(scene, 0xffd9a0, 0.5, -0.95, 1.2, -1.68, 0.7);
  // timetable on right wall + clock on left wall
  const tt = timetableTex();
  const ttM = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.06), lam(0xffffff, { map: tt.tex })); ttM.position.set(3.97, 1.65, -1.6); ttM.rotation.y = -Math.PI / 2; scene.add(ttM);
  // chair + narrator
  const chair = new THREE.Group(); scene.add(chair);
  box(chair, 0.5, 0.08, 0.5, lam(0x1c1c1c), 0, 0.48, 0); box(chair, 0.5, 0.6, 0.07, lam(0x1c1c1c), 0, 0.85, 0.25);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 8), lam(0x333333)); stem.position.y = 0.25; chair.add(stem);
  box(chair, 0.6, 0.04, 0.06, lam(0x333333), 0, 0.04, 0); box(chair, 0.06, 0.04, 0.6, lam(0x333333), 0, 0.04, 0);
  const narr = new Human({ shirt: 0x26303d, pants: 0x1a1d22, skin: 0x8a6650, hair: 0x101010, lanyard: true });
  scene.add(narr.root); narr.root.rotation.y = Math.PI;
  const ceilP = boxMM(scene, emis(0xdff5e6, 0.0), -0.6, 3.17, -0.3, 0.6, 3.19, 0.3);
  function update(t, o = {}) {
    // noise monitors
    const g = noiseC.g, id = g.createImageData(160, 90);
    for (let i = 0; i < id.data.length; i += 4) { const v = hash(i * 0.013 + Math.floor(t * 30) * 1.7) * 120; id.data[i] = v * 0.8; id.data[i + 1] = v; id.data[i + 2] = v * 0.85; id.data[i + 3] = 255; }
    g.putImageData(id, 0, 0); noiseC.tex.needsUpdate = true;
    // narrator
    const st = o.stand ?? 0;
    if (st <= 0) { narr.sit(o.writing ?? 0, t); }
    else narr.standFrom(st);
    narr.root.position.set(0.1, 0, -0.95 - st * 0.12);
    chair.position.set(0.1, 0, -0.85 + easeInOut(clamp(st)) * 0.55); chair.rotation.y = st * 0.5;
    if (o.lean) { narr.chest.rotation.x += o.lean * 0.35; narr.root.position.z -= o.lean * 0.25; }
    wallGlow.intensity = 9 + vnoise(t * 6, 2) * 1.2;
  }
  return { scene, update, monitors, tt, narr, chair };
}

export function timetableTex() {
  return canvasTex(600, 850, (g) => {
    g.fillStyle = '#ecebe2'; g.fillRect(0, 0, 600, 850);
    g.fillStyle = '#1d1d1d'; g.fillRect(0, 0, 600, 120);
    g.fillStyle = '#fff'; g.font = 'bold 64px sans-serif'; g.fillText('PLATFORM 9', 34, 80);
    g.fillStyle = '#c9a417'; g.beginPath(); g.arc(530, 60, 40, 0, 7); g.fill();
    g.fillStyle = '#111'; g.font = 'bold 56px sans-serif'; g.textAlign = 'center'; g.fillText('9', 530, 80); g.textAlign = 'left';
    g.fillStyle = '#222'; g.font = 'bold 28px sans-serif'; g.fillText('LAST SERVICES  ·  MON–SUN', 34, 170);
    g.fillRect(34, 188, 532, 4);
    const rows = ['22:04', '22:28', '22:52', '23:16', '23:40'];
    g.font = '40px "Share Tech Mono", monospace';
    rows.forEach((r, i) => {
      const y = 250 + i * 62;
      g.fillStyle = '#222'; g.fillText(r, 50, y);
      g.font = '28px sans-serif'; g.fillText(i === 4 ? 'LAST TRAIN' : 'ALL STOPS', 250, y - 4); g.font = '40px "Share Tech Mono", monospace';
      g.fillStyle = '#bbb'; g.fillRect(34, y + 18, 532, 2);
    });
    g.fillStyle = '#111'; g.font = 'bold 30px sans-serif'; g.fillText('NO SERVICE 23:40 – 05:30', 50, 610);
    g.fillStyle = '#9a9a92'; for (let i = 0; i < 4; i++) g.fillRect(34, 650 + i * 40, 532, 2);
    g.font = '20px sans-serif'; g.fillStyle = '#555'; g.fillText('Times may vary. Please do not cross the yellow line.', 34, 820);
  });
}

// ---------------------------------------------------------------- logbook insert
export function makeLogbook() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020202);
  scene.add(new THREE.HemisphereLight(0x7f8a85, 0x111111, 0.25));
  const deskT = canvasTex(512, 512, (g) => { g.fillStyle = '#2f2a24'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(0,0,0,${0.08 + hash(i) * 0.12})`; g.lineWidth = 1 + hash(i + 3) * 3; g.beginPath(); const y = hash(i + 9) * 512; g.moveTo(0, y); g.bezierCurveTo(170, y + 8, 340, y - 8, 512, y + 4); g.stroke(); } });
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), lam(0xffffff, { map: deskT.tex })); desk.rotation.x = -Math.PI / 2; scene.add(desk);
  // book cover + pages
  boxMM(scene, lam(0x7a1010), -0.86, 0, -0.56, 0.86, 0.02, 0.56);
  const page = canvasTex(1400, 900);
  const pg = new THREE.Mesh(new THREE.PlaneGeometry(1.64, 1.05), lam(0xffffff, { map: page.tex })); pg.rotation.x = -Math.PI / 2; pg.position.y = 0.035; scene.add(pg);
  const lamp = new THREE.PointLight(0xffd7a0, 6, 4, 1.4); lamp.position.set(-0.9, 1.1, -0.5); scene.add(lamp);
  // pen
  const pen = new THREE.Group(); scene.add(pen);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.26, 10), lam(0x111111)); body.position.y = 0.13; pen.add(body);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.03, 10), lam(0xaaaaaa)); tip.rotation.x = Math.PI; tip.position.y = -0.005; pen.add(tip);
  pen.rotation.z = -0.55; pen.rotation.x = 0.25;
  // hand (simple)
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.1), lam(0x8a6650)); hand.position.set(0.11, 0.1, 0.03); hand.rotation.z = -0.5; pen.add(hand);
  const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.13, 0.15), lam(0x26303d)); sleeve.position.set(0.36, 0.21, 0.06); sleeve.rotation.z = -0.45; pen.add(sleeve);

  const old = [['23:40', 'LAST TRAIN DEP. PF 9   ✓'], ['00:12', 'GATES CLOSED - ALL PLATFORMS'], ['01:30', 'PATROL PF 7-10. ALL CLEAR'], ['02:45', 'CLEANING - CONCOURSE (MEERA)']];
  const NEW = ['03:04', 'CAM 09 - UNSCHEDULED TRAIN ??'];
  function draw(prog) {
    const g = page.g;
    g.fillStyle = '#e9e5d6'; g.fillRect(0, 0, 1400, 900);
    const sh = g.createLinearGradient(640, 0, 760, 0); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(0.5, 'rgba(0,0,0,0.35)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(640, 0, 120, 900);
    g.strokeStyle = 'rgba(70,110,160,0.45)'; g.lineWidth = 2;
    for (let y = 150; y < 880; y += 62) { g.beginPath(); g.moveTo(40, y); g.lineTo(660, y); g.moveTo(740, y); g.lineTo(1360, y); g.stroke(); }
    g.strokeStyle = 'rgba(190,40,40,0.5)'; g.beginPath(); g.moveTo(160, 60); g.lineTo(160, 880); g.moveTo(860, 60); g.lineTo(860, 880); g.stroke();
    g.fillStyle = '#333'; g.font = 'bold 30px sans-serif'; g.fillText('NIGHT LOG - CONTROL ROOM', 40, 100); g.fillText('PLATFORMS 7-10', 740, 100);
    g.font = '50px Caveat'; g.fillStyle = '#1d2f63';
    old.forEach(([a, b], i) => { const y = 140 + (i + 1) * 62; g.fillText(a, 52, y); g.fillText(b, 175, y); });
    // new red entry on the right page
    g.fillStyle = '#8f1010'; g.font = '56px Caveat';
    const full = NEW[0] + '   ' + NEW[1];
    const n = full.length * prog;
    const shown = full.slice(0, Math.floor(n));
    const y = 140 + 62;
    g.fillText(shown, 755, y);
    const w = g.measureText(shown).width;
    page.tex.needsUpdate = true;
    return { x: 755 + w, y };
  }
  function update(t, prog) {
    const p = draw(prog);
    const px = -0.82 + p.x / 1400 * 1.64, pz = -0.525 + (p.y - 10) / 900 * 1.05;
    const wob = prog > 0 && prog < 1 ? 1 : 0;
    pen.position.set(px + Math.sin(t * 40) * 0.004 * wob, 0.04 + (wob ? Math.abs(Math.sin(t * 22)) * 0.012 : 0.05), pz + Math.cos(t * 31) * 0.006 * wob);
    lamp.intensity = 6 + vnoise(t * 4, 1) * 0.4;
  }
  return { scene, update };
}

// ---------------------------------------------------------------- timetable insert (torch in the dark)
export function makeTimetable() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x010101);
  scene.add(new THREE.HemisphereLight(0x6c7a72, 0x080808, 0.12));
  const wallT = canvasTex(256, 256, (g) => { g.fillStyle = '#5b605a'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(0,0,0,${hash(i) * 0.1})`; g.fillRect(hash(i + 1) * 256, hash(i + 2) * 256, 2, 2); } });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), lam(0xffffff, { map: wallT.tex })); scene.add(wall);
  const tt = timetableTex();
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.06), lam(0xffffff, { map: tt.tex })); poster.position.z = 0.01; scene.add(poster);
  box(scene, 0.79, 1.1, 0.01, lam(0x222222), 0, 0, 0.003);
  const torch = new THREE.SpotLight(0xfff4dc, 18, 6, 0.16, 0.5, 1.2); scene.add(torch);
  const tgt = new THREE.Object3D(); scene.add(tgt); torch.target = tgt;
  function update(camPos, aim, t) { torch.position.copy(camPos).add(new THREE.Vector3(0.12, -0.08, 0)); tgt.position.copy(aim); torch.intensity = 18 + vnoise(t * 7, 4) * 1.5; }
  return { scene, update, poster };
}

// ---------------------------------------------------------------- concourse (upstairs)
export function makeConcourse() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020302);
  scene.fog = new THREE.FogExp2(0x050605, 0.03);
  scene.add(new THREE.HemisphereLight(0x95a49b, 0x171917, 0.4));
  const tile = canvasTex(256, 256, (g) => { g.fillStyle = '#5f615c'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 128) for (let x = 0; x < 256; x += 128) { g.fillStyle = (x + y) % 256 ? '#6c6e68' : '#5a5c57'; g.fillRect(x + 2, y + 2, 124, 124); } });
  tile.tex.wrapS = tile.tex.wrapT = THREE.RepeatWrapping; tile.tex.repeat.set(15, 12);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 24), new THREE.MeshPhongMaterial({ map: tile.tex, shininess: 60, specular: 0x333333 })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  boxMM(scene, lam(0x8b8c84, { side: THREE.BackSide }), -15, 0, -12, 15, 4.6, 12);
  // ceiling light panels + lights
  const panels = [], pls = [];
  for (let x = -12; x <= 12; x += 6) for (let z = -8; z <= 8; z += 5.3) {
    const m = emis(0xeaf7ee, 1.3); const p = box(scene, 1.2, 0.04, 0.6, m, x, 4.56, z); panels.push({ m, x, z });
  }
  for (const [x, z] of [[-8, 6], [0, 6], [6, 5], [-6, -4], [6, -4]]) { const l = new THREE.PointLight(0xe6f2e8, 16, 16, 1.6); l.position.set(x, 4.2, z); scene.add(l); pls.push(l); }
  // ticket gates at z=1.5
  for (let i = 0; i < 7; i++) {
    const x = -6 + i * 2;
    box(scene, 0.3, 1.0, 1.5, lam(0x6f7470), x, 0.5, 1.5);
    box(scene, 0.32, 0.05, 1.52, lam(0x2a2d2b), x, 1.02, 1.5);
    const ind = box(scene, 0.12, 0.08, 0.02, emis(i % 3 === 1 ? 0xff3030 : 0x30ff60, 1.6), x, 0.9, 2.26);
    glow(scene, i % 3 === 1 ? 0xff4040 : 0x40ff70, 0.4, x, 0.9, 2.3, 0.5);
    if (i < 6) { const pad = box(scene, 0.75, 0.5, 0.03, new THREE.MeshLambertMaterial({ color: 0x99a0a0, transparent: true, opacity: 0.45 }), x + 0.55, 0.75, 1.5); }
  }
  // down stairs to platforms at back + sign
  boxMM(scene, lam(0x050505), -2.2, -0.01, -9.5, 2.2, 0.005, -6.0);
  for (const s of [1, -1]) boxMM(scene, lam(0x9a9c95), s * 2.2, 0, -9.5, s * 2.3, 1.05, -6.0);
  boxMM(scene, lam(0x9a9c95), -2.3, 0, -6.1, 2.3, 1.05, -6.0);
  const sign = canvasTex(512, 160, (g) => { g.fillStyle = '#151515'; g.fillRect(0, 0, 512, 160); g.fillStyle = '#c9a417'; g.beginPath(); g.arc(80, 80, 55, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = 'bold 80px sans-serif'; g.textAlign = 'center'; g.fillText('9', 80, 108); g.fillStyle = '#eee'; g.textAlign = 'left'; g.font = 'bold 56px sans-serif'; g.fillText('PLATFORM 9', 160, 78); g.font = '36px sans-serif'; g.fillText('↓  CLOSED', 160, 128); });
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.8), new THREE.MeshLambertMaterial({ map: sign.tex, emissive: 0x777777, emissiveMap: sign.tex })); sg.position.set(0, 3.5, -5.8); scene.add(sg);
  box(scene, 0.03, 0.9, 0.03, lam(0x222222), -1, 4.1, -5.8); box(scene, 0.03, 0.9, 0.03, lam(0x222222), 1, 4.1, -5.8);
  // ticket machines on left wall
  for (let k = 0; k < 2; k++) { box(scene, 0.9, 1.8, 0.6, lam(0x3b4652), -14.6, 0.9, -2 + k * 1.3); const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.35), emis(0x88bbff, 0.9)); scr.position.set(-14.29, 1.3, -2 + k * 1.3); scr.rotation.y = Math.PI / 2; scene.add(scr); }
  // pillars
  for (const [x, z] of [[-8, -3], [8, -3], [-11, 3], [8, 9]]) box(scene, 0.8, 4.6, 0.8, lam(0x9b9c94), x, 2.3, z);
  // mop + bucket + wet-floor sign + puddle
  const B = new THREE.Group(); B.position.set(3.4, 0, 6.2); scene.add(B);
  const bucketM = lam(0xd8b416);
  const bk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.42, 16), bucketM); bk.position.y = 0.26; B.add(bk);
  box(B, 0.3, 0.28, 0.3, lam(0x777777), 0.0, 0.58, 0.0);
  for (const [x, z] of [[0.2, 0.2], [-0.2, 0.2], [0.2, -0.2], [-0.2, -0.2]]) { const w = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), lam(0x111111)); w.position.set(x, 0.04, z); B.add(w); }
  blobShadow(B, 0.45, 0.5);
  const mop = new THREE.Group(); mop.position.set(0.08, 0.35, 0.02); B.add(mop);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.45, 8), lam(0x3a6fb0)); handle.position.y = 0.72; mop.add(handle);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.18, 10), lam(0xbdb7a3)); head.position.y = -0.02; mop.add(head);
  const signT = canvasTex(256, 384, (g) => { g.fillStyle = '#e3c11b'; g.fillRect(0, 0, 256, 384); g.fillStyle = '#111'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.fillText('CAUTION', 128, 70); g.font = 'bold 30px sans-serif'; g.fillText('WET FLOOR', 128, 330); g.beginPath(); g.moveTo(128, 110); g.lineTo(210, 260); g.lineTo(46, 260); g.closePath(); g.lineWidth = 10; g.stroke(); g.beginPath(); g.arc(120, 150, 12, 0, 7); g.fill(); g.fillRect(105, 170, 22, 60); });
  const WS = new THREE.Group(); WS.position.set(2.2, 0, 7.3); WS.rotation.y = 0.6; scene.add(WS);
  for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.62), lam(0xffffff, { map: signT.tex, side: THREE.DoubleSide })); p.position.set(0, 0.3, s * 0.1); p.rotation.x = s * 0.18; WS.add(p); }
  const pud = new THREE.Mesh(new THREE.CircleGeometry(1.4, 32), new THREE.MeshPhongMaterial({ color: 0x1a1c1a, shininess: 200, specular: 0xaaaaaa, transparent: true, opacity: 0.55 }));
  pud.rotation.x = -Math.PI / 2; pud.position.set(3.0, 0.004, 6.6); pud.scale.set(1.0, 0.7, 1); scene.add(pud);
  const nearLight = new THREE.PointLight(0xe6f2e8, 10, 7, 1.5); nearLight.position.set(3.2, 4.1, 6.0); scene.add(nearLight);
  const nearPanel = panels.reduce((a, p) => (Math.hypot(p.x - 3.4, p.z - 6.2) < Math.hypot(a.x - 3.4, a.z - 6.2) ? p : a));
  function update(t, o = {}) {
    // mop falls at o.mopFall (seconds, scene-local t)
    const tf = o.mopFall ?? 1e9;
    let ang = 0.22;
    if (t > tf) {
      const u = t - tf;
      const fallT = 0.55;
      if (u < fallT) ang = 0.22 + (1.42 - 0.22) * Math.pow(u / fallT, 2);
      else { const b = u - fallT; ang = 1.42 - Math.abs(Math.sin(b * 14)) * 0.09 * Math.exp(-b * 6); }
    }
    mop.rotation.x = ang; mop.rotation.z = -0.08;
    // light over the bucket flickers then dies
    const lo = o.lightOut ?? 1e9;
    let lv = 1;
    if (t > lo - 0.9) lv = hash(Math.floor(t * 24)) > 0.45 ? 1 : 0.1;
    if (t > lo) lv = 0;
    nearLight.intensity = 10 * lv; nearPanel.m.emissiveIntensity = 1.3 * lv;
  }
  return { scene, update };
}

// ---------------------------------------------------------------- wristwatch insert (his own watch, real time)
export function makeWatch() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x030403);
  scene.add(new THREE.HemisphereLight(0x9fb0a6, 0x101010, 0.5));
  const key = new THREE.PointLight(0xe8f4ea, 6, 4, 1.4); key.position.set(0.3, 1.2, 0.6); scene.add(key);
  // out-of-focus platform lights behind (bokeh)
  const bokeh = [];
  for (let i = 0; i < 14; i++) {
    const s = glow(scene, i % 4 === 0 ? 0xffc060 : 0xdfffe8, 0.5 + hash(i) * 0.7, (hash(i + 1) - 0.5) * 3.2, 0.4 + hash(i + 2) * 2.2, -2.5 - hash(i + 3) * 2, 0.22 + hash(i + 4) * 0.2);
    bokeh.push(s);
  }
  const arm = new THREE.Group(); scene.add(arm);
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.7, 16), lam(0x26303d)); sleeve.rotation.z = Math.PI / 2; sleeve.position.x = 0.48; arm.add(sleeve);
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.058, 0.32, 16), lam(0x8a6650)); wrist.rotation.z = Math.PI / 2; wrist.position.x = 0.0; arm.add(wrist);
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.11), lam(0x8a6650)); hand.position.set(-0.24, -0.005, 0); arm.add(hand);
  const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.061, 0.061, 0.045, 20), lam(0x111111)); strap.rotation.z = Math.PI / 2; strap.position.x = 0.04; arm.add(strap);
  const caseM = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.022, 0.07), lam(0x2b2d2c)); caseM.position.set(0.04, 0.062, 0); arm.add(caseM);
  const lcd = canvasTex(256, 192);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.045), new THREE.MeshLambertMaterial({ map: lcd.tex, emissive: 0xffffff, emissiveMap: lcd.tex, emissiveIntensity: 0.2 }));
  face.rotation.x = -Math.PI / 2; face.position.set(0.04, 0.0735, 0); arm.add(face);
  for (const z of [-0.036, 0.036]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.01, 0.008), lam(0x777777)); b.position.set(0.04 + (z > 0 ? 0.02 : -0.02), 0.062, z); arm.add(b); }
  function seg(g, ch, x, y, w, h, on, off) { // 7-segment digit
    const S = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcfgd' }[ch] || '';
    const th = w * 0.18;
    const R = { a: [x + th, y, w - 2 * th, th], d: [x + th, y + h - th, w - 2 * th, th], g: [x + th, y + h / 2 - th / 2, w - 2 * th, th], f: [x, y + th, th, h / 2 - th], b: [x + w - th, y + th, th, h / 2 - th], e: [x, y + h / 2, th, h / 2 - th], c: [x + w - th, y + h / 2, th, h / 2 - th] };
    for (const k in R) { g.fillStyle = S.includes(k) ? on : off; g.fillRect(...R[k]); }
  }
  function draw(ts, light) {
    const g = lcd.g; const bg = light ? '#7fe0a0' : '#8f9a88';
    g.fillStyle = bg; g.fillRect(0, 0, 256, 192);
    const on = '#0d140f', off = light ? 'rgba(0,0,0,0.06)' : 'rgba(0,0,0,0.07)';
    const s = Math.floor(ts), hh = 3 + Math.floor(s / 3600), mm = Math.floor(s / 60) % 60, ss = s % 60;
    const d = [Math.floor(hh / 10), hh % 10, Math.floor(mm / 10), mm % 10];
    const xs = [16, 66, 136, 186];
    d.forEach((v, i) => seg(g, String(v), xs[i], 54, 40, 84, on, off));
    g.fillStyle = (ts % 1) < 0.5 ? on : off; g.fillRect(118, 78, 9, 9); g.fillRect(118, 108, 9, 9);
    seg(g, String(Math.floor(ss / 10)), 176, 150, 18, 34, on, off); seg(g, String(ss % 10), 200, 150, 18, 34, on, off);
    g.fillStyle = on; g.font = 'bold 22px sans-serif'; g.fillText('SAT', 16, 34); g.fillText('AM', 200, 34);
    lcd.tex.needsUpdate = true;
    face.material.emissiveIntensity = light ? 0.9 : 0.15;
  }
  function update(t, lt, ts) {
    const up = easeInOut(clamp(lt / 0.45));
    arm.position.set(0.02, lerp(-0.25, 0, up) + vnoise(t * 1.4, 2) * 0.006, lerp(0.15, 0, up));
    arm.rotation.set(lerp(-0.5, -0.25, up) + vnoise(t, 3) * 0.02, 0.15, lerp(0.3, 0.05, up));
    draw(ts, lt > 0.55);
    bokeh.forEach((b, i) => { b.material.opacity = (0.22 + hash(i + 4) * 0.2) * (0.85 + 0.15 * Math.sin(t * 3 + i)); });
  }
  return { scene, update, face };
}
