// Ping, taken apart: a three.js model of the real gadget for stop 7, built in millimetres and
// scaled onto the chaibot pad. Ported from talk/film/ping-exploded/src/main.js (the film), in the
// deck's flat low-poly look. It is a MODEL from bench measurements: sizes and sources are in
// talk/film/ping-exploded/FACTS.md (no CAD exists for the hand-soldered board).
//
// API: const ping = makePing(); scene.add(ping.group);
//   ping.setExplode(e)        0 = assembled, 1 = apart (layers lift on one vertical axis, top first)
//   ping.anchor(name, e)      world position of a labelled part at explode e (default: current)
//   ping.NAMES                the labelled parts
import * as THREE from 'three';
import { P, glowMat } from './kit.js';

const MM = 0.2;                 // deck units per millimetre: Ping is ~90 mm wide, the pad ~20 units across
const PITCH = 2.54, NC = 16, NR = 18, BW = NC * PITCH, BD = NR * PITCH, BT = 1.6;
const LIFT = { parts: 13, c3: 28, top: 50 };            // mm, as in the film
const DELAY = { top: 0, c3: .2, parts: .4 };            // top leaves first; closing reverses, so the bottom lands first
const eio = t => { t = Math.min(1, Math.max(0, t)); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const liftOf = (k, e) => LIFT[k] * eio((e - DELAY[k]) / (1 - .4));

const mats = new Map();
const mat = (c, o = {}) => { const k = c + JSON.stringify(o); if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: .75, metalness: 0, ...o })); return mats.get(k); };
const C = {
  pcb: mat('#22262B'), oledPcb: mat('#20324A'), gold: mat(P.gold, { roughness: .45, metalness: .5 }), steel: mat(P.steel, { roughness: .45, metalness: .5 }),
  header: mat('#16181B'), chip: mat('#2A2D33'), beeper: mat('#454952'), to92: mat('#3A3D44'), res: mat('#DCC9A0'), diode: mat('#E07A3A'),
  band: mat('#1A1A1A'), joy: mat('#4A4F59'), cap: mat('#575C66'), glass: mat('#0E1012'), accent: glowMat('#FF6B3D', 1.6, '#FF6B3D'),
};
const WIRE = { red: '#D7322F', black: '#2C2C2E', green: '#2F9E55', orange: '#EE7D2A', white: '#E9E9E6', blue: '#2F7FD8', yellow: '#E7B416', brown: '#7A4A21' };
const mesh = (geo, m) => { const x = new THREE.Mesh(geo, m); x.castShadow = true; x.receiveShadow = true; return x; };
const box = (g, w, h, d, m, x, y, z) => { const b = mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
const cyl = (g, r, h, m, x, y, z, seg = 14) => { const c = mesh(new THREE.CylinderGeometry(r, r, h, seg), m); c.position.set(x, y, z); g.add(c); return c; };
const hole = (c, r) => [(c - (NC + 1) / 2) * PITCH, (r - (NR + 1) / 2) * PITCH];

export function makePing() {
  const group = new THREE.Group();            // placed on the pad by the caller
  const inner = new THREE.Group(); inner.scale.setScalar(MM); group.add(inner);
  const L = { board: new THREE.Group(), parts: new THREE.Group(), c3: new THREE.Group(), top: new THREE.Group() };
  Object.values(L).forEach(g => inner.add(g));
  const A = {};                               // anchors (Object3D) of the labelled parts
  const anchor = (g, name, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); g.add(o); A[name] = o; };

  // perfboard: phenolic with copper rings (canvas texture), 16 × 18 holes at 2.54 mm
  {
    const c = document.createElement('canvas'); c.width = NC * 32; c.height = NR * 32; const g = c.getContext('2d');
    g.fillStyle = '#B8743C'; g.fillRect(0, 0, c.width, c.height);
    for (let r = 0; r < NR; r++) for (let cc = 0; cc < NC; cc++) {
      const x = cc * 32 + 16, y = r * 32 + 16;
      g.fillStyle = '#D9A25A'; g.beginPath(); g.arc(x, y, 10.5, 0, 7); g.fill();
      g.fillStyle = '#1A120C'; g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill();
    }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const top = new THREE.MeshStandardMaterial({ map: tx, roughness: .8 }), edge = mat('#9A5F2E');
    const b = mesh(new THREE.BoxGeometry(BW, BT, BD), [edge, edge, top, edge, edge, edge]); b.position.y = BT / 2; L.board.add(b);
    anchor(L.board, 'board', BW * .36, BT, BD * .36);
  }

  // ESP32-C3 Super Mini on header pins (columns 4 and 10, rows 1–8). Outline modelled, no size claimed.
  const [c3x] = hole(7, 1), c3z = (hole(1, 1)[1] + hole(1, 8)[1]) / 2, HDR = 2.5, C3T = 1.0, C3Y = BT + HDR;
  {
    const g = new THREE.Group(); g.position.set(c3x, 0, c3z); L.c3.add(g);
    box(g, 18, C3T, 21, C.pcb, 0, C3Y + C3T / 2, 0);
    for (const side of [-1, 1]) {
      box(g, 2.5, HDR, 8 * PITCH, C.header, side * 3 * PITCH, BT + HDR / 2, 0);
      for (let i = 0; i < 8; i++) box(g, .64, HDR + C3T + 4.6, .64, C.gold, side * 3 * PITCH, BT + (HDR + C3T) / 2 - .4, (i - 3.5) * PITCH);
    }
    box(g, 8.9, 3.2, 7.4, C.steel, 0, C3Y + C3T + 1.6, -21 / 2 + 2.6);                    // USB-C
    const chip = box(g, 5, .9, 5, C.chip, .8, C3Y + C3T + .45, 2.2); chip.rotation.y = Math.PI / 4;
    for (const x of [-3.2, 3.2]) box(g, 3, 1.2, 2.2, C.steel, x, C3Y + C3T + .6, -3.4);     // the two buttons
    box(g, 1.6, .5, .8, C.accent, 2.8, C3Y + C3T + .25, 8.6);                               // the one accent detail
    anchor(g, 'c3', .8, C3Y + C3T + 1, 2.2);
  }

  // the beeper and its three helpers
  {
    const g = L.parts;
    // R1 1 kΩ, row 12, columns 2–6
    { const [x0, z] = hole(2, 12), [x1] = hole(6, 12), xm = (x0 + x1) / 2, yb = BT + 1.6;
      const b = cyl(g, 1.2, 6, C.res, xm, yb, z, 10); b.rotation.z = Math.PI / 2;
      [['#7A4A21', -1.9], ['#1D1D1D', -1.0], ['#D7322F', -.1], ['#C9A227', 1.9]].forEach(([c, o]) => { const r = cyl(g, 1.25, .5, mat(c), xm + o, yb, z, 10); r.rotation.z = Math.PI / 2; });
      for (const x of [x0, x1]) box(g, .5, yb + 1, .5, C.steel, x, yb / 2 - .5, z);
      box(g, x1 - x0, .5, .5, C.steel, xm, yb, z); anchor(g, 'r1', xm, yb + 1.3, z); }
    // D1 1N4148, row 12, columns 8–11, band toward the 3.3 V end
    { const [x0, z] = hole(8, 12), [x1] = hole(11, 12), xm = (x0 + x1) / 2, yb = BT + 1.4;
      const b = cyl(g, .9, 3.6, C.diode, xm, yb, z, 10); b.rotation.z = Math.PI / 2;
      const bd = cyl(g, .95, .6, C.band, xm + 1.3, yb, z, 10); bd.rotation.z = Math.PI / 2;
      for (const x of [x0, x1]) box(g, .45, yb + 1, .45, C.steel, x, yb / 2 - .5, z);
      box(g, x1 - x0, .45, .45, C.steel, xm, yb, z); anchor(g, 'd1', xm, yb + 1, z); }
    // Q1 BC547 (TO-92), row 14, columns 5–7, flat face toward the C3
    { const [x, z] = hole(6, 14);
      const half = mesh(new THREE.CylinderGeometry(2.4, 2.4, 4.6, 14, 1, false, Math.PI / 2, Math.PI), C.to92); half.position.set(x, BT + 5.3, z + .4); g.add(half);
      box(g, 4.8, 4.6, .3, C.to92, x, BT + 5.3, z + .4);
      for (const dx of [-1, 0, 1]) box(g, .42, 4.6, .42, C.steel, x + dx * PITCH * .5, BT + .8, z);
      anchor(g, 'q1', x, BT + 7.7, z + 1); }
    // beeper Ø12 × 8.5
    { const [x, z] = hole(12.5, 14.5);
      cyl(g, 6, 8.5, C.beeper, x, BT + 4.25, z, 24); cyl(g, 1.1, .2, mat('#050505'), x, BT + 8.55, z, 12);
      anchor(g, 'beep', x + 3, BT + 8.6, z - 2); }
  }

  // the top layer: OLED (over the board) and the joystick (beside it)
  const OY = 13.5, oled = new THREE.Group(); oled.position.set(-2, OY, -2); L.top.add(oled);
  {
    box(oled, 27.3, 1.2, 27.8, C.oledPcb, 0, 0, 0);
    box(oled, 26.7, 1.45, 19.26, C.glass, 0, 1.3, 2.1);
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#DFF3FF';
    g.font = 'bold 10px monospace'; g.fillText('PING', 4, 11); g.fillRect(4, 14, 120, 1);
    g.font = '9px monospace'; ['A light', 'A plant', 'A doorbell', 'Terminal'].forEach((s, i) => g.fillText((i === 0 ? '> ' : '  ') + s, 4, 26 + i * 10));
    const tx = new THREE.CanvasTexture(c); tx.magFilter = tx.minFilter = THREE.NearestFilter; tx.colorSpace = THREE.SRGBColorSpace;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(23.744, 12.864), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: 1.6 }));
    scr.rotation.x = -Math.PI / 2; scr.position.set(0, 2.04, 1.2); oled.add(scr);
    box(oled, 4 * PITCH, 2.5, 2.5, C.header, 0, -1.85, -12);
    for (let i = 0; i < 4; i++) box(oled, .64, 6, .64, C.gold, (i - 1.5) * PITCH, -2.4, -12);
    anchor(oled, 'oled', 8, 2.1, 6);
  }
  const JBX = BW / 2 + 8 + 14, joy = new THREE.Group(); joy.position.set(JBX, 0, 0); L.top.add(joy);
  {
    box(joy, 28, 1.6, 25.4, C.pcb, 0, .8, 0);
    box(joy, 16, 13.4, 16, C.joy, 0, 1.6 + 6.7, 0);
    const dome = mesh(new THREE.SphereGeometry(7.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), C.joy); dome.position.y = 15; joy.add(dome);
    cyl(joy, 1.6, 8, C.steel, 0, 19, 0, 10);
    const cap = mesh(new THREE.CylinderGeometry(11.6, 12.7, 6, 24), C.cap); cap.position.y = 22; joy.add(cap);
    for (let i = 0; i < 5; i++) box(joy, 5, .64, .64, C.gold, -16.5, 1.92, (i - 2) * PITCH);
    box(joy, 10, 6, 3, C.joy, 0, 4.6, 9.5); box(joy, 3, 6, 10, C.joy, 9.5, 4.6, 0);
    anchor(joy, 'joy', 0, 25, 4);
    // the board's measured width (25.4 mm), for the dimension on the closed object
    anchor(joy, 'dimA', 14 + 7, .3, -12.7); anchor(joy, 'dimB', 14 + 7, .3, 12.7);
  }
  inner.position.x = -((-BW / 2 + JBX + 14) / 2) * MM;     // centre the whole object on the group's origin

  // wires from board holes up to the module pins; rebuilt only when the explode value changes
  const wires = [
    [[2, 1], 'oled', 0, 'blue'], [[2, 2], 'oled', 1, 'yellow'], [[3, 10], 'oled', 2, 'red'], [[3, 13], 'oled', 3, 'black'],
    [[11, 5], 'joy', 0, 'green'], [[11, 4], 'joy', 1, 'orange'], [[16, 3], 'joy', 2, 'white'], [[16, 10], 'joy', 3, 'red'], [[16, 13], 'joy', 4, 'brown'],
  ].map(([from, to, pin, c]) => { const m = mesh(new THREE.BufferGeometry(), mat(WIRE[c], { roughness: .6 })); inner.add(m); return { from, to, pin, m }; });
  function updateWires(liftTop) {
    for (const w of wires) {
      const [hx, hz] = hole(...w.from), a = new THREE.Vector3(hx, BT, hz);
      const b = w.to === 'oled' ? new THREE.Vector3(oled.position.x + (w.pin - 1.5) * PITCH, OY - 5.4 + liftTop, oled.position.z - 12)
                                : new THREE.Vector3(JBX - 19, 1.92 + liftTop, (w.pin - 2) * PITCH);
      const up = Math.max(4, (b.y - a.y) * .5), out = w.to === 'joy' ? 1 : -1;
      const pts = [a, a.clone().add(new THREE.Vector3(0, 3, 0)), new THREE.Vector3((a.x + b.x) / 2 + out * 4, a.y + up, (a.z + b.z) / 2 - 6),
        b.clone().add(new THREE.Vector3(w.to === 'joy' ? -4 : 0, w.to === 'joy' ? 0 : -3, 0)), b];
      w.m.geometry.dispose(); w.m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), 24, .55, 6, false);
    }
  }

  let current = -1;
  function setExplode(e) {
    e = Math.min(1, Math.max(0, e)); if (e === current) return; current = e;
    for (const k of ['parts', 'c3', 'top']) L[k].position.y = liftOf(k, e);
    updateWires(L.top.position.y);
  }
  // world position of a part at explode e, without moving anything (for camera framing)
  const v = new THREE.Vector3();
  function anchorAt(name, e = current) {
    const o = A[name]; if (!o) return null;
    group.updateWorldMatrix(true, true);
    const layer = Object.keys(L).find(k => { let p = o.parent; while (p && p !== inner) { if (p === L[k]) return true; p = p.parent; } return false; });
    o.getWorldPosition(v);
    if (layer && layer !== 'board') v.y += (liftOf(layer, e) - L[layer].position.y) * MM * group.scale.y;
    return v.clone();
  }
  setExplode(0);
  return { group, setExplode, anchor: anchorAt, get explode() { return current; }, NAMES: Object.keys(A) };
}
