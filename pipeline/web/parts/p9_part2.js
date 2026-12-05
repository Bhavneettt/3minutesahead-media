// Platform 9, Part 2: "Broken rule". Engine is web/main.js.
// He opens the gate at 03:12 and goes down to find Meera. The boards now say NEXT TRAIN 03:03.
// The platform clock reads 3:02 (his watch: 3:13), ticks to 3:03, and the tunnel lights come on towards him.
// No CCTV shot shows the platform at 03:03 itself: the cameras' recording is Part 3's reveal.
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, hash, vnoise, shake } from '../lib.js';
let P, WT, cam, aim, CAM, fmt, word, GATE_X, add, LINE;
let TM, SHOTS, DUR;

export const TXT = {
  header: 'PLATFORM 9  -  PART 2',
  share: ["SEND THIS TO SOMEONE", "WHO'D GO DOWN THERE"],
  end: ['WOULD YOU', 'HAVE RUN?', 'FOLLOW FOR PART 3'],
  cover: [['THE ONE RULE:', 96, '#ffffff'], ['NEVER GO DOWN', 100, 'Y'], ['AFTER THE GATES CLOSE', 58, '#ffffff']],
};
export const INSERTS = ['C_board', 'E_tunnel', 'F_clock', 'G_watch', 'H_climb', 'J_lights'];

const REAL0 = 760;            // 03:12:40 at t=0 (his watch / the cameras)
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function build(ctx) {
  ({ P, WT, cam, aim, CAM, fmt, word, GATE_X, add, LINE } = ctx);
  const T = (id) => LINE[id];
  const b = [0, T('L3').t0, T('L4').t0, T('L6').t0, T('L8').t0, T('L9').t0, T('L10').t0, T('L11').t0, T('L13').t0];
  const t303 = word('L12', 0).t0;
  const lightsGo = word('L13', 5).t0;            // "tunnel"
  const lastLight = T('L14').t1 - 0.05;
  TM = {
    t303, lightsGo, lastLight,
    flip: 7.25,
    call: T('L7').t0,
    darkOut: T('L14').t1 + 0.6,
    share0: T('L14').t1 + 0.85, share1: T('L14').t1 + 2.45,
    end0: T('L14').t1 + 2.45,
  };
  DUR = TM.end0 + 2.8;
  SHOTS = [
    { id: 'A_gate', t0: b[0], t1: b[1] },
    { id: 'B_walk', t0: b[1], t1: b[2] },
    { id: 'C_board', t0: b[2], t1: b[3] },
    { id: 'D_call', t0: b[3], t1: b[4] },
    { id: 'E_tunnel', t0: b[4], t1: b[5] },
    { id: 'F_clock', t0: b[5], t1: b[6] },
    { id: 'G_watch', t0: b[6], t1: b[7] },
    { id: 'H_climb', t0: b[7], t1: b[8] },
    { id: 'J_lights', t0: b[8], t1: DUR },
  ];
  // ---- sound cues
  add(0, 'static', { d: 0.14 });
  add(0, 'gate_roll', { d: 1.9 });
  add(0.05, 'warn_beep', { d: b[1] - 0.2 });
  add(0.95, 'footsteps', { d: b[2] - 1.2, every: 0.52 });
  add(0, 'station_bed', { d: DUR });
  add(0, 'drone', { d: DUR });
  SHOTS.slice(1).forEach(s => add(s.t0, INSERTS.includes(s.id) ? 'cut_soft' : 'static', { d: 0.1 }));
  add(TM.flip, 'board_flip', { d: 0.5 });
  add(TM.flip + 0.45, 'hit_low', { gain: 0.6 });
  add(b[2], 'board_hum', { d: b[3] - b[2] });
  add(TM.call + 0.55, 'echo', { src0: T('L7').t0, src1: T('L7').t1, delays: [0.55, 1.2] });
  add(TM.call + 0.7, 'ptz_servo', { d: 1.3 });
  add(b[4], 'wind_tunnel', { d: 2.6 });
  add(b[4], 'heartbeat', { d: b[8] - b[4] + 0.2, bpm0: 62, bpm1: 104 });
  add(b[5], 'whoosh', { d: 0.4 });
  for (let k = 8; k >= 0; k--) add(t303 - k, 'clock_tick', {});
  add(b[6] + 0.55, 'watch_beep', {});
  add(t303, 'clock_jump', {});
  add(t303, 'hit_low', {});
  add(t303 + 0.05, 'light_buzz', { d: 0.35 });
  add(b[8], 'whoosh', { d: 0.4 });
  add(b[8] + 0.1, 'breath', { d: TM.darkOut - b[8] });
  for (let i = 9; i >= 0; i--) add(lightTime(i), 'relay_thunk', { gain: 0.35 + 0.65 * (9 - i) / 9 });
  add(lastLight - 0.2, 'wind_gust', { d: 1.8 });
  add(TM.darkOut, 'power_down', {});
  add(TM.darkOut, 'sting', {});
  return { SHOTS, TM, DUR };
}
// tunnel light i (0 = nearest the platform, 9 = deepest) switches on far -> near
function lightTime(i) { return TM.lightsGo + (9 - i) * (TM.lastLight - TM.lightsGo) / 9; }
const clockTs = (t) => 183 + (t - TM.t303);

// narrator path on the platform: [t, x, z]
const PATH = [[0.0, 7.35, 0.2], [0.75, 7.6, 0.2], [1.7, 9.4, 0.6], [5.6, 14.6, 3.6], [9.6, 24.6, 4.6]];
function narrBase(n, t) {
  // position along the path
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
  // duck under the rising gate
  const duck = smooth(0.55, 0.95, t) * (1 - smooth(1.5, 2.0, t));
  n.chest.rotation.x += duck * 0.75; n.hips.position.y -= duck * 0.22; n.head.rotation.x += duck * 0.2;
  return { x, z };
}
function narrCall(n, t) {
  n.root.position.set(24.6, 0, 4.6); n.root.rotation.y = Math.PI / 2 - 0.08; n.reset();
  const up = smooth(TM.call - 0.35, TM.call - 0.05, t) * (1 - smooth(TM.call + 1.1, TM.call + 1.5, t));
  n.armL.up.rotation.x = n.armR.up.rotation.x = -2.35 * up;
  n.armL.up.rotation.z = 0.35 * up; n.armR.up.rotation.z = -0.35 * up;
  n.armL.lo.rotation.x = n.armR.lo.rotation.x = -1.5 * up;
  n.chest.rotation.x = 0.05 - 0.12 * up; n.head.rotation.x = -0.18 * up;
  // after the call: turns head slightly, listening
  n.head.rotation.y = 0.25 * smooth(TM.call + 1.4, TM.call + 2.0, t);
}
function tunnelFn(t) {
  return (i) => {
    const on = lightTime(i);
    if (t < on) return 0;
    const u = t - on;
    return u < 0.18 ? (hash(Math.floor(t * 40) + i * 3) > 0.45 ? 1 : 0.1) : 1;
  };
}
const handheld = (t, a = 1) => V(vnoise(t * 0.8, 1) * 0.03 * a, (Math.sin(t * 1.7) * 0.012 + vnoise(t * 0.6, 2) * 0.02) * a, vnoise(t * 0.7, 3) * 0.03 * a);
function pov(U) { U.mode.value = 1; U.noise.value = 0.07; U.vig.value = 1.25; U.exposure.value = 1.35; U.keepY.value = 0.75; }

export function shot(s, t, lt, sd, out, U, jitter) {
  const real = REAL0 + t;
  const board = { mode: t >= TM.flip + 0.45 ? 'next' : 'ended', flick: (t >= TM.flip && t < TM.flip + 0.45) ? 1 : 0 };
  const base = { train: false, board, clockTs: clockTs(t), tunnel: () => 0 };

  if (s.id === 'A_gate') {
    P.update(real, t, { ...base, gateOpen: lerp(0.32, 0.88, easeOut(clamp(t / 1.9))), narr: (n) => narrBase(n, t) });
    const np = P.narr.root.position;
    const tg = V(lerp(8.3, np.x, smooth(0.6, 2.6, t)), lerp(1.5, 1.3, smooth(0.6, 2.6, t)), lerp(0.1, np.z, smooth(0.6, 2.6, t)));
    const z = 1 + 0.25 * smooth(2.0, 5.5, t);
    aim(cam, CAM['11'].pos.clone().add(jitter), tg, 42 / z);
    out.osdL = ['CAM 11   PF 9 STAIRS', fmt(real)]; out.warn = 'GATE OPEN  -  PLATFORM CLOSED';
    out.ptz = t > 0.6 ? '◄ PTZ TRACK' : null;
  }
  else if (s.id === 'B_walk') {
    P.update(real, t, { ...base, gateOpen: 0.88, narr: (n) => narrBase(n, t) });
    const zf = easeOut(smooth(TM.flip - 0.3, TM.flip + 0.25, t));
    const tg = CAM['09'].tgt.clone().lerp(V(-30, 4.25, 2.6), zf);
    const zoom = lerp(1.0, 3.4, zf) * (1 + 0.04 * Math.max(0, t - TM.flip));
    aim(cam, CAM['09'].pos.clone().add(jitter), tg, 44 / zoom);
    out.osdL = ['CAM 09   PLATFORM 9', fmt(real)];
    if (zf > 0.02) out.ptz = `ZOOM ${zoom.toFixed(1)}x`;
    if (board.flick) { U.glitch.value = Math.max(U.glitch.value, 0.35); }
  }
  else if (s.id === 'C_board') {
    P.update(real, t, base); pov(U);
    const push = easeInOut(clamp(lt / sd));
    const pos = V(lerp(20.4, 21.8, push), 1.66, 3.6).add(handheld(t));
    const tg = V(28, 4.2, 2.6).add(V(0, -0.25 * smooth(sd - 1.8, sd, lt), 0));
    aim(cam, pos, tg, lerp(46, 36, push), vnoise(t * 0.5, 5) * 0.03);
    U.exposure.value = 1.1; U.keepY.value = 0.55;
  }
  else if (s.id === 'D_call') {
    P.update(real, t, { ...base, narr: (n) => narrCall(n, t) });
    const zf = easeInOut(smooth(s.t0, s.t1, t));
    const tg = V(24.6, lerp(1.2, 1.45, zf), 4.6);
    const zoom = lerp(2.4, 5.2, zf);
    aim(cam, CAM['08'].pos.clone().add(jitter), tg, 44 / zoom);
    out.osdL = ['CAM 08   PLATFORM 9', fmt(real)];
    out.ptz = `ZOOM ${zoom.toFixed(1)}x`;
  }
  else if (s.id === 'E_tunnel') {
    P.update(real, t, base); pov(U); U.exposure.value = 1.45;
    const push = easeInOut(clamp(lt / sd));
    const pos = V(25.0 + push * 0.5, 1.66, 4.6).add(handheld(t, 0.7));
    aim(cam, pos, V(60, 1.1, 7.4), lerp(30, 11, push), vnoise(t * 0.5, 7) * 0.02);
  }
  else if (s.id === 'F_clock') {
    P.update(real, t, base); pov(U);
    const whip = easeInOut(clamp(lt / 0.42));
    const pos = V(25.3, 1.66, 4.6).add(handheld(t));
    // turn around: interpolate yaw from the tunnel (+x) to the clock (-x, up)
    const a0 = Math.atan2(7.4 - 4.6, 60 - 25.3), a1 = Math.atan2(2.4 - 4.6, 15 - 25.3);
    let a = lerp(a0, a1 + (a1 < a0 ? 2 * Math.PI : 0), whip);
    const dist = 10.3, upY = lerp(1.2, 4.15, easeInOut(smooth(0.25, 1.0, lt)));
    const tg = V(pos.x + Math.cos(a) * dist, upY, pos.z + Math.sin(a) * dist);
    const push = easeInOut(smooth(0.9, sd - 0.6, lt));
    aim(cam, pos, tg, lerp(lerp(46, 30, whip), 9.5, push));
    if (lt < 0.45) { U.chroma.value = 0.004; U.glitch.value = 0.15; }
  }
  else if (s.id === 'G_watch') {
    out.scene = WT.scene; pov(U); U.exposure.value = 1.2; U.keepY.value = 0.2;
    WT.update(t, lt, real);
    aim(cam, V(0.06, 0.32, 0.12).add(handheld(t, 0.25)), V(0.04, 0.05, 0), 30);
  }
  else if (s.id === 'H_climb') {
    const jump = t >= TM.t303 && t < TM.t303 + 0.35;
    P.update(real, t, { ...base, tubes: jump ? (hash(Math.floor(t * 30)) > 0.5 ? 0.25 : 1) : 1 });
    pov(U);
    const push = easeInOut(clamp(lt / sd));
    const kick = jump ? shake(t, 0.03 * (1 - (t - TM.t303) / 0.35), 30, 4) : V(0, 0, 0);
    aim(cam, V(lerp(10.6, 11.6, push), 4.0, 2.6).add(handheld(t, 0.35)).add(kick), V(15, 4.15, 2.4), lerp(24, 17, push));
    if (jump) U.flash.value = Math.max(U.flash.value, 0.18 * (1 - (t - TM.t303) / 0.35));
  }
  else if (s.id === 'J_lights') {
    const dark = t >= TM.darkOut;
    const gust = smooth(TM.lastLight - 0.2, TM.lastLight + 0.4, t) * (1 - smooth(TM.lastLight + 0.8, TM.lastLight + 1.6, t));
    const tubes = dark ? 0.0 : (t > TM.lastLight ? (hash(Math.floor(t * 24)) > 0.4 ? 1 : 0.2) : 1);
    P.update(real, t, { ...base, tunnel: tunnelFn(t), tubes });
    pov(U); U.exposure.value = 1.45;
    const whip = easeInOut(clamp(lt / 0.4));
    const back = easeInOut(smooth(0.8, TM.darkOut - s.t0, lt));
    const pos = V(lerp(25.3, 22.6, back), 1.66, lerp(4.6, 4.75, back)).add(handheld(t, 1 + back * 0.8)).add(shake(t, 0.02 * gust, 20, 6));
    const a1 = Math.atan2(2.4 - 4.6, 15 - 25.3), a0 = Math.atan2(7.4 - 4.6, 60 - 25.3);
    const a = lerp(a1, a0 + (a0 < a1 ? 2 * Math.PI : 0), whip);
    const tg = V(pos.x + Math.cos(a) * 30, lerp(4.0, 1.4, whip), pos.z + Math.sin(a) * 30);
    aim(cam, pos, tg, lerp(40, lerp(30, 24, back), whip), vnoise(t * 0.6, 8) * 0.03);
    if (lt < 0.45) { U.chroma.value = 0.004; U.glitch.value = 0.15; }
    if (dark) { U.exposure.value = 1.7; U.noise.value = 0.12; }
    if (t > TM.end0) U.fade.value = 1 - 0.3 * smooth(TM.end0, TM.end0 + 0.5, t);
  }
}
