// Pump 7 sets: the HIGHWAY 7 FUELS forecourt (four lanes, dispensers with live meters, canopy, booth, highway), the white car, the truck.
// World: lanes run along x. Lane 4 is z = 0 (nearest the highway, +z); lane n is z = -(4-n)*LW. The booth is past lane 1 (-z).
// The car drives towards +x. India: right-hand drive, so the driver's door is on the +z side, facing the lane's dispenser.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '/node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { clamp, lerp, hash, vnoise, box, boxMM, lam, emis, canvasTex, glow, glowTex, Human } from './lib.js';

// soften every plain box under a group (people, mirrors, seats)
export function soften(root, k = 0.35) {
  root.traverse(o => { if (o.isMesh && o.geometry.type === 'BoxGeometry') { const p = o.geometry.parameters, m = Math.min(p.width, p.height, p.depth); if (m > 0.035) o.geometry = new RoundedBoxGeometry(p.width, p.height, p.depth, 3, m * k); } });
}
export const LW = 4.6;
export const laneZ = (n) => -(4 - n) * LW;
export const DISP = { x: -1.75, dz: 2.25 };      // dispenser position in its lane
export const BOOTH = { x: 1.5, z: laneZ(1) - 6.2 };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- the white car
export function makeCar(env) {
  const root = new THREE.Group();
  const HW = 0.83, BELT = 0.98, ROOF = 1.5;
  const tuck = (y) => 1 - 0.2 * clamp((y - BELT) / (ROOF - BELT));         // tumblehome: the glasshouse leans in
  const warp = (geo) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * tuck(p.getY(i))); geo.computeVertexNormals(); return geo; };
  const std = (o) => new THREE.MeshStandardMaterial({ envMap: env, side: THREE.DoubleSide, ...o });
  const paint = std({ color: 0xb4b8b7, roughness: 0.3, metalness: 0.1, envMapIntensity: 0.75 });
  const glass = std({ color: 0x06080a, roughness: 0.08, metalness: 0.2, envMapIntensity: 1.5 });
  const trim = std({ color: 0x101112, roughness: 0.7, envMapIntensity: 0.4 });
  const inner = lam(0x17181a, { side: THREE.DoubleSide });
  const rubber = lam(0x0b0b0b);
  const alloy = std({ color: 0x9a9da0, roughness: 0.4, metalness: 0.7, envMapIntensity: 0.8 });

  // centre-line of the body, rear bumper -> over the roof -> front bumper
  const curve = (pts, n) => new THREE.CatmullRomCurve3(pts.map(([x, y]) => V(x, y, 0)), false, 'catmullrom', 0.35).getPoints(n).map(p => [p.x, p.y]);
  const rear = curve([[-1.88, 0.26], [-1.93, 0.42], [-1.92, 0.62], [-1.86, 0.86], [-1.83, 0.98]], 14);
  const hatch = curve([[-1.83, 0.98], [-1.72, 1.2], [-1.56, 1.4]], 8);
  const roof = curve([[-1.56, 1.4], [-1.38, 1.47], [-0.8, 1.51], [-0.2, 1.5], [0.16, 1.45]], 16);
  const screen = curve([[0.16, 1.45], [0.6, 1.23], [1.02, 1.0]], 8);
  const hood = curve([[1.02, 1.0], [1.3, 0.95], [1.62, 0.87], [1.8, 0.76]], 12);
  const nose = curve([[1.8, 0.76], [1.9, 0.6], [1.92, 0.42], [1.87, 0.26]], 12);
  const strip = (pts, m, inset = 0, off = 0, ua = -1, ub = 1) => {      // sweep a run of the centre-line across the width, crowned a little at the edges
    const cols = 14, pos = [], idx = [];
    pts.forEach(([x, y], i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
      for (let k = 0; k <= cols; k++) {
        const u = lerp(ua, ub, k / cols), crown = -0.07 * Math.pow(Math.abs(u), 5) + off;
        pos.push(x + nx * crown, y + ny * crown, u * (HW - inset) * 1.0);
      }
    });
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < cols; k++) { const q = i * (cols + 1) + k; idx.push(q, q + 1, q + cols + 1, q + 1, q + cols + 2, q + cols + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const me = new THREE.Mesh(warp(g), m); root.add(me); return me;
  };
  strip(rear, paint); strip(hatch, paint); strip(roof, paint); strip(screen, paint, 0, 0, -1, -0.92); strip(screen, paint, 0, 0, 0.92, 1); strip(hood, paint); strip(nose, paint);
  strip(hatch.slice(1, -1), glass, 0.1, 0.012); const wind = std({ color: 0x05070a, roughness: 0.08, metalness: 0.1, envMapIntensity: 0.9, transparent: true, opacity: 0.6 }); strip(screen, wind, 0.05, 0.004).renderOrder = 3;

  // side panels, with wheel arches; the driver's side has the door cut out of it
  const all = [...rear, ...hatch.slice(1), ...roof.slice(1), ...screen.slice(1), ...hood.slice(1), ...nose.slice(1)];
  const edge = all.map(([x, y], i) => { const a = all[Math.max(0, i - 1)], b = all[Math.min(all.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x + (b[1] - a[1]) / L * 0.07, y - (b[0] - a[0]) / L * 0.07]; });
  const WX = 1.2, WR = 0.31, ARCH = 0.385;
  const sideShape = () => {
    const s = new THREE.Shape(); s.moveTo(edge[0][0], edge[0][1]); edge.slice(1).forEach(([x, y]) => s.lineTo(x, y));
    s.lineTo(WX + ARCH, 0.24); s.absarc(WX, 0.31, ARCH, -0.1, Math.PI + 0.1, false);
    s.lineTo(-WX + ARCH, 0.22); s.absarc(-WX, 0.31, ARCH, -0.1, Math.PI + 0.1, false); s.closePath(); return s;
  };
  const DOOR = [[-0.12, 0.3], [0.86, 0.3], [0.9, 0.62], [0.86, 0.99], [0.2, 1.37], [-0.12, 1.42]];
  const poly = (P, C = THREE.Shape) => { const s = new C(); s.moveTo(...P[0]); P.slice(1).forEach(p => s.lineTo(...p)); s.closePath(); return s; };
  const panel = (shape, m, z, parent = root) => {     // subdivided enough for the tuck: slice by belt with extra curve points
    let g = new THREE.ShapeGeometry(shape, 24);
    g = tess(g.toNonIndexed(), 0.09); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, z);
    const ys = Array.from({ length: p.count }, (_, i) => p.getY(i)); warp(g);
    // smooth analytic normals: a gently rounded flank that leans in above the belt line
    const nn = new Float32Array(p.count * 3), sg = Math.sign(z);
    ys.forEach((y, i) => { const ny = lerp(-0.18, 0.12, clamp((y - 0.3) / 0.6)) + 0.32 * clamp((y - BELT + 0.06) / 0.14), L = Math.hypot(1, ny); nn[i * 3 + 1] = ny / L; nn[i * 3 + 2] = sg / L; });
    g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); const me = new THREE.Mesh(g, m); parent.add(me); return me;
  };
  panel(sideShape(), paint, -HW);
  const sR = sideShape(); sR.holes.push(poly(DOOR, THREE.Path)); panel(sR, paint, HW);
  // windows (rear quarter + front), door seams, handles, sill
  const WIN_R = [[-1.5, 1.03], [-0.2, 1.03], [-0.2, 1.4], [-1.2, 1.41], [-1.38, 1.36]], WIN_F = [[-0.06, 1.03], [0.76, 1.03], [0.2, 1.33], [-0.06, 1.37]];
  for (const z of [-HW - 0.012, HW + 0.012]) {
    panel(poly(WIN_R), glass, z);
    const sg = Math.sign(z);
    boxMM(root, trim, -0.82, 0.21, sg * (HW - 0.02), 0.82, 0.3, sg * (HW + 0.015));
    box(root, 0.012, 0.66, 0.006, trim, -0.93, 0.66, sg * (HW + 0.002));
    box(root, 0.16, 0.026, 0.03, trim, -0.78, 0.88, sg * (HW + 0.014));
  }
  panel(poly(WIN_F), glass, -HW - 0.012); box(root, 0.012, 0.7, 0.006, trim, -0.12, 0.65, -HW - 0.002); box(root, 0.012, 0.7, 0.006, trim, 0.88, 0.65, -HW - 0.002);
  box(root, 0.16, 0.026, 0.03, trim, 0.06, 0.88, -HW - 0.014);
  // driver's door: its own group, hinged at the front edge
  const doorPivot = new THREE.Group(); doorPivot.position.set(0.88, 0, HW); root.add(doorPivot);
  const door = new THREE.Group(); door.position.set(-0.88, 0, -HW); doorPivot.add(door);
  panel(poly(DOOR), paint, HW, door); panel(poly(DOOR), inner, HW - 0.05, door);
  panel(poly(WIN_F), glass, HW + 0.012, door); panel(poly(WIN_F), glass, HW - 0.062, door);
  box(door, 0.16, 0.026, 0.03, trim, 0.06, 0.88, HW + 0.014);
  box(door, 0.5, 0.05, 0.06, lam(0x2a2c2f), 0.35, 0.78, HW - 0.09);
  box(door, 0.02, 1.04, 0.05, trim, -0.115, 0.83, HW - 0.025);
  // mirrors
  box(root, 0.12, 0.13, 0.2, paint, 0.78, 1.07, -HW - 0.12); box(door, 0.12, 0.13, 0.2, paint, 0.78, 1.07, HW + 0.12);
  // cabin
  const cab = new THREE.Group(); root.add(cab);
  boxMM(cab, inner, -1.5, 0.26, -0.78, 0.95, 0.32, 0.78); boxMM(cab, inner, 0.9, 0.3, -0.78, 0.96, 0.98, 0.78);
  const cloth = lam(0x3c3f45);
  for (const z of [-0.38, 0.38]) {
    box(cab, 0.5, 0.18, 0.5, cloth, 0.12, 0.5, z); const b = box(cab, 0.14, 0.62, 0.48, cloth, -0.2, 0.84, z); b.rotation.z = 0.22;
    box(cab, 0.1, 0.17, 0.26, cloth, -0.3, 1.24, z);
  }
  box(cab, 0.45, 0.5, 1.3, cloth, -1.05, 0.62, 0);
  box(cab, 0.34, 0.24, 1.44, lam(0x1b1c1f), 0.78, 0.86, 0);
  const wheelS = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.018, 8, 26), lam(0x08080a)); wheelS.position.set(0.5, 0.93, 0.38); wheelS.rotation.set(0, Math.PI / 2, 0); wheelS.rotation.x = 0.0; cab.add(wheelS);
  const dome = new THREE.PointLight(0xffe0a8, 0, 2.6, 1.3); dome.position.set(0.1, 1.38, 0.2); root.add(dome);
  const domeP = box(cab, 0.12, 0.02, 0.1, emis(0xffe9c0, 0), 0.1, 1.45, 0.1);
  // wheels
  const wheels = [];
  for (const x of [-WX, WX]) for (const z of [-0.74, 0.74]) {
    const w = new THREE.Group(); w.position.set(x, WR, z); root.add(w);
    const ty = new THREE.Mesh(new THREE.CylinderGeometry(WR, WR, 0.2, 28), rubber); ty.rotation.x = Math.PI / 2; w.add(ty);
    const s = Math.sign(z);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.02, 24), trim); rim.rotation.x = Math.PI / 2; rim.position.z = s * 0.1; w.add(rim);
    for (let k = 0; k < 5; k++) { const sp = box(w, 0.05, 0.19, 0.02, alloy, 0, 0, s * 0.112); sp.position.set(Math.sin(k * 1.2566) * 0.1, Math.cos(k * 1.2566) * 0.1, s * 0.112); sp.rotation.z = -k * 1.2566; }
    const hub = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.014, 6, 24), alloy); hub.position.z = s * 0.11; w.add(hub);
    wheels.push(w);
    const well = new THREE.Mesh(new THREE.CylinderGeometry(ARCH, ARCH, 0.34, 20, 1, true, Math.PI / 2, Math.PI), lam(0x050505, { side: THREE.DoubleSide })); well.rotation.x = Math.PI / 2; well.position.set(x, 0.33, s * 0.66); root.add(well);
  }
  // front: grille, lamps, plate. rear: lamps, plate.
  strip(nose.slice(1, 4), trim, 0.42, 0.008); strip(nose.slice(7, 11), trim, 0.24, 0.01); strip(rear.slice(2, 6), trim, 0.2, 0.01);
  const lampM = new THREE.MeshBasicMaterial({ color: 0xfff6e0 }), tailM = new THREE.MeshBasicMaterial({ color: 0xff3a22 });
  const beams = [], tails = [];
  for (const z of [-0.6, 0.6]) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), lampM); l.scale.set(0.5, 0.62, 1.2); l.position.set(1.8, 0.7, z * 1.02); root.add(l);
    beams.push(glow(root, 0xfff0d0, 1.9, 2.05, 0.7, z, 0.8));
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.2), tailM); r.position.set(-1.89, 0.86, z * 1.12); root.add(r);
    tails.push(glow(root, 0xff2a18, 0.7, -1.98, 0.86, z * 1.12, 0.5));
  }
  const plateT = canvasTex(320, 80);
  const setPlate = (txt, dusty = 0) => {
    const g = plateT.g; g.fillStyle = '#e8e8e2'; g.fillRect(0, 0, 320, 80); g.strokeStyle = '#111'; g.lineWidth = 4; g.strokeRect(4, 4, 312, 72);
    g.fillStyle = '#111'; g.font = 'bold 48px "Share Tech Mono", monospace'; g.textAlign = 'center'; g.fillText(txt, 160, 57); g.textAlign = 'left';
    if (dusty) for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(120,104,84,${hash(i) * 0.5 * dusty})`; const r = 4 + hash(i + 3) * 16; g.fillRect(hash(i + 1) * 320 - 8, hash(i + 2) * 80 - 8, r, r); }
    plateT.tex.needsUpdate = true;
  };
  setPlate('', 1);
  for (const [x, ry] of [[1.945, Math.PI / 2], [-1.945, -Math.PI / 2]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.125), lam(0xffffff, { map: plateT.tex })); p.position.set(x, 0.42, 0); p.rotation.y = ry; root.add(p); }
  soften(cab, 0.3);
  // contact shadow
  const shT = canvasTex(256, 128, (g) => { g.filter = 'blur(12px)'; g.fillStyle = 'rgba(0,0,0,0.95)'; g.fillRect(26, 26, 204, 76); });
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(4.9, 2.7), new THREE.MeshBasicMaterial({ map: shT.tex, transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.012; root.add(sh);
  const spot = new THREE.SpotLight(0xfff0d0, 0, 26, 0.5, 0.7, 1.1); spot.position.set(1.9, 0.75, 0); spot.target.position.set(9, 0.0, 0); root.add(spot, spot.target);
  function update(o = {}) {
    const { x = 0, z = 0, door: d = 0, lights = 1, cabin = 0, brake = 0 } = o;
    root.position.set(x, 0, z); doorPivot.rotation.y = d;                         // + = swings out towards +z
    wheels.forEach(w => { w.rotation.z = -x / WR; });
    lampM.color.setRGB(0.25 + 5 * lights, 0.25 + 4.7 * lights, 0.24 + 4 * lights); beams.forEach(b => { b.material.opacity = 0.85 * lights; });
    tailM.color.setRGB(0.25 + 0.5 * lights + brake, 0.03 + 0.05 * brake, 0.03); tails.forEach(b => { b.material.opacity = 0.35 * lights + 0.6 * brake; });
    spot.intensity = 42 * lights; dome.intensity = 9 * cabin; domeP.material.emissiveIntensity = cabin;
  }
  return { root, update, setPlate };
}
// split long triangles so the vertex warp bends them properly
function tess(g, max) {
  let P = Array.from(g.attributes.position.array);
  for (let pass = 0; pass < 12; pass++) {
    const out = []; let split = false;
    for (let i = 0; i < P.length; i += 9) {
      const v = [P.slice(i, i + 3), P.slice(i + 3, i + 6), P.slice(i + 6, i + 9)];
      let b = 0, bl = 0; for (let k = 0; k < 3; k++) { const a = v[k], c = v[(k + 1) % 3], L = Math.abs(a[1] - c[1]) > 0.05 ? Math.hypot(a[0] - c[0], a[1] - c[1]) : 0; if (L > bl) { bl = L; b = k; } }
      if (bl > max) { split = true; const a = v[b], c = v[(b + 1) % 3], d = v[(b + 2) % 3], m = a.map((q, j) => (q + c[j]) / 2); out.push(...a, ...m, ...d, ...m, ...c, ...d); } else out.push(...v[0], ...v[1], ...v[2]);
    }
    P = out; if (!split) break;
  }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return r;
}

// ---------------------------------------------------------------- the forecourt
export function makeForecourt(renderer) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020304); scene.fog = new THREE.FogExp2(0x0b1012, 0.017);
  // a small light-box to reflect in the car: black night, six canopy tubes overhead, a dim floor
  const es = new THREE.Scene(); es.background = new THREE.Color(0x030405);
  for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(9, 0.05, 0.35), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5.4, 5.2) })); m.position.set(0, 3.6, -9 + k * 3.4); es.add(m); }
  const ef = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: 0x141615 })); ef.rotation.x = -Math.PI / 2; ef.position.y = -1; es.add(ef);
  const pm = new THREE.PMREMGenerator(renderer); const env = pm.fromScene(es, 0.02).texture;

  scene.add(new THREE.HemisphereLight(0x9aa8a4, 0x23241f, 0.3));
  // ground: worn concrete under the canopy, tarmac beyond
  const gT = canvasTex(1024, 1024, (g) => {
    g.fillStyle = '#5d5f5b'; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 9000; i++) { const v = hash(i) > 0.5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${hash(i + 3) * 0.05})`; const r = 1 + hash(i + 4) * 5; g.fillRect(hash(i + 1) * 1024, hash(i + 2) * 1024, r, r); }
    for (let i = 0; i < 46; i++) { const x = hash(i + 50) * 1024, y = hash(i + 91) * 1024, r = 14 + hash(i + 7) * 70; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(12,12,12,${0.2 + hash(i + 5) * 0.4})`); gr.addColorStop(1, 'rgba(12,12,12,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    g.strokeStyle = 'rgba(20,20,20,0.7)'; g.lineWidth = 3; for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * 256, 0); g.lineTo(k * 256, 1024); g.moveTo(0, k * 256); g.lineTo(1024, k * 256); g.stroke(); }
    for (let i = 0; i < 5; i++) { g.strokeStyle = 'rgba(15,15,15,0.3)'; g.lineWidth = 1; let x = hash(i + 20) * 1024, y = hash(i + 30) * 1024; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 40; k++) { x += (hash(i * 13 + k) - 0.5) * 16; y += hash(i * 17 + k) * 9; g.lineTo(x, y); } g.stroke(); }
  });
  gT.tex.wrapS = gT.tex.wrapT = THREE.RepeatWrapping; gT.tex.repeat.set(3, 3);
  const wetMat = new THREE.MeshStandardMaterial({ map: gT.tex, roughness: 0.42, metalness: 0.0, envMap: env, envMapIntensity: 0.2 });
  const slab = new THREE.Mesh(new THREE.PlaneGeometry(44, 34, 1, 1), wetMat); slab.rotation.x = -Math.PI / 2; slab.position.set(0, 0, -8); scene.add(slab);
  const far = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), lam(0x3a3d38)); far.rotation.x = -Math.PI / 2; far.position.y = -0.03; scene.add(far);
  const ROAD = 19;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(400, 9), lam(0x24262a)); road.rotation.x = -Math.PI / 2; road.position.set(0, -0.015, ROAD); scene.add(road);
  for (let k = -24; k < 24; k++) boxMM(scene, lam(0xcfcfc6), k * 6, -0.012, ROAD - 0.07, k * 6 + 3, -0.008, ROAD + 0.07);
  for (const s of [-1, 1]) boxMM(scene, lam(0xb9b9b0), -150, -0.012, ROAD + s * 4.1 - 0.06, 150, -0.008, ROAD + s * 4.1 + 0.06);
  // verge posts with reflectors
  for (let k = -9; k < 10; k++) { box(scene, 0.12, 0.8, 0.12, lam(0xb5b5b0), k * 7 + 2, 0.4, 24.4); box(scene, 0.13, 0.1, 0.13, emis(0xffb020, 0.5), k * 7 + 2, 0.7, 24.4); }
  // trees: a dark ragged line against a slightly lighter sky
  const skyT = canvasTex(16, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#04060a'); gr.addColorStop(0.75, '#121a20'); gr.addColorStop(1, '#1d262a'); g.fillStyle = gr; g.fillRect(0, 0, 16, 256); });
  const sky = new THREE.Mesh(new THREE.CylinderGeometry(150, 150, 70, 32, 1, true), new THREE.MeshBasicMaterial({ map: skyT.tex, side: THREE.BackSide, fog: false })); sky.position.y = 30; scene.add(sky);
  const treeT = [0, 1, 2].map(s => canvasTex(256, 384, (g) => {
    g.fillStyle = '#0a0e0a'; g.fillRect(122, 230, 12, 154);
    for (let i = 0; i < 300; i++) { const a = hash(i + s * 77) * 6.28, r = Math.sqrt(hash(i + s * 31 + 5)) * 92; const x = 128 + Math.cos(a) * r * 0.95, y = 145 + Math.sin(a) * r * 1.3; const v = 10 + hash(i + 2) * 14; g.fillStyle = `rgba(${v},${v + 5},${v},0.95)`; g.beginPath(); g.ellipse(x, y, 9 + hash(i + 3) * 14, 6 + hash(i + 4) * 9, a, 0, 7); g.fill(); }
  }).tex);
  for (let i = 0; i < 74; i++) {
    const h = 7 + hash(i + 400) * 6; const x = -95 + i * 2.6 + hash(i) * 2, z = 28 + hash(i + 9) * 12;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(h * 0.7, h), new THREE.MeshLambertMaterial({ map: treeT[i % 3], alphaTest: 0.5, side: THREE.DoubleSide })); m.position.set(x, h / 2 - 0.3, z); m.rotation.y = Math.PI; scene.add(m);
  }
  for (let i = 0; i < 90; i++) {                        // and round the other three sides, further off
    const a = Math.PI * (0.0 + 1.0 * i / 89), R = 58 + hash(i + 77) * 14, h = 8 + hash(i + 500) * 7;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(h * 0.7, h), new THREE.MeshLambertMaterial({ map: treeT[i % 3], alphaTest: 0.5, side: THREE.DoubleSide })); m.position.set(Math.cos(a) * R, h / 2 - 0.4, 12 - Math.sin(a) * R); m.rotation.y = Math.PI / 2 - a + Math.PI / 2; m.lookAt(0, h / 2, 0); scene.add(m);
  }
  // canopy: slab, fascia, pillars, tubes
  const CX0 = -9, CX1 = 9, CZ0 = laneZ(1) - 3, CZ1 = 4.4, CH = 5.0;
  boxMM(scene, lam(0xb9beba), CX0, CH, CZ0, CX1, CH + 0.12, CZ1);
  const fasT = canvasTex(1024, 64, (g) => { g.fillStyle = '#d9ddd9'; g.fillRect(0, 0, 1024, 64); g.fillStyle = '#23456b'; g.fillRect(0, 44, 1024, 20); g.fillStyle = '#1b2f48'; g.font = 'bold 36px sans-serif'; g.textAlign = 'center'; g.fillText('HIGHWAY 7 FUELS', 512, 36); });
  const fasM = new THREE.MeshLambertMaterial({ map: fasT.tex, emissive: 0xffffff, emissiveMap: fasT.tex, emissiveIntensity: 0.55 });
  for (const [z, ry] of [[CZ1 + 0.02, 0], [CZ0 - 0.02, Math.PI]]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(CX1 - CX0, 0.95), fasM); f.position.set(0, CH + 0.35, z); f.rotation.y = ry; scene.add(f); }
  const tubes = [], tubeM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.85, 1.78) });
  const LZ = [1, 2, 3, 4].map(laneZ);
  for (const z of LZ) for (const x of [-6, -2, 2, 6]) { const t = boxMM(scene, tubeM, x - 0.75, CH - 0.07, z - 0.09, x + 0.75, CH - 0.02, z + 0.09); tubes.push(t); glow(scene, 0xdff5ea, 1.7, x, CH - 0.12, z, 0.28); }
  const PL = [];
  for (const [x, z, i] of [[-3.5, 0.2, 42], [4, 0.2, 42], [0, laneZ(3) - 1.5, 48], [0, laneZ(1) - 0.5, 48]]) { const p = new THREE.PointLight(0xe6f6ee, i, 19, 1.7); p.position.set(x, CH - 0.35, z); p.userData.i = i; scene.add(p); PL.push(p); }
  const ir = new THREE.PointLight(0xe6f6ee, 0, 12, 1.3); ir.position.set(1.2, 3.0, 5.4); scene.add(ir);   // CAM 04's own lamp
  // islands, dispensers with live meters, pillars, bollards, lane numbers
  const meters = {};
  const kerb = lam(0x9c9d92), body = lam(0xc9cdca), dark = lam(0x15171a), blue = lam(0x23456b);
  for (const n of [1, 2, 3, 4]) {
    const z = laneZ(n) + DISP.dz;
    boxMM(scene, kerb, -4.4, 0, z - 0.42, 1.1, 0.16, z + 0.42);
    for (let k = 0; k < 11; k += 2) boxMM(scene, lam(0x1b1b18), -4.4 + k * 0.5, 0.02, z - 0.425, -3.9 + k * 0.5, 0.162, z + 0.425);
    const d = new THREE.Group(); d.position.set(DISP.x, 0.16, z); scene.add(d);
    box(d, 0.95, 1.15, 0.5, body, 0, 0.575, 0); box(d, 0.97, 0.16, 0.52, blue, 0, 0.1, 0);
    box(d, 1.0, 0.62, 0.54, dark, 0, 1.46, 0); box(d, 1.08, 0.14, 0.6, blue, 0, 1.84, 0);
    const mt = canvasTex(512, 300);
    const mm = new THREE.MeshBasicMaterial({ map: mt.tex });
    for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.54), mm); f.position.set(0, 1.46, s * 0.276); f.rotation.y = s < 0 ? Math.PI : 0; d.add(f); }
    // nozzle in its holster and a sagging hose, both sides
    for (const s of [-1, 1]) {
      box(d, 0.2, 0.34, 0.06, dark, 0.28, 0.84, s * 0.27);
      const nz = box(d, 0.07, 0.24, 0.09, lam(0x2f6b3c), 0.28, 0.9, s * 0.33); nz.rotation.z = 0.25; box(d, 0.03, 0.2, 0.03, lam(0x9a9a9a), 0.24, 0.76, s * 0.33);
      const hose = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0.31, 1.0, s * 0.35), V(0.46, 0.7, s * 0.4), V(0.52, 0.25, s * 0.38), V(0.56, 0.35, s * 0.3), V(0.53, 1.2, s * 0.2), V(0.45, 1.78, s * 0.1)]), 30, 0.021, 7); d.add(new THREE.Mesh(hose, dark));
    }
    const mg = glow(d, 0xffc020, 1.5, 0, 1.46, -0.45, 0);
    const ml = new THREE.PointLight(0xffc84a, 0, 3.2, 1.4); ml.position.set(0, 1.45, -0.75); if (n === 4) d.add(ml);
    meters[n] = { t: mt, g: mg, l: ml, last: '' };
    // pillar on the island, with the lane number
    boxMM(scene, lam(0xc4c8c4), -4.1, 0, z - 0.17, -3.76, CH, z + 0.17);
    const nT = canvasTex(128, 128, (g) => { g.fillStyle = '#23456b'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.font = 'bold 104px sans-serif'; g.textAlign = 'center'; g.fillText(String(n), 64, 101); });
    const nM = new THREE.MeshLambertMaterial({ map: nT.tex, emissive: 0xffffff, emissiveMap: nT.tex, emissiveIntensity: 0.4 });
    box(scene, 0.62, 0.62, 0.62, nM, -3.93, 3.3, z);
    for (const bx of [-4.7, 1.4]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.8, 12), lam(0xd2a80e)); b.position.set(bx, 0.4, z); scene.add(b); box(scene, 0.16, 0.1, 0.16, lam(0x111111), bx, 0.6, z); }
    // painted lane number on the ground
    const pT = canvasTex(256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.fillStyle = 'rgba(225,225,215,0.75)'; g.font = 'bold 220px sans-serif'; g.textAlign = 'center'; g.fillText(String(n), 128, 205); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(0,0,0,${hash(i) * 0.6})`; g.fillRect(hash(i + 1) * 256, hash(i + 2) * 256, 8, 5); } });
    const pM = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshLambertMaterial({ map: pT.tex, transparent: true, depthWrite: false })); pM.rotation.set(-Math.PI / 2, 0, Math.PI); pM.position.set(-0.3, 0.006, laneZ(n)); scene.add(pM);
  }
  function drawMeter(n, litres, on) {
    const m = meters[n]; const RATE = 98.4;
    const key = on ? litres.toFixed(2) : 'off'; m.g.material.opacity = on ? 0.3 : 0; m.l.intensity = on ? 2.2 : 0;
    if (key === m.last) return; m.last = key;
    const g = m.t.g; g.fillStyle = '#07080a'; g.fillRect(0, 0, 512, 300);
    const row = (y, label, val, size) => {
      g.fillStyle = '#101214'; g.fillRect(16, y - size + 2, 480, size + 12);
      g.textAlign = 'left'; g.font = 'bold 24px sans-serif'; g.fillStyle = on ? '#e6e6e0' : '#4a4c4e'; g.fillText(label, 28, y - 4);
      g.textAlign = 'right'; g.font = `${size}px "Share Tech Mono", monospace`; g.fillStyle = on ? '#ffd020' : '#1c1a12'; g.fillText(on ? val : '888.88', 484, y);
    };
    row(118, 'LITRES', litres.toFixed(2), 116); row(212, 'AMOUNT', (litres * RATE).toFixed(2), 66); row(284, 'RATE', RATE.toFixed(2), 46);
    g.textAlign = 'left'; m.t.tex.needsUpdate = true;
  }
  // the cash booth (exterior): lit window, door, sign
  const bx = BOOTH.x, bz = BOOTH.z;
  boxMM(scene, lam(0x8f958f), bx - 2.4, 0, bz - 3, bx + 2.4, 3.0, bz); boxMM(scene, blue, bx - 2.6, 3.0, bz - 3.1, bx + 2.6, 3.3, bz + 0.5);
  const wT = canvasTex(512, 320, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, '#fff3cf'); gr.addColorStop(1, '#b99a5e'); g.fillStyle = gr; g.fillRect(0, 0, 512, 320);
    g.fillStyle = '#6d5a35'; g.fillRect(0, 60, 512, 8); for (let i = 0; i < 26; i++) { g.fillStyle = ['#7d3a2c', '#3c5a7d', '#8a7a2e', '#41673f'][i % 4]; const h = 22 + hash(i) * 22; g.fillRect(8 + i * 19.4, 60 - h, 14, h); }
    g.fillStyle = '#20242a'; g.fillRect(300, 150, 130, 92); g.fillStyle = '#a9ffd0'; for (const [a, b] of [[306, 156], [368, 156], [306, 200], [368, 200]]) g.fillRect(a, b, 56, 38);
    g.fillStyle = '#4b3b22'; g.fillRect(0, 250, 512, 70); g.fillStyle = '#7c1717'; g.fillRect(90, 232, 80, 18);
  });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.35), new THREE.MeshBasicMaterial({ map: wT.tex })); win.position.set(bx - 0.8, 1.75, bz + 0.012); scene.add(win);
  for (const dx of [-1.98, -0.8, 0.38]) box(scene, 0.06, 1.45, 0.06, dark, bx + dx, 1.75, bz + 0.03); box(scene, 2.42, 0.07, 0.24, dark, bx - 0.8, 1.05, bz + 0.1);
  box(scene, 0.95, 2.1, 0.06, lam(0x3a3f44), bx + 1.4, 1.05, bz + 0.02);
  const wl = new THREE.PointLight(0xffdf9c, 14, 9, 1.6); wl.position.set(bx - 0.8, 1.8, bz + 1.0); scene.add(wl);
  // truck on the highway
  const truck = new THREE.Group(); truck.position.z = ROAD - 2; scene.add(truck);
  box(truck, 7.5, 2.7, 2.3, lam(0x55503f), -1.6, 2.15, 0); box(truck, 1.9, 2.1, 2.2, lam(0x7a4a1c), 3.4, 1.6, 0); box(truck, 9.6, 0.4, 1.8, dark, 0, 0.7, 0);
  for (const x of [-4, -2.8, 3.2]) for (const z of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 18), lam(0x0a0a0a)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.5, z); truck.add(w); }
  for (let k = 0; k < 6; k++) glow(truck, [0xffa020, 0x30ff80][k % 2], 0.5, -5 + k * 1.4, 3.45, -1.2, 0.8);
  const tb = [glow(truck, 0xfff0d0, 5, 4.5, 1.1, -0.8, 0.9), glow(truck, 0xfff0d0, 5, 4.5, 1.1, 0.8, 0.9)];
  const tl = new THREE.SpotLight(0xfff0d0, 160, 60, 0.6, 0.8, 1.1); tl.position.set(4.6, 1.3, 0); tl.target.position.set(20, 0.3, -3); truck.add(tl, tl.target);

  const car = makeCar(env); scene.add(car.root);
  const man = new Human({ shirt: 0x3d5f86, pants: 0x1a1d22, skin: 0x8a6248, hair: 0x0d0d0d }); scene.add(man.root);
  const capM = lam(0x23456b); const cap = new THREE.Mesh(new THREE.SphereGeometry(0.128, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), capM); cap.scale.set(0.97, 1.05, 1.08); cap.position.set(0, 0.155, -0.005); man.head.add(cap); box(man.head, 0.17, 0.014, 0.1, capM, 0, 0.19, 0.15);
  soften(man.root, 0.2);
  // torch in his right hand
  const torch = new THREE.Group(); torch.position.set(0, -0.34, 0.03); man.armR.lo.add(torch);
  const tc = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.18, 10), dark); torch.add(tc);
  const tg = glow(torch, 0xfff3d0, 0.7, 0, -0.12, 0, 0.9);
  const torchL = new THREE.SpotLight(0xfff1d2, 0, 16, 0.36, 0.55, 1.1); scene.add(torchL, torchL.target);

  function update(t, o = {}) {
    car.root.visible = !!o.car; if (o.car) car.update(o.car);
    for (const n of [1, 2, 3]) drawMeter(n, 0, false);
    drawMeter(4, o.litres ?? 0, o.litres != null);
    man.root.visible = !!o.man; torchL.intensity = 0; tg.material.opacity = o.man ? 0.9 : 0;
    const fl = (o.flicker ?? 0); const k = 1 - fl * (hash(Math.floor(t * 24)) > 0.45 ? 0.8 : 0.1);
    PL.forEach((p, i) => { p.intensity = p.userData.i * k * (1 + 0.015 * vnoise(t * 5, i)); }); tubeM.color.setRGB(1.7 * k, 1.85 * k, 1.78 * k);
    ir.intensity = o.ir ?? 0; truck.visible = o.truck != null; if (o.truck != null) truck.position.x = o.truck;
  }
  return { scene, update, car, man, torchL, drawMeter, truck, env };
}
