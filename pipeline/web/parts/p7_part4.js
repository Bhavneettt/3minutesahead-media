// Pump 7, Part 4: "Found object". Engine is web/main.js, sets are web/pump7.js.
// A: CAM 02 archive on lane 4: the white car parked, the date rolling back a year (29 DEC 2026 -> 27 SEP 2025).
// B-F: the receipt pad from under the register: a year of 3:33 slips, LANE 4, 3.33 L, signed "Raju"; laid out in a row,
// his last four nights: LANE 3, LANE 2, LANE 1, BOOTH. Tonight's slip is already printed: LANE 1, ATTENDANT AMAN.
// G: CAM 02 live: the car is in lane 1 and the driver's window rolls down on black.
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, hash, vnoise } from '../lib.js';
import { makeForecourt, makeReceipts, laneZ, DISP, BOOTH } from '../pump7.js';
let F, R, cam, aim, fmt, word, add, LINE, TM, SHOTS, DUR, scr;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, u) => a.clone().lerp(b, u);

export const TXT = {
  header: 'PUMP 7', coverHeader: 'PUMP 7  -  PART 4',
  premise: ['THE WHITE CAR ONLY', 'EXISTS ON CAMERA'],
  ab: { a: 'LOOK INSIDE', b: 'TURN IT OFF', send: ['SEND THIS TO SOMEONE', 'WHO DRIVES AT NIGHT'] },
  cover: [['SIGNED', 128, '#ffffff'], ['RAJU', 150, 'Y'], ['A YEAR OF 3:33 RECEIPTS', 50, '#ffffff']],
};
export const INSERTS = ['B_pad', 'C_rows', 'D_sign', 'E_booth', 'F_tonight'];

const TONIGHT = '30 DEC', T333 = 33 * 60 + 33, PLATE = 'MH 07 AX 3913';
const CX = 0.25, Z1 = laneZ(1);
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const dstr = (d) => `${String(d.getUTCDate()).padStart(2, '0')} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
const D0 = Date.UTC(2026, 11, 29), D1 = Date.UTC(2025, 8, 27), DAY = 86400000;
// the slips: a messy pile (oldest at the bottom), three readable ones on top, his last four nights in a row, tonight's apart
const ROW_X = [0.36, 0.455, 0.55, 0.645], TOP = [];
function layout() {
  const it = [];
  for (let i = 0; i < 30; i++) {
    const d = new Date(D1 + Math.floor(hash(i + 3) * 355) * DAY);
    it.push({ d: { date: dstr(d), lane: 'LANE 4', att: 'RAJU', sign: 'Raju', fade: hash(i + 9) * 0.25 }, x: (hash(i + 11) - 0.5) * 0.2, z: (hash(i + 17) - 0.5) * 0.24, rot: (hash(i + 23) - 0.5) * 0.9 });
  }
  for (const [k, ds] of [[0, '14 MAR 2026'], [1, '02 JUN 2026'], [2, '19 AUG 2026']]) { TOP.push(it.length); it.push({ d: { date: ds, lane: 'LANE 4', att: 'RAJU', sign: 'Raju' }, x: -0.05 + k * 0.05, z: 0.02 - k * 0.012, rot: -0.12 + k * 0.09 }); }
  [['24 SEP 2026', 'LANE 3'], ['25 SEP 2026', 'LANE 2'], ['26 SEP 2026', 'LANE 1'], ['27 SEP 2026', 'BOOTH']].forEach(([ds, ln], k) =>
    it.push({ d: { date: ds, lane: ln, att: 'RAJU', sign: ln === 'BOOTH' ? '' : 'Raju' }, x: ROW_X[k], z: 0.0, rot: (hash(k + 41) - 0.5) * 0.06, y: 0.002 }));
  it.push({ d: { date: '30 DEC 2026', lane: 'LANE 1', att: 'AMAN' }, x: 0.86, z: 0.01, rot: 0.05, y: 0.002 });
  return it;
}
const SLIP = (i, f) => { const m = R.meshes[i]; return m.localToWorld(V(0, 0.1013 - f * 0.2026, 0)); };   // f = 0 top edge .. 1 bottom edge

export function build(ctx) {
  ({ cam, aim, fmt, word, add, LINE, scr } = ctx);
  F = makeForecourt(ctx.renderer);
  F.car.setPlate(PLATE, 0); F.scooter.userData.setPlate(PLATE);
  R = makeReceipts(layout()); R.scene.updateMatrixWorld(true);
  const T = (id) => LINE[id];
  TM = { win: word('L8', 3).t0 - 0.05, ab0: T('L8').t1 + 0.45 };
  DUR = TM.ab0 + 5.0;
  SHOTS = [
    { id: 'A_year', t0: 0, t1: T('L2').t0 - 0.05 },
    { id: 'B_pad', t0: T('L2').t0 - 0.05, t1: T('L3').t0 - 0.05 },
    { id: 'C_rows', t0: T('L3').t0 - 0.05, t1: T('L4').t0 - 0.05 },
    { id: 'D_sign', t0: T('L4').t0 - 0.05, t1: T('L5').t0 - 0.05 },
    { id: 'E_booth', t0: T('L5').t0 - 0.05, t1: T('L6').t0 - 0.05 },
    { id: 'F_tonight', t0: T('L6').t0 - 0.05, t1: T('L7').t0 - 0.05 },
    { id: 'G_live', t0: T('L7').t0 - 0.05, t1: DUR },
  ];
  const S = Object.fromEntries(SHOTS.map(s => [s.id, s])); TM.S = S;
  add(0, 'drone', { d: DUR });
  add(0, 'forecourt_bed', { d: S.B_pad.t0 + 0.1 });
  add(0, 'car_idle', { d: S.B_pad.t0 });
  add(0.02, 'hit_low', { gain: 0.55 });
  add(0.05, 'date_roll', { d: S.A_year.t1 - 0.25 });
  add(S.B_pad.t0, 'cut_soft'); add(S.B_pad.t0, 'room_hum', { d: S.G_live.t0 - S.B_pad.t0, gain: 0.7 });
  add(S.B_pad.t0 + 0.1, 'paper', { d: 1.4 });
  add(S.C_rows.t0 + 0.2, 'paper', { d: 0.8 });
  add(S.D_sign.t0, 'hit_low', { gain: 0.35 });
  add(S.E_booth.t0 + 0.3, 'paper', { d: 0.7 });
  add(word('L5', 8).t0, 'hit_low', { gain: 0.6 });
  add(S.F_tonight.t0, 'printer', { d: 0.9 });
  add(word('L6', 5).t0, 'sting', {});
  add(S.G_live.t0, 'static', { d: 0.12 }); add(S.G_live.t0, 'hit_low', {});
  add(S.G_live.t0, 'forecourt_bed', { d: DUR - S.G_live.t0 }); add(S.G_live.t0, 'crickets', { d: DUR - S.G_live.t0 });
  add(S.G_live.t0, 'car_idle', { d: DUR - S.G_live.t0 });
  add(S.G_live.t0 + 0.3, 'heartbeat', { d: DUR - S.G_live.t0 - 0.4, bpm0: 70, bpm1: 118 });
  add(TM.win, 'window_motor', { d: 2.3 });
  add(TM.win + 0.2, 'ptz_servo', { d: 2.0 });
  return { SHOTS, TM, DUR };
}

let plateK = -1;
function plate(d) { if (d !== plateK) { plateK = d; F.car.setPlate(PLATE, d); } }
function drift(t, a = 1) { return V(vnoise(t * 0.5, 1) * 0.006 * a, vnoise(t * 0.4, 2) * 0.004 * a, vnoise(t * 0.45, 3) * 0.006 * a); }
function insertLook(U) { U.mode.value = 1; U.noise.value = 0.06; U.vig.value = 1.25; U.exposure.value = 1.2; U.keepY.value = 0.7; U.chroma.value = 0.0008; }

export function shot(s, t, lt, sd, out, U, jitter) {
  const u = clamp(lt / sd), e = easeInOut(u); U.exposure.value = 1.0;
  if (s.id === 'A_year') {                                   // CAM 02 archive: the car in lane 4, a year of nights
    U.flash.value = 0; out.scene = F.scene; plate(1);
    const r = easeOut(clamp(lt / (sd - 0.2))), day = new Date(D0 - Math.round(r * (D0 - D1) / DAY) * DAY);
    const n = Math.floor(r * 455);
    F.update(t, { car: { x: CX + (hash(n) - 0.5) * 0.06 * (1 - r), z: 0, cabin: 0 }, litres: 3.33, meterLane: 4, truck: null, flicker: 0.04 * (1 - r) });
    aim(cam, mix(V(5.7, 3.0, -1.5), V(5.3, 2.8, -1.3), e).add(jitter), mix(V(-1.0, 0.75, 0.25), V(0.0, 0.85, 0.2), e), lerp(47, 43, e));
    out.osdL = ['CAM 02  LANE 4', `${dstr(day)}  ${fmt(T333 + 4 + (n % 7))}`]; out.osdR = r < 0.98 ? '◄◄ ARCHIVE' : '▌▌ ARCHIVE';
  } else if (s.id === 'B_pad') {                             // the pad, from above
    insertLook(U); out.scene = R.scene; R.update(t);
    const c = V(0.0, 0, 0.0);
    aim(cam, c.clone().add(V(0.05 - 0.08 * e, 0.62 - 0.12 * e, 0.2 - 0.05 * e)).add(drift(t)), c.clone().add(V(0.02 - 0.03 * e, 0, -0.02)), 40, 0.04);
  } else if (s.id === 'C_rows') {                            // along the top slips: 03:33:00, LANE 4
    insertLook(U); out.scene = R.scene; R.update(t);
    const a = SLIP(TOP[0], 0.36), b = SLIP(TOP[2], 0.36), c = mix(a, b, e);
    aim(cam, c.clone().add(V(0.0, 0.3, 0.09)).add(drift(t)), c, 34, 0.02);
  } else if (s.id === 'D_sign') {                            // the signature: Raju
    insertLook(U); out.scene = R.scene; R.update(t);
    const c = SLIP(TOP[2], 0.73);
    aim(cam, c.clone().add(V(0.01 - 0.01 * e, 0.24 - 0.05 * e, 0.07 - 0.015 * e)).add(drift(t, 0.6)), c, 30, 0.0);
  } else if (s.id === 'E_booth') {                           // his last four nights: LANE 3, LANE 2, LANE 1, BOOTH
    insertLook(U); out.scene = R.scene; R.update(t);
    const n0 = R.meshes.length - 5, k = smooth(0.0, 0.85, u);
    const c = mix(SLIP(n0, 0.4), SLIP(n0 + 3, 0.4), easeInOut(k)).add(V(0, 0, 0.01));
    aim(cam, c.clone().add(V(0, 0.27 - 0.06 * smooth(0.7, 1, u), 0.08)).add(drift(t, 0.6)), c, 36, 0.0);
  } else if (s.id === 'F_tonight') {                         // tonight's slip, already printed: LANE 1, AMAN
    insertLook(U); out.scene = R.scene; R.update(t);
    const i = R.meshes.length - 1, c = mix(SLIP(i, 0.42), SLIP(i, 0.6), e);
    aim(cam, c.clone().add(V(0.0, 0.33 - 0.07 * e, 0.09 - 0.02 * e)).add(drift(t, 0.6)), c, 38, -0.02);
  } else {                                                    // G: CAM 02 live, lane 1: the driver's window rolls down
    out.scene = F.scene;
    const w = easeInOut(clamp((t - TM.win) / 2.2));
    F.update(t, { car: { x: CX, z: Z1, win: w, cabin: 0 }, litres: Math.min(3.33, 2.2 + lt * 0.4), meterLane: 1, truck: null });
    const push = easeInOut(clamp((t - TM.win + 0.4) / 2.6)), hold = clamp((t - TM.win - 2.2) / (DUR - TM.win - 2.2));
    const winC = V(CX + 0.16, 1.16, Z1 + 0.84);
    aim(cam, mix(V(4.7, 3.3, Z1 + 4.6), V(4.2, 3.1, Z1 + 4.1), e).add(jitter), mix(V(-0.2, 0.75, Z1 + 0.2), winC, push), lerp(44, 17, push) - hold * 1.5);
    out.osdL = ['CAM 02  LANE 1', `${TONIGHT}  ${fmt(T333 + 2 + lt)}`]; out.osdR = null;
    if (push > 0.02) out.ptz = `ZOOM ${(1 + push * 1.6 + hold * 0.2).toFixed(1)}x`;
    plate(0);
  }
}
