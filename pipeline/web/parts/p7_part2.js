// Pump 7, Part 2: "Broken rule". Engine is web/main.js, sets are web/pump7.js.
// A: CAM 03 over the booth side: the white car glides into lane 3 (one lane closer), the lane 3 meter already counting.
// B: his phone video walking out to lane 3: nothing there, only the meter counting. C: CAM 04 (behind lane 4): he stands
// filming the meter with the car right behind him; tags: last night lane 4, tonight lane 3. D: phone close on the meter
// stopping at 3.33. E: CAM 01 inside the empty booth: the receipt printer prints on its own (LANE 3, 3.33 L, no name).
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, hash, vnoise, box, lam } from '../lib.js';
import { makeForecourt, laneZ, DISP, BOOTH } from '../pump7.js';
let F, cam, aim, fmt, word, add, LINE, TM, SHOTS, DUR, scr;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, u) => a.clone().lerp(b, u);

export const TXT = {
  header: 'PUMP 7', coverHeader: 'PUMP 7  -  PART 2',
  premise: ['THE WHITE CAR ONLY', 'EXISTS ON CAMERA'],
  ab: { a: 'READ THE RECEIPT', b: 'BIN IT UNREAD', send: ['SEND THIS TO SOMEONE', 'WHO DRIVES AT NIGHT'] },
  cover: [['I LEFT', 132, '#ffffff'], ['THE BOOTH', 132, 'Y'], ['THE ONE RULE AFTER 3 AM', 50, '#ffffff']],
};
export const INSERTS = ['B_phone', 'D_meter'];

const TONIGHT = '28 DEC', T333 = 33 * 60 + 33;
const LANE = 3, CZ = laneZ(LANE), CX = 0.25;                     // the car tonight
const METER = V(DISP.x, 1.62, CZ + DISP.dz - 0.28);              // the lane 3 meter's -z face
const MAN = V(-0.15, 0, CZ + 1.42);                              // between the car and the lane 3 island
const RECEIPT = { date: '28 DEC 2026', time: '03:33:00', lane: 'LANE 3', litres: 3.33, att: '' };
let phone;

export function build(ctx) {
  ({ cam, aim, fmt, word, add, LINE, scr } = ctx);
  F = makeForecourt(ctx.renderer);
  F.scooter.userData.setPlate('MH 07 AX 3913');
  phone = box(F.man.armR.lo, 0.075, 0.15, 0.014, lam(0x0d0d0f), 0, -0.36, 0.07);
  const T = (id) => LINE[id];
  TM = {
    meterW: word('L3', 4).t0, stop: word('L6', 5).t0 + 0.12, print: word('L7', 5).t0,
    tags: word('L5', 1).t0, ab0: T('L8').t1 + 0.45,
  };
  DUR = TM.ab0 + 5.0;
  SHOTS = [
    { id: 'A_cam', t0: 0, t1: T('L2').t0 - 0.05 },
    { id: 'B_phone', t0: T('L2').t0 - 0.05, t1: T('L4').t0 - 0.05 },
    { id: 'C_cam4', t0: T('L4').t0 - 0.05, t1: T('L6').t0 - 0.05 },
    { id: 'D_meter', t0: T('L6').t0 - 0.05, t1: T('L7').t0 - 0.05 },
    { id: 'E_print', t0: T('L7').t0 - 0.05, t1: DUR },
  ];
  const S = Object.fromEntries(SHOTS.map(s => [s.id, s]));
  TM.S = S;
  add(0, 'drone', { d: DUR });
  add(0, 'forecourt_bed', { d: S.E_print.t0 + 0.2 });
  add(0, 'crickets', { d: S.E_print.t0 });
  add(0, 'car_roll', { d: 1.5 });
  add(0.02, 'hit_low', { gain: 0.55 });
  add(1.45, 'car_idle', { d: S.B_phone.t0 - 1.45 });
  add(0, 'meter_tick', { d: S.B_phone.t0, k0: 0.6, gain: 0.5 });
  add(S.B_phone.t0, 'watch_beep', {});                            // phone starts recording
  add(S.B_phone.t0 + 0.1, 'footsteps', { d: S.B_phone.t1 - S.B_phone.t0 - 1.2, every: 0.5 });
  add(S.B_phone.t0, 'breath', { d: S.C_cam4.t0 - S.B_phone.t0 });
  add(S.B_phone.t0, 'meter_tick', { d: S.C_cam4.t0 - S.B_phone.t0, k0: TM.meterW - S.B_phone.t0 });
  add(S.C_cam4.t0, 'static', { d: 0.1 }); add(S.C_cam4.t0, 'hit_low', { gain: 0.7 });
  add(S.C_cam4.t0, 'car_idle', { d: S.D_meter.t0 - S.C_cam4.t0 });
  add(TM.tags, 'frame_step', {}); add(TM.tags + 0.35, 'frame_step', {});
  add(S.D_meter.t0, 'meter_tick', { d: TM.stop - S.D_meter.t0, k0: 0 });
  add(S.D_meter.t0, 'breath', { d: S.E_print.t0 - S.D_meter.t0 });
  add(TM.stop, 'meter_beep', {}); add(TM.stop + 0.05, 'hit_low', { gain: 0.6 });
  add(S.E_print.t0, 'cut_soft'); add(S.E_print.t0, 'room_hum', { d: DUR - S.E_print.t0, gain: 0.8 });
  add(TM.print, 'printer', { d: 2.6 });
  add(TM.print + 0.3, 'zoom_servo', { d: 1.6 });
  add(TM.print + 2.7, 'sting', {});
  add(S.E_print.t0 + 0.6, 'heartbeat', { d: DUR - S.E_print.t0 - 0.7, bpm0: 66, bpm1: 108 });
  add(4.0, 'truck_pass', { d: 5.0 });
  return { SHOTS, TM, DUR };
}

function handheld(t, a = 1) { return V(vnoise(t * 0.9, 1) * 0.035 * a, Math.abs(Math.sin(t * Math.PI * 2)) * 0.025 * a + vnoise(t * 0.7, 2) * 0.02 * a, vnoise(t * 0.8, 3) * 0.03 * a); }
function phoneLook(U) { U.mode.value = 1; U.noise.value = 0.06; U.vig.value = 0.7; U.exposure.value = 1.3; U.keepY.value = 0.85; U.chroma.value = 0.0006; }
const litresAt = (t) => Math.min(3.33, 3.33 * clamp((t - 0.6) / (TM.stop - 0.6)));
const carIn = (t) => lerp(-2.4, CX, 1 - Math.pow(1 - clamp((t + 0.1) / 1.5), 2.2));

// phone camera UI: REC timer, 1x, shutter, thirds grid
function phoneUI(recT) {
  return (g, t, cover) => {
    if (cover) return;
    const W = 1080;
    g.save();
    g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 2;
    for (const x of [360, 720]) { g.beginPath(); g.moveTo(x, 300); g.lineTo(x, 1620); g.stroke(); }
    for (const y of [740, 1180]) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    const s = Math.max(0, t - recT), mm = Math.floor(s / 60), ss = Math.floor(s) % 60;
    g.fillStyle = 'rgba(200,30,30,0.92)'; g.beginPath(); g.roundRect(W / 2 - 110, 318, 220, 64, 32); g.fill();
    g.fillStyle = '#fff'; g.font = '40px "Share Tech Mono"'; g.textAlign = 'center'; g.fillText(`${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`, W / 2 + 14, 364);
    if (Math.floor(t * 2) % 2 === 0) { g.beginPath(); g.arc(W / 2 - 72, 350, 10, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.arc(W / 2, 1585, 40, 0, 7); g.fill();
    g.fillStyle = '#ffd21f'; g.font = 'bold 30px Montserrat'; g.fillText('1x', W / 2, 1596);
    g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.arc(W / 2, 1740, 62, 0, 7); g.stroke();
    g.fillStyle = '#e2342b'; g.beginPath(); g.roundRect(W / 2 - 28, 1712, 56, 56, 10); g.fill();
    g.restore();
  };
}

export function shot(s, t, lt, sd, out, U, jitter) {
  out.scene = F.scene;
  const u = clamp(lt / sd); U.exposure.value = 1.0;
  if (s.id === 'A_cam') {                                    // CAM 03, booth side: car glides into lane 3, meter counting beyond it
    U.flash.value = 0;
    F.update(t, { car: { x: carIn(t), z: CZ, brake: smooth(1.0, 1.5, t) * (1 - smooth(2.6, 3.0, t)) }, litres: litresAt(t), meterLane: LANE, truck: null });
    const e = easeInOut(u);
    aim(cam, mix(V(4.1, 3.5, CZ - 5.6), V(3.6, 3.3, CZ - 5.0), e).add(jitter), mix(V(-0.4, 0.95, CZ + 0.7), V(-0.55, 1.0, CZ + 0.9), e), lerp(44, 40, e));
    out.osdL = ['CAM 03  LANE 3', `${TONIGHT}  ${fmt(T333 + t)}`];
  } else if (s.id === 'B_phone') {                           // his phone: lane 3 is empty, only the meter counts
    phoneLook(U); F.update(t, { litres: litresAt(t), meterLane: LANE, truck: null });
    const tm = TM.meterW - s.t0;                              // pan to the meter on "the meter"
    const w = easeInOut(clamp(lt / (sd - 0.3)));
    const p = mix(V(3.4, 1.5, CZ - 3.8), V(0.9, 1.48, CZ - 1.3), w).add(handheld(t, 1.0 - 0.5 * w));
    const empty = V(CX, 0.7, CZ), m = smooth(tm - 0.5, tm + 0.4, lt);
    const q = mix(empty, METER, m).add(handheld(t + 30, 1.6 - 0.8 * m));
    aim(cam, p, q, lerp(62, 40, m), vnoise(t, 5) * 0.015);
    out.draw = phoneUI(s.t0 - 1.0);
  } else if (s.id === 'C_cam4') {                            // CAM 04 behind lane 4: he films the meter, the car right behind him
    F.update(t, { man: 1, car: { x: CX, z: CZ, cabin: 0 }, litres: litresAt(t), meterLane: LANE, truck: null, ir: 6 });
    const m = F.man; m.reset(); m.root.position.copy(MAN); m.root.rotation.y = -1.18;
    m.armR.up.rotation.x = -1.35; m.armR.lo.rotation.x = -0.35; m.armL.up.rotation.x = -1.1; m.armL.up.rotation.z = 0.35; m.armL.lo.rotation.x = -0.6;
    m.head.rotation.x = 0.08; m.chest.rotation.y = Math.sin(t * 1.1) * 0.02; m.hips.position.y = 0.95 + Math.sin(t * 2.2) * 0.004;
    const e = easeInOut(u);
    aim(cam, mix(V(1.7, 4.1, 6.4), V(1.4, 3.9, 5.8), e).add(jitter), mix(V(-0.2, 0.5, -2.3), V(-0.3, 0.55, -2.5), e), lerp(48, 45, e));
    out.osdL = ['CAM 04  LANE 4', `${TONIGHT}  ${fmt(T333 + 24 + lt)}`];
    const a = smooth(TM.tags, TM.tags + 0.15, t), b = smooth(TM.tags + 0.35, TM.tags + 0.5, t);
    if (a > 0) {
      const p4 = scr(V(CX, 0.75, laneZ(4))), p3 = scr(V(CX, 0.8, CZ));
      out.tags = [{ x: p4.x, y: p4.y, w: 520, h: 230, label: '27 DEC  LANE 4', color: '#e2342b', alpha: a * 0.9 }];
      if (b > 0) out.tags.push({ x: p3.x, y: p3.y, w: 470, h: 210, label: 'TONIGHT  LANE 3', alpha: b });
    }
  } else if (s.id === 'D_meter') {                           // phone, close on the meter: 3.33, stop
    phoneLook(U); F.update(t, { litres: litresAt(t), meterLane: LANE, truck: null });
    const st = smooth(TM.stop - 0.1, TM.stop + 0.4, t);
    const p = mix(V(0.05, 1.5, CZ + 0.85), V(-0.55, 1.55, CZ + 1.05), easeInOut(u)).add(handheld(t, 0.6 + st * 0.6));
    aim(cam, p, METER.clone().add(V(0, -0.1, 0)).add(handheld(t + 30, 0.4 + st)), lerp(50, 42, easeInOut(u)), vnoise(t, 5) * 0.012 + st * 0.03);
    out.draw = phoneUI(TM.S.B_phone.t0 - 1.0);
  } else {                                                    // E: CAM 01 inside the empty booth, the printer prints
    const b = F.booth, pr = clamp((t - TM.print) / 2.6);
    F.update(t, { car: { x: CX, z: CZ }, litres: 3.33, meterLane: LANE, truck: null, inside: 1, man: 1, receipt: { prog: pr, data: RECEIPT, printing: pr > 0 && pr < 1 } });
    const m = F.man; m.reset(); m.root.position.copy(MAN); m.root.rotation.y = -1.18; m.armR.up.rotation.x = -1.35; m.armR.lo.rotation.x = -0.35;
    const z = easeInOut(clamp((t - TM.print - 0.3) / 1.8));
    const a = 0.12 + 0.38 * pr, dir = V(0, Math.cos(a), Math.sin(a));
    const along = (f) => b.PR.clone().add(dir.clone().multiplyScalar(0.29 * f));   // a point f of the way up the paper
    // while it prints, frame the paper that is out; then read down it on L8 (PUMP LANE 3 -> LITRES -> ATTENDANT ____)
    const rd = easeInOut(clamp((t - LINE.L8.t0 + 0.1) / (LINE.L8.t1 - LINE.L8.t0 + 0.2)));
    const fo = lerp(Math.max(0.25, pr) * 0.55, lerp(0.62, 0.48, rd), smooth(TM.print + 2.0, TM.print + 2.6, t));
    const rc = along(fo).add(V(0, -0.015, 0));
    const pos = mix(V(BOOTH.x - 0.4, 2.3, b.Z1 - 2.35), V(BOOTH.x - 0.45, 2.25, b.Z1 - 2.25), u).add(jitter);
    const tgt = mix(V(BOOTH.x - 1.1, 1.45, b.Z1 + 0.6), rc, z);
    aim(cam, pos, tgt, lerp(62, 12, z));
    out.osdL = ['CAM 01  BOOTH', `${TONIGHT}  ${fmt(T333 + 36 + lt)}`];
    if (z > 0.05) out.ptz = `ZOOM ${(1 + z * 3.4).toFixed(1)}x`;
  }
}
