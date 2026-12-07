// Platform 9, Part 3: "Quiet escalation". Engine is web/main.js.
// Same night, 03:13. CAM 09 recorded the 3:03 stopping beside him on the yellow line, doors opening in front of him;
// in person he saw nothing. He finds Meera's staff card on the yellow line. Upstairs: last night's recording shows
// the train too (24 s at the platform); tonight it stayed 25 s. Zoom on the last carriage: Meera standing in the
// doorway, turning to look up at the camera. The yellow raincoat is in the next doorway for exactly one frame.
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, hash, vnoise, shake, Human, canvasTex } from '../lib.js';
let P, CR, cam, aim, CAM, feedNames, feedRender, renderer, fmt, word, add, LINE;
let TM, SHOTS, DUR;

export const TXT = {
  header: 'PLATFORM 9  -  PART 3',
  premise: ['A TRAIN THAT ISN\'T ON THE TIMETABLE', 'ONLY SHOWS UP ON CAMERA NINE'],
  share: ['SEND THIS TO SOMEONE', 'WHO STANDS ON THE LINE'],
  end: ['WHO ELSE', 'IS ON BOARD?', 'FOLLOW FOR PART 4'],
  cover: [['SHE WAS', 120, '#ffffff'], ['ON THE TRAIN', 132, 'Y'], ['LOOKING AT THE CAMERA', 56, '#ffffff']],
};
export const INSERTS = ['B_pov', 'C_look', 'D_card'];

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const A1 = 183.6;                       // train stops (platform timeline, s after 03:00:00)
const NARR = V(24.3, 0, 4.45);          // where he stood: in front of car 2's middle door (x 24.6)
const MEERA_DOOR = 65.4;                // train-local x of the last carriage's middle door (world 43.4 when stopped)
let meera2, coat, cabinLight, faceLight, spill, card;

export function build(ctx) {
  ({ P, CR, cam, aim, CAM, feedNames, feedRender, renderer, fmt, word, add, LINE } = ctx);
  const T = (id) => LINE[id];
  const tonight = word('L9', 6).t0;     // "Tonight,"
  TM = {
    doors: word('L7', 2).t0,            // "doors"
    tonight,
    sec24: word('L9', 5).t0,            // "seconds."
    n25: word('L9', 7).t0,              // "25."
    up: word('L12', 2).t0,              // "up"
    share0: T('L12').t1 + 0.7, share1: T('L12').t1 + 2.3,
    end0: T('L12').t1 + 2.3,
  };
  DUR = TM.end0 + 2.8;
  SHOTS = [
    { id: 'A_rec', t0: 0, t1: T('L3').t0 },
    { id: 'B_pov', t0: T('L3').t0, t1: T('L4').t0 },
    { id: 'C_look', t0: T('L4').t0, t1: T('L5').t0 },
    { id: 'D_card', t0: T('L5').t0, t1: T('L6').t0 },
    { id: 'E_ctrl', t0: T('L6').t0, t1: T('L7').t0 },
    { id: 'F_play', t0: T('L7').t0, t1: T('L8').t0 },
    { id: 'G_last', t0: T('L8').t0, t1: tonight - 0.1 },
    { id: 'H_tonight', t0: tonight - 0.1, t1: T('L10').t0 },
    { id: 'I_zoom', t0: T('L10').t0, t1: T('L11').t0 },
    { id: 'J_meera', t0: T('L11').t0, t1: DUR },
  ];
  // the one frame with the raincoat in the next doorway: a frame-step during "standing in the doorway"
  TM.coatFrame = Math.round((T('L11').t0 + 1.25) * 30);

  // ---- props
  meera2 = new Human({ shirt: 0x5c6a78, pants: 0x2a2f38, skin: 0x7a5844, hair: 0x0d0d0d, vest: 0xc6d21c, bun: true, backText: 'CLEANING' });
  meera2.root.position.set(MEERA_DOOR, 0.05, 5.45); meera2.root.rotation.y = Math.PI; meera2.shadow.visible = false;
  P.train.add(meera2.root);
  // eye-shine: the IR camera catches her eyes once she looks into the lens
  const eyeM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 });
  for (const ex of [-0.042, 0.042]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 6), eyeM); e.position.set(ex, 0.135, 0.1); meera2.head.add(e); }
  meera2.eyeM = eyeM;
  coat = new Human({ shirt: 0xa08d3e, pants: 0x8a7a35, skin: 0x6e5240, hair: 0x9a8838 });
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), new THREE.MeshLambertMaterial({ color: 0xa08d3e }));
  hood.scale.set(1, 1.15, 1.1); hood.position.set(0, 0.14, -0.02); coat.head.add(hood);
  const hem = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.55, 0.3), new THREE.MeshLambertMaterial({ color: 0xa08d3e })); hem.position.y = -0.2; coat.hips.add(hem);
  coat.root.position.set(MEERA_DOOR + 6, 0.05, 5.55); coat.root.rotation.y = -Math.PI / 2; coat.shadow.visible = false; coat.root.visible = false;
  P.train.add(coat.root);
  cabinLight = new THREE.PointLight(0xfff1d6, 0, 6, 1.6); cabinLight.position.set(MEERA_DOOR + 0.6, 2.1, 6.6); P.train.add(cabinLight);
  spill = new THREE.PointLight(0xfff1d6, 0, 7, 1.5); spill.position.set(24.6, 1.9, 5.5); P.scene.add(spill);   // window light from the stopped carriage onto him
  faceLight = new THREE.PointLight(0xdfffe8, 0, 5, 1.5); faceLight.position.set(MEERA_DOOR - 1.4, 2.0, 4.7); P.train.add(faceLight);
  const ct = canvasTex(512, 320, (g) => {
    g.fillStyle = '#eef0ea'; g.fillRect(0, 0, 512, 320);
    g.fillStyle = '#1f4f8a'; g.fillRect(0, 0, 512, 70);
    g.fillStyle = '#fff'; g.font = 'bold 34px "Share Tech Mono", monospace'; g.fillText('METRO RAIL  -  STAFF', 24, 47);
    g.fillStyle = '#b9bdb6'; g.fillRect(28, 96, 140, 176);
    g.fillStyle = '#7f847c'; g.beginPath(); g.arc(98, 160, 38, 0, 7); g.fill(); g.fillRect(48, 205, 100, 67);
    g.fillStyle = '#111'; g.font = 'bold 46px "Share Tech Mono", monospace'; g.fillText('MEERA S.', 190, 140);
    g.font = '28px "Share Tech Mono", monospace'; g.fillText('HOUSEKEEPING', 190, 186); g.fillText('NIGHT SHIFT', 190, 222); g.fillText('ID 0417', 190, 258);
    g.fillStyle = '#c9a417'; g.fillRect(0, 300, 512, 20);
    g.fillStyle = '#3a3c38'; g.beginPath(); g.roundRect(226, 80, 60, 12, 6); g.fill();
  });
  card = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.106), new THREE.MeshLambertMaterial({ map: ct.tex, emissive: 0x222222 }));
  card.rotation.x = -Math.PI / 2; card.rotation.z = 0.38 + Math.PI; card.position.set(25.9, 0.012, 4.78); P.scene.add(card);

  // ---- sound cues
  const S = Object.fromEntries(SHOTS.map(s => [s.id, s]));
  add(0, 'static', { d: 0.14 });
  add(0, 'tunnel_bed', { d: S.A_rec.t1 });
  add(0, 'drone', { d: DUR });
  SHOTS.slice(1).forEach(s => add(s.t0, INSERTS.includes(s.id) ? 'cut_soft' : 'static', { d: 0.1 }));
  add(0.4, 'ptz_servo', { d: 1.6 });
  add(S.B_pov.t0, 'station_bed', { d: S.E_ctrl.t0 - S.B_pov.t0 });
  for (let i = 0; i < 6; i++) add(S.B_pov.t0 + 0.12 + i * 0.16, 'relay_thunk', { gain: 0.4 + 0.1 * i });
  add(S.B_pov.t0 + 0.2, 'light_buzz', { d: 1.0 });
  add(S.B_pov.t0 + 0.3, 'heartbeat', { d: S.E_ctrl.t0 - S.B_pov.t0 - 0.3, bpm0: 92, bpm1: 74 });
  add(S.D_card.t0 + 0.05, 'hit_low', { gain: 0.55 });
  add(S.E_ctrl.t0, 'room_hum', { d: S.F_play.t0 - S.E_ctrl.t0 });
  add(S.E_ctrl.t0 + 0.3, 'chair_roll', {});
  add(S.F_play.t0, 'playback_bed', { d: S.I_zoom.t0 - S.F_play.t0 });
  add(TM.doors - 0.9, 'door_chime', {});
  add(TM.doors, 'door_open', {});
  add(S.G_last.t0, 'rewind', { d: 0.5 });
  add(TM.sec24 - 1.4, 'door_open', {});
  add(TM.sec24 - 0.2, 'train_pass_rev', { d: 0.9 });
  add(S.H_tonight.t0, 'rewind', { d: 0.4 });
  add(TM.n25 - 1.3, 'door_open', {});
  add(TM.n25 + 0.05, 'hit_low', { gain: 0.7 });
  add(S.I_zoom.t0, 'rewind', { d: 0.55 });
  add(S.I_zoom.t0 + 0.55, 'zoom_servo', { d: 1.3 });
  for (let k = 0; k < 4; k++) add(S.I_zoom.t0 + 0.75 + k * 0.32, 'frame_step', {});
  for (let k = 0; k < 9; k++) add(S.J_meera.t0 + 0.25 + k * 0.5, 'frame_step', {});
  add(TM.coatFrame / 30, 'glitch_flash', { d: 0.08 });
  add(TM.up, 'hit_low', {});
  add(TM.up + 0.05, 'light_buzz', { d: 0.4 });
  add(TM.end0, 'sting', {});
  return { SHOTS, TM, DUR };
}

const handheld = (t, a = 1) => V(vnoise(t * 0.8, 1) * 0.03 * a, (Math.sin(t * 1.7) * 0.012 + vnoise(t * 0.6, 2) * 0.02) * a, vnoise(t * 0.7, 3) * 0.03 * a);
function pov(U) { U.mode.value = 1; U.noise.value = 0.07; U.vig.value = 1.25; U.exposure.value = 1.35; U.keepY.value = 0.75; }
const REAL_REC = 13 * 60 + 18;          // 03:13:18 on CAM 09 when the train had stopped beside him
const counter = (ts, plus = 0) => { const s = Math.max(0, Math.min(ts - A1, 24)) + plus; return `STOPPED 00:${String(Math.floor(s)).padStart(2, '0')}`; };
function standNarr(n) { n.root.position.copy(NARR); n.root.rotation.y = Math.PI / 2 + 0.06; n.reset(); n.head.rotation.y = -0.1; }
function hideTrainFolk() { meera2.root.visible = false; coat.root.visible = false; cabinLight.intensity = 0; faceLight.intensity = 0; spill.intensity = 0; P.boardG.visible = true; }

export function shot(s, t, lt, sd, out, U, jitter) {
  P.scene.fog.density = 0.016;
  hideTrainFolk(); card.visible = true;

  if (s.id === 'A_rec') {
    // CAM 09 tonight, 03:13: the train stands beside him; he is on the yellow line, facing the tunnel, seeing nothing.
    const ts = 188.5 + t;
    P.update(ts, t, { train: true, tubes: 0.6, narr: standNarr }); spill.intensity = 7;
    card.visible = false;
    const zf = easeInOut(smooth(0.4, 4.8, t));
    const tg = V(lerp(-2, NARR.x + 0.4, zf), lerp(0.6, 0.85, zf), lerp(5.2, 4.95, zf));
    const zoom = lerp(1.15, 6.5, zf);
    aim(cam, CAM['09'].pos.clone().add(jitter), tg, 44 / zoom);
    out.osdL = ['CAM 09   PLATFORM 9', fmt(REAL_REC + t)];
    if (t > 0.4) out.ptz = `ZOOM ${zoom.toFixed(1)}x`;
    if (t > 3.3) out.ret = { w: 300, h: 520, label: '' };
    if (t > 3.3) out.warn = 'OPERATOR ON PLATFORM';
    U.exposure.value = 1.55;
  }
  else if (s.id === 'B_pov') {
    // in person, same moment: the lights stutter back on. No train. Dark tunnel.
    const tubes = lt < 0.15 ? 0 : lt < 1.15 ? (hash(Math.floor(t * 20)) > 0.45 ? 1 : 0.05) : 1;
    P.update(600, t, { train: false, tubes });
    pov(U); U.exposure.value = lerp(1.7, 1.4, smooth(0, 1.2, lt));
    const pan = easeInOut(smooth(0.9, sd, lt));
    const pos = V(NARR.x - 0.1, 1.66, NARR.z).add(handheld(t, 1.2));
    const tg = V(lerp(60, NARR.x + 10, pan), lerp(1.2, 0.2, pan), lerp(7.4, 7.0, pan));
    aim(cam, pos, tg, lerp(34, 40, pan), vnoise(t * 0.5, 9) * 0.03);
  }
  else if (s.id === 'C_look') {
    // he looks down along the yellow line; something small and pale lies on it
    P.update(600, t, { train: false });
    pov(U);
    const tilt = easeInOut(clamp(lt / 1.2));
    const push = easeInOut(smooth(1.0, sd, lt));
    const pos = V(NARR.x + lerp(0, 0.9, push), lerp(1.66, 1.5, push), NARR.z - 0.15).add(handheld(t, 0.8));
    const tg = V(lerp(NARR.x + 9, card.position.x, tilt), lerp(0.4, 0.0, tilt), lerp(6.6, card.position.z, tilt));
    aim(cam, pos, tg, lerp(42, 26, push));
  }
  else if (s.id === 'D_card') {
    P.update(600, t, { train: false });
    pov(U); U.exposure.value = 1.3; U.keepY.value = 0.85;
    const push = easeOut(clamp(lt / sd));
    const c = card.position;
    const pos = V(c.x - 0.05, lerp(0.62, 0.42, push), c.z - 0.22).add(handheld(t, 0.3));
    aim(cam, pos, V(c.x, 0.0, c.z + 0.01), lerp(30, 24, push), 0.05);
  }
  else if (s.id === 'E_ctrl') {
    out.scene = CR.scene;
    const ts = 195;
    for (const n of feedNames) feedRender(n, ts, t);
    renderer.setRenderTarget(null);
    const lean = smooth(0.2, 1.4, lt);
    CR.update(t, { lean });
    const z = 1 + 0.5 * easeInOut(clamp(lt / sd));
    const tg = CAM['01'].tgt.clone().lerp(V(0, 2.0, -2.8), easeInOut(clamp(lt / sd)));
    aim(cam, CAM['01'].pos.clone().add(jitter), tg, 52 / z);
    out.osdL = ['CAM 01   CONTROL RM', fmt(26 * 60 + 40 + lt)];
    U.keepY.value = 0.3;
  }
  else if (s.id === 'F_play') {
    // playback, tonight: the doors open right in front of him (rule 3: closest to the yellow line). He doesn't turn.
    const ts = 200 + (t - TM.doors);
    P.update(ts, t, { train: true, tubes: 0.4, narr: standNarr }); spill.intensity = 7 * (P.frontX(ts) < 0 ? 1 : 0);
    card.visible = ts < 203;
    const zf = easeInOut(smooth(TM.doors - 0.4, TM.doors + 1.2, t));
    const tg = V(NARR.x + 0.3, lerp(0.95, 0.9, zf), lerp(4.95, 5.05, zf));
    const zoom = lerp(4.0, 7.0, zf);
    aim(cam, CAM['09'].pos.clone().add(jitter), tg, 44 / zoom);
    out.osdL = ['CAM 09   PLATFORM 9', fmt(REAL_REC + (ts - 192.5))]; out.rec = false; out.osdR = '▶ PLAYBACK';
    if (lt < 0.25) U.glitch.value = Math.max(U.glitch.value, 0.6);
    out.ptz = `ZOOM ${zoom.toFixed(1)}x`;
    out.ret = zf > 0.4 ? { w: 330, h: 560, label: '' } : null;
    if (t > TM.doors) out.warn = 'DOORS OPEN';
    U.exposure.value = 1.55;
  }
  else if (s.id === 'G_last') {
    // last night's recording (06 DEC): platform lit and empty, the train already there; it leaves at 24 s.
    const ts = 207.6 + (t - TM.sec24);
    P.update(ts, t, { train: true });
    card.visible = false;
    const rw = lt < 0.5;
    aim(cam, CAM['09'].pos.clone().add(jitter), CAM['09'].tgt.clone().lerp(V(10, 0.8, 6.0), 0.55), 44 / 1.5);
    out.osdL = ['CAM 09   PLATFORM 9', '06 DEC   ' + fmt(ts)]; out.rec = false; out.osdR = rw ? '◀◀ 06 DEC' : '▶ PLAYBACK';
    if (rw) { U.rewind.value = 1 - lt / 0.5; U.noise.value = 0.13; }
    out.ptz = counter(ts);
    U.keepY.value = 0.65;
  }
  else if (s.id === 'H_tonight') {
    // tonight's recording: same counter, but it is still there at 24... and leaves at 25.
    const ts = 207.6 + (t - TM.n25);
    P.update(ts, t, { train: true, tubes: 0.4, narr: standNarr });
    card.visible = false;
    const rw = lt < 0.4;
    aim(cam, CAM['09'].pos.clone().add(jitter), CAM['09'].tgt.clone().lerp(V(10, 0.8, 6.0), 0.55), 44 / 1.5);
    out.osdL = ['CAM 09   PLATFORM 9', '07 DEC   ' + fmt(REAL_REC + (ts - 192.5))]; out.rec = false; out.osdR = rw ? '▶▶ 07 DEC' : '▶ PLAYBACK';
    if (rw) { U.rewind.value = 1 - lt / 0.4; U.noise.value = 0.13; }
    out.ptz = counter(ts, 1);
    if (t >= TM.n25 - 0.05) out.ptz += '   +1s';
    U.exposure.value = 1.55;
  }
  else if (s.id === 'I_zoom') {
    // back to tonight's doors-open frame, digital zoom down the train to the last carriage
    const rw = lt < 0.55;
    const step = Math.max(0, Math.floor((lt - 0.55) / 0.32));
    const ts = rw ? lerp(214, 203.0, easeOut(lt / 0.55)) : 203.0 + step * 0.04;
    P.scene.fog.density = lerp(0.016, 0.005, smooth(0.55, sd, lt));
    P.update(ts, t, { train: true, tubes: 0.4, narr: standNarr });
    card.visible = false;
    meera2.root.visible = true; meeraPose(0); cabinLight.intensity = 9; faceLight.intensity = 5;
    P.boardG.visible = lt < 1.0;   // the near board drops out of the digital zoom window
    const zf = easeInOut(smooth(0.55, sd + 0.3, lt));
    const tgt = V(43.4, 1.25, 5.6);
    const zoom = lerp(1.5, 12, zf);
    aim(cam, CAM['09'].pos, CAM['09'].tgt.clone().lerp(V(10, 0.8, 6.0), 0.55).lerp(tgt, smooth(0.55, 1.4, lt)), 44 / zoom);
    out.osdL = ['CAM 09   PLATFORM 9', fmt(REAL_REC + (ts - 192.5))]; out.rec = false;
    out.osdR = rw ? '◀◀ x8' : `❚❚ FRAME +${step}`;
    if (rw) { U.rewind.value = 1; U.noise.value = 0.13; }
    else { out.ptz = `ZOOM ${zoom.toFixed(1)}x  ENHANCING`; U.pixel.value = lerp(14, 6, zf); U.noise.value = 0.1; }
    U.exposure.value = 1.55;
  }
  else if (s.id === 'J_meera') {
    // frame-stepping a paused frame, yet she moves: head comes round and up to the lens on "up"
    const step = Math.floor(lt / 0.5);
    const ts = 203.0 + step * 0.04;
    P.scene.fog.density = 0.005;
    P.update(ts, t, { train: true, tubes: 0.4, narr: standNarr });
    card.visible = false;
    meera2.root.visible = true; cabinLight.intensity = 9; faceLight.intensity = 5; P.boardG.visible = false;
    const look = easeInOut(smooth(TM.up - 0.15, TM.up + 0.5, t));
    meeraPose(Math.min(1, Math.floor(look * 4) / 3));             // in steps, like the frame-steps
    coat.root.visible = Math.floor(t * 30) === TM.coatFrame;
    const zf = easeOut(clamp(lt / 1.6));
    const zoom = lerp(12, 30, zf) * (1 + 0.05 * Math.max(0, t - TM.up));
    aim(cam, CAM['09'].pos, V(43.4, lerp(1.2, 1.36, zf), lerp(5.3, 5.44, zf)), 44 / zoom);
    const px = lt < 0.5 ? 6 : lt < 1.0 ? 3 : 0;
    U.pixel.value = px; U.noise.value = 0.1; U.chroma.value = 0.002; U.exposure.value = 1.6;
    if (coat.root.visible) { U.flash.value = 0.12; U.glitch.value = 0.25; }
    if ([0.5, 1.0, 1.5].some(k => lt > k && lt < k + 0.05)) U.flash.value = Math.max(U.flash.value, 0.22);
    if (t > TM.up && t < TM.up + 0.3) U.glitch.value = Math.max(U.glitch.value, 0.4 * (1 - (t - TM.up) / 0.3));
    out.osdL = ['CAM 09   PLATFORM 9', fmt(REAL_REC + (ts - 192.5))]; out.rec = false; out.osdR = `❚❚ FRAME +${step + 4}`;
    if (t < TM.share0) out.ptz = `ZOOM ${zoom.toFixed(1)}x` + (px ? '  ENHANCING' : '');
    out.ret = t < TM.share0 ? { w: 420, h: 820, label: look > 0.5 ? 'ID: MEERA S. - 0417' : 'ID?' } : null;
    if (t > TM.end0) U.fade.value = 1 - 0.3 * smooth(TM.end0, TM.end0 + 0.5, t);
  }
}

// Meera in the doorway, facing the platform; look 0 = head down, 1 = turned to CAM 09 (world -x) and tilted up
function meeraPose(look) {
  const m = meera2; m.reset();
  m.root.position.set(MEERA_DOOR, 0.05, 5.45); m.root.rotation.y = Math.PI;
  m.armL.up.rotation.z = 0.12; m.armR.up.rotation.z = -0.12;
  m.chest.rotation.x = 0.06;
  m.head.rotation.x = lerp(0.42, -0.22, look);
  m.head.rotation.y = lerp(0.0, Math.PI / 2 - 0.12, look);
  m.neck.rotation.y = lerp(0, 0.15, look);
  m.eyeM.opacity = smooth(0.6, 1.0, look) * 0.9;
}
