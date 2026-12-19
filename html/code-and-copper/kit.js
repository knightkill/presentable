// Low-poly kit: flat-shaded materials, primitive helpers, mitred ribbons (traces), static-mesh baking.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const hash = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };

export const P = {
  // board
  laminate: '#05190F', mask: '#1C6A44', maskDark: '#165839', rim: '#4AA977', road: '#3A9A6B', thin: '#2A8158',
  gold: '#D9B25B', silk: '#F2EEE1', amber: '#FFBE54', data: '#AAD6E2', fault: '#F0483E',
  // props
  dark: '#2B3140', dark2: '#3E4658', steel: '#AEB4C2', white: '#F6F2E8', paper: '#FFFFFF',
  tan: '#E2C08E', tanDark: '#CDA873', wood: '#C9A27A', woodDark: '#A9825B', teal: '#2F9C95', sun: '#F7C45E',
  screen: '#12403A', green: '#7CF2A4', eink: '#E4E1D4', navy: '#1D3557', copper: '#E58A4A',
};

const MC = new Map();
export function mat(c, o = {}) {
  if (c && c.isMaterial) return c;
  const k = c + JSON.stringify(o);
  if (!MC.has(k)) MC.set(k, new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: .9, metalness: 0, ...o }));
  return MC.get(k);
}
// a unique (non-cached) emissive material, so it can be animated on its own
export const glowMat = (c, i = 2, base) => new THREE.MeshStandardMaterial({ color: base || c, emissive: c, emissiveIntensity: i, flatShading: true, roughness: .8 });
export const M = (g, m) => { const x = new THREE.Mesh(g, m); x.castShadow = true; x.receiveShadow = true; return x; };
export const G = () => new THREE.Group();
export const add = (g, m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); g.add(m); return m; };
export const bx = (g, w, h, d, c, x = 0, y = 0, z = 0, o) => add(g, M(new THREE.BoxGeometry(w, h, d), mat(c, o)), x, y + h / 2, z);   // y = bottom
export const cy = (g, rt, rb, h, c, x = 0, y = 0, z = 0, seg = 8, o) => add(g, M(new THREE.CylinderGeometry(rt, rb, h, seg), mat(c, o)), x, y + h / 2, z);
export const ic = (g, r, c, x = 0, y = 0, z = 0, det = 0, o) => add(g, M(new THREE.IcosahedronGeometry(r, det), mat(c, o)), x, y, z);
const UP = new THREE.Vector3(0, 1, 0);
export function rod(g, r, c, a, b, seg = 5, o) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const m = M(new THREE.CylinderGeometry(r, r, L, seg), mat(c, o)); m.position.copy(A).addScaledVector(d, .5);
  m.quaternion.setFromUnitVectors(UP, d.normalize()); g.add(m); return m;
}
export function tube(g, r, c, pts, seg = 16, o) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
  const m = M(new THREE.TubeGeometry(curve, seg, r, 5, false), mat(c, o)); g.add(m); return m;
}

// Mitred strip along a polyline. pts: [x, z] or [x, y, z]. Raised by h above each point's y. Returns non-indexed geometry (position only).
export function ribbonGeo(pts, w, h, closed = false) {
  const p = pts.map(q => q.length === 2 ? [q[0], 0, q[1]] : q), n = p.length, L = [], R = [];
  const dir = (a, b) => { const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
  for (let i = 0; i < n; i++) {
    const a = closed ? p[(i - 1 + n) % n] : p[Math.max(0, i - 1)], b = p[i], c = closed ? p[(i + 1) % n] : p[Math.min(n - 1, i + 1)];
    const d0 = (i === 0 && !closed) ? dir(b, c) : dir(a, b), d1 = (i === n - 1 && !closed) ? d0 : dir(b, c);
    const n0 = [d0[1], -d0[0]], n1 = [d1[1], -d1[0]];
    let mx = n0[0] + n1[0], mz = n0[1] + n1[1]; const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
    const s = (w / 2) / Math.max(.3, mx * n0[0] + mz * n0[1]);
    L.push([b[0] + mx * s, b[1], b[2] + mz * s]); R.push([b[0] - mx * s, b[1], b[2] - mz * s]);
  }
  const out = [];
  const tri = (a, b, c, wx, wy, wz) => {   // wind so the normal agrees with (wx, wy, wz)
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * wx + ny * wy + nz * wz < 0) out.push(...a, ...c, ...b); else out.push(...a, ...b, ...c);
  };
  const up = (q) => [q[0], q[1] + h, q[2]];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % n, l0 = L[i], l1 = L[j], r0 = R[i], r1 = R[j];
    tri(up(l0), up(r0), up(r1), 0, 1, 0); tri(up(l0), up(r1), up(l1), 0, 1, 0);
    const lx = l0[0] - r0[0], lz = l0[2] - r0[2];
    tri(l0, l1, up(l1), lx, 0, lz); tri(l0, up(l1), up(l0), lx, 0, lz);
    tri(r0, r1, up(r1), -lx, 0, -lz); tri(r0, up(r1), up(r0), -lx, 0, -lz);
  }
  if (!closed) for (const i of [0, n - 1]) {
    const j = i === 0 ? 1 : n - 2, wx = p[i][0] - p[j][0], wz = p[i][2] - p[j][2];
    tri(L[i], R[i], up(R[i]), wx, 0, wz); tri(L[i], up(R[i]), up(L[i]), wx, 0, wz);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); g.computeVertexNormals(); return g;
}
export const ribbon = (g, pts, w, h, c, closed, o) => { const m = M(ribbonGeo(pts, w, h, closed), mat(c, o)); g.add(m); return m; };
export const rectPts = (x, z, w, d) => [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]];

// Merge every static mesh under `root` into one mesh per material. Anything with userData.dyn (or under it) is left alone.
export function bake(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), buckets = new Map(), gone = [];
  const walk = (o) => {
    if (o.userData.dyn) return;
    if (o.isMesh && !o.isInstancedMesh) {
      const k = o.material.uuid + (o.castShadow ? 'c' : 'n') + (o.receiveShadow ? 'r' : 'n');
      let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const a of Object.keys(geo.attributes)) if (a !== 'position' && a !== 'normal') geo.deleteAttribute(a);
      geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      if (!buckets.has(k)) buckets.set(k, { mat: o.material, cast: o.castShadow, recv: o.receiveShadow, geos: [] });
      buckets.get(k).geos.push(geo); gone.push(o);
    }
    for (const c of [...o.children]) walk(c);
  };
  walk(root);
  gone.forEach(o => { if (o.children.length === 0) o.removeFromParent(); else { o.geometry = new THREE.BufferGeometry(); o.visible = true; o.isMesh = false; } });
  let n = 0;
  for (const b of buckets.values()) {
    const m = new THREE.Mesh(mergeGeometries(b.geos, false), b.mat); m.castShadow = b.cast; m.receiveShadow = b.recv; m.userData.dyn = true; root.add(m); n++;
  }
  return { merged: gone.length, into: n };
}
