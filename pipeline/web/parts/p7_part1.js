// Pump 7, Part 1: "Number". Engine is web/main.js, sets are web/pump7.js.
// A: CAM 02 looks down lane 4 as the white car glides in. B: the same car on three nights, then a push on the windscreen: nobody.
// C: he walks out with a torch (his eyes, not a camera). Lane 4 is empty, but the meter counts up and stops at 3.33.
// D: rewind. E: CAM 04 playback: he's reading the meter with the car right behind him, and the driver's door is open.
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, hash, vnoise, shake } from '../lib.js';
import { makeForecourt, laneZ, DISP, BOOTH } from '../pump7.js';
let F, cam, aim, fmt, word, add, LINE, TM, SHOTS, DUR;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, u) => a.clone().lerp(b, u);

export const TXT = {
  header: 'PUMP 7', coverHeader: 'PUMP 7  -  PART 1',
  ab: { a: 'GET IN', b: 'STAY IN THE BOOTH', send: ['SEND THIS TO SOMEONE', 'WHO DRIVES AT NIGHT'] },
  cover: [['THIS CAR', 128, '#ffffff'], ["ISN'T THERE", 128, 'Y'], ['LANE 4, EVERY NIGHT AT 3:33', 50, '#ffffff']],
};
export const INSERTS = ['C_walk', 'C_lane'];

const NIGHTS = ['24 DEC', '25 DEC', '26 DEC'], TONIGHT = '27 DEC';
const T333 = 33 * 60 + 33;
const MAN = V(-1.0, 0, 1.36);           // where he stood, between the car and the meter
const METER = V(DISP.x, 1.62, DISP.dz - 0.28);
const OPEN = 1.12;                      // how far the driver's door is open, radians

export function build(ctx) {
  ({ cam, aim, fmt, word, add, LINE } = ctx);
  F = makeForecourt(ctx.renderer);
  const T = (id) => LINE[id];
  TM = {
    nobody: word('L2', 6).t0, meter: word('L4', 4).t0, stop: word('L4b', 2).t0 + 0.1,
    door: word('L7', 1).t0, open: word('L7', 4).t0, ab0: T('L7').t1 + 0.35,
  };
  DUR = TM.ab0 + 5.0;
  SHOTS = [
    { id: 'A_in', t0: 0, t1: T('L2').t0 - 0.05 },
    { id: 'B_nights', t0: T('L2').t0 - 0.05, t1: TM.nobody - 0.08 },
    { id: 'B_glass', t0: TM.nobody - 0.08, t1: T('L3').t0 - 0.05 },
    { id: 'C_walk', t0: T('L3').t0 - 0.05, t1: T('L4').t0 - 0.05 },
    { id: 'C_lane', t0: T('L4').t0 - 0.05, t1: T('L5').t0 - 0.05 },
    { id: 'D_rew', t0: T('L5').t0 - 0.05, t1: T('L6').t0 - 0.05 },
    { id: 'E_behind', t0: T('L6').t0 - 0.05, t1: DUR },
  ];
  const S = Object.fromEntries(SHOTS.map(s => [s.id, s]));
  TM.nightLen = (S.B_nights.t1 - S.B_nights.t0) / 3;
  add(0, 'drone', { d: DUR });
  add(0, 'crickets', { d: S.C_walk.t1 });
  add(0, 'forecourt_bed', { d: DUR });
  add(0, 'car_roll', { d: S.A_in.t1 + 0.1 });
  add(0.02, 'hit_low', { gain: 0.6 });
  for (let k = 0; k < 3; k++) { add(S.B_nights.t0 + k * TM.nightLen, 'static', { d: 0.09 }); }
  add(S.B_nights.t0, 'car_idle', { d: S.C_walk.t0 - S.B_nights.t0 });
  add(S.B_glass.t0, 'zoom_servo', { d: 1.2 });
  add(S.C_walk.t0, 'cut_soft'); add(S.C_walk.t0 + 0.05, 'torch_click', {});
  add(S.C_walk.t0 + 0.1, 'footsteps', { d: S.C_lane.t0 + 0.9 - S.C_walk.t0, every: 0.5 });
  add(S.C_walk.t0, 'breath', { d: S.D_rew.t0 - S.C_walk.t0 - 0.4 });
  add(TM.meter - 0.35, 'whoosh', { d: 0.4 });
  add(S.C_lane.t0, 'meter_tick', { d: TM.stop - S.C_lane.t0, k0: TM.meter - S.C_lane.t0 });
  add(TM.stop, 'meter_beep', {}); add(TM.stop + 0.05, 'hit_low', { gain: 0.6 });
  add(S.D_rew.t0, 'rewind', { d: S.E_behind.t0 - S.D_rew.t0 });
  add(S.E_behind.t0, 'static', { d: 0.12 }); add(S.E_behind.t0, 'hit_low', {});
  add(S.E_behind.t0, 'car_idle', { d: DUR - S.E_behind.t0 });
  add(S.E_behind.t0 + 0.5, 'heartbeat', { d: DUR - S.E_behind.t0 - 0.6, bpm0: 64, bpm1: 104 });
  add(TM.door - 0.1, 'ptz_servo', { d: 1.1 });
  add(TM.open, 'sting', {});
  add(TM.open + 0.02, 'light_buzz', { d: 0.4 });
  add(4.2, 'truck_pass', { d: 5.0 });
  return { SHOTS, TM, DUR };
}

function handheld(t, a = 1) { return V(vnoise(t * 0.9, 1) * 0.035 * a, Math.abs(Math.sin(t * Math.PI * 2)) * 0.03 * a + vnoise(t * 0.7, 2) * 0.02 * a, vnoise(t * 0.8, 3) * 0.03 * a); }
function pov(U) { U.mode.value = 1; U.noise.value = 0.07; U.vig.value = 1.2; U.exposure.value = 1.15; U.keepY.value = 0.8; }
const litresAt = (t) => { const t0 = LINE.L3.t0 - 2; return Math.min(3.33, 3.33 * clamp((t - t0) / (TM.stop - t0))); };

export function shot(s, t, lt, sd, out, U, jitter) {
  out.scene = F.scene;
  const u = clamp(lt / sd); U.exposure.value = 1.0;
  if (s.id === 'A_in') {
    U.flash.value = 0;                                   // frame 0 is the car, not static
    const x = lerp(-5.6, 0.25, 1 - Math.pow(1 - clamp((t + 0.25) / (sd + 0.1)), 2.1));
    F.update(t, { car: { x, brake: smooth(0.9, 1.5, t) }, litres: 0, truck: null });
    const p = V(5.7, 3.0, -1.5), q = V(5.4, 2.7, -1.35);
    aim(cam, mix(p, q, easeInOut(u)).add(jitter), mix(V(-1.2, 0.75, 0.25), V(0.2, 0.85, 0.2), easeInOut(u)), 47);
    out.osdL = ['CAM 02  LANE 4', `${TONIGHT}  ${fmt(T333 + t)}`];
  } else if (s.id === 'B_nights') {
    const k = Math.min(2, Math.floor(lt / TM.nightLen)), nt = lt - k * TM.nightLen;
    U.flash.value = nt < 0.034 ? 0.5 : 0; U.glitch.value = nt < 0.1 ? 0.7 * (1 - nt / 0.1) : 0;
    F.update(t, { car: { x: 0.25 }, litres: 0.4 + k * 0.7 + lt * 0.15, truck: k === 1 ? 6 + nt * 16 : null });
    const P = [[V(5.2, 1.5, -2.3), V(0.4, 0.8, 0.1), 40], [V(-5.6, 2.9, -1.5), V(-0.2, 0.7, 0.2), 42], [V(5.9, 1.9, 1.1), V(0, 0.85, 0.05), 38]][k];
    aim(cam, P[0].clone().lerp(P[1], 0.05 * easeInOut(clamp(nt / TM.nightLen))).add(jitter), P[1], P[2]);
    out.osdL = [`CAM 0${[2, 3, 4][k]}  LANE 4`, `${NIGHTS[k]}  ${fmt(T333 + 12 + nt)}`];
  } else if (s.id === 'B_glass') {
    F.update(t, { car: { x: 0.25, cabin: 0.16 }, litres: 2.2 + lt * 0.15, truck: null }); U.glitch.value *= 0.5; U.flash.value *= 0.4;
    const e = easeInOut(clamp(lt / (sd - 0.1)));
    aim(cam, mix(V(4.7, 2.0, 0.55), V(3.6, 1.75, 0.48), e).add(jitter), mix(V(0.4, 1.05, 0.12), V(0.4, 1.2, 0.12), e), lerp(40, 27, e));
    out.osdL = ['CAM 02  LANE 4', `${TONIGHT}  ${fmt(T333 + 20 + lt)}`]; out.ptz = `ZOOM ${(1 + e * 2.1).toFixed(1)}x`;
  } else if (s.id === 'C_walk') {
    pov(U); F.update(t, { litres: litresAt(t), truck: null });
    const z = lerp(-9.5, -5.6, easeInOut(u) * 0.35 + u * 0.65), p = V(2.4 - u * 0.5, 1.62, z).add(handheld(t));
    const q = V(lerp(1.0, -0.4, easeInOut(u)), lerp(1.15, 0.75, u), 0.6).add(handheld(t + 40, 2.2)); aim(cam, p, q, 58, vnoise(t, 5) * 0.012);
    torch(p, q, 60);
  } else if (s.id === 'C_lane') {
    pov(U); F.update(t, { litres: litresAt(t), truck: null });
    const m = easeInOut(clamp((t - TM.meter + 0.45) / 0.75)), in2 = easeInOut(clamp((t - TM.meter) / (s.t1 - TM.meter)));
    const p = mix(V(1.9, 1.62, -3.9), V(-0.75, 1.62, -0.35), easeInOut(clamp(lt / (TM.meter - s.t0 + 0.3))));
    p.lerp(METER.clone().add(V(0.05, 0.05, -2.0)), in2).add(handheld(t, 1 - in2 * 0.6));
    const sweep = mix(V(0.6, 0.0, 0.2), V(-1.4, 0.05, 0.1), easeInOut(clamp(lt / (TM.meter - s.t0))));
    const q = mix(sweep, METER, m).add(handheld(t + 40, 2 - 1.6 * m)); aim(cam, p, q, lerp(60, 50, in2), vnoise(t, 5) * 0.012);
    torch(p, q, lerp(60, 7, m));
  } else if (s.id === 'D_rew') {
    U.rewind.value = 1; U.glitch.value = Math.max(U.glitch.value, 0.15);
    const rz = lerp(-11.5, -4.2, u), ph = -lt * 2.6;
    F.update(t, { man: 1, litres: 3.33, truck: lerp(26, -30, u) });
    F.man.root.position.set(1.6, 0, rz); F.man.root.rotation.y = Math.PI; F.man.walk(ph, 1, 0.6);
    aim(cam, V(3.6, 3.7, 0.8).add(jitter), V(0.9, 0.9, -8.6), 50);
    out.osdL = ['CAM 04  LANE 4', `${TONIGHT}  ${fmt(38 * 60 + 20 - u * 200)}`]; out.osdR = '◄◄ 32x';
  } else {                                                // E_behind, held under the A/B card
    const pan = easeInOut(clamp((t - TM.door + 0.1) / 1.15)), hold = clamp((t - TM.open) / (DUR - TM.open));
    const b = t - TM.open; const cab = b < 0 ? 0 : (b < 0.45 ? (hash(Math.floor(t * 20)) > 0.45 ? 1 : 0.1) : 1);
    F.update(t, { man: 1, car: { x: 0.25, door: -OPEN, cabin: cab }, litres: Math.min(3.33, 2.6 + lt * 0.12), truck: null, ir: 15 });
    const m = F.man; m.reset(); m.root.position.copy(MAN); m.root.rotation.y = -0.55;
    m.armR.up.rotation.x = -1.0; m.armR.lo.rotation.x = -0.35; m.head.rotation.x = 0.05; m.chest.rotation.y = Math.sin(t * 1.3) * 0.02; m.neck.rotation.y = -0.1 + vnoise(t * 0.5, 9) * 0.06;
    m.root.updateMatrixWorld(true);
    F.torchL.position.copy(m.armR.lo.localToWorld(V(0, -0.46, 0.03))); F.torchL.target.position.copy(METER); F.torchL.intensity = 8;
    const p0 = V(0.5, 2.3, 5.3), p1 = V(-0.3, 2.3, 6.0);
    const pos = mix(p0, p1, pan).add(V(0, 0, -0.1 * hold)).add(jitter), tgt = mix(V(-0.95, 1.12, 0.9), V(-0.16, 0.5, 0.75), pan);
    aim(cam, pos, tgt, lerp(40, 48.5, pan) - hold * 0.8);
    out.osdL = ['CAM 04  LANE 4', `${TONIGHT}  ${fmt(35 * 60 + 2 + lt)}`]; out.osdR = '► PLAYBACK';
  }
}
function torch(p, q, i) { F.torchL.position.copy(p).add(V(0.16, -0.28, 0)); F.torchL.target.position.copy(q); F.torchL.intensity = i; }
