// Pump 7, Part 3: "Quiet escalation". Engine is web/main.js, sets are web/pump7.js.
// A: CAM 03 (pole by the booth, looking out towards the highway): the white car glides into lane 2, one lane closer.
// B: PTZ zoom on the rear plate: caked in dust. C: frame-step (this part's one effect beat): car and highway, the dust thins
// frame by frame; on one frame only, the yellow raincoat crosses the highway behind the car. Nobody mentions it.
// D: the last frame, zoomed: the plate is clear. E: CAM 01 inside the booth looks down at his scooter: the same plate.
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, hash, vnoise } from '../lib.js';
import { makeForecourt, laneZ, DISP, BOOTH } from '../pump7.js';
let F, cam, aim, fmt, word, add, LINE, TM, SHOTS, DUR, scr;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, u) => a.clone().lerp(b, u);

export const TXT = {
  header: 'PUMP 7', coverHeader: 'PUMP 7  -  PART 3',
  premise: ['THE WHITE CAR ONLY', 'EXISTS ON CAMERA'],
  ab: { a: 'RIDE HOME NOW', b: 'WAIT FOR SUNRISE', send: ['SEND THIS TO SOMEONE', 'WHO DRIVES AT NIGHT'] },
  cover: [['I KNOW', 132, '#ffffff'], ['THAT PLATE', 132, 'Y'], ['THE CAR IN LANE 2', 50, '#ffffff']],
};
export const INSERTS = ['C_step'];

const TONIGHT = '29 DEC', T333 = 33 * 60 + 33, PLATE = 'MH 07 AX 3913';
const LANE = 2, CZ = laneZ(LANE), CX = 0.25;
const CAM3 = V(-10.4, 2.75, CZ - 4.1);
const PLATE_W = () => V(CX - 1.95, 0.42, CZ);                    // the car's rear plate, world
const SC_PLATE = V(0.75, 0.6, -19.12);                           // the scooter's rear plate
const STEP_T = V(2.27, 1.28, -7.34);
const NSTEP = 9, RAIN_K = 4;                                     // frame-step: 9 frames, the raincoat is on frame 4 only
let dustKey = -1;

export function build(ctx) {
  ({ cam, aim, fmt, word, add, LINE, scr } = ctx);
  F = makeForecourt(ctx.renderer);
  F.scooter.userData.setPlate(PLATE);
  const T = (id) => LINE[id];
  TM = { lane2: word('L1', 7).t0, plate: word('L2', 5).t0, ab0: T('L8').t1 + 0.45 };
  DUR = TM.ab0 + 5.0;
  SHOTS = [
    { id: 'A_in', t0: 0, t1: T('L2').t0 - 0.05 },
    { id: 'B_zoom', t0: T('L2').t0 - 0.05, t1: T('L4').t0 - 0.05 },
    { id: 'C_step', t0: T('L4').t0 - 0.05, t1: T('L5').t0 - 0.05 },
    { id: 'D_clear', t0: T('L5').t0 - 0.05, t1: T('L7').t0 - 0.05 },
    { id: 'E_scooter', t0: T('L7').t0 - 0.05, t1: DUR },
  ];
  const S = Object.fromEntries(SHOTS.map(s => [s.id, s]));
  TM.S = S; TM.step = (S.C_step.t1 - S.C_step.t0 - 0.25) / NSTEP;
  add(0, 'drone', { d: DUR });
  add(0, 'forecourt_bed', { d: S.E_scooter.t0 + 0.1 });
  add(0, 'crickets', { d: S.E_scooter.t0 });
  add(0, 'car_roll', { d: 1.7 });
  add(0.02, 'hit_low', { gain: 0.55 });
  add(1.65, 'car_idle', { d: S.C_step.t0 - 1.65 });
  add(TM.lane2, 'frame_step', {});
  add(TM.plate - 0.2, 'ptz_servo', { d: 1.5 });
  add(S.C_step.t0, 'cut_soft');
  for (let k = 0; k < NSTEP; k++) add(S.C_step.t0 + 0.12 + k * TM.step, 'frame_step', {});
  add(S.C_step.t0 + 0.12 + RAIN_K * TM.step, 'light_buzz', { d: 0.1 });
  add(S.D_clear.t0, 'zoom_servo', { d: 1.0 });
  add(S.D_clear.t0 + 0.9, 'hit_low', { gain: 0.6 });
  add(S.D_clear.t0, 'car_idle', { d: S.E_scooter.t0 - S.D_clear.t0 });
  add(S.D_clear.t0 + 0.4, 'heartbeat', { d: DUR - S.D_clear.t0 - 0.5, bpm0: 62, bpm1: 110 });
  add(S.E_scooter.t0, 'static', { d: 0.1 }); add(S.E_scooter.t0, 'room_hum', { d: DUR - S.E_scooter.t0, gain: 0.7 });
  add(S.E_scooter.t0 + 0.5, 'ptz_servo', { d: 1.4 });
  add(LINE.L8.t0 + 0.2, 'sting', {});
  add(2.5, 'truck_pass', { d: 5.0 });
  return { SHOTS, TM, DUR };
}

function setDust(d) { const k = Math.round(d * 40); if (k === dustKey) return; dustKey = k; F.car.setPlate(PLATE, k / 40); }
const carIn = (t) => lerp(-5.2, CX, 1 - Math.pow(1 - clamp((t + 0.15) / 1.75), 2.1));

export function shot(s, t, lt, sd, out, U, jitter) {
  out.scene = F.scene;
  const u = clamp(lt / sd); U.exposure.value = 1.0;
  const plate = PLATE_W();
  if (s.id === 'A_in') {                                     // car glides into lane 2, seen from behind
    U.flash.value = 0; setDust(1);
    F.update(t, { car: { x: carIn(t), z: CZ, brake: smooth(1.0, 1.6, t) * (1 - smooth(2.6, 3.1, t)) }, litres: Math.min(3.33, Math.max(0, t - 1.2) * 0.4), meterLane: LANE, truck: null });
    const e = easeInOut(u);
    aim(cam, CAM3.clone().add(jitter), mix(V(-1.4, 0.75, CZ - 0.6), V(-0.4, 0.8, CZ - 0.1), e), lerp(30, 27, e));
    out.osdL = ['CAM 03  ENTRY', `${TONIGHT}  ${fmt(T333 + t)}`];
    const a = smooth(TM.lane2, TM.lane2 + 0.15, t);
    if (a > 0) { const p = scr(V(CX, 0.75, CZ)); out.tags = [{ x: p.x, y: p.y, w: 640, h: 330, label: 'LANE 2', alpha: a }]; }
  } else if (s.id === 'B_zoom') {                            // PTZ onto the plate: dust
    setDust(1);
    F.update(t, { car: { x: CX, z: CZ }, litres: 3.33, meterLane: LANE, truck: null });
    const z = easeInOut(clamp((t - TM.plate + 0.2) / 1.4));
    aim(cam, CAM3.clone().add(jitter.clone().multiplyScalar(0.4)), mix(V(-0.4, 0.8, CZ - 0.1), plate, z), lerp(27, 6.5, z));
    out.osdL = ['CAM 03  ENTRY', `${TONIGHT}  ${fmt(T333 + 6 + lt)}`];
    if (z > 0.02) out.ptz = `ZOOM ${(1 + z * 3.2).toFixed(1)}x`;
    if (t > LINE.L3.t0) { out.ret = { w: 560, h: 240, label: 'PLATE  ??  ??  ??  ????' }; U.pixel.value = 0; }
  } else if (s.id === 'C_step') {                            // frame by frame: the dust thins; the raincoat crosses on one frame
    const k = Math.min(NSTEP - 1, Math.floor(Math.max(0, lt - 0.12) / TM.step));
    setDust(1 - (k + 1) / (NSTEP + 1));
    const ft = 7 + k * 0.04;                                  // footage time of the frame
    F.update(ft, { car: { x: CX, z: CZ }, litres: 3.33, meterLane: LANE, truck: null, rain: k === RAIN_K ? { x: 51.8, z: 16, ry: 0.5, ph: 0.3 } : null });
    U.time.value = ft;                                        // frozen grain per frame
    const sl = lt - 0.12 - k * TM.step; U.flash.value = sl >= 0 && sl < 0.03 ? 0.25 : 0; U.glitch.value = sl >= 0 && sl < 0.05 ? 0.3 : 0;
    aim(cam, CAM3.clone(), STEP_T, 28);
    out.osdL = ['CAM 03  ENTRY', `${TONIGHT}  ${fmt(T333 + 7.2 + k * 0.04)}`]; out.osdR = `▌▌ ${String(41270 + k).padStart(6, '0')} ►|`;
    out.ptz = `FRAME ${k + 1} / ${NSTEP}`;
  } else if (s.id === 'D_clear') {                           // the last frame, zoomed: clear
    setDust(0);
    F.update(t, { car: { x: CX, z: CZ }, litres: 3.33, meterLane: LANE, truck: null });
    const z = easeInOut(clamp(lt / 0.95));
    aim(cam, CAM3.clone().add(jitter.clone().multiplyScalar(0.3)), mix(STEP_T, plate.clone().add(V(0, -0.03, 0)), z), lerp(28, 6.2 - 0.4 * u, z));
    out.osdL = ['CAM 03  ENTRY', `${TONIGHT}  ${fmt(T333 + 7.56)}`]; out.osdR = '▌▌ PAUSED';
    if (z > 0.95) out.ret = { w: 600, h: 250, label: PLATE };
  } else {                                                    // E: CAM 01 in the booth, down through the window at his scooter
    setDust(0);
    F.update(t, { car: { x: CX, z: CZ }, litres: 3.33, meterLane: LANE, truck: null, inside: 1 });
    const z = easeInOut(clamp((lt - 0.5) / 1.4));
    const pos = V(BOOTH.x - 0.25, 2.2, -21.05).add(jitter);
    aim(cam, pos, mix(V(0.7, 0.75, -18.2), SC_PLATE.clone().add(V(0, -0.02, 0)), z), lerp(52, 15.5, z));
    out.osdL = ['CAM 01  BOOTH', `${TONIGHT}  ${fmt(T333 + 40 + lt)}`];
    if (z > 0.02) out.ptz = `ZOOM ${(1 + z * 6).toFixed(1)}x`;
    if (z > 0.97) out.ret = { w: 600, h: 250, label: PLATE };
  }
}
