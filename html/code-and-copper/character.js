// The walking figure: a human-proportioned, flat-shaded low-poly person with a procedural walk cycle and idle.
// Look comes from character-config.js. Adapted from the islands `person(pose)` figure (same pose names).
import * as THREE from 'three';
import { CHARACTER } from './character-config.js';
import { mat, M, G, add, bx, cy, ic } from './kit.js';

// a = right arm, b = left arm: [shoulderX, shoulderZ, elbowX, elbowZ]; legs [hipX, kneeX]. Negative X swings forward.
export const POSES = {
  stand: { a: [0, .09, -.12, 0], b: [0, -.09, -.12, 0] },
  walk: { a: [-.55, .08, -.5, 0], b: [.5, -.08, -.3, 0], la: [.45, .55], lb: [-.55, .15] },
  point: { a: [-.3, 1.25, -.1, 0], b: [0, -.1, -.15, 0] },
  hold: { a: [-.35, .05, -1.25, 0], b: [-.35, -.05, -1.25, 0] },
  lean: { a: [-.75, .1, -.5, 0], b: [-.75, -.1, -.5, 0], lean: .3 },
  press: { a: [-.95, 0, -.35, 0], b: [-.3, -.15, -.6, 0], lean: .22 },
  scratch: { a: [0, 2.5, 0, 1.6], b: [0, -.1, -.1, 0], headZ: -.14 },
  phone: { a: [-1.0, .05, -1.2, 0], b: [.1, -.3, 0, .6] },
  wave: { a: [0, 2.6, 0, .5], b: [0, -.1, -.12, 0] },
  sit: { a: [-.75, .05, -.75, 0], b: [-.75, -.05, -.75, 0], la: [-1.5, 1.5], lb: [-1.5, 1.5], drop: .42 },
};

export function makeCharacter(cfg = CHARACTER) {
  const C = { ...CHARACTER, ...cfg }, root = G(), g = G(); root.add(g);
  const B = C.build, skin = C.skinTone, shirt = C.shirtColor, tr = C.trousersColor;
  const HIP = .93, SH = 1.44;
  const legs = [], arms = [];
  for (const sx of [1, -1]) {
    const hip = G(); hip.position.set(sx * .09 * B, HIP, 0); g.add(hip);
    add(hip, M(new THREE.CylinderGeometry(.082 * B, .064 * B, .45, 6), mat(tr)), 0, -.215, 0);
    const knee = G(); knee.position.y = -.44; hip.add(knee);
    add(knee, M(new THREE.CylinderGeometry(.062 * B, .048 * B, .42, 6), mat(tr)), 0, -.2, 0);
    bx(knee, .1, .075, .25, C.shoeColor, 0, -.49, .05);
    legs.push({ hip, knee });
  }
  const up = G(); up.position.y = HIP; g.add(up);                       // everything above the hips leans from here
  bx(up, .31 * B, .17, .19, tr, 0, -.09, 0);                            // pelvis
  const chest = G(); up.add(chest);
  const torso = M(new THREE.CylinderGeometry(.245 * B, .19 * B, .47, 4), mat(shirt)); torso.scale.z = .6; torso.rotation.y = Math.PI / 4; add(chest, torso, 0, .29, 0);
  bx(chest, .34 * B, .07, .2, shirt, 0, .49, 0);                        // shoulder yoke
  if (C.shirtTrim) {                                                    // kurta-style border at the hem
    const hem = M(new THREE.CylinderGeometry(.2 * B, .2 * B, .045, 4), mat(C.shirtTrim)); hem.scale.z = .62; hem.rotation.y = Math.PI / 4; add(chest, hem, 0, .075, 0);
  }
  if (C.necklace) {                                                     // thin gold chain
    const ch = M(new THREE.TorusGeometry(.07, .006, 4, 12), mat(C.necklace, { metalness: .6, roughness: .4 })); ch.rotation.x = Math.PI / 2.4; add(chest, ch, 0, .5, .03);
  }
  if (C.shirtPrint) {                                                   // a hint of a block-print shirt: small flat motifs on the front
    for (const [x, y] of [[-.1, .42], [.05, .38], [-.03, .27], [.11, .25], [-.12, .16], [.03, .13]]) {
      const m = bx(chest, .045 * B, .045, .01, C.shirtPrint, x * B, y, .122); if (m) m.rotation.z = Math.PI / 4;
    }
  }
  cy(chest, .05, .055, .09, skin, 0, .55, 0, 6);                        // neck
  for (const sx of [1, -1]) {
    const sh = G(); sh.position.set(sx * .225 * B, SH - HIP + .05, 0); chest.add(sh);
    add(sh, M(new THREE.CylinderGeometry(.056 * B, .046 * B, .29, 5), mat(shirt)), 0, -.13, 0);
    if (C.shirtTrim) add(sh, M(new THREE.CylinderGeometry(.049 * B, .049 * B, .04, 5), mat(C.shirtTrim)), 0, -.26, 0);
    const el = G(); el.position.y = -.28; sh.add(el);
    add(el, M(new THREE.CylinderGeometry(.042 * B, .034 * B, .25, 5), mat(skin)), 0, -.12, 0);
    bx(el, .05, .09, .07, skin, 0, -.33, 0);
    arms.push({ sh, el });
  }
  const head = G(); head.position.set(0, .73, 0); head.scale.setScalar(C.headScale); chest.add(head);
  const skull = ic(head, .118, skin, 0, 0, 0, 1); skull.scale.set(.94, 1.12, 1);
  bx(head, .15, .07, .13, skin, 0, -.125, .015);                        // jaw
  bx(head, .03, .05, .035, skin, 0, -.035, .118);                       // nose
  for (const sx of [1, -1]) bx(head, .03, .06, .035, skin, sx * .112, -.045, 0);   // ears
  if (C.hairStyle !== 'none') {
    const h = ic(head, .125, C.hairColor, 0, .045, -.028, 1); h.scale.set(1.0, .95, 1.02);
    if (C.hairStyle === 'long') bx(head, .21, .24, .07, C.hairColor, 0, -.2, -.1);
  }
  if (C.beard === 'stubble') {
    // Moustache plus light stubble: a dark bar under the nose and a slightly darker jaw shell.
    bx(head, .075, .02, .02, C.hairColor, 0, -.068, .112);
    const st = ic(head, .1, C.stubbleColor || C.hairColor, 0, -.095, .02, 1, { transparent: true, opacity: C.beardDensity ?? .35 }); st.scale.set(1.08, .62, .9);
  } else if (C.beard) { const b = ic(head, .085, C.hairColor, 0, -.085, .045, 1); b.scale.set(1.05, .75, .85); }
  for (const sx of [1, -1]) bx(head, .022, .026, .012, C.shoeColor, sx * .045, -.012, .11);   // eyes
  if (C.glasses) {
    for (const sx of [1, -1]) { bx(head, .066, .052, .012, C.shoeColor, sx * .047, -.03, .118); bx(head, .046, .034, .008, '#CFE6EE', sx * .047, -.021, .123); }
    bx(head, .03, .012, .01, C.shoeColor, 0, -.004, .118);
  }
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
  root.scale.setScalar(C.height / 1.8);

  // ---- animation state: joint values damped toward targets ----
  const J = { ax: 0, az: .09, aex: -.12, aez: 0, bx: 0, bz: -.09, bex: -.12, bez: 0, lah: 0, lak: 0, lbh: 0, lbk: 0, lean: 0, headZ: 0, drop: 0, bob: 0 };
  const T = { ...J };
  let phase = 0, t = 0, pose = 'stand';
  const api = {
    group: root, config: C,
    setPose(p) { pose = POSES[p] ? p : 'stand'; },
    // speed in world units/s (0 = idle). Stride scales with height.
    update(dt, speed = 0) {
      t += dt;
      const moving = speed > .05;
      if (moving) {
        const run = Math.min(1, speed / 9);                              // 0 = stroll, 1 = jog
        phase += dt * (5.5 + 6.5 * run);
        const s = Math.sin(phase), c = Math.cos(phase), A = .5 + .4 * run;
        T.lah = -s * A; T.lak = .12 + (1.0 + .5 * run) * Math.max(0, c);
        T.lbh = s * A; T.lbk = .12 + (1.0 + .5 * run) * Math.max(0, -c);
        T.ax = s * (.55 + .35 * run); T.bx = -s * (.55 + .35 * run); T.az = .1; T.bz = -.1;
        T.aex = -.35 - .9 * run + Math.min(0, s) * .25; T.bex = -.35 - .9 * run + Math.min(0, -s) * .25; T.aez = T.bez = 0;
        T.lean = .06 + .16 * run; T.headZ = 0; T.drop = 0; T.bob = Math.abs(c) * (.035 + .04 * run);
      } else {
        const Q = POSES[pose], br = Math.sin(t * 1.7), sw = Math.sin(t * .8);
        T.ax = Q.a[0] + br * .015; T.az = Q.a[1] + br * .02; T.aex = Q.a[2]; T.aez = Q.a[3];
        T.bx = Q.b[0] - br * .015; T.bz = Q.b[1] - br * .02; T.bex = Q.b[2]; T.bez = Q.b[3];
        T.lah = Q.la ? Q.la[0] : 0; T.lak = Q.la ? Q.la[1] : 0; T.lbh = Q.lb ? Q.lb[0] : 0; T.lbk = Q.lb ? Q.lb[1] : 0;
        T.lean = (Q.lean || 0) + sw * .012; T.headZ = (Q.headZ || 0) + Math.sin(t * .47) * .03; T.drop = Q.drop || 0; T.bob = 0;
      }
      const k = 1 - Math.exp(-dt * (moving ? 22 : 9));
      for (const key in J) J[key] += (T[key] - J[key]) * k;
      arms[0].sh.rotation.set(J.ax, 0, J.az); arms[0].el.rotation.set(J.aex, 0, J.aez);
      arms[1].sh.rotation.set(J.bx, 0, J.bz); arms[1].el.rotation.set(J.bex, 0, J.bez);
      legs[0].hip.rotation.x = J.lah; legs[0].knee.rotation.x = J.lak;
      legs[1].hip.rotation.x = J.lbh; legs[1].knee.rotation.x = J.lbk;
      up.rotation.x = J.lean; head.rotation.z = J.headZ; head.rotation.y = moving ? 0 : Math.sin(t * .31) * .12;
      chest.scale.y = 1 + (moving ? 0 : Math.sin(t * 1.7) * .012);                 // breathing
      chest.rotation.y = moving ? -Math.sin(phase) * .12 : 0;                      // shoulders counter the hips
      g.rotation.z = moving ? 0 : Math.sin(t * .8) * .012;                         // idle sway
      g.position.y = J.bob - J.drop;
    },
  };
  api.update(0, 0);
  return api;
}
