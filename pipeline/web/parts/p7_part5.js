// Pump 7, Part 5: "Countdown" (the last part). Engine is web/main.js, sets are web/pump7.js.
// A: CAM 02, last night: the white car glides into lane 1; tags: LANE 1, and the booth window, TONIGHT.
// B: CAM 04 archive, 27 SEP 2026, Raju's last night: the car stops at the booth window, its door opens by itself, Raju walks
//    out of the booth and round the front; on "got in" (this part's one glitch beat) he is in the driver's seat, door shut.
// C: CAM 01 tonight: a cloth comes up over the lens. D: his eyes: the booth monitor (the car on CAM 02) is unplugged, CRT
//    squeeze, then eyes shut till 3:34 (dark red, heartbeat, a car door shuts outside). E: CAM 04 kept recording: the car at
//    the booth window, driver's window down; the zoom finds the driver looking up at the lens in his blue cap, eyes catching
//    the IR. "It's me. And the booth is empty."
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, hash, vnoise, canvasTex, glow, Human, follow, box, lam } from '../lib.js';
import { makeForecourt, laneZ, DISP, BOOTH, soften } from '../pump7.js';
let F, cam, aim, fmt, word, add, LINE, TM, SHOTS, DUR, scr, RAJU, CLOTH, EYES;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, u) => a.clone().lerp(b, u);

export const TXT = {
  header: 'PUMP 7', coverHeader: 'PUMP 7  -  PART 5',
  premise: ['THE WHITE CAR ONLY', 'EXISTS ON CAMERA'],
  ab: { a: "IT'S HIM", b: "IT'S NOT HIM", send: ['SEND THIS TO SOMEONE', 'WHO DRIVES AT NIGHT'] },
  cover: [['THE DRIVER', 118, '#ffffff'], ['IS ME', 150, 'Y'], ['THE CAR REACHED THE BOOTH', 50, '#ffffff']],
};
export const INSERTS = ['D_unplug'];

const T333 = 33 * 60 + 33, PLATE = 'MH 07 AX 3913';
const BZ = -17.6, BX = 0.0;                                       // the car at the booth window (driver side, +z, faces the forecourt)
const CAM4 = V(1.2, 3.0, 5.4);
const OPEN = 1.12;
const WIN = V(BX + 0.14, 1.15, BZ + 0.7);                         // the driver's face through the open window

export function build(ctx) {
  ({ cam, aim, fmt, word, add, LINE, scr } = ctx);
  F = makeForecourt(ctx.renderer);
  F.car.setPlate(PLATE, 0); F.scooter.userData.setPlate(PLATE);
  F.scooter.position.set(4.7, 0, -19.1); F.scooter.rotation.y = -Math.PI / 2;    // tonight he parked it round the side
  // Raju: same uniform, no cap, grey hair
  RAJU = new Human({ shirt: 0x3d5f86, pants: 0x1a1d22, skin: 0x7a5640, hair: 0x8c8c88 }); soften(RAJU.root, 0.2); RAJU.root.visible = false; F.scene.add(RAJU.root);
  // the narrator's eyes catch CAM 04's IR lamp (only in E)
  EYES = new THREE.Group(); F.man.head.add(EYES);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 3.2, 3.0) })); e.position.set(s * 0.038, 0.098, 0.113); EYES.add(e); glow(EYES, 0xe8fff0, 0.11, s * 0.038, 0.098, 0.13, 0.75); }
  F.man.armR.lo.children.forEach(c => { if (c.isGroup) c.visible = false; });   // no torch tonight
  // the cloth that goes over CAM 01
  const cT = canvasTex(256, 256, (g) => { g.fillStyle = '#0d0d0f'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 14; i++) { const x = hash(i + 4) * 256, gr = g.createLinearGradient(x - 30, 0, x + 30, 0); gr.addColorStop(0, 'rgba(60,58,62,0)'); gr.addColorStop(0.5, `rgba(60,58,62,${0.25 + hash(i) * 0.3})`); gr.addColorStop(1, 'rgba(60,58,62,0)'); g.fillStyle = gr; g.save(); g.translate(x, 128); g.rotate((hash(i + 9) - 0.5) * 0.6); g.fillRect(-30, -200, 60, 400); g.restore(); } });
  CLOTH = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({ map: cT.tex, side: THREE.DoubleSide, fog: false })); CLOTH.visible = false; F.scene.add(CLOTH);
  const T = (id) => LINE[id];
  TM = {
    booth: word('L1', 3).t0, doorOpen: word('L3', 4).t0, out: word('L3', 5).t0 - 0.15, got: word('L4', 1).t0,
    cover: word('L5', 3).t0, unplug: word('L6', 0).t0 + 0.55, shut: word('L6', 3).t0, t334: word('L6', 6).t0 + 0.35,
    zoom: word('L8', 6).t0 - 0.1, me: word('L9', 0).t0, empty: word('L9', 4).t0, ab0: T('L9').t1 + 0.5,
  };
  DUR = TM.ab0 + 5.0;
  SHOTS = [
    { id: 'A_last', t0: 0, t1: T('L2').t0 - 0.05 },
    { id: 'B_raju', t0: T('L2').t0 - 0.05, t1: T('L5').t0 - 0.05 },
    { id: 'C_cover', t0: T('L5').t0 - 0.05, t1: T('L6').t0 - 0.05 },
    { id: 'D_unplug', t0: T('L6').t0 - 0.05, t1: T('L7').t0 - 0.05 },
    { id: 'E_cam4', t0: T('L7').t0 - 0.05, t1: DUR },
  ];
  const S = Object.fromEntries(SHOTS.map(s => [s.id, s])); TM.S = S;
  TM.rajuPath = [[TM.out, 2.9, -19.7], [TM.out + 1.6, 2.55, -17.6], [TM.out + 2.7, 1.9, -16.4], [TM.out + 3.6, 0.95, -16.25]];
  add(0, 'drone', { d: DUR });
  add(0, 'forecourt_bed', { d: S.C_cover.t0 + 0.1 }); add(0, 'crickets', { d: S.C_cover.t0 });
  add(0, 'car_roll', { d: 1.6 }); add(0.02, 'hit_low', { gain: 0.55 });
  add(1.55, 'car_idle', { d: S.B_raju.t0 - 1.55 });
  add(TM.booth, 'frame_step', {}); add(TM.booth + 0.35, 'frame_step', {});
  add(S.B_raju.t0, 'static', { d: 0.1 }); add(S.B_raju.t0, 'car_roll', { d: 2.2 });
  add(S.B_raju.t0 + 2.1, 'car_idle', { d: S.C_cover.t0 - S.B_raju.t0 - 2.1 });
  add(TM.doorOpen, 'car_door', { close: false });
  add(TM.out - 0.1, 'creak', {});
  add(TM.out + 0.15, 'footsteps', { d: TM.got - TM.out - 0.2, every: 0.46 });
  add(TM.got, 'glitch_flash', { d: 0.22 }); add(TM.got + 0.02, 'car_door', { close: true }); add(TM.got + 0.05, 'hit_low', { gain: 0.8 });
  add(S.C_cover.t0, 'cut_soft'); add(S.C_cover.t0, 'room_hum', { d: S.E_cam4.t0 - S.C_cover.t0, gain: 0.75 });
  add(TM.cover - 0.25, 'cloth', { d: 0.9 });
  add(TM.unplug, 'power_down', {});
  add(TM.shut, 'heartbeat', { d: S.E_cam4.t0 - TM.shut + 0.2, bpm0: 84, bpm1: 120 });
  add(TM.shut + 0.2, 'car_roll', { d: 1.4 });
  add(TM.t334 - 0.75, 'car_door', { close: true, gain: 0.8 });
  add(TM.t334, 'watch_beep', {});
  add(S.E_cam4.t0, 'static', { d: 0.12 }); add(S.E_cam4.t0, 'forecourt_bed', { d: DUR - S.E_cam4.t0 }); add(S.E_cam4.t0, 'crickets', { d: DUR - S.E_cam4.t0 });
  add(S.E_cam4.t0, 'car_roll', { d: 2.3 }); add(S.E_cam4.t0 + 2.2, 'car_idle', { d: DUR - S.E_cam4.t0 - 2.2 });
  add(TM.zoom, 'ptz_servo', { d: 1.6 });
  add(TM.me, 'sting', {});
  add(TM.empty - 0.1, 'zoom_servo', { d: 1.0 });
  add(TM.me + 0.4, 'heartbeat', { d: DUR - TM.me - 0.5, bpm0: 70, bpm1: 112 });
  add(3.2, 'truck_pass', { d: 5.0 });
  return { SHOTS, TM, DUR };
}

const glide = (t, t0, d = 2.1, x0 = -8.5) => lerp(x0, BX, 1 - Math.pow(1 - clamp((t - t0 + 0.1) / d), 2.1));
function seat(h, lean = 0.1) {                                 // a figure in the driver's seat of the car at (BX, BZ)
  h.reset(); h.sit(); h.root.position.set(BX + 0.12, -0.22, BZ + 0.4); h.root.rotation.y = Math.PI / 2;
  h.chest.rotation.x = lean; h.armR.up.rotation.x = h.armL.up.rotation.x = -1.15; h.armR.lo.rotation.x = h.armL.lo.rotation.x = -0.35;
}
function insertLook(U) { U.mode.value = 1; U.noise.value = 0.06; U.vig.value = 1.3; U.exposure.value = 1.15; U.keepY.value = 0.7; U.chroma.value = 0.0008; }

export function shot(s, t, lt, sd, out, U, jitter) {
  out.scene = F.scene; RAJU.root.visible = false; CLOTH.visible = false; EYES.visible = false;
  const u = clamp(lt / sd), e = easeInOut(u); U.exposure.value = 1.0;
  if (s.id === 'A_last') {                                   // CAM 02, last night: lane 1, and the booth is next
    U.flash.value = 0;
    F.update(t, { car: { x: glide(t, 0, 1.6, -3.0) + 0.25, z: laneZ(1), win: 1, brake: smooth(1.0, 1.5, t) * (1 - smooth(2.4, 2.8, t)) }, litres: Math.min(3.33, Math.max(0, t - 1.0) * 0.5), meterLane: 1, truck: null });
    aim(cam, mix(V(5.6, 3.5, -8.2), V(5.3, 3.35, -8.5), e).add(jitter), mix(V(0.6, 0.85, -15.6), V(0.85, 0.9, -15.9), e), lerp(52, 49, e));
    out.osdL = ['CAM 02  LANE 1', `30 DEC  ${fmt(T333 + t)}`];
    const a = smooth(TM.booth, TM.booth + 0.15, t), b = smooth(TM.booth + 0.35, TM.booth + 0.5, t);
    if (a > 0) {
      const pc = scr(V(0.25, 0.8, laneZ(1))), pb = scr(V(BOOTH.x - 0.8, 1.75, BOOTH.z));
      out.tags = [{ x: pc.x, y: pc.y, w: 420, h: 220, label: '30 DEC  LANE 1', alpha: a }];
      if (b > 0) out.tags.push({ x: pb.x, y: pb.y, w: 260, h: 170, label: 'TONIGHT', color: '#e2342b', alpha: b });
    }
  } else if (s.id === 'B_raju') {                            // CAM 04 archive: Raju's last night
    const inCar = t >= TM.got;
    const door = inCar ? 0 : OPEN * easeInOut(clamp((t - TM.doorOpen) / 0.7));
    F.update(t, { car: { x: glide(t, s.t0, 2.2), z: BZ, door, win: 1, noVoid: inCar, cabin: inCar ? 1.0 : 0, brake: smooth(s.t0 + 1.4, s.t0 + 2.0, t) }, litres: null, truck: null, boothDoor: inCar ? 0.6 : easeInOut(clamp((t - TM.out + 0.35) / 0.5)), ir: 5 });
    const h = RAJU; h.root.visible = t >= TM.out;
    if (inCar) seat(h, 0.15);
    else if (h.root.visible) { const f = follow(TM.rajuPath, t); h.walk(f.dist / 1.3, f.moving ? 1 : 0, 0.55); h.root.position.set(f.x, 0, f.z); if (f.dir != null) h.root.rotation.y = f.dir; }
    if (inCar) { const g = t - TM.got; U.glitch.value = g < 0.22 ? 1 - g / 0.22 : 0; U.flash.value = g < 0.04 ? 0.6 : 0; }
    aim(cam, CAM4.clone().add(jitter), mix(V(0.8, 0.95, BZ + 0.3), V(1.1, 1.0, BZ + 0.4), e), lerp(22, 20, e));
    out.osdL = ['CAM 04  LANE 4', `27 SEP 2026  ${fmt(T333 + 2 + lt)}`]; out.osdR = '◄◄ ARCHIVE';
  } else if (s.id === 'C_cover') {                           // CAM 01 tonight: a cloth over the lens
    F.update(t, { car: null, litres: null, truck: null, inside: 1, monCar: null });
    const b = F.booth;
    aim(cam, V(BOOTH.x - 0.45, 2.25, b.Z1 - 2.25).add(jitter), V(BOOTH.x - 1.2, 1.35, b.Z1 + 0.6), 60);
    out.osdL = ['CAM 01  BOOTH', `31 DEC  ${fmt(T333 - 120 + lt)}`];
    const c = easeInOut(clamp((t - TM.cover - 0.05) / 0.8));
    if (c > 0) {
      cam.updateMatrixWorld(); const fw = V(0, 0, -1).applyQuaternion(cam.quaternion), up = V(0, 1, 0).applyQuaternion(cam.quaternion), rt = V(1, 0, 0).applyQuaternion(cam.quaternion);
      CLOTH.visible = true; CLOTH.quaternion.copy(cam.quaternion); CLOTH.rotateZ(0.25 - 0.25 * c);
      CLOTH.position.copy(cam.position).add(fw.multiplyScalar(lerp(0.3, 0.085, c))).add(up.multiplyScalar(lerp(-0.5, 0, c))).add(rt.multiplyScalar(lerp(0.14, 0, c)));
      U.exposure.value = lerp(1.0, 0.6, c);
    }
  } else if (s.id === 'D_unplug') {                          // his eyes: the monitor, unplugged; then eyes shut till 3:34
    insertLook(U);
    F.update(t, { car: null, litres: null, truck: null, inside: 1, monCar: { q: 1, u: clamp(lt / 1.2) }, monOff: clamp((t - TM.unplug) / 0.22) });
    const p = V(-0.3, 1.34, -21.2).add(V(vnoise(t * 0.7, 1) * 0.01, vnoise(t * 0.6, 2) * 0.008, 0));
    aim(cam, mix(p, p.clone().add(V(0.03, -0.02, 0.1)), e), V(-0.12, 1.27, -20.5), 38, vnoise(t * 0.5, 4) * 0.01);
    const shut = smooth(TM.shut - 0.1, TM.shut + 0.35, t) * (1 - smooth(TM.t334 + 0.05, TM.t334 + 0.3, t));
    if (shut > 0) out.draw = (g, tt, cover) => {                 // eyelids: dark red, pulsing with the heartbeat
      if (cover) return;
      const beat = Math.pow(Math.max(0, Math.sin((tt - TM.shut) * Math.PI * 2 * 1.65)), 6);
      g.save(); g.globalAlpha = shut; g.fillStyle = '#050101'; g.fillRect(0, 0, 1080, 1920);
      const gr = g.createRadialGradient(540, 860, 40, 540, 860, 900); gr.addColorStop(0, `rgba(90,10,8,${0.55 + 0.25 * beat})`); gr.addColorStop(1, 'rgba(20,2,2,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 1080, 1920); g.restore();
    };
  } else {                                                    // E: CAM 04 kept recording: the car at the window, the driver is him
    const x = glide(t, s.t0, 2.3);
    F.update(t, { car: { x, z: BZ, win: 1, noVoid: true, cabin: 0.32, brake: smooth(s.t0 + 1.5, s.t0 + 2.1, t) * (1 - smooth(s.t0 + 3.2, s.t0 + 3.8, t)) }, litres: null, truck: null, man: 1, ir: 9 });
    const m = F.man; seat(m, 0.06); m.root.position.x += x - BX;
    m.neck.rotation.y = -0.55; m.head.rotation.y = -0.75; m.head.rotation.x = -0.16; m.chest.rotation.y = -0.12;
    EYES.visible = true;
    const z = easeInOut(clamp((t - TM.zoom) / 1.5)), w = easeInOut(clamp((t - TM.empty) / 1.0));
    const tgt0 = mix(V(-1.2, 1.0, BZ + 0.3), V(BX, 1.0, BZ + 0.3), easeOut(clamp(lt / 2.4)));
    const tgt = mix(mix(tgt0, WIN, z), V(BX + 0.25, 1.06, BZ + 0.7), w);
    aim(cam, CAM4.clone().add(jitter.clone().multiplyScalar(1 - 0.7 * z)), tgt, lerp(lerp(19, 4.6, z), 9.2, w));
    out.osdL = ['CAM 04  LANE 4', `31 DEC  ${fmt(T333 + 1 + lt)}`];
    if (z > 0.02) out.ptz = `ZOOM ${(1 + z * 8 - w * 2.8).toFixed(1)}x`;
    if (z > 0.97 && t < TM.empty) out.ret = { w: 420, h: 380, label: t < TM.me ? 'DRIVER' : 'FACE MATCH: AMAN' };
    if (w > 0.6) { const pb = scr(V(BOOTH.x - 0.8, 1.75, BOOTH.z)); out.tags = [{ x: pb.x, y: Math.max(470, pb.y), w: 760, h: 300, label: 'BOOTH  0 PERSONS', color: '#e2342b', alpha: smooth(0.6, 0.9, w) }]; }
  }
}
