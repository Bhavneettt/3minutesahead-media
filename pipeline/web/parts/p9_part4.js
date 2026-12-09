// Platform 9, Part 4: "Found object". Engine is web/main.js.
// Same night, 03:31. He came back up holding Meera's card; his own is gone from his lanyard though the clip is shut.
// The CCTV badge tracker follows it: on the stairs (CAM 11, 03:12) and on the yellow line (CAM 09, 03:13) it's on him;
// when the 3:03's doors close, his ID tag jumps into the doorway. The logbook already holds an entry in his hand:
// "08 DEC / 03:03 PF 9 - I GOT ON." Last: CAM 09 playback of the departure. The destination board, always blank,
// lights up as it pulls away towards the camera: SHANTI NAGAR, his home station.
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, hash, vnoise, shake, Human, canvasTex, box, boxMM, lam, emis, glow } from '../lib.js';
let P, CR, cam, aim, CAM, feedNames, feedRender, renderer, fmt, word, add, LINE, scr, GATE_X;
let TM, SHOTS, DUR;

export const TXT = {
  header: 'PLATFORM 9  -  PART 4',
  premise: ['A TRAIN THAT ISN\'T ON THE TIMETABLE', 'ONLY SHOWS UP ON CAMERA NINE'],
  share: ['SEND THIS TO SOMEONE', 'WHO TAKES THE METRO HOME'],
  end: ['IT KNOWS', 'HIS STOP', 'FOLLOW FOR PART 5'],
  cover: [['MY STAFF CARD', 104, '#ffffff'], ['VANISHED', 150, 'Y'], ['THE TRAIN KNOWS MY STOP', 54, '#ffffff']],
};
export const INSERTS = ['B_clip', 'C_wall', 'G_log'];

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const NARR = V(24.3, 0, 4.45);           // where he stood at 03:13 (Part 3)
const DOOR_LOCAL = 46.6;                 // train-local x of car 2's middle door (world 24.6 when stopped)
const REAL_REC = 13 * 60 + 18;           // CAM 09 clock when the train had stopped beside him
const DEP = 207.6;
const ID_ME = '0212', STATION = 'SHANTI NAGAR';
const GREEN = '#7dff9a', REDC = '#ff4a3d';
let spill, mcard, LOG, CLIP, destPlane, destTex, destGlow, fill;

export function build(ctx) {
  ({ P, CR, cam, aim, CAM, feedNames, feedRender, renderer, fmt, word, add, LINE, scr, GATE_X } = ctx);
  const T = (id) => LINE[id];
  TM = {
    doors: word('L6', 3).t0,             // "doors"
    close: word('L7', 2).t0,             // "close."
    gone: word('L7', 3).t0,              // "It's"
    stop: T('L9').t0 + 0.15,             // pen stops
    dated: T('L10').t0,
    go: word('L13', 2).t0,               // "pulled"
    lit: word('L13', 5).t0,              // "lit"
    share0: T('L14').t1 + 0.7, share1: T('L14').t1 + 2.3,
    end0: T('L14').t1 + 2.3,
  };
  DUR = TM.end0 + 2.8;
  SHOTS = [
    { id: 'A_cr', t0: 0, t1: T('L3').t0 },
    { id: 'B_clip', t0: T('L3').t0, t1: T('L4').t0 },
    { id: 'C_wall', t0: T('L4').t0, t1: T('L5').t0 },
    { id: 'D_stairs', t0: T('L5').t0, t1: T('L6').t0 },
    { id: 'E_doors', t0: T('L6').t0, t1: T('L7').t0 },
    { id: 'F_close', t0: T('L7').t0, t1: T('L8').t0 },
    { id: 'G_log', t0: T('L8').t0, t1: T('L11').t0 },
    { id: 'H_rew', t0: T('L11').t0, t1: T('L12').t0 },
    { id: 'I_board', t0: T('L12').t0, t1: DUR },
  ];
  // the moment the train's front passes under CAM 09 (frontX = -54)
  TM.pass = TM.go + Math.sqrt(32 / 1.7);

  // ---- props on the platform
  spill = new THREE.PointLight(0xfff1d6, 0, 7, 1.5); spill.position.set(24.6, 1.9, 5.5); P.scene.add(spill);
  // destination board face (cab front faces -x; the board box's front face is at train-local x -0.93)
  destTex = canvasTex(512, 112);
  destPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.35), new THREE.MeshBasicMaterial({ map: destTex.tex, color: 0xffffff }));
  destPlane.rotation.y = -Math.PI / 2; destPlane.position.set(-0.936, 2.535, 7.225); destPlane.visible = false; P.train.add(destPlane);
  destGlow = glow(P.train, 0xffa020, 3.2, -1.2, 2.53, 7.225, 0); destGlow.scale.set(3.4, 1.1, 1);
  // Meera's card in his left hand (control room)
  mcard = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.065, 0.006), new THREE.MeshLambertMaterial({ color: 0xeef0ea, emissive: 0x444444 }));
  mcard.position.set(0, -0.36, 0.07); CR.narr.armL.lo.add(mcard);
  fill = new THREE.PointLight(0xd6eedf, 0, 7, 1.4); fill.position.set(2.2, 2.3, 1.2); CR.scene.add(fill);   // CAM 01's IR fill, only for the live shot

  LOG = makeLog();
  CLIP = makeClip();

  // ---- sound cues
  const S = Object.fromEntries(SHOTS.map(s => [s.id, s]));
  add(0, 'static', { d: 0.14 });
  add(0, 'drone', { d: DUR });
  SHOTS.slice(1).forEach(s => add(s.t0, INSERTS.includes(s.id) ? 'cut_soft' : 'static', { d: 0.1 }));
  add(0, 'room_hum', { d: S.B_clip.t0 });
  add(0.05, 'warn_beep', { d: S.B_clip.t0 - 0.3, period: 0.9 });
  add(0.3, 'zoom_servo', { d: 1.6 });
  add(S.B_clip.t0, 'room_hum', { d: S.D_stairs.t0 - S.B_clip.t0, gain: 0.6 });
  add(S.B_clip.t0 + 0.55, 'torch_click', {});
  add(S.B_clip.t0 + 0.95, 'torch_click', {});
  add(S.C_wall.t0, 'rewind', { d: S.D_stairs.t0 - S.C_wall.t0 });
  add(S.D_stairs.t0, 'playback_bed', { d: S.G_log.t0 - S.D_stairs.t0 });
  add(S.D_stairs.t0 + 0.05, 'gate_roll', { d: 1.3 });
  add(S.D_stairs.t0 + 1.4, 'footsteps', { d: S.E_doors.t0 - S.D_stairs.t0 - 1.5, every: 0.52 });
  add(TM.doors - 0.9, 'door_chime', {});
  add(TM.doors, 'door_open', {});
  add(S.F_close.t0, 'rewind', { d: 0.3 });
  add(TM.close, 'door_chime', {});
  add(TM.close + 0.2, 'door_open', {});
  add(TM.gone, 'glitch_flash', { d: 0.18 });
  add(TM.gone + 0.05, 'hit_low', { gain: 0.8 });
  add(S.G_log.t0, 'room_hum', { d: S.H_rew.t0 - S.G_log.t0, gain: 0.5 });
  add(S.G_log.t0, 'pen_write', { d: TM.stop - S.G_log.t0 - 0.3, t0w: S.G_log.t0 + 0.3 });
  add(TM.stop + 0.6, 'heartbeat', { d: S.H_rew.t0 - TM.stop - 0.4, bpm0: 70, bpm1: 96 });
  add(TM.dated, 'hit_low', { gain: 0.7 });
  add(S.H_rew.t0, 'rewind', { d: S.I_board.t0 - S.H_rew.t0 - 0.3 });
  add(S.H_rew.t0 + 1.0, 'train_pass_rev', { d: 0.9 });
  add(S.I_board.t0, 'playback_bed', { d: TM.pass - S.I_board.t0 });
  add(S.I_board.t0 + 0.2, 'zoom_servo', { d: 2.2 });
  add(TM.go - 0.6, 'door_chime', {});
  add(TM.go, 'train_depart', { d: TM.pass - TM.go + 0.2 });
  add(TM.lit, 'board_flip', { d: 0.45 });
  add(TM.lit + 0.4, 'hit_low', {});
  add(TM.lit + 0.45, 'board_hum', { d: TM.pass - TM.lit - 0.45 });
  add(TM.pass - 0.25, 'whoosh', { d: 0.5 });
  add(TM.pass, 'static', { d: 0.6 });
  add(TM.end0, 'sting', {});
  return { SHOTS, TM, DUR };
}

// ---------------------------------------------------------------- helpers
const handheld = (t, a = 1) => V(vnoise(t * 0.8, 1) * 0.03 * a, (Math.sin(t * 1.7) * 0.012 + vnoise(t * 0.6, 2) * 0.02) * a, vnoise(t * 0.7, 3) * 0.03 * a);
function pov(U) { U.mode.value = 1; U.noise.value = 0.07; U.vig.value = 1.25; U.exposure.value = 1.35; U.keepY.value = 0.75; }
function standNarr(n) { n.root.position.copy(NARR); n.root.rotation.y = Math.PI / 2 + 0.06; n.reset(); n.head.rotation.y = -0.1; }
// a tracking box around a 3D point, sized from a world half-height
function tagAt(p, halfH, aspect, label, color, alpha = 1) {
  const a = scr(p), b = scr(p.clone().add(V(0, halfH, 0)));
  const h = Math.max(60, Math.abs(b.y - a.y) * 2);
  return { x: a.x, y: a.y, w: h * aspect, h, label, color, alpha };
}
function drawDest(t, on) {
  const g = destTex.g; g.fillStyle = '#060300'; g.fillRect(0, 0, 512, 112);
  if (on > 0) {
    g.font = 'bold 66px "Share Tech Mono", monospace'; g.fillStyle = '#ffae1a'; g.textAlign = 'center';
    if (on < 1) {
      const GARB = '#%&@$*+=?/<>0123456789ABCDEFGHJKLMNPRSTUVWXYZ';
      let s = ''; for (let k = 0; k < 12; k++) s += GARB[Math.floor(hash(Math.floor(t * 24) * 13 + k) * GARB.length)];
      if (hash(Math.floor(t * 24) * 3.3) < 0.75) g.fillText(s, 256, 80);
    } else g.fillText(STATION, 256, 80);
    g.textAlign = 'left';
  }
  g.fillStyle = 'rgba(6,3,0,0.55)';
  for (let y = 0; y < 112; y += 4) g.fillRect(0, y, 512, 1.5);
  for (let x = 0; x < 512; x += 4) g.fillRect(x, 0, 1.5, 112);
  destTex.tex.needsUpdate = true;
}

// ---------------------------------------------------------------- insert: the empty lanyard clip
function makeClip() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x030403);
  scene.add(new THREE.HemisphereLight(0x9fb0a6, 0x101010, 0.45));
  const key = new THREE.PointLight(0xffe2b8, 5, 3, 1.4); key.position.set(-0.35, 0.45, 0.45); scene.add(key);
  const shirtT = canvasTex(256, 256, (g) => { g.fillStyle = '#26303d'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${hash(i) > 0.5 ? '255,255,255' : '0,0,0'},${hash(i + 3) * 0.06})`; g.fillRect(hash(i + 1) * 256, hash(i + 2) * 256, 2, 1); } });
  const shirt = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), lam(0xffffff, { map: shirtT.tex })); scene.add(shirt);
  // a shirt button placket + pocket seam
  box(scene, 0.03, 1.4, 0.004, lam(0x1e2631), 0.12, 0, 0.002);
  for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.004, 10), lam(0xbfc3c8)); b.rotation.x = Math.PI / 2; b.position.set(0.12, -0.5 + k * 0.33, 0.006); scene.add(b); }
  // lanyard ribbon (two strands) with repeated print
  const ribT = canvasTex(64, 512, (g) => { g.fillStyle = '#1f4f8a'; g.fillRect(0, 0, 64, 512); g.save(); g.translate(40, 0); g.rotate(Math.PI / 2); g.fillStyle = '#d8dde4'; g.font = 'bold 22px sans-serif'; for (let y = 10; y < 512; y += 150) g.fillText('METRO RAIL', y, 0); g.restore(); });
  const RING = V(-0.03, 0.02, 0.02);
  const strands = [];
  for (const s of [1, -1]) {
    const top = V(-0.03 + s * 0.13, 0.5, 0.012);
    const r = new THREE.Mesh(new THREE.PlaneGeometry(0.026, 1), lam(0xffffff, { map: ribT.tex, side: THREE.DoubleSide }));
    scene.add(r); strands.push({ r, top });
  }
  const placeStrands = (ringPos) => strands.forEach(({ r, top }) => {
    const a = ringPos.clone().add(V(0, 0.014, -0.008)), d = top.clone().sub(a);
    r.scale.y = d.length(); r.position.copy(a).add(top).multiplyScalar(0.5); r.rotation.set(0, 0, Math.atan2(-d.x, d.y));
  });
  // clip assembly: split ring, swivel, black bulldog clip with its jaw shut on nothing
  const clip = new THREE.Group(); clip.position.copy(RING); scene.add(clip);
  const metal = new THREE.MeshPhongMaterial({ color: 0xb8bcc0, specular: 0xffffff, shininess: 80, emissive: 0x1a1a1a });
  const plastic = new THREE.MeshPhongMaterial({ color: 0x1b1b1b, specular: 0x555555, shininess: 40 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0022, 8, 24), metal); clip.add(ring);
  box(clip, 0.006, 0.016, 0.004, metal, 0, -0.018, 0);                                  // swivel
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.026, 4, 12), plastic); body.position.y = -0.044; body.scale.z = 0.6; clip.add(body);
  for (let k = 0; k < 4; k++) box(clip, 0.002, 0.003, 0.01, lam(0x6a6d70), -0.0045 + k * 0.003, -0.065, 0.0);   // teeth, shut on nothing
  // thumb and index finger pinching the clip, from below right
  const hand = new THREE.Group(); scene.add(hand);
  const skin = new THREE.MeshLambertMaterial({ color: 0x8a6650 });
  const finger = (x, y, z, rz, len, rad) => { const f = new THREE.Mesh(new THREE.CapsuleGeometry(rad, len, 4, 10), skin); f.position.set(x, y, z); f.rotation.z = rz; hand.add(f); return f; };
  finger(0.022, -0.068, 0.016, 0.85, 0.05, 0.0085);     // thumb, in front
  finger(0.024, -0.058, -0.004, 1.15, 0.058, 0.0075);   // index, behind
  finger(0.06, -0.1, 0.0, 0.6, 0.06, 0.016);            // base of the hand
  const sleeve = box(hand, 0.1, 0.22, 0.09, lam(0x26303d), 0.12, -0.2, 0.0); sleeve.rotation.z = 0.6;
  function update(t, lt) {
    const lift = easeOut(clamp(lt / 0.6));
    const p = RING.clone().add(V(0, lerp(-0.035, 0, lift), lerp(0, 0.03, lift)));
    clip.position.copy(p); clip.rotation.z = Math.sin(t * 2.3) * 0.04 * (1 - lift * 0.7); clip.rotation.x = -0.25 * lift;
    hand.position.copy(p).sub(RING); hand.position.x += -0.03;
    placeStrands(p);
    key.intensity = 5 + vnoise(t * 3, 4) * 0.3;
  }
  return { scene, update, clip };
}

// ---------------------------------------------------------------- insert: the red night log, with tomorrow's entry
function makeLog() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020202);
  scene.add(new THREE.HemisphereLight(0x7f8a85, 0x111111, 0.25));
  const deskT = canvasTex(512, 512, (g) => { g.fillStyle = '#2f2a24'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(0,0,0,${0.08 + hash(i) * 0.12})`; g.lineWidth = 1 + hash(i + 3) * 3; g.beginPath(); const y = hash(i + 9) * 512; g.moveTo(0, y); g.bezierCurveTo(170, y + 8, 340, y - 8, 512, y + 4); g.stroke(); } });
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), lam(0xffffff, { map: deskT.tex })); desk.rotation.x = -Math.PI / 2; scene.add(desk);
  boxMM(scene, lam(0x7a1010), -0.86, 0, -0.56, 0.86, 0.02, 0.56);
  const page = canvasTex(1400, 900);
  const pg = new THREE.Mesh(new THREE.PlaneGeometry(1.64, 1.05), lam(0xffffff, { map: page.tex })); pg.rotation.x = -Math.PI / 2; pg.position.y = 0.035; scene.add(pg);
  const lamp = new THREE.PointLight(0xffd7a0, 6, 4, 1.4); lamp.position.set(-0.9, 1.1, -0.5); scene.add(lamp);
  const pen = new THREE.Group(); scene.add(pen);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.26, 10), lam(0x111111)); body.position.y = 0.13; pen.add(body);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.03, 10), lam(0xaaaaaa)); tip.rotation.x = Math.PI; tip.position.y = -0.005; pen.add(tip);
  pen.rotation.z = -0.55; pen.rotation.x = 0.25;
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.1), lam(0x8a6650)); hand.position.set(0.11, 0.1, 0.03); hand.rotation.z = -0.5; pen.add(hand);
  const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.13, 0.15), lam(0x26303d)); sleeve.position.set(0.36, 0.21, 0.06); sleeve.rotation.z = -0.45; pen.add(sleeve);
  const old = [['23:40', 'LAST TRAIN DEP. PF 9   ✓'], ['00:12', 'GATES CLOSED - ALL PLATFORMS'], ['01:30', 'PATROL PF 7-10. ALL CLEAR'], ['02:45', 'CLEANING - CONCOURSE (MEERA)']];
  const MINE = '03:31   MY ID CARD - MISSING';
  const toW = (x, y) => V(-0.82 + x / 1400 * 1.64, 0.035, -0.525 + (y - 10) / 900 * 1.05);
  function draw(prog) {
    const g = page.g;
    g.fillStyle = '#e9e5d6'; g.fillRect(0, 0, 1400, 900);
    const sh = g.createLinearGradient(640, 0, 760, 0); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(0.5, 'rgba(0,0,0,0.35)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(640, 0, 120, 900);
    g.strokeStyle = 'rgba(70,110,160,0.45)'; g.lineWidth = 2;
    for (let y = 150; y < 880; y += 62) { g.beginPath(); g.moveTo(40, y); g.lineTo(660, y); g.moveTo(740, y); g.lineTo(1360, y); g.stroke(); }
    g.strokeStyle = 'rgba(190,40,40,0.5)'; g.beginPath(); g.moveTo(160, 60); g.lineTo(160, 880); g.moveTo(860, 60); g.lineTo(860, 880); g.stroke();
    g.fillStyle = '#333'; g.font = 'bold 30px sans-serif'; g.fillText('NIGHT LOG - CONTROL ROOM', 40, 100); g.fillText('PLATFORMS 7-10   ·   07 DEC', 740, 100);
    g.font = '50px Caveat'; g.fillStyle = '#1d2f63';
    old.forEach(([a, b], i) => { const y = 140 + (i + 1) * 62; g.fillText(a, 52, y); g.fillText(b, 175, y); });
    g.fillStyle = '#8f1010'; g.font = '56px Caveat';
    g.fillText('03:04   CAM 09 - UNSCHEDULED TRAIN ??', 755, 202);
    const shown = MINE.slice(0, Math.floor(MINE.length * prog));
    g.fillText(shown, 755, 264);
    const w = g.measureText(shown).width;
    // tomorrow, further down the same page, same hand, same red pen
    g.save(); g.translate(1050, 512); g.rotate(-0.015);
    g.font = '64px Caveat'; g.textAlign = 'center'; g.fillText('-  08 DEC  -', 0, 0);
    g.textAlign = 'left'; g.font = '58px Caveat'; g.fillText('03:03   PF 9 - I GOT ON.', -295, 70);
    g.restore();
    page.tex.needsUpdate = true;
    return { x: 755 + w, y: 264 };
  }
  function update(t, prog, penAway) {
    const p = draw(prog);
    const pw = toW(p.x, p.y - 10);
    const wob = prog > 0 && prog < 1 && !penAway ? 1 : 0;
    pen.position.set(pw.x + Math.sin(t * 40) * 0.004 * wob, 0.04 + (wob ? Math.abs(Math.sin(t * 22)) * 0.012 : 0.05) + penAway * 0.08, pw.z + Math.cos(t * 31) * 0.006 * wob);
    lamp.intensity = 6 + vnoise(t * 4, 1) * 0.4;
    return pw;
  }
  return { scene, update, toW };
}

// ---------------------------------------------------------------- Part 2's walk from the gate (CAM 11, 03:12:40)
const PATH = [[0.0, 7.35, 0.2], [0.75, 7.6, 0.2], [1.7, 9.4, 0.6], [5.6, 14.6, 3.6], [9.6, 24.6, 4.6]];
function narrBase(n, t) {
  let x = PATH[PATH.length - 1][1], z = PATH[PATH.length - 1][2], dir = Math.PI / 2, moving = false, dist = 0;
  for (let i = 0; i < PATH.length - 1; i++) {
    const [t0, x0, z0] = PATH[i], [t1, x1, z1] = PATH[i + 1];
    const seg = Math.hypot(x1 - x0, z1 - z0);
    if (t < t1) { const u = clamp((t - t0) / (t1 - t0)); x = lerp(x0, x1, u); z = lerp(z0, z1, u); dir = Math.atan2(x1 - x0, z1 - z0); moving = seg > 0.05 && t > t0; dist += seg * u; break; }
    dist += seg;
  }
  const y = x < 8 ? Math.max(0, 6 * (8 - x) / 12) : 0;
  n.root.position.set(x, y, z); n.root.rotation.y = dir;
  if (moving) n.walk(dist / 1.3, 1, 0.5); else n.reset();
  const duck = smooth(0.55, 0.95, t) * (1 - smooth(1.5, 2.0, t));
  n.chest.rotation.x += duck * 0.75; n.hips.position.y -= duck * 0.22; n.head.rotation.x += duck * 0.2;
}

// ---------------------------------------------------------------- shots
export function shot(s, t, lt, sd, out, U, jitter) {
  P.scene.fog.density = 0.016;
  spill.intensity = 0; destPlane.visible = false; destGlow.material.opacity = 0;
  CR.narr.root.visible = true; CR.narr.card.visible = true; mcard.visible = false; fill.intensity = 0;

  if (s.id === 'A_cr') {
    // CAM 01 live, 03:31: he stands facing the camera, looking down at an empty clip, Meera's card in his other hand.
    out.scene = CR.scene;
    for (const n of feedNames) feedRender(n, 640 + t, t);
    renderer.setRenderTarget(null);
    CR.update(t, { stand: 1 });
    const n = CR.narr;
    n.root.rotation.y = 0.74; n.card.visible = false; mcard.visible = true;
    n.head.rotation.x = 0.5 + vnoise(t * 0.7, 3) * 0.04; n.head.rotation.y = -0.1;
    n.armR.up.rotation.x = -0.95; n.armR.lo.rotation.x = -1.25; n.armR.up.rotation.z = 0.35;      // fingers at the clip
    n.armL.up.rotation.x = -0.55; n.armL.lo.rotation.x = -0.75; n.armL.up.rotation.z = -0.1;      // Meera's card
    const zf = easeInOut(smooth(0.3, 4.6, t));
    const chest = V(0.1, 1.3, -1.07);
    const tg = CAM['01'].tgt.clone().lerp(V(0.1, 1.25, -1.07), zf);
    const zoom = lerp(1.15, 3.4, zf);
    aim(cam, CAM['01'].pos.clone().add(jitter), tg, 52 / zoom);
    out.osdL = ['CAM 01   CONTROL RM', fmt(31 * 60 + 4 + t)];
    if (t > 0.3) out.ptz = `ZOOM ${zoom.toFixed(1)}x`;
    if (t < 1.8) out.warn = 'STAFF ID NOT DETECTED';
    fill.intensity = 14;
    const hand = new THREE.Vector3(); mcard.getWorldPosition(hand);
    out.tags = [
      tagAt(chest.clone().add(V(0.05, 0.0, 0.1)), 0.26, 0.85, `OPERATOR ${ID_ME}   ID: --`, REDC),
      tagAt(hand, 0.08, 1.2, 'ID 0417  MEERA S.', '#ffd21f'),
    ];
    U.keepY.value = 0.3; U.exposure.value = 1.35;
  }
  else if (s.id === 'B_clip') {
    out.scene = CLIP.scene; pov(U); U.exposure.value = 1.3; U.keepY.value = 0.4;
    CLIP.update(t, lt);
    const push = easeInOut(clamp(lt / sd));
    aim(cam, V(0.0, 0.03, lerp(0.46, 0.32, push)).add(handheld(t, 0.25)), V(-0.02, 0.0, 0.02), lerp(40, 30, push), 0.05);
    out.rec = false;
  }
  else if (s.id === 'C_wall') {
    // over his shoulder to the monitor wall: every feed rewinding
    out.scene = CR.scene;
    const ts = 600 - lt * 90;
    for (const n of feedNames) feedRender(n, ts, t);
    renderer.setRenderTarget(null);
    CR.update(t, { stand: 1 }); CR.narr.root.visible = false;
    pov(U); U.keepY.value = 0.3; U.exposure.value = 1.3;
    const push = easeInOut(clamp(lt / sd));
    aim(cam, V(0.1, 1.75, lerp(-0.1, -0.5, push)).add(handheld(t, 0.6)), V(0, 1.83, -2.8), lerp(54, 46, push));
    out.rec = false;
  }
  else if (s.id === 'D_stairs') {
    // CAM 11 playback, 03:12:40: he ducks under the gate. The badge tracker reads his card.
    const u = lt + 0.3;
    const ts = 760 + u;
    P.update(ts, t, { train: false, board: { mode: 'ended' }, clockTs: 150 + u, tunnel: () => 0, gateOpen: lerp(0.32, 0.88, easeOut(clamp(u / 1.9))), narr: (n) => narrBase(n, u) });
    const np = P.narr.root.position;
    const tg = V(lerp(8.3, np.x, smooth(0.6, 2.6, u)), lerp(1.5, 1.3, smooth(0.6, 2.6, u)), lerp(0.1, np.z, smooth(0.6, 2.6, u)));
    const z = 1.2 + 0.4 * smooth(1.0, 3.8, u);
    aim(cam, CAM['11'].pos.clone().add(jitter), tg, 42 / z);
    out.osdL = ['CAM 11   PF 9 STAIRS', fmt(ts)]; out.rec = false; out.osdR = '▶ PLAYBACK';
    if (lt < 0.25) U.glitch.value = Math.max(U.glitch.value, 0.5);
    out.tags = [tagAt(np.clone().add(V(0, 1.25, 0)), 0.32, 0.75, `ID ${ID_ME}  ✓ ON LANYARD`, GREEN)];
  }
  else if (s.id === 'E_doors' || s.id === 'F_close') {
    // CAM 09 playback, 03:13: the doors open in front of him; when they close, his ID goes with them.
    let ts, ff = false;
    if (s.id === 'E_doors') ts = 200 + (t - TM.doors);
    else if (lt < 0.3) { ff = true; ts = lerp(200 + (s.t0 - TM.doors), 206.05, lt / 0.3); }
    else ts = 206.2 + (t - TM.close);
    P.update(ts, t, { train: true, tubes: 0.4, narr: standNarr }); spill.intensity = 7;
    const zf = s.id === 'E_doors' ? easeInOut(smooth(s.t0, TM.doors + 1.2, t)) : 1;
    const zoom = lerp(3.6, 6.4, zf);
    const tg = V(lerp(NARR.x + 0.2, NARR.x + 0.25, zf), 1.0, lerp(4.9, 5.15, zf));
    aim(cam, CAM['09'].pos.clone().add(jitter), tg, 44 / zoom);
    out.osdL = ['CAM 09   PLATFORM 9', fmt(REAL_REC + (ts - 192.5))]; out.rec = false; out.osdR = ff ? '▶▶ x4' : '▶ PLAYBACK';
    if (ff) { U.rewind.value = 0.6; U.noise.value = 0.12; }
    out.ptz = `ZOOM ${zoom.toFixed(1)}x`;
    if (ts > 200.3 && ts < 207.0) out.warn = 'DOORS OPEN';
    const me = NARR.clone().add(V(0, 1.25, 0));
    const door = V(P.frontX(ts) + DOOR_LOCAL, 1.25, 6.3);
    if (t < TM.gone) out.tags = [tagAt(me, 0.32, 0.75, `ID ${ID_ME}  ✓ ON LANYARD`, GREEN)];
    else {
      const blink = (t - TM.gone) < 0.4 ? (Math.floor(t * 20) % 2 ? 1 : 0.2) : 1;
      out.tags = [tagAt(me, 0.32, 0.75, `ID ${ID_ME}   NOT DETECTED`, REDC), tagAt(door, 0.22, 1.0, `ID ${ID_ME}`, '#ffd21f', blink)];
      if (t - TM.gone < 0.25) { U.glitch.value = Math.max(U.glitch.value, 0.5); U.flash.value = Math.max(U.flash.value, 0.15); }
    }
    U.exposure.value = 1.55;
  }
  else if (s.id === 'G_log') {
    out.scene = LOG.scene; U.mode.value = 1; U.noise.value = 0.05; U.vig.value = 1.2; U.exposure.value = 1.15; U.keepY.value = 0.2;
    const prog = clamp((t - s.t0 - 0.3) / (TM.stop - s.t0 - 0.3)) * 0.82;      // stops mid-word
    const away = smooth(TM.stop, TM.stop + 0.6, t);
    const pw = LOG.update(t, prog, away);
    const entry = LOG.toW(1050, 540);
    const date = LOG.toW(1050, 495);
    const k1 = easeInOut(smooth(TM.stop + 0.2, TM.stop + 1.6, t));
    const k2 = easeInOut(smooth(TM.dated - 0.1, TM.dated + 0.9, t));
    const tgt = V(pw.x, 0, pw.z).lerp(entry, k1).lerp(date, k2);
    const hh = shake(t, 0.012, 1.3, 4);
    const pos = V(tgt.x + lerp(0.18, 0.1, k1), lerp(lerp(0.95, 0.8, k1), 0.48, k2), tgt.z + lerp(0.55, 0.42, k1) - 0.12 * k2).add(hh);
    aim(cam, pos, tgt, lerp(42, 34, k2));
    if (t > TM.dated && t < TM.dated + 0.2) U.flash.value = Math.max(U.flash.value, 0.12);
    out.rec = false;
  }
  else if (s.id === 'H_rew') {
    const u = clamp(lt / (sd - 0.3));
    const ts = lt < sd - 0.3 ? 207.2 + 70 * Math.pow(1 - u, 3) : 207.2;
    P.update(ts, t, { train: true, tubes: 0.4, narr: standNarr }); spill.intensity = P.frontX(ts) > -23 && P.frontX(ts) < -21 ? 7 : 0;
    aim(cam, CAM['09'].pos, CAM['09'].tgt.clone().lerp(V(-10, 1.4, 6.6), 0.4), 44 / 1.3);
    if (lt < sd - 0.3) { U.rewind.value = 1; U.noise.value = 0.13; }
    out.osdL = ['CAM 09   PLATFORM 9', '07 DEC   ' + fmt(REAL_REC + (ts - 192.5))]; out.rec = false; out.osdR = lt < sd - 0.3 ? '◀◀ x16' : '❚❚';
  }
  else if (s.id === 'I_board') {
    // playback: the train stands, doors shut; it pulls away towards CAM 09 and its board lights up.
    const ts = Math.max(207.25, DEP + (t - TM.go));
    const fx = P.frontX(ts);
    P.update(ts, t, { train: true, tubes: 0.4, narr: standNarr }); spill.intensity = fx > -23 ? 7 : 0;
    const on = t < TM.lit ? 0 : t < TM.lit + 0.4 ? 0.5 : 1;
    destPlane.visible = on > 0; drawDest(t, on);
    destGlow.material.opacity = on >= 1 ? 0.5 : on * 0.6 * (hash(Math.floor(t * 24)) > 0.5 ? 1 : 0);
    const board = V(fx - 0.94, 2.535, 7.225);
    const cpos = CAM['09'].pos.clone().add(jitter).add(shake(t, 0.03 * smooth(TM.go + 1.5, TM.pass, t), 18, 5));
    const zf = easeInOut(smooth(s.t0 + 0.2, s.t0 + 2.6, t));
    const d = cpos.distanceTo(board);
    const fit = 2 * Math.atan((1.62 / 0.62 / 2 / d) / (720 / 1280)) * 180 / Math.PI;
    const fov = lerp(44 / 1.3, Math.min(50, fit), zf);
    const tg = CAM['09'].tgt.clone().lerp(V(-10, 1.4, 6.6), 0.4).lerp(board, zf);
    aim(cam, cpos, tg, fov);
    out.osdL = ['CAM 09   PLATFORM 9', '07 DEC   ' + fmt(REAL_REC + (ts - 192.5))]; out.rec = false; out.osdR = '▶ PLAYBACK';
    if (zf > 0.05 && t < TM.share0) out.ptz = `ZOOM ${(44 / fov).toFixed(1)}x`;
    if (zf > 0.6 && t < TM.pass - 0.3 && t < TM.share0) {
      const g = tagAt(board, 0.3, 2.9, on >= 1 ? `DEST: ${STATION}` : on > 0 ? 'DEST: ????' : 'DEST: (BLANK)', on >= 1 ? '#ffb020' : '#ffd21f');
      out.tags = [g];
    }
    if (t >= TM.pass) {
      // the train goes under the camera: signal lost
      U.flash.value = Math.max(U.flash.value, lerp(0.9, 0.75, smooth(TM.pass, TM.pass + 0.6, t)));
      U.glitch.value = Math.max(U.glitch.value, 0.5 * (1 - smooth(TM.pass, TM.pass + 0.8, t)));
      out.osdR = 'NO SIGNAL';
    } else if (t > TM.pass - 0.5) { U.glitch.value = Math.max(U.glitch.value, 0.4); U.chroma.value = 0.004; }
    U.exposure.value = 1.5;
    if (t > TM.end0) U.fade.value = 1 - 0.3 * smooth(TM.end0, TM.end0 + 0.5, t);
  }
}
