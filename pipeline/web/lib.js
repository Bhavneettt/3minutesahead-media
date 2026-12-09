import * as THREE from 'three';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
export const easeInOut = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export const easeOut = t => 1 - Math.pow(1 - t, 3);
export function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
// smooth value noise in 1D, deterministic
export function vnoise(x, seed = 0) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(hash(i + seed * 101.3), hash(i + 1 + seed * 101.3), u) * 2 - 1;
}
export function shake(t, amp, freq = 1, seed = 0) {
  return new THREE.Vector3(vnoise(t * freq, seed) * amp, vnoise(t * freq, seed + 7) * amp, vnoise(t * freq, seed + 13) * amp);
}

export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (draw) draw(g, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return { tex, canvas: c, g };
}

export function lam(color, o = {}) {
  return new THREE.MeshLambertMaterial({ color, ...o });
}
export function emis(color, intensity = 1, o = {}) {
  return new THREE.MeshLambertMaterial({ color: 0x000000, emissive: color, emissiveIntensity: intensity, ...o });
}

export function box(parent, w, h, d, m, x, y, z) {
  const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  me.position.set(x, y, z); parent.add(me); return me;
}
// box from min/max corners
export function boxMM(parent, m, x0, y0, z0, x1, y1, z1) {
  return box(parent, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
}

let _glowTex = null;
export function glowTex() {
  if (_glowTex) return _glowTex;
  _glowTex = canvasTex(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(255,255,255,0.55)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  }).tex;
  return _glowTex;
}
export function glow(parent, color, size, x, y, z, opacity = 0.8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.set(size, size, 1); s.position.set(x, y, z); parent.add(s); return s;
}

let _shadowTex = null;
export function blobShadow(parent, r = 0.5, op = 0.55) {
  if (!_shadowTex) _shadowTex = canvasTex(64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  }).tex;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: _shadowTex, transparent: true, opacity: op, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.01; parent.add(m); return m;
}

// ---------------- Human rig ----------------
export class Human {
  constructor({ shirt = 0x2a3038, pants = 0x1c1f24, skin = 0x8a6a55, hair = 0x141414, shoes = 0x111111, vest = null, bun = false, backText = null, lanyard = false } = {}) {
    const R = this.root = new THREE.Group();
    const mS = lam(shirt), mP = lam(pants), mSk = lam(skin), mH = lam(hair), mF = lam(shoes);
    this.hips = new THREE.Group(); this.hips.position.y = 0.95; R.add(this.hips);
    this.chest = new THREE.Group(); this.hips.add(this.chest);
    box(this.chest, 0.4, 0.62, 0.23, mS, 0, 0.31, 0);
    box(this.hips, 0.38, 0.16, 0.22, mP, 0, 0.0, 0);
    if (vest) {
      const mv = lam(vest);
      box(this.chest, 0.43, 0.5, 0.26, mv, 0, 0.3, 0);
      const strip = new THREE.MeshLambertMaterial({ color: 0xdddddd, emissive: 0x9a9a9a, emissiveIntensity: 0.9 });
      box(this.chest, 0.44, 0.04, 0.27, strip, 0, 0.18, 0);
      box(this.chest, 0.44, 0.04, 0.27, strip, 0, 0.28, 0);
      if (backText) {
        const t = canvasTex(256, 64, (g) => { g.fillStyle = '#000'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.fillText(backText, 128, 46); });
        const p = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.09), new THREE.MeshLambertMaterial({ map: t.tex, transparent: true }));
        p.position.set(0, 0.42, -0.132); p.rotation.y = Math.PI; this.chest.add(p);
      }
    }
    if (lanyard) {
      const ml = new THREE.MeshLambertMaterial({ color: 0xcfcfcf, emissive: 0x555555 });
      this.card = box(this.chest, 0.07, 0.1, 0.01, ml, 0.02, 0.22, 0.125);
    }
    this.neck = new THREE.Group(); this.neck.position.y = 0.64; this.chest.add(this.neck);
    box(this.neck, 0.09, 0.08, 0.09, mSk, 0, 0.03, 0);
    this.head = new THREE.Group(); this.head.position.y = 0.07; this.neck.add(this.head);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), mSk); hd.scale.set(0.92, 1.12, 1.0); hd.position.y = 0.12; this.head.add(hd);
    const hr = new THREE.Mesh(new THREE.SphereGeometry(0.122, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mH); hr.scale.set(0.95, 1.12, 1.05); hr.position.set(0, 0.135, -0.01); this.head.add(hr);
    if (bun) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mH); b.position.set(0, 0.16, -0.12); this.head.add(b); }
    const limb = (parent, x, y, w, l, m, mLow, lowL, handM) => {
      const up = new THREE.Group(); up.position.set(x, y, 0); parent.add(up);
      box(up, w, l, w, m, 0, -l / 2, 0);
      const lo = new THREE.Group(); lo.position.y = -l; up.add(lo);
      box(lo, w * 0.9, lowL, w * 0.9, mLow, 0, -lowL / 2, 0);
      if (handM) box(lo, w * 0.8, 0.1, w * 0.6, handM.m, 0, -lowL - 0.05, handM.z || 0);
      return { up, lo };
    };
    this.armL = limb(this.chest, 0.26, 0.56, 0.11, 0.31, mS, mS, 0.28, { m: mSk });
    this.armR = limb(this.chest, -0.26, 0.56, 0.11, 0.31, mS, mS, 0.28, { m: mSk });
    this.legL = limb(this.hips, 0.1, -0.02, 0.15, 0.46, mP, mP, 0.44, { m: mF, z: 0.06 });
    this.legR = limb(this.hips, -0.1, -0.02, 0.15, 0.46, mP, mP, 0.44, { m: mF, z: 0.06 });
    this.shadow = blobShadow(R, 0.42, 0.5);
    this.reset();
  }
  reset() {
    for (const k of ['armL', 'armR', 'legL', 'legR']) { this[k].up.rotation.set(0, 0, 0); this[k].lo.rotation.set(0, 0, 0); }
    this.armL.up.rotation.z = 0.06; this.armR.up.rotation.z = -0.06;
    this.hips.position.y = 0.95; this.hips.rotation.set(0, 0, 0); this.chest.rotation.set(0, 0, 0);
    this.head.rotation.set(0, 0, 0); this.neck.rotation.set(0, 0, 0);
  }
  // phase in cycles; amt 0..1
  walk(phase, amt = 1, stride = 0.55) {
    this.reset();
    const p = phase * Math.PI * 2, s = Math.sin(p), c = Math.cos(p);
    this.legL.up.rotation.x = s * stride * amt; this.legR.up.rotation.x = -s * stride * amt;
    this.legL.lo.rotation.x = Math.max(0, -c) * 0.9 * amt + 0.05; this.legR.lo.rotation.x = Math.max(0, c) * 0.9 * amt + 0.05;
    this.armL.up.rotation.x = -s * 0.45 * amt; this.armR.up.rotation.x = s * 0.45 * amt;
    this.armL.lo.rotation.x = -0.25 * amt; this.armR.lo.rotation.x = -0.25 * amt;
    this.hips.position.y = 0.95 - Math.abs(c) * 0.03 * amt;
    this.hips.rotation.y = s * 0.08 * amt; this.chest.rotation.y = -s * 0.12 * amt;
    this.chest.rotation.x = 0.04 * amt;
  }
  sit(writing = 0, t = 0) {
    this.reset();
    this.hips.position.y = 0.55;
    this.legL.up.rotation.x = -1.45; this.legR.up.rotation.x = -1.45;
    this.legL.lo.rotation.x = 1.45; this.legR.lo.rotation.x = 1.45;
    this.chest.rotation.x = 0.28;
    this.armR.up.rotation.x = -0.9; this.armR.lo.rotation.x = -0.7;
    this.armL.up.rotation.x = -0.7; this.armL.lo.rotation.x = -0.9; this.armL.up.rotation.z = -0.2;
    if (writing) {
      this.armR.up.rotation.x += Math.sin(t * 9) * 0.04 * writing;
      this.armR.lo.rotation.z = Math.sin(t * 13) * 0.12 * writing;
      this.head.rotation.x = 0.35;
    }
  }
  standFrom(u) { // 0 = seated, 1 = standing upright, interpolated
    const sx = { hips: 0.55, leg: -1.45, knee: 1.45, chest: 0.28 };
    this.reset();
    const e = easeInOut(clamp(u));
    this.hips.position.y = lerp(sx.hips, 0.95, e);
    this.legL.up.rotation.x = this.legR.up.rotation.x = lerp(sx.leg, 0, e);
    this.legL.lo.rotation.x = this.legR.lo.rotation.x = lerp(sx.knee, 0.05, e);
    this.chest.rotation.x = lerp(sx.chest, 0.12, e) + Math.sin(e * Math.PI) * 0.35;
    this.armR.up.rotation.x = this.armL.up.rotation.x = lerp(-0.8, -0.3, e);
  }
}

// facing angle for movement from a to b (figure faces +z by default)
export const heading = (dx, dz) => Math.atan2(dx, dz);

// path follower: pts [[t,x,z],...] -> {x,z,moving,dir}
export function follow(pts, t) {
  if (t <= pts[0][0]) return { x: pts[0][1], z: pts[0][2], moving: false, dir: null, dist: 0 };
  let dist = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [t0, x0, z0] = pts[i], [t1, x1, z1] = pts[i + 1];
    const seg = Math.hypot(x1 - x0, z1 - z0);
    if (t < t1) {
      const u = (t - t0) / (t1 - t0);
      return { x: lerp(x0, x1, u), z: lerp(z0, z1, u), moving: seg > 0.01, dir: seg > 0.01 ? heading(x1 - x0, z1 - z0) : null, dist: dist + seg * u };
    }
    dist += seg;
  }
  const l = pts[pts.length - 1];
  return { x: l[1], z: l[2], moving: false, dir: null, dist };
}
