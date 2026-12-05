// Platform 9, Part 1: shot timeline. Engine is web/main.js.
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, hash, vnoise, shake } from '../lib.js';
let P, C, CR, LB, TT, cam, aim, CAM, feedNames, feedRender, renderer, fmt, word, GATE_X, add, LINE;
let TM, SHOTS, DUR;

export const TXT = {
  header: 'PLATFORM 9  -  PART 1',
  share: ['SEND THIS TO SOMEONE', 'WHO TAKES THE LAST TRAIN'],
  end: ['WHERE DID', 'MEERA GO?', 'FOLLOW FOR PART 2'],
  cover: [['THE TRAIN', 132, '#ffffff'], ['AT 3:03', 172, 'Y'], ["WASN'T ON THE TIMETABLE", 54, '#ffffff']],
};
export const INSERTS = ['D_logbook', 'E_timetable', 'G_pov'];

export function build(ctx) {
  ({ P, C, CR, LB, TT, cam, aim, CAM, feedNames, feedRender, renderer, fmt, word, GATE_X, add, LINE } = ctx);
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

  return { SHOTS, TM, DUR };
}

export function shot(s, t, lt, sd, out, U, jitter) {
  if (s.id === 'A_arrive') {
    const ts = 177.0 + t;
    P.update(ts, t, { train: true });
    const zoom = 1 + 0.06 * t + 0.75 * easeInOut(smooth(4.9, 6.9, t));
    const tg = CAM['09'].tgt.clone().lerp(new THREE.Vector3(-22.6, 2.2, 7.25), easeInOut(smooth(4.9, 6.9, t)) * 0.85);
    const rumble = P.frontX(ts) < 0 && P.frontX(ts) > -21.5 ? 0.06 : 0.02;
    aim(cam, CAM['09'].pos.clone().add(shake(t, rumble * (1 - smooth(6.2, 6.8, t)), 18, 2)), tg, 44 / zoom);
    out.osdL = ['CAM 09   PLATFORM 9', fmt(ts)];
    if (t > 4.9 && t < 7.2) out.ptz = `ZOOM ${zoom.toFixed(1)}x`;
    U.exposure.value = 1.25 + (P.frontX(ts) < 60 ? 0.12 : 0);
  }
  else if (s.id === 'B_cam08') {
    const ts = 183.6 + lt;
    const flashTo09 = t > 9.55 && t < 9.77;
    if (flashTo09) {
      P.update(ts, t, { train: true });
      aim(cam, CAM['09'].pos, new THREE.Vector3(-22.6, 1.6, 6.5), 26);
      U.glitch.value = 0.9; U.noise.value = 0.2; out.osdL = ['CAM 09   PLATFORM 9', fmt(ts)];
    } else {
      P.update(ts, t, { train: false });
      const z = 1 + 0.35 * easeInOut(clamp(lt / sd));
      aim(cam, CAM['08'].pos.clone().add(jitter), CAM['08'].tgt.clone().add(new THREE.Vector3(0, 0, lt * 0.25)), 46 / z);
      out.osdL = ['CAM 08   PLATFORM 9', fmt(ts)];
    }
  }
  else if (s.id === 'C_ctrl_write' || s.id === 'K_ctrl_stand') {
    out.scene = CR.scene;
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
      if (lt > 1.2) out.ptz = `ZOOM ${z.toFixed(1)}x`;
    }
    out.osdL = ['CAM 01   CONTROL RM', fmt(ts)];
    U.keepY.value = 0.2;
  }
  else if (s.id === 'D_logbook') {
    out.scene = LB.scene; U.mode.value = 1; U.noise.value = 0.05; U.vig.value = 1.2; U.exposure.value = 1.15;
    const prog = clamp((t - 12.6) / (14.85 - 12.6));
    LB.update(t, prog);
    const hh = shake(t, 0.012, 1.3, 4);
    const pen = new THREE.Vector3(lerp(0.0, 0.62, prog), 0.0, -0.32);
    aim(cam, new THREE.Vector3(0.18, 0.95, 0.55).add(hh).add(new THREE.Vector3(0, -0.12 * easeInOut(clamp(lt / sd)), 0)), pen, 42);
    out.rec = false;
  }
  else if (s.id === 'E_timetable') {
    out.scene = TT.scene; U.mode.value = 1; U.noise.value = 0.06; U.vig.value = 1.3; U.exposure.value = 1.2;
    const k1 = smooth(0.0, 1.9, lt), k2 = smooth(1.95, 3.2, lt);
    const ay = lerp(lerp(0.36, -0.09, easeInOut(k1)), -0.33, easeInOut(k2));
    const ax = lerp(-0.12, 0.02, k1) + vnoise(t * 0.9, 6) * 0.03;
    const camP = new THREE.Vector3(0.05, 0.05, lerp(1.25, 0.72, easeInOut(smooth(1.9, sd, lt)))).add(shake(t, 0.018, 1.1, 8));
    TT.update(camP, new THREE.Vector3(ax, ay, 0), t);
    aim(cam, camP, new THREE.Vector3(ax * 0.7, ay * 0.85, 0), 40, vnoise(t * 0.7, 3) * 0.02);
    out.rec = false;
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
    out.osdL = ['CAM 11   PF 9 STAIRS', fmt(ts)]; out.ptz = follow < 1 ? '◄ PTZ TRACK' : null;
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
    out.rec = false;
  }
  else if (s.id === 'H_rewind') {
    const u = clamp(lt / sd);
    const ts = 194 + 358 * Math.pow(1 - u, 3);
    P.update(ts, t, { train: true, meera: true });
    aim(cam, CAM['09'].pos, CAM['09'].tgt, 44);
    U.rewind.value = 1; U.noise.value = 0.13;
    out.osdL = ['CAM 09   PLATFORM 9', fmt(ts)]; out.rec = false; out.osdR = '◀◀ x32';
  }
  else if (s.id === 'I_playback') {
    const ts = 200 + (t - TM.doors);
    P.update(ts, t, { train: true, meera: true });
    const mp = P.meera.root.position;
    const fz = smooth(31.0, 33.6, t);
    const tg = CAM['09'].tgt.clone().lerp(new THREE.Vector3(mp.x, 1.1, mp.z), easeInOut(fz));
    const z0 = 1 + 0.25 * smooth(TM.doors - 0.5, TM.doors + 1, t);
    aim(cam, CAM['09'].pos.clone().add(jitter), tg, 44 / (z0 + 1.3 * easeInOut(fz)));
    out.osdL = ['CAM 09   PLATFORM 9', fmt(ts)]; out.rec = false; out.osdR = '▶ PLAYBACK';
    U.glitch.value = Math.max(U.glitch.value, lt < 0.25 ? 0.6 : 0);
    if (fz > 0.05) out.ptz = `ZOOM ${(z0 + 1.3 * easeInOut(fz)).toFixed(1)}x`;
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
    out.osdL = ['CAM 09   PLATFORM 9', fmt(ts)]; out.rec = false; out.osdR = `❚❚ FRAME +${step}`;
    out.ptz = `ZOOM ${zoom.toFixed(1)}x` + (px ? '  ENHANCING' : '');
    out.ret = { w: lerp(520, 380, zf), h: lerp(880, 760, zf), label: TM.meeraHere <= t ? 'ID?  M. — CLEANING' : '' };
  }
  else if (s.id === 'M_concourse') {
    out.scene = C.scene;
    const ts = 610 + lt;
    C.update(t, { mopFall: TM.mopFall, lightOut: TM.mopFall + 2.1 });
    const pan = easeInOut(smooth(0.0, 1.45, lt));
    const zz = easeInOut(smooth(1.55, 2.4, lt));
    const tg = new THREE.Vector3(-4, 0.8, 1.5).lerp(new THREE.Vector3(3.2, 0.55, 6.4), pan);
    const knock = t > TM.mopFall + 0.5 && t < TM.mopFall + 0.8 ? shake(t, 0.03, 30, 9) : new THREE.Vector3();
    aim(cam, CAM['02'].pos.clone().add(jitter).add(knock), tg, lerp(50, 50 / 3.2, zz));
    out.osdL = ['CAM 02   CONCOURSE', fmt(ts)]; out.osdR = null;
    if (pan > 0.02 && pan < 0.98) out.ptz = '► PTZ PAN';
    if (zz > 0.02) out.ptz = `ZOOM ${(1 + 2.2 * zz).toFixed(1)}x`;
    U.keepY.value = 0.75;
    if (t > TM.end0) { U.fade.value = 1 - 0.35 * smooth(TM.end0, TM.end0 + 0.5, t); }
  }

}
