// Platform 9, Part 5: "Countdown" (finale). Engine is web/main.js.
// Next night, 08 DEC, 02:43. The face log ranks who the cameras have recorded most: last week Meera, tonight him.
// The train takes whoever the cameras know best. He switches off eleven cameras (CAM 01 itself goes NO SIGNAL).
// CAM 09 won't turn off. At 03:03 it shows the train pulling in and him standing on the yellow line, doors opening,
// while he is upstairs in the control room watching it. On the monitor, the figure turns and looks up into the lens.
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, hash, vnoise, shake, canvasTex, box, boxMM, lam, glow } from '../lib.js';
let P, CR, cam, aim, CAM, feedNames, feedRender, renderer, fmt, word, add, LINE, scr;
let TM, SHOTS, DUR;

export const TXT = {
  header: 'PLATFORM 9  -  PART 5',
  premise: ['A TRAIN THAT ISN\'T ON THE TIMETABLE', 'ONLY SHOWS UP ON CAMERA NINE'],
  share: ['SEND THIS TO SOMEONE', "WHO'S ON CAMERA ALL DAY"],
  end: ["WHO'S ON THE", 'YELLOW LINE?', "FOLLOW FOR WHAT'S NEXT"],
  cover: [['I SWITCHED OFF', 96, '#ffffff'], ['EVERY CAMERA', 116, 'Y'], ['EXCEPT CAMERA NINE', 58, '#ffffff']],
};
export const INSERTS = ['B_list', 'E_nine'];

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const NARR = V(24.3, 0, 4.45);
const ID_ME = '0212';
const GREEN = '#7dff9a', REDC = '#ff4a3d';
const WALL_ON = 0xd5ffe0;
let rt9, cam9, LIST, eyeM, spill, roomLamp;
let OFFS;   // [{t, label}] cameras switched off, in order

export function build(ctx) {
  ({ P, CR, cam, aim, CAM, feedNames, feedRender, renderer, fmt, word, add, LINE, scr } = ctx);
  const T = (id) => LINE[id];
  TM = {
    me: word('L5', 2).t0,                // "me."
    tonight: T('L5').t0,
    dark: word('L8', 2).t0,              // "dark."
    me2: word('L12', 2).t0,              // "me."
    look: word('L13', 4).t0,             // "control"
    share0: T('L13').t1 + 0.8, share1: T('L13').t1 + 2.4,
    end0: T('L13').t1 + 2.4,
  };
  DUR = TM.end0 + 3.0;
  SHOTS = [
    { id: 'A_cr', t0: 0, t1: T('L3').t0 },
    { id: 'B_list', t0: T('L3').t0, t1: T('L6').t0 },
    { id: 'C_meera', t0: T('L6').t0, t1: T('L7').t0 },
    { id: 'D_off', t0: T('L7').t0, t1: T('L9').t0 },
    { id: 'E_nine', t0: T('L9').t0, t1: T('L10').t0 },
    { id: 'F_arrive', t0: T('L10').t0, t1: T('L11').t0 },
    { id: 'G_line', t0: T('L11').t0, t1: T('L13').t0 },
    { id: 'H_cr', t0: T('L13').t0, t1: DUR },
  ];
  // switch-off order: the three he names, then the rest fast; CAM 01 (the one filming him) last, on "dark"
  const w = (i) => word('L7', i).t0;
  const rest = ['CAM 03', 'CAM 04', 'CAM 05', 'CAM 06', 'CAM 07', 'CAM 10', 'CAM 12'];
  const r0 = w(7) + 0.7, r1 = TM.dark - 0.25;
  OFFS = [{ t: w(5), label: 'CAM 02' }, { t: w(6), label: 'CAM 11' }, { t: w(7) + 0.1, label: 'CAM 08' },
    ...rest.map((l, i) => ({ t: r0 + (r1 - r0) * i / (rest.length - 1), label: l })), { t: TM.dark, label: 'CAM 01' }];

  // high-res CAM 09 feed for the centre monitor
  rt9 = new THREE.WebGLRenderTarget(640, 360, { samples: 4 });
  cam9 = new THREE.PerspectiveCamera(34, 16 / 9, 0.05, 300);
  const m9 = CR.monitors.find(m => m.label === 'CAM 09');
  m9.m.map = rt9.texture; m9.m.needsUpdate = true;
  // eye-shine for him on the platform (the IR catches his eyes when he looks up)
  eyeM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 });
  for (const ex of [-0.042, 0.042]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 6), eyeM); e.position.set(ex, 0.135, 0.1); P.narr.head.add(e); }
  spill = new THREE.PointLight(0xfff1d6, 0, 7, 1.5); spill.position.set(24.6, 1.9, 5.5); P.scene.add(spill);
  roomLamp = new THREE.PointLight(0xffd9a0, 0, 4, 1.5); roomLamp.position.set(0.2, 1.6, -0.6); CR.scene.add(roomLamp);
  LIST = makeList();

  // ---- sound cues
  const S = Object.fromEntries(SHOTS.map(s => [s.id, s]));
  add(0, 'static', { d: 0.14 });
  add(0, 'drone', { d: DUR });
  SHOTS.slice(1).forEach(s => add(s.t0, INSERTS.includes(s.id) ? 'cut_soft' : 'static', { d: 0.1 }));
  add(0, 'room_hum', { d: S.B_list.t0 });
  for (let k = 0; k < 5; k++) add(0.4 + k, 'clock_tick', {});
  add(0.3, 'zoom_servo', { d: 1.8 });
  add(S.B_list.t0, 'board_hum', { d: S.C_meera.t0 - S.B_list.t0 });
  add(S.B_list.t0, 'room_hum', { d: S.C_meera.t0 - S.B_list.t0, gain: 0.5 });
  add(TM.tonight - 0.05, 'board_flip', { d: 0.4 });
  add(TM.me + 0.02, 'hit_low', { gain: 0.8 });
  add(S.C_meera.t0, 'playback_bed', { d: S.D_off.t0 - S.C_meera.t0 });
  add(S.C_meera.t0, 'rewind', { d: 0.3 });
  TM.step = S.C_meera.t0 + 0.3 + (203.75 - 202.2) / 0.9;
  add(TM.step, 'step_in', {});
  add(S.D_off.t0, 'room_hum', { d: TM.dark - S.D_off.t0 });
  OFFS.forEach((o, i) => add(o.t, 'relay_thunk', { gain: i < 3 ? 0.9 : 0.5 }));
  add(TM.dark, 'power_down', {});
  add(S.E_nine.t0, 'heartbeat', { d: S.G_line.t1 - S.E_nine.t0, bpm0: 80, bpm1: 112 });
  for (let k = 0; k < 7; k++) add(S.E_nine.t0 + 0.25 + k * 0.2 + (k > 3 ? 0.25 : 0), 'frame_step', {});
  add(S.E_nine.t0 + 0.6, 'warn_beep', { d: 1.2 });
  add(S.F_arrive.t0, 'station_bed', { d: S.H_cr.t0 - S.F_arrive.t0 });
  add(S.F_arrive.t0, 'train_arrive', { d: 6.8 });
  add(TM.me2 - 0.9, 'door_chime', {});
  add(TM.me2, 'door_open', {});
  add(TM.me2 + 0.05, 'hit_low', { gain: 0.8 });
  add(S.H_cr.t0 + 0.1, 'zoom_servo', { d: 1.3 });
  for (let k = 0; k < 4; k++) add(TM.look - 0.2 + k * 0.33, 'frame_step', {});
  add(TM.look, 'light_buzz', { d: 0.5 });
  add(TM.look + 0.4, 'hit_low', {});
  add(TM.end0, 'sting', {});
  return { SHOTS, TM, DUR };
}

// ---------------------------------------------------------------- helpers
const handheld = (t, a = 1) => V(vnoise(t * 0.8, 1) * 0.03 * a, (Math.sin(t * 1.7) * 0.012 + vnoise(t * 0.6, 2) * 0.02) * a, vnoise(t * 0.7, 3) * 0.03 * a);
function pov(U) { U.mode.value = 1; U.noise.value = 0.07; U.vig.value = 1.25; U.exposure.value = 1.35; U.keepY.value = 0.75; }
function tagAt(p, halfH, aspect, label, color, alpha = 1) {
  const a = scr(p), b = scr(p.clone().add(V(0, halfH, 0)));
  const h = Math.max(60, Math.abs(b.y - a.y) * 2);
  return { x: a.x, y: a.y, w: h * aspect, h, label, color, alpha };
}
// him on the yellow line, facing the train; look 0..1 turns his head to CAM 09 (-x) and up into the lens
function onLine(look = 0) {
  return (n) => {
    n.root.position.copy(NARR); n.root.rotation.y = 0.05; n.reset();
    n.armL.up.rotation.z = 0.1; n.armR.up.rotation.z = -0.1;
    n.head.rotation.y = lerp(0, -(Math.PI / 2 - 0.15), look); n.neck.rotation.y = lerp(0, -0.2, look);
    n.head.rotation.x = lerp(0.05, -0.24, look);
    eyeM.opacity = smooth(0.6, 1.0, look) * 0.9;
  };
}
function render9(ts, t, opts, tg, fov) {
  P.update(ts, t, opts);
  aim(cam9, CAM['09'].pos, tg, fov);
  renderer.setRenderTarget(rt9); renderer.render(P.scene, cam9); renderer.setRenderTarget(null);
}
function wall(t) { // monitors on/off by the switch-off order; CAM 09 always on
  for (const m of CR.monitors) {
    const o = OFFS.find(o => o.label === m.label);
    const off = o && t >= o.t;
    const blink = o && t >= o.t && t < o.t + 0.08;
    m.m.color.setHex(off ? (blink ? 0x777777 : 0x000000) : WALL_ON);
  }
}
const clk = (x) => { const s = Math.floor(x); return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(v => String(v).padStart(2, '0')).join(':'); };
const online = (t) => 12 - OFFS.filter(o => t >= o.t).length;

// ---------------------------------------------------------------- insert: the face log
function makeList() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020302);
  scene.add(new THREE.HemisphereLight(0x8fa49a, 0x111111, 0.3));
  boxMM(scene, lam(0x0b0b0b), -0.42, -0.56, -0.05, 0.42, 0.56, -0.005);
  const ui = canvasTex(720, 1000);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 1.0), new THREE.MeshBasicMaterial({ map: ui.tex, color: 0xe6fff0 })); scene.add(screen);
  glow(scene, 0xbfffd8, 1.6, 0, 0, 0.2, 0.08);
  const people = [
    { name: 'MEERA S.', role: 'HOUSEKEEPING', id: '0417', h0: 212, h1: 212 },
    { name: 'OPERATOR', role: 'CONTROL RM', id: ID_ME, h0: 209, h1: 219, me: true },
    { name: 'R. KHANNA', role: 'SECURITY', id: '0158', h0: 141, h1: 142 },
    { name: 'A. DAS', role: 'TICKETING', id: '0330', h0: 96, h1: 96 },
    { name: 'P. IYER', role: 'MAINTENANCE', id: '0271', h0: 61, h1: 61 },
  ];
  function draw(t, swap, sel) {
    const g = ui.g;
    g.fillStyle = '#050a07'; g.fillRect(0, 0, 720, 1000);
    g.fillStyle = '#0f2418'; g.fillRect(0, 0, 720, 120);
    g.fillStyle = '#9dffbf'; g.font = '40px "Share Tech Mono"'; g.fillText('FACE LOG', 80, 58);
    g.font = '28px "Share Tech Mono"'; g.fillStyle = '#6fcf8f'; g.fillText('MOST RECORDED  -  LAST 30 DAYS', 80, 98);
    g.fillStyle = '#6fcf8f'; g.font = '24px "Share Tech Mono"'; g.fillText('#   NAME', 80, 160); g.textAlign = 'right'; g.fillText('HOURS', 650, 160); g.textAlign = 'left';
    const order0 = [0, 1, 2, 3, 4], order1 = [1, 0, 2, 3, 4];
    people.forEach((p, i) => {
      const r0 = order0.indexOf(i), r1 = order1.indexOf(i);
      const r = lerp(r0, r1, easeInOut(swap));
      const y = 190 + r * 150;
      const hours = Math.round(lerp(p.h0, p.h1, smooth(0, 1, swap)));
      const gone = p.id === '0417' && swap > 0.5;
      const hi = (sel === 0 && i === 0 && swap < 0.5) || (p.me && swap > 0.5);
      g.fillStyle = hi ? (p.me ? 'rgba(255,60,50,0.28)' : 'rgba(255,210,31,0.22)') : 'rgba(80,160,110,0.08)'; g.fillRect(60, y, 600, 132);
      if (hi) { g.strokeStyle = p.me ? '#ff4a3d' : '#ffd21f'; g.lineWidth = 4; g.strokeRect(60, y, 600, 132); }
      // thumbnail: a grey CCTV face crop
      g.fillStyle = gone ? '#1a1f1c' : '#3a4a40'; g.fillRect(150, y + 16, 100, 100);
      if (!gone) { g.fillStyle = '#7f9a88'; g.beginPath(); g.arc(200, y + 56, 24, 0, 7); g.fill(); g.fillRect(170, y + 84, 60, 32); }
      g.fillStyle = gone ? '#4c6656' : (hi ? '#ffffff' : '#bfffd3'); g.font = '44px "Share Tech Mono"';
      g.fillText(String(Math.round(r) + 1), 80, y + 82);
      g.font = '36px "Share Tech Mono"'; g.fillText(p.name, 270, y + 52);
      g.font = '24px "Share Tech Mono"'; g.fillStyle = gone ? '#4c6656' : '#7fcf9a';
      g.fillText(gone ? 'NO RECORD SINCE 07 DEC 03:03' : `${p.role}  ID ${p.id}`, 270, y + 92);
      g.textAlign = 'right'; g.font = '40px "Share Tech Mono"'; g.fillStyle = gone ? '#4c6656' : (p.me && swap > 0.5 ? '#ff6a5d' : '#bfffd3');
      g.fillText(gone ? '--' : String(hours), 650, y + 64); g.textAlign = 'left';
    });
    // blinking cursor line
    if ((t % 1) < 0.6) { g.fillStyle = '#9dffbf'; g.fillRect(80, 960, 22, 6); }
    ui.tex.needsUpdate = true;
  }
  const rowW = (r) => V(0, 0.5 - (190 + r * 150 + 66) / 1000, 0);
  return { scene, draw, rowW };
}

// ---------------------------------------------------------------- shots
export function shot(s, t, lt, sd, out, U, jitter) {
  P.scene.fog.density = 0.016; spill.intensity = 0; eyeM.opacity = 0; roomLamp.intensity = 0;
  CR.narr.root.visible = true;

  if (s.id === 'A_cr') {
    // CAM 01 live, 02:43: him at the desk; the face tracker already ranks him #1. Countdown on the bar.
    out.scene = CR.scene; wall(-1);
    for (const n of feedNames) feedRender(n, 400 + t, t);
    render9(400 + t, t, { train: false, tubes: 1 }, CAM['09'].tgt, 34);
    CR.update(t, { writing: 0 });
    const zf = easeInOut(smooth(0.3, 4.6, t));
    const zoom = lerp(1.15, 2.6, zf);
    const head = V(0.1, 1.35, -1.0);
    aim(cam, CAM['01'].pos.clone().add(jitter), CAM['01'].tgt.clone().lerp(V(0.0, 1.45, -1.6), zf), 52 / zoom);
    out.osdL = ['CAM 01   CONTROL RM', '08 DEC   ' + clk(2 * 3600 + 43 * 60 + 5 + t)];
    if (t > 0.3) out.ptz = `ZOOM ${zoom.toFixed(1)}x`;
    const left = 20 * 60 - Math.floor(t);
    out.warn = `03:03 IN ${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
    out.tags = [tagAt(head, 0.32, 0.9, `ID ${ID_ME}   219 h   MOST RECORDED`, REDC)];
    U.keepY.value = 0.3;
  }
  else if (s.id === 'B_list') {
    out.scene = LIST.scene; pov(U); U.exposure.value = 1.2; U.keepY.value = 0.2;
    const swap = smooth(TM.tonight - 0.05, TM.tonight + 0.55, t);
    LIST.draw(t, swap, 0);
    const k1 = easeInOut(smooth(s.t0 + 2.6, s.t0 + 4.0, t));          // "Last week... Meera" -> to row 1
    const k2 = easeInOut(smooth(TM.tonight - 0.2, TM.tonight + 0.6, t));
    const row = LIST.rowW(0);
    const tg = V(0, 0.05, 0).lerp(row, k1);
    const d = lerp(lerp(1.35, 0.95, k1), 0.8, k2);
    aim(cam, V(tg.x + 0.02, tg.y + 0.02, d).add(handheld(t, 0.2)).add(k2 > 0 && Math.abs(t - TM.tonight - 0.3) < 0.3 ? shake(t, 0.01, 30, 3) : V(0, 0, 0)), tg, lerp(40, 36, k1), 0.02);
    out.rec = false;
  }
  else if (s.id === 'C_meera') {
    // CAM 09 playback, 07 DEC: Meera steps in. Tagged #1.
    const ff = lt < 0.3;
    const ts = ff ? lerp(209, 202.2, lt / 0.3) : 202.2 + (lt - 0.3) * 0.9;
    P.update(ts, t, { train: true, meera: true });
    const mp = P.meera.root.position;
    const zoom = lerp(2.4, 3.4, easeInOut(clamp(lt / sd)));
    aim(cam, CAM['09'].pos.clone().add(jitter), V(mp.x, 1.1, mp.z), 44 / zoom);
    out.osdL = ['CAM 09   PLATFORM 9', '07 DEC   ' + fmt(ts)]; out.rec = false; out.osdR = ff ? '◀◀ x8' : '▶ PLAYBACK';
    if (ff) { U.rewind.value = 1; U.noise.value = 0.13; }
    out.ptz = `ZOOM ${zoom.toFixed(1)}x`;
    if (P.meera.root.visible) out.tags = [tagAt(mp.clone().add(V(0, 1.2, 0)), 0.34, 0.75, 'ID 0417   #1 MOST RECORDED', '#ffd21f')];
  }
  else if (s.id === 'D_off') {
    // CAM 01 live, 02:55: he stands and kills the feeds one by one; CAM 01 itself is the last to go.
    out.scene = CR.scene; wall(t);
    for (const n of feedNames) feedRender(n, 1100 + t, t);
    render9(1100 + t, t, { train: false }, CAM['09'].tgt, 34);
    CR.update(t, { stand: 1, lean: 0.8 });
    const n = CR.narr; n.armR.up.rotation.x = -1.0 + Math.sin(t * 9) * 0.08 * (t < TM.dark ? 1 : 0); n.armR.lo.rotation.x = -0.5;
    const z = 1 + 0.35 * easeInOut(clamp(lt / sd));
    aim(cam, CAM['01'].pos.clone().add(jitter), CAM['01'].tgt.clone().lerp(V(-0.2, 1.9, -2.8), 0.6), 52 / z);
    out.osdL = ['CAM 01   CONTROL RM', '08 DEC   ' + clk(2 * 3600 + 55 * 60 + 12 + lt * 20)];
    out.ptz = `CAMERAS ONLINE: ${online(t)}`;
    const last = OFFS.filter(o => t >= o.t).pop();
    if (last && t - last.t < 0.5) out.warn = `${last.label}  -  DISABLED`;
    if (t >= TM.dark) {
      U.flash.value = Math.max(U.flash.value, t - TM.dark < 0.12 ? 1 : 0.92);
      out.osdR = 'NO SIGNAL'; out.ptz = null; out.warn = null; out.rec = false;
    }
    U.keepY.value = 0.3;
  }
  else if (s.id === 'E_nine') {
    // his eyes: a dark wall of dead monitors, one still live. He keeps hitting the key.
    out.scene = CR.scene; wall(999);
    render9(1180 + t, t, { train: false }, CAM['09'].tgt, 34);
    CR.update(t, { stand: 1 }); CR.narr.root.visible = false;
    pov(U); U.keepY.value = 0.3; U.exposure.value = 1.4;
    roomLamp.intensity = 1.5;
    const push = easeInOut(clamp(lt / sd));
    const hit = (t - s.t0) % 0.2 < 0.05 && lt < 1.6 ? shake(t, 0.006, 40, 2) : V(0, 0, 0);
    aim(cam, V(0.05, 1.75, lerp(1.6, 0.2, push)).add(handheld(t, 0.7)).add(hit), V(0, 1.83, -2.8), lerp(62, 44, push));
    out.warn = (lt > 0.5) ? 'CAM 09  -  CANNOT DISABLE' : null;
    out.rec = false;
  }
  else if (s.id === 'F_arrive') {
    // CAM 09 live, 08 DEC 03:03: the train pulls in.
    const ts = 178.6 + lt * 1.45;
    P.update(ts, t, { train: true, tubes: 0.7, narr: onLine(0) });
    spill.intensity = P.frontX(ts) < 30 ? 5 : 0;
    const zoom = 1 + 0.05 * lt;
    aim(cam, CAM['09'].pos.clone().add(shake(t, 0.03, 18, 2)), CAM['09'].tgt.clone().lerp(V(10, 1.2, 6.2), 0.3), 44 / zoom);
    out.osdL = ['CAM 09   PLATFORM 9', '08 DEC   ' + fmt(ts)];
    out.warn = 'LIVE  -  ONLY CAMERA ONLINE';
  }
  else if (s.id === 'G_line') {
    // CAM 09 live: zoom on the figure on the yellow line. It is him. The doors open in front of him.
    const ts = 200 + (t - TM.me2);
    P.update(ts, t, { train: true, tubes: 0.5, narr: onLine(0) }); spill.intensity = 7;
    const zf = easeInOut(smooth(s.t0, s.t0 + 2.0, t));
    P.scene.fog.density = lerp(0.016, 0.007, zf);
    const zoom = lerp(1.6, 7.5, zf);
    const tg = CAM['09'].tgt.clone().lerp(V(10, 1.2, 6.2), 0.3).lerp(V(NARR.x + 0.2, 1.05, 4.9), zf);
    aim(cam, CAM['09'].pos.clone().add(jitter), tg, 44 / zoom);
    out.osdL = ['CAM 09   PLATFORM 9', '08 DEC   ' + fmt(ts)];
    if (zf > 0.02) out.ptz = `ZOOM ${zoom.toFixed(1)}x`;
    if (zf > 0.5) out.tags = [tagAt(NARR.clone().add(V(0, 1.25, 0)), 0.34, 0.75, t >= TM.me2 ? `ID ${ID_ME}  OPERATOR  ✓` : 'ID?', t >= TM.me2 ? GREEN : '#ffd21f')];
    if (t >= TM.me2 && t < TM.me2 + 0.25) U.glitch.value = Math.max(U.glitch.value, 0.5);
    if (ts > 200.3) out.warn = 'DOORS OPEN';
    U.exposure.value = 1.5;
  }
  else if (s.id === 'H_cr') {
    // CAM 09 live, enhanced: he turns his head up into the lens in steps. The tracker places him in the control room.
    const ts = 200 + (t - TM.me2);
    P.scene.fog.density = 0.005;
    const look = Math.min(1, Math.floor(easeInOut(smooth(TM.look - 0.2, TM.look + 0.8, t)) * 4) / 3);
    P.update(ts, t, { train: true, tubes: 0.5, narr: onLine(look) }); spill.intensity = 7;
    const zf = easeOut(clamp(lt / 1.4));
    const zoom = lerp(7.5, 26, zf) * (1 + 0.04 * Math.max(0, t - TM.look));
    aim(cam, CAM['09'].pos.clone().add(jitter.clone().multiplyScalar(0.3)), V(NARR.x, lerp(1.05, 1.55, zf), lerp(4.9, 4.47, zf)), 44 / zoom);
    const px = lt < 0.4 ? 8 : lt < 0.8 ? 4 : 0;
    U.pixel.value = px; U.noise.value = 0.1; U.chroma.value = 0.002; U.exposure.value = 1.6;
    if (t > TM.look + 0.75 && t < TM.look + 1.05) { U.glitch.value = 0.45; U.flash.value = 0.15; }
    out.osdL = ['CAM 09   PLATFORM 9', '08 DEC   ' + fmt(ts)];
    if (t < TM.share0) out.ptz = `ZOOM ${zoom.toFixed(1)}x` + (px ? '  ENHANCING' : '');
    if (t < TM.share0) out.tags = [tagAt(NARR.clone().add(V(0, 1.6, 0)), 0.2, 0.9, look > 0 ? `ID ${ID_ME}   LOC: CONTROL RM` : `ID ${ID_ME}  OPERATOR  ✓`, look > 0 ? REDC : GREEN)];
    if (t > TM.end0) U.fade.value = 1 - 0.3 * smooth(TM.end0, TM.end0 + 0.5, t);
  }
}
