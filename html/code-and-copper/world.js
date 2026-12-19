// The circuit-board world: board, trace roads (0/45/90° with mitred corners), pads, vias, silkscreen, landmarks, ambient parts.
import * as THREE from 'three';
import { P, hash, mat, glowMat, M, G, add, bx, cy, ic, rod, tube, ribbon, ribbonGeo, rectPts, bake } from './kit.js';

const BW = 118, BD = 94;                 // board size (x, z); top surface at y = 0
const ROAD_W = 2.5, ROAD_H = .09;

// ————— stops: S = where the character stands, L = landmark centre, rot = landmark yaw, camera defaults —————
export const LANDMARKS = {
  home:       { S: [-38, 0, 30],  L: [-45.8, 25.6], rot: .3,  az: 32, el: 28, dist: 23, focus: [-41.6, 2.0, 27.6], label: 'J1 HOME', r: 7.5 },
  workshop:   { S: [-34, 0, 0],   L: [-43.2, -7.6], rot: .4,  az: 30, el: 28, dist: 27, focus: [-39, 2.8, -4.2], label: 'TP1 WORKSHOP', r: 8 },
  printer:    { S: [-14, 0, -22], L: [-15.5, -28.6], rot: .12, az: 22, el: 28, dist: 27, focus: [-11.8, 2.8, -26], label: 'U2 PRINTER', r: 5 },
  ereader:    { S: [-14, 0, -22], L: [-7.6, -29.8], rot: -.22, az: 10, el: 30, dist: 26, focus: [-10, 3.0, -27], label: 'U1 E-READER', r: 4.6 },
  scale:      { S: [14, 0, -28],  L: [16, -35.5],  rot: .1,   az: 30, el: 30, dist: 27, focus: [15.6, 2.8, -32], label: 'U3 SCALE', r: 7 },
  breadboard: { S: [38, 0, -14],  L: [47.5, -17],  rot: -Math.PI / 2 + .08, az: -8, el: 36, dist: 31, focus: [43.6, 1.2, -16], label: 'BB1 BREADBOARD', r: 9 },
  joystick:   { S: [36, 0, 12],   L: [44.5, 7.5],  rot: -.2,  az: -35, altAz: -150, el: 30, dist: 25, focus: [41, 2.0, 9.6], label: 'JS1 JOYSTICK', r: 5.5 },
  screen:     { S: [12, 0, 28],   L: [15, 21.6],   rot: .12,  az: 26, el: 25, dist: 25, focus: [13.6, 3.0, 24.4], label: 'DS1 SCREEN', r: 6 },
  chaibot:    { S: [0, 0, 2],     L: [-1, -8.4],   rot: .1,   az: 20, el: 28, dist: 32, focus: [-.4, 3.0, -3.2], label: 'U0 PING', r: 11 },
  lookout:    { S: [49, 2.4, 36], L: [50, 36],     rot: 0,    az: 52, el: 25, dist: 62, focus: [33, 1.5, 34], label: 'TP9 LOOKOUT', r: 7 },
};
const S2 = n => [LANDMARKS[n].S[0], LANDMARKS[n].S[2]];

// ————— roads: polylines between nodes. Every run is 0/45/90° (checked at build). —————
const ROADS = [
  [S2('home'), [-38, 4], S2('workshop')],
  [S2('workshop'), [-34, -10], [-22, -22], S2('printer')],
  [S2('printer'), [-4, -22], [2, -28], S2('scale')],
  [S2('scale'), [24, -28], S2('breadboard')],
  [S2('breadboard'), [38, 10], S2('joystick')],
  [S2('joystick'), [20, 28]],
  [[20, 28], S2('screen')],
  [S2('screen'), [-4, 28], [-6, 30], S2('home')],
  [S2('chaibot'), [-32, 2], S2('workshop')],
  [S2('chaibot'), [26, 2], S2('joystick')],
  [S2('chaibot'), [10, -8], [10, -24], S2('scale')],
  [S2('chaibot'), [0, 16], S2('screen')],
  [[20, 28], [28, 36], [40, 36]],
  [[40, 0, 36], [46, 2.4, 36], [49, 2.4, 36]],
];

function buildGraph() {
  const nodes = [], key = p => Math.round(p[0] * 10) + ',' + Math.round(p[p.length - 1] * 10), idx = new Map();
  const node = p => { const k = key(p); if (!idx.has(k)) { idx.set(k, nodes.length); nodes.push({ p: p.length === 2 ? [p[0], 0, p[1]] : [...p], e: [] }); } return idx.get(k); };
  ROADS.forEach(r => {
    const pts = r.map(p => p.length === 2 ? [p[0], 0, p[1]] : [...p]);
    let len = 0;
    for (let i = 1; i < pts.length; i++) {
      const dx = Math.abs(pts[i][0] - pts[i - 1][0]), dz = Math.abs(pts[i][2] - pts[i - 1][2]);
      if (dx > 1e-6 && dz > 1e-6 && Math.abs(dx - dz) > 1e-6) console.warn('road run is not 0/45/90°', pts[i - 1], pts[i]);
      len += Math.hypot(dx, dz, pts[i][1] - pts[i - 1][1]);
    }
    const a = node(r[0]), b = node(r[r.length - 1]);
    nodes[a].e.push({ to: b, len, pts }); nodes[b].e.push({ to: a, len, pts: [...pts].reverse() });
  });
  return { nodes, node };
}

// shortest route between two points that are graph nodes → { pts, cum, len }
export function makeRouter() {
  const { nodes, node } = buildGraph();
  return function route(A, B) {
    const a = node(A), b = node(B);
    if (a === b) return null;
    const dist = nodes.map(() => Infinity), prev = nodes.map(() => null), done = nodes.map(() => false); dist[a] = 0;
    for (;;) {
      let u = -1; for (let i = 0; i < nodes.length; i++) if (!done[i] && (u < 0 || dist[i] < dist[u])) u = i;
      if (u < 0 || dist[u] === Infinity || u === b) break; done[u] = true;
      for (const e of nodes[u].e) if (dist[u] + e.len < dist[e.to]) { dist[e.to] = dist[u] + e.len; prev[e.to] = { u, e }; }
    }
    if (dist[b] === Infinity) return { pts: [nodes[a].p, nodes[b].p], cum: [0, 1], len: 1 };
    const chain = []; for (let v = b; prev[v]; v = prev[v].u) chain.unshift(prev[v].e);
    const pts = [chain[0].pts[0]]; chain.forEach(e => pts.push(...e.pts.slice(1)));
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
    return { pts, cum, len: cum[cum.length - 1] };
  };
}
export function samplePath(path, d, out) {
  const { pts, cum } = path; d = Math.max(0, Math.min(path.len, d));
  let i = 1; while (i < pts.length - 1 && cum[i] < d) i++;
  const a = pts[i - 1], b = pts[i], f = (d - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
  out.pos.set(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f);
  out.dir = Math.atan2(b[0] - a[0], b[2] - a[2]);
  return out;
}

// ————— helpers local to the world —————
const lampMats = new Map();
const LAMPS = [];                        // shared emissive materials whose intensity follows the time of day
function lamp(c, base = 2.2) { const k = c + base; if (!lampMats.has(k)) { const m = glowMat(c, base); m.userData.base = base; lampMats.set(k, m); LAMPS.push(m); } return lampMats.get(k); }
function label(g, text, x, z, h = 1.1, rot = 0) {
  const cv = document.createElement('canvas'), c = cv.getContext('2d'), font = '700 64px "Josefin Sans", "Avenir Next", "Helvetica Neue", Arial, sans-serif';
  c.font = font; const w = Math.ceil(c.measureText(text).width) + 16; cv.width = w; cv.height = 80;
  c.font = font; c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.fillText(text, 8, 44);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(h * w / 80, h), new THREE.MeshStandardMaterial({ map: t, color: P.silk, alphaTest: .45, transparent: true, roughness: .9 }));
  m.rotation.x = -Math.PI / 2; m.rotation.z = rot; m.position.set(x, .035, z); m.receiveShadow = true; m.userData.dyn = true; g.add(m); return m;
}
function sheet(g, yz, w, c) {            // a thin strip following (y, z) points, width along x (paper)
  const v = []; for (let i = 0; i < yz.length - 1; i++) { const [y0, z0] = yz[i], [y1, z1] = yz[i + 1], a = -w / 2, b = w / 2; v.push(a, y0, z0, b, y0, z0, b, y1, z1, a, y0, z0, b, y1, z1, a, y1, z1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals();
  const m = M(geo, mat(c, { side: THREE.DoubleSide })); g.add(m); return m;
}
function wedge(g, len, h, w, c) {        // ramp rising along +x from 0 to h, centred on z
  const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(len, 0); s.lineTo(len, h); s.closePath();
  const m = M(new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }), mat(c)); m.position.z = -w / 2; g.add(m); return m;
}
function circlePts(x, z, r, n = 24) { const a = []; for (let i = 0; i < n; i++) a.push([x + Math.cos(i / n * 6.2832) * r, z + Math.sin(i / n * 6.2832) * r]); return a; }
function offsetPath(pts, off) {          // parallel polyline (mitred), for trace bundles
  return pts.map((b, i) => {
    const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)];
    const d = (p, q) => { const x = q[0] - p[0], z = q[1] - p[1], l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
    const d0 = i === 0 ? d(b, c) : d(a, b), d1 = i === pts.length - 1 ? d0 : d(b, c);
    let mx = d0[1] + d1[1], mz = -d0[0] - d1[0]; const l = Math.hypot(mx, mz) || 1; mx /= l; mz /= l;
    const s = off / Math.max(.3, mx * d0[1] - mz * d0[0]); return [b[0] + mx * s, b[1] + mz * s];
  });
}

export function buildWorld(scene) {
  const ANIM = [];
  const ST = G(), DY = G(); scene.add(ST, DY);
  const place = (x, z, rot = 0, s = 1) => { const a = G(), b = G(); for (const g of [a, b]) { g.position.set(x, 0, z); g.rotation.y = rot; g.scale.setScalar(s); } ST.add(a); DY.add(b); return [a, b]; };

  // ————— board —————
  bx(ST, BW + .8, 1.6, BD + .8, P.laminate, 0, -1.7, 0);
  bx(ST, BW, .3, BD, P.mask, 0, -.3, 0);
  ribbon(ST, rectPts(0, 0, BW - 2.4, BD - 2.4), .3, .03, P.rim, true);
  // darker keep-out zones (mask without copper pour)
  for (const [x, z, w, d] of [[-26, 16, 20, 18], [22, -12, 18, 12], [-48, -30, 14, 22], [30, 38, 14, 10], [-8, -38, 30, 8], [50, 24, 10, 12]]) bx(ST, w, .014, d, P.maskDark, x, 0, z).castShadow = false;
  // corner mounting holes
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cy(ST, 1.6, 1.6, .06, P.gold, sx * (BW / 2 - 4), 0, sz * (BD / 2 - 4), 16, { roughness: .5, metalness: .15 }); cy(ST, .9, .9, .08, P.laminate, sx * (BW / 2 - 4), 0, sz * (BD / 2 - 4), 12); }

  // ————— roads + pads —————
  const goldO = { roughness: .5, metalness: .15 };
  const nodeSeen = new Set();
  ROADS.forEach(r => {
    ribbon(ST, r, ROAD_W, ROAD_H, P.road).castShadow = false;
    for (const p of [r[0], r[r.length - 1]]) {
      const k = p[0] + ',' + p[p.length - 1]; if (nodeSeen.has(k)) continue; nodeSeen.add(k);
      const y = p.length === 3 ? p[1] : 0; if (p.length === 3 && y === 0) continue;
      cy(ST, 1.5, 1.6, .14, P.gold, p[0], y, p[p.length - 1], 12, goldO).castShadow = false;
    }
    // small vias at bends
    for (let i = 1; i < r.length - 1; i++) if (r[i].length === 2) cy(ST, .55, .55, .12, P.gold, r[i][0], 0, r[i][1], 8, goldO).castShadow = false;
  });
  for (const [name, lm] of Object.entries(LANDMARKS)) {
    if (name === 'ereader') continue;
    const [x, y, z] = lm.S;
    cy(ST, 1.9, 2.0, .15, P.gold, x, y, z, 16, goldO).castShadow = false;
    const ring = ribbon(ST, circlePts(x, z, 2.7, 28), .16, .02, P.silk, true); ring.position.y = y; ring.castShadow = false;
  }

  // ————— thin signal traces (decoration, under the roads) —————
  const bundles = [
    [[[-57, -40], [-30, -40], [-24, -34], [-24, -31]], 5],
    [[[-57, 14], [-48, 14], [-44, 18], [-30, 18], [-26, 14], [-12, 14], [-6, 8]], 4],
    [[[6, 44], [6, 38], [-2, 30]], 3],
    [[[57, -36], [34, -36], [28, -42], [4, -42]], 4],
    [[[57, 20], [50, 20], [46, 16], [30, 16], [24, 10], [12, 10], [7, 5]], 5],
    [[[-12, -12], [-20, -12], [-26, -18], [-26, -19]], 3],
    [[[18, -6], [18, -18], [24, -24]], 4],
    [[[-57, 40], [-50, 40], [-46, 36], [-20, 36], [-16, 40], [-10, 40]], 3],
    [[[-52, -18], [-46, -18], [-42, -14], [-42, -12]], 6],
    [[[22, 44], [22, 40], [26, 36]], 2],
  ];
  const viaSpots = [];
  bundles.forEach(([pts, n]) => { for (let i = 0; i < n; i++) { const q = offsetPath(pts, (i - (n - 1) / 2) * .62); ribbon(ST, q, .26, .035, P.thin).castShadow = false; viaSpots.push(q[q.length - 1]); } });

  // ————— vias (instanced): stitching along the board edge, bundle ends, scattered —————
  for (let x = -BW / 2 + 9; x <= BW / 2 - 9; x += 3) { viaSpots.push([x, -BD / 2 + 2.6], [x, BD / 2 - 2.6]); }
  for (let z = -BD / 2 + 9; z <= BD / 2 - 9; z += 3) { viaSpots.push([-BW / 2 + 2.6, z], [BW / 2 - 2.6, z]); }
  for (let i = 0; i < 90; i++) viaSpots.push([(hash(i * 3.1) - .5) * (BW - 12), (hash(i * 7.7 + 2) - .5) * (BD - 12)]);
  {
    const ring = new THREE.InstancedMesh(new THREE.CylinderGeometry(.34, .34, .05, 8), mat(P.gold, goldO), viaSpots.length);
    const hole = new THREE.InstancedMesh(new THREE.CylinderGeometry(.16, .16, .06, 6), mat(P.laminate), viaSpots.length);
    const m4 = new THREE.Matrix4(); viaSpots.forEach(([x, z], i) => { m4.makeTranslation(x, .025, z); ring.setMatrixAt(i, m4); m4.makeTranslation(x, .03, z); hole.setMatrixAt(i, m4); });
    ring.receiveShadow = hole.receiveShadow = true; ST.add(ring, hole);
  }

  // ————— landmarks —————
  const silkBox = (lm, w, d, txt) => {
    const g = G(); g.position.set(lm.L[0], 0, lm.L[1]); g.rotation.y = lm.rot; ST.add(g);
    ribbon(g, rectPts(0, 0, w, d), .16, .02, P.silk, true).castShadow = false;
    bx(g, .9, .02, .16, P.silk, -w / 2 + .9, 0, d / 2 + .5).castShadow = false;
    const lb = label(g, txt, 0, d / 2 + 1.15, 1.05); lb.position.x = -w / 2 + 1.5 + lb.geometry.parameters.width / 2;
  };

  { // home: a small desk with a laptop
    const lm = LANDMARKS.home, [s, d] = place(lm.L[0], lm.L[1], lm.rot, 2.6);
    bx(s, 3.4, .03, 2.6, P.teal, 0, 0, .3).castShadow = false;                                    // rug
    bx(s, 1.8, .07, .85, P.wood, 0, .72, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(s, .07, .72, .07, P.woodDark, sx * .8, 0, sz * .34);
    bx(s, .42, .025, .28, P.steel, -.1, .79, .08);                                                 // laptop base
    const scr = G(); scr.position.set(-.1, .805, -.06); scr.rotation.x = -.28; s.add(scr); bx(scr, .42, .29, .02, P.steel, 0, 0, 0); add(scr, M(new THREE.BoxGeometry(.37, .24, .01), lamp('#DCEBF2', .7)), 0, .15, .012);
    cy(s, .05, .04, .1, P.white, .55, .79, .15, 8);                                                // mug
    cy(s, .03, .05, .5, P.dark, -.7, .79, -.25, 5); add(s, M(new THREE.ConeGeometry(.13, .16, 6), lamp(P.amber, 1.6)), -.7, 1.33, -.25);   // desk lamp
    bx(s, .42, .46, .42, P.woodDark, .1, 0, .75);                                                  // stool
    bx(s, 1.3, 1.9, .36, P.woodDark, -1.7, 0, -.5); for (let i = 0; i < 3; i++) { bx(s, 1.18, .04, .34, P.wood, -1.7, .5 + i * .5, -.49); for (let k = 0; k < 5; k++) bx(s, .12, .3 + hash(i * 5 + k) * .1, .24, [P.teal, P.sun, P.copper, P.data, P.white][(i + k) % 5], -2.15 + k * .16, .54 + i * .5, -.42); }
    silkBox(lm, 11.6, 8.6, lm.label);
  }
  { // workshop: bench, yellow multimeter, soldering stand
    const lm = LANDMARKS.workshop, [s, d] = place(lm.L[0], lm.L[1], lm.rot, 3.0);
    bx(s, 3.2, .09, 1.15, P.wood, 0, .84, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(s, .1, .84, .1, P.woodDark, sx * 1.45, 0, sz * .45); bx(s, 3.0, .06, .9, P.woodDark, 0, .25, 0);
    bx(s, 3.2, 1.35, .07, P.woodDark, 0, .93, -.56);                                               // pegboard
    for (const [x, y, w, h, c] of [[-1.2, 1.45, .12, .6, P.steel], [-.9, 1.5, .1, .5, P.teal], [-.55, 1.42, .3, .1, P.steel], [-.55, 1.62, .08, .36, P.dark], [1.15, 1.5, .36, .36, P.data]]) bx(s, w, h, .05, c, x, y, -.51);
    const mm = G(); mm.position.set(.45, .93, -.12); mm.rotation.x = -.22; s.add(mm);            // multimeter, leaning back
    bx(mm, .5, .86, .14, P.sun, 0, 0, 0); bx(mm, .54, .1, .17, P.dark, 0, -.01, 0); bx(mm, .54, .1, .17, P.dark, 0, .78, 0);
    add(mm, M(new THREE.BoxGeometry(.36, .2, .02), lamp('#BFE8C9', .8)), 0, .64, .075);
    const dial = cy(mm, .13, .13, .05, P.dark, 0, .26, .08, 10); dial.rotation.x = Math.PI / 2; bx(mm, .03, .14, .03, P.white, 0, .28, .11);
    for (const sx of [-1, 1]) { const j = cy(mm, .025, .025, .03, sx < 0 ? P.dark : P.steel, sx * .13, .07, .08, 6); j.rotation.x = Math.PI / 2; }
    tube(s, .018, P.dark, [[.34, 1.02, .02], [.2, .96, .3], [-.1, .95, .38], [-.5, .95, .3]], 12); rod(s, .014, P.steel, [-.5, .95, .3], [-.68, .95, .26]);
    tube(s, .018, P.dark2, [[.58, 1.02, .02], [.75, .96, .32], [1.0, .95, .36], [1.25, .95, .25]], 12); rod(s, .014, P.steel, [1.25, .95, .25], [1.4, .95, .2]);
    bx(s, .36, .05, .26, P.dark, -.95, .93, .05); bx(s, .14, .04, .1, P.sun, -1.05, .98, .1);       // soldering stand base + sponge
    for (let i = 0; i < 4; i++) { const t = M(new THREE.TorusGeometry(.065, .014, 4, 8), mat(P.steel, { metalness: .5, roughness: .5 })); t.position.set(-.86 + i * .035, 1.06 + i * .045, .0); t.rotation.set(0, Math.PI / 2, 0); t.rotation.z = .9; s.add(t); }
    rod(s, .035, P.teal, [-.62, 1.34, 0], [-.78, 1.14, 0], 6); rod(s, .014, P.steel, [-.78, 1.14, 0], [-.9, 1.0, 0], 5); add(s, M(new THREE.IcosahedronGeometry(.022, 0), lamp(P.amber, 2.5)), -.9, 1.0, 0);
    cy(s, .11, .11, .12, P.steel, 1.2, .93, .2, 10, { metalness: .5, roughness: .5 }); cy(s, .14, .14, .015, P.dark, 1.2, .93, .2, 10); cy(s, .14, .14, .015, P.dark, 1.2, 1.05, .2, 10);   // solder spool
    bx(s, .44, .5, .44, P.woodDark, .2, 0, 1.0);                                                    // stool
    cy(s, .03, .05, .62, P.dark, 1.42, .93, -.38, 5); add(s, M(new THREE.ConeGeometry(.16, .2, 6), lamp(P.amber, 1.8)), 1.42, 1.6, -.38);
    silkBox(lm, 11.6, 7.4, lm.label);
  }
  { // printer: pocket printer with a blank paper strip curling out
    const lm = LANDMARKS.printer, [s, d] = place(lm.L[0], lm.L[1], lm.rot);
    bx(s, 5, 2.9, 3.5, P.white, 0, .12, 0); bx(s, 5.14, .3, 3.64, '#DAD5C8', 0, 0, 0); bx(s, 5.08, .34, 3.58, P.data, 0, 2.9, 0);
    bx(s, 3.5, .1, .3, P.dark, 0, 3.2, .9);                                                        // slot
    const pts = [[2.6, .9]]; for (let i = 0; i <= 16; i++) { const th = i / 16 * 1.45 * Math.PI, r = 1.25 - i * .012; pts.push([3.3 + Math.sin(th) * 1.9 * (1 - i * .01), .9 + r * (1 - Math.cos(th))]); }
    sheet(s, pts, 2.7, P.paper);
    add(s, M(new THREE.BoxGeometry(.34, .34, .06), lamp(P.green, 2.2)), 1.9, 2.2, 1.76);
    bx(s, 2.2, .1, .05, '#DAD5C8', -.9, 1.0, 1.76);
    silkBox(lm, 6.6, 5.2, lm.label);
  }
  { // e-reader: giant thin slab with a pale e-ink face, on a stand (beside the printer)
    const lm = LANDMARKS.ereader, [s, d] = place(lm.L[0], lm.L[1], lm.rot);
    const t = G(); t.position.set(0, .25, 0); t.rotation.x = -.2; s.add(t);
    bx(t, 4.3, 6.2, .3, P.dark2, 0, 0, 0); bx(t, 3.7, 4.9, .04, P.eink, 0, 1.0, .16);
    bx(t, 1.5, 1.9, .03, '#B9B5A6', -.85, 3.7, .19);                                               // a book cover
    for (let i = 0; i < 9; i++) { const w = i < 4 ? 1.5 : 3.1 - hash(i) * .9; bx(t, w, .1, .03, '#8D897C', (i < 4 ? .9 : 0) - (i < 4 ? 0 : (3.1 - w) / 2), (i < 4 ? 5.3 - i * .42 : 3.2 - (i - 4) * .42), .19); }
    for (const sx of [-1, 1]) bx(t, .7, .16, .05, P.dark, sx * .7, .45, .16);
    bx(s, 3.2, .25, 2.0, P.dark, 0, 0, -.6); rod(s, .14, P.dark, [0, .2, -1.4], [0, 4.2, -.75], 6);
    silkBox(lm, 5.6, 4.6, lm.label);
  }
  { // scale: kitchen scale with a yellow bowl + radio mast with signal rings
    const lm = LANDMARKS.scale, [s, d] = place(lm.L[0], lm.L[1], lm.rot);
    bx(s, 6.2, .95, 6.2, P.white, 0, 0, 0); bx(s, 5.6, .16, 5.6, P.steel, 0, .95, 0, { metalness: .4, roughness: .55 });
    bx(s, 2.6, .6, .08, P.dark, 0, .2, 3.12); for (let i = 0; i < 4; i++) add(d, M(new THREE.BoxGeometry(.34, .36, .04), lamp(P.green, 2.4)), -.75 + i * .5, .5, 3.17);
    const bowl = M(new THREE.CylinderGeometry(2.1, 1.1, 1.5, 10, 1, true), mat(P.sun, { side: THREE.DoubleSide })); add(s, bowl, 0, 1.11 + .75, 0);
    cy(s, 1.1, 1.1, .08, P.sun, 0, 1.11, 0, 10); cy(s, 1.72, 1.72, .06, '#FBE9A8', 0, 2.1, 0, 10);                      // ghee
    // mast
    cy(s, .1, .18, 9.5, P.steel, 5.6, 0, -1.2, 6); cy(s, .55, .7, .3, P.dark2, 5.6, 0, -1.2, 8);
    for (const [y, w] of [[6.6, 1.8], [7.6, 1.3], [8.5, .8]]) bx(s, w, .1, .1, P.steel, 5.6, y, -1.2);
    add(s, M(new THREE.IcosahedronGeometry(.3, 1), lamp(P.data, 2.6)), 5.6, 9.7, -1.2);
    const rings = [];
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, .05, 4, 28), new THREE.MeshBasicMaterial({ color: P.data, transparent: true, opacity: .6, depthWrite: false })); m.position.set(5.6, 9.7, -1.2); m.rotation.x = Math.PI / 2 - .5; d.add(m); rings.push(m); }
    ANIM.push(t => rings.forEach((m, i) => { const a = (t * .45 + i / 3) % 1; m.scale.setScalar(.6 + a * 3.6); m.material.opacity = .75 * (1 - a) * (1 - a); }));
    silkBox(lm, 8, 8, lm.label);
  }
  { // breadboard field: rows of holes, jumper wires, one visibly unplugged
    const lm = LANDMARKS.breadboard, [s, d] = place(lm.L[0], lm.L[1], lm.rot);
    bx(s, 14.6, .75, 8.4, P.white, 0, 0, 0); bx(s, 14.6, .03, .5, '#CFCABB', 0, .75, 0);
    for (const sz of [-1, 1]) { bx(s, 13.6, .03, .07, P.teal, 0, .75, sz * 3.92); bx(s, 13.6, .03, .07, P.amber, 0, .75, sz * 2.9); }
    const rows = [-3.62, -3.2, 3.2, 3.62]; for (let k = 0; k < 5; k++) rows.push(.62 + k * .44, -.62 - k * .44);
    const cols = 30, hx = c => (c - (cols - 1) / 2) * .45, holes = new THREE.InstancedMesh(new THREE.BoxGeometry(.2, .05, .2), mat('#3B4150'), rows.length * cols), m4 = new THREE.Matrix4();
    let n = 0; for (const z of rows) for (let c = 0; c < cols; c++) { m4.makeTranslation(hx(c), .755, z); holes.setMatrixAt(n++, m4); }
    holes.receiveShadow = true; s.add(holes);
    const wire = (c0, z0, c1, z1, col, h = 1.4) => { const a = [hx(c0), .78, z0], b = [hx(c1), .78, z1]; tube(s, .09, col, [a, [a[0], a[1] + h * .7, a[2]], [(a[0] + b[0]) / 2, a[1] + h, (a[2] + b[2]) / 2], [b[0], b[1] + h * .7, b[2]], b], 14); };
    wire(3, -3.2, 6, -1.5, P.teal); wire(10, 3.62, 12, 1.06, P.sun, 1.2); wire(16, -.62, 22, -2.38, P.data, 1.8); wire(24, 3.2, 26, .62, P.white, 1.1); wire(8, 1.94, 15, 1.94, P.copper, 1.5);
    // the unplugged one: one end in a hole, the other lying on the board, pin in the air
    tube(s, .09, P.amber, [[hx(19), .78, .62], [hx(19), 1.9, .9], [hx(19.6), 2.0, 2.4], [hx(20.5), 1.1, 4.4], [hx(21.5), .3, 5.4], [hx(23.5), .16, 5.9]], 18);
    rod(s, .04, P.steel, [hx(23.5), .16, 5.9], [hx(24.6), .12, 6.0], 5, { metalness: .5, roughness: .5 });
    ribbon(s, circlePts(hx(19), 3.2, .42, 12), .09, .02, P.amber, true).position.y = .76;            // the empty hole it belongs in
    bx(s, 3.4, .55, 1.3, P.dark, hx(4.5) + 1.3, .78, 0); for (let i = 0; i < 8; i++) for (const sz of [-1, 1]) bx(s, .1, .3, .1, P.steel, hx(1) + i * .45, .7, sz * .68);   // a DIP chip across the groove
    add(s, M(new THREE.IcosahedronGeometry(.34, 1), lamp(P.amber, 2.6)), hx(27), 1.3, -1.5); cy(s, .34, .34, .5, P.amber, hx(27), .78, -1.5, 8, { emissive: P.amber, emissiveIntensity: .4 });
    silkBox(lm, 16.4, 10.4, lm.label);
  }
  { // joystick module: square board + big knob
    const lm = LANDMARKS.joystick, [s, d] = place(lm.L[0], lm.L[1], lm.rot);
    bx(s, 6.4, .4, 6.4, P.navy, 0, 0, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cy(s, .42, .42, .03, P.gold, sx * 2.65, .4, sz * 2.65, 10, goldO); cy(s, .22, .22, .05, P.laminate, sx * 2.65, .4, sz * 2.65, 8); }
    bx(s, 3.3, 1.5, 3.3, P.steel, 0, .4, -.2, { metalness: .45, roughness: .5 }); cy(s, 1.25, 1.5, .45, P.dark, 0, 1.9, -.2, 10);
    bx(s, 1.0, 1.1, 1.5, P.teal, 2.15, .4, -.2); bx(s, 1.5, 1.1, 1.0, P.teal, 0, .4, -2.35);                           // the two pots
    bx(s, 3.4, .5, .6, P.dark, 0, .4, 2.75); for (let i = 0; i < 5; i++) rod(s, .08, P.gold, [-1.3 + i * .65, .5, 2.75], [-1.3 + i * .65, 1.5, 2.75], 5, goldO);
    const stick = G(); stick.position.set(0, 2.2, -.2); d.add(stick);
    cy(stick, .24, .3, 1.7, P.dark2, 0, 0, 0, 6); cy(stick, 1.5, 1.35, .55, P.dark, 0, 1.6, 0, 10); const cap = ic(stick, 1.5, P.dark, 0, 2.15, 0, 1); cap.scale.y = .35;
    stick.traverse(o => { o.userData.dyn = true; });
    ANIM.push(t => { stick.rotation.x = Math.sin(t * .9) * .22; stick.rotation.z = Math.sin(t * .63 + 1) * .22; });
    silkBox(lm, 8, 8, lm.label);
  }
  let flick;
  { // screen: 0.96" OLED module, half lit and flickering; the one red fault light lives here
    const lm = LANDMARKS.screen, [s, d] = place(lm.L[0], lm.L[1], lm.rot);
    const t = G(), td = G(); for (const g of [t, td]) { g.position.set(0, .2, 0); g.rotation.x = -.16; } s.add(t); d.add(td);
    bx(t, 8.2, 6.6, .32, P.navy, 0, 0, 0); bx(t, 7.5, 4.3, .12, '#0B0F14', 0, .7, .2);
    for (const sx of [-1, 1]) for (const sy of [0, 1]) { const h = cy(t, .3, .3, .36, P.gold, sx * 3.6, .25 + sy * 5.5, .0, 8, goldO); h.rotation.x = Math.PI / 2; }
    bx(t, 2.9, .5, .5, P.dark, 0, 5.75, .3); for (let i = 0; i < 4; i++) rod(t, .08, P.gold, [-.98 + i * .65, 5.9, .3], [-.98 + i * .65, 6.0, 1.3], 5, goldO);
    flick = glowMat(P.data, 2.2, '#DFF3F8'); const dim = glowMat(P.data, .25, '#31454C');
    const bars = [[2.6, 0], [1.7, .0], [2.9, 0], [1.2, 0], [2.2, 0]];
    bars.forEach(([w], i) => { const m = add(td, M(new THREE.BoxGeometry(w, .34, .04), flick), -3.45 + w / 2, 4.5 - i * .72, .28); m.castShadow = false; });
    for (let i = 0; i < 5; i++) add(td, M(new THREE.BoxGeometry(2.8 - (i % 2) * .9, .34, .04), dim), .4 + (2.8 - (i % 2) * .9) / 2, 4.5 - i * .72, .28).castShadow = false;
    const tear = add(td, M(new THREE.BoxGeometry(7.3, .07, .04), flick), 0, 2.6, .285); tear.castShadow = false;
    const fault = glowMat(P.fault, 4, P.fault); add(td, M(new THREE.IcosahedronGeometry(.3, 1), fault), 3.3, 5.75, .32);
    bx(s, 5, .3, 2.2, P.dark, 0, 0, -.9); rod(s, .16, P.dark, [0, .2, -1.8], [0, 4.6, -.75], 6);
    ANIM.push((t2) => {
      const n = Math.sin(t2 * 31) * Math.sin(t2 * 7.3) * Math.sin(t2 * 2.1), out = n > .25 || (t2 % 4.2) > 3.7;
      flick.emissiveIntensity = out ? .15 : 2.0 + Math.sin(t2 * 40) * .5; dim.emissiveIntensity = Math.random() < .03 ? 1.2 : .25;
      tear.position.y = 1.2 + ((t2 * 1.7) % 1) * 3.6; fault.emissiveIntensity = (t2 % 1.1) < .55 ? 5 : .4;
    });
    silkBox(lm, 9.6, 5.4, lm.label);
  }
  let botLight, botScreen, botBars = [], halo, pingBox = [];
  { // Ping: the centrepiece
    const lm = LANDMARKS.chaibot, [s, d] = place(lm.L[0], lm.L[1], lm.rot, 1.2);
    const Wd = 8.4, Hh = 4.6, D = 5.2, f = D / 2;
    bx(s, Wd, Hh, D, P.tan, 0, .25, 0); bx(s, Wd + .4, .4, D + .4, P.tanDark, 0, Hh + .25, 0); bx(s, Wd + .4, .4, D + .4, P.tanDark, 0, 0, 0);
    botScreen = glowMat('#2bd97c', .5, P.screen); add(d, M(new THREE.BoxGeometry(4.2, 2.8, .16), botScreen), .5, 2.75, f + .04);
    bx(s, 4.6, 3.2, .1, P.dark, .5, 1.15, f + .0);
    [[2.9, 0], [2.0, 0], [2.5, 0], [.5, 0]].forEach(([w], i) => { const m = glowMat(P.green, 3); botBars.push(m); add(d, M(new THREE.BoxGeometry(w, .3, .08), m), -1.2 + w / 2, 3.65 - i * .62, f + .13); });
    const bz = cy(s, .78, .78, .4, P.dark, -3.0, 2.2, f + .15, 12); bz.rotation.x = Math.PI / 2; const bz2 = cy(s, .3, .3, .46, P.dark2, -3.0, 2.25, f + .2, 8); bz2.rotation.x = Math.PI / 2;
    cy(s, 1.0, 1.15, .4, P.dark, 2.6, Hh + .65, 0, 10); const stick = G(); stick.position.set(2.6, Hh + .9, 0); d.add(stick);
    cy(stick, .22, .26, 1.5, P.dark2, 0, 0, 0, 6); ic(stick, .82, P.dark, 0, 1.9, 0, 1);
    add(s, M(new THREE.IcosahedronGeometry(.2, 1), lamp(P.amber, 3)), -3.0, 3.9, f + .05);
    tube(s, .16, P.dark, [[-Wd / 2, 1.0, -.5], [-Wd / 2 - 1.2, .8, -.3], [-Wd / 2 - 2.0, .15, .8], [-Wd / 2 - 2.2, .15, 3.2]], 14); bx(s, .7, .3, 1.0, P.steel, -Wd / 2 - 2.2, .02, 3.7);
    // Everything built so far is the stylised box. Stop 7 swaps it for the real model (ping-exploded.js),
    // so it stays out of the baked mesh (userData.dyn) and can be hidden; the pad, halo and label stay.
    pingBox = [...s.children, ...d.children]; pingBox.forEach(o => o.traverse(c => { c.userData.dyn = true; }));
    // glow: light + ground halo
    botLight = new THREE.PointLight('#5dffa0', 0, 26, 1.6); botLight.position.set(.5, 3.2, f + 3); d.add(botLight);
    halo = glowMat(P.amber, 1.5, P.gold); const hr = M(ribbonGeo(circlePts(0, 0, 8.6, 40), .35, .05, true), halo); hr.castShadow = false; d.add(hr);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; cy(s, .4, .4, .08, P.gold, Math.cos(a) * 8.6, 0, Math.sin(a) * 8.6, 8, goldO).castShadow = false; }
    ANIM.push((t, dt, env) => {
      stick.rotation.x = Math.sin(t * .8) * .25; stick.rotation.z = Math.cos(t * .55) * .25;
      const pulse = .5 + .5 * Math.sin(t * 2.2);
      botScreen.emissiveIntensity = (.45 + .2 * pulse) * (1 + env.night * .8); botBars.forEach((m, i) => { m.emissiveIntensity = (i === 3 ? ((t % 1) < .5 ? 4 : .3) : 2.6 + pulse) * (1 + env.night * .5); });
      botLight.intensity = (10 + 8 * pulse) * (.4 + env.night); halo.emissiveIntensity = (1.0 + 1.6 * pulse) * (.6 + env.night);
    });
    label(s, lm.label, -5.4, 9.9, 1.0, 0);
  }
  { // lookout: a raised pad at the board's edge
    const lm = LANDMARKS.lookout, [s, d] = place(lm.L[0], lm.L[1], 0);
    bx(s, 8, 2.28, 8, P.maskDark, 0, 0, 0); bx(s, 7.6, .12, 7.6, P.gold, 0, 2.28, 0, goldO);
    const w = wedge(s, 6, 2.4, 3.2, P.maskDark); w.position.x = -10; w.position.y = -.02;
    const rail = (a, b) => { rod(s, .07, P.steel, [a[0], 3.5, a[1]], [b[0], 3.5, b[1]]); rod(s, .05, P.steel, [a[0], 2.95, a[1]], [b[0], 2.95, b[1]]); };
    const posts = [[-3.7, -3.7], [0, -3.7], [3.7, -3.7], [3.7, 0], [3.7, 3.7], [0, 3.7], [-3.7, 3.7], [-3.7, 2.0], [-3.7, -2.0]];
    posts.forEach(([x, z]) => cy(s, .09, .09, 1.15, P.steel, x, 2.4, z, 5));
    rail([-3.7, -3.7], [3.7, -3.7]); rail([3.7, -3.7], [3.7, 3.7]); rail([3.7, 3.7], [-3.7, 3.7]); rail([-3.7, 3.7], [-3.7, 2.0]); rail([-3.7, -2.0], [-3.7, -3.7]);
    cy(s, .07, .09, 4.2, P.steel, 2.9, 2.4, -2.9, 5); const fl = M(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, -1.1, 0, -1.9, -.55, 0], 3)), mat(P.amber, { side: THREE.DoubleSide, emissive: P.amber, emissiveIntensity: .5 })); fl.geometry.computeVertexNormals(); fl.position.set(2.9, 6.5, -2.9); s.add(fl);
    add(s, M(new THREE.IcosahedronGeometry(.22, 1), lamp(P.amber, 3)), 2.9, 6.7, -2.9);
    label(s, lm.label, -8, 4.9, 1.05);
  }

  // ————— ambient parts: chips, capacitors, resistors, LEDs —————
  const segDist = (px, pz, a, b) => { const vx = b[0] - a[0], vz = b[1] - a[1], l2 = vx * vx + vz * vz || 1, t = Math.max(0, Math.min(1, ((px - a[0]) * vx + (pz - a[1]) * vz) / l2)); return Math.hypot(px - a[0] - vx * t, pz - a[1] - vz * t); };
  const taken = [];
  const free = (x, z, r) => {
    if (Math.abs(x) > BW / 2 - 5 - r || Math.abs(z) > BD / 2 - 5 - r) return false;
    for (const lm of Object.values(LANDMARKS)) { if (Math.hypot(x - lm.L[0], z - lm.L[1]) < lm.r + r + 1.5) return false; if (Math.hypot(x - lm.S[0], z - lm.S[2]) < r + 4) return false; }
    for (const rd of ROADS) for (let i = 1; i < rd.length; i++) if (segDist(x, z, [rd[i - 1][0], rd[i - 1][rd[i - 1].length - 1]], [rd[i][0], rd[i][rd[i].length - 1]]) < r + 2.3) return false;
    for (const t of taken) if (Math.hypot(x - t[0], z - t[1]) < r + t[2] + .8) return false;
    return true;
  };
  const chip = (g, w, d) => { bx(g, w, .8, d, P.dark, 0, .18, 0); for (const sz of [-1, 1]) { bx(g, w - .5, .12, .5, P.steel, 0, 0, sz * (d / 2 + .2), { metalness: .5, roughness: .5 }); bx(g, w - .5, .1, .12, P.steel, 0, .5, sz * (d / 2 + .04)); } cy(g, .18, .18, .02, P.silk, -w / 2 + .5, .98, d / 2 - .5, 8); ribbon(g, rectPts(0, 0, w + 1.4, d + 1.8), .1, .02, P.silk, true).castShadow = false; };
  const cap = (g, r, h, c) => { cy(g, r, r, h, c, 0, .05, 0, 10); cy(g, r * .96, r * .96, .06, P.steel, 0, h + .05, 0, 10, { metalness: .5, roughness: .5 }); bx(g, r * .5, h * .85, .06, P.silk, 0, .1, r * .96); cy(g, r * 1.08, r * 1.08, .12, P.dark, 0, 0, 0, 10); };
  const resistor = (g) => { const b = cy(g, .34, .34, 1.7, '#DCC9A0', 0, .2, 0, 8); b.rotation.z = Math.PI / 2; [[-.5, P.teal], [-.15, P.sun], [.2, P.dark], [.55, P.gold]].forEach(([x, c]) => { const m = cy(g, .36, .36, .16, c, x, .97, 0, 8); m.rotation.z = Math.PI / 2; }); rod(g, .06, P.steel, [-1.6, .16, 0], [1.6, .16, 0]).position.y = .58; for (const sx of [-1, 1]) { rod(g, .06, P.steel, [sx * 1.6, .58, 0], [sx * 1.6, 0, 0]); cy(g, .4, .4, .05, P.gold, sx * 1.6, 0, 0, 8, goldO); } };
  const led = (g, c) => { cy(g, .5, .5, .16, P.steel, 0, 0, 0, 8); cy(g, .4, .4, .5, c, 0, .16, 0, 8, { emissive: c, emissiveIntensity: .5 }); add(g, M(new THREE.IcosahedronGeometry(.4, 1), lamp(c, 2.2)), 0, .7, 0); };
  let placed = { chip: 0, cap: 0, res: 0, led: 0 };
  for (let i = 0; i < 700 && placed.chip + placed.cap + placed.res + placed.led < 78; i++) {
    const x = (hash(i * 1.37 + 5) - .5) * BW, z = (hash(i * 2.91 + 11) - .5) * BD, kind = hash(i * 5.3), g = G(); g.position.set(x, 0, z); g.rotation.y = Math.floor(hash(i * 9.1) * 4) * Math.PI / 2;
    if (kind < .2 && placed.chip < 14) { const w = 2.4 + Math.floor(hash(i) * 3) * .9, d = 1.8 + Math.floor(hash(i + 3) * 2) * .8; if (!free(x, z, w * .75)) continue; chip(g, w, d); taken.push([x, z, w * .75]); placed.chip++; }
    else if (kind < .45 && placed.cap < 18) { const r = .6 + hash(i + 1) * .5; if (!free(x, z, r)) continue; cap(g, r, 1.2 + hash(i + 2) * 1.4, [P.navy, P.teal, P.dark2][i % 3]); taken.push([x, z, r]); placed.cap++; }
    else if (kind < .75 && placed.res < 24) { if (!free(x, z, 1.7)) continue; resistor(g); taken.push([x, z, 1.7]); placed.res++; }
    else if (placed.led < 22) { if (!free(x, z, .6)) continue; led(g, [P.amber, P.data, P.green, P.amber][i % 4]); taken.push([x, z, .6]); placed.led++; }
    else continue;
    ST.add(g);
  }

  const baked = bake(ST);
  return {
    baked, placed,
    // stop 7: hide the stylised Ping box (and its glow light) while the real model stands on the pad
    setPingBox(on) { pingBox.forEach(o => { o.visible = on; }); botLight.visible = on; },
    pingPad: { x: LANDMARKS.chaibot.L[0], z: LANDMARKS.chaibot.L[1], rot: LANDMARKS.chaibot.rot },
    tick(t, dt, env) { for (const m of LAMPS) m.emissiveIntensity = m.userData.base * env.led; ANIM.forEach(f => f(t, dt, env)); },
  };
}
