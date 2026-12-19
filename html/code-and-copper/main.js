// Circuit-world presentation engine: one stop per slide; the character walks the trace roads between landmarks.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { buildWorld, LANDMARKS, makeRouter, samplePath } from './world.js';
import { makeCharacter } from './character.js';
import { makePing } from './ping-exploded.js';
import { P, glowMat } from './kit.js';

const $ = s => document.querySelector(s), DEG = Math.PI / 180, QS = new URLSearchParams(location.search);
// Hosted copy (any host but this laptop): no camera prompt, no live-event polling, no demo launcher.
const HOSTED = !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && QS.get('live') !== '1';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;

// ————— stations (stations.js: window.STATIONS = [...] or an ES module exporting default / STATIONS) —————
let RAW = window.STATIONS || window.stations;
if (!RAW) { try { const m = await import('./stations.js'); RAW = m.default || m.STATIONS || m.stations || Object.values(m).find(Array.isArray); } catch (e) { console.error('stations.js could not be loaded', e); } }
if (!Array.isArray(RAW) || !RAW.length) RAW = [{ id: 1, landmark: 'home', kind: 'title', kicker: 'stations.js is missing or empty', title: 'Circuit world', html: '', notes: '', act: 1 }];
const lmKey = s => { const k = String(s || '').toLowerCase().replace(/[^a-z]/g, ''); return k === 'bot' ? 'chaibot' : k; };
let lastLm = 'home';
const ACTS = [...new Set(RAW.map(s => s.act))];
const STATIONS = RAW.map((s, i) => {
  const k = lmKey(s.landmark); if (LANDMARKS[k]) lastLm = k; else if (s.landmark) console.warn('unknown landmark', s.landmark, 'at stop', i + 1);
  return { kind: 'card', side: 'right', html: '', title: '', kicker: '', notes: '', ...s, landmark: lastLm, n: i + 1, actT: ACTS.length > 1 ? ACTS.indexOf(s.act) / (ACTS.length - 1) : 0 };
});
for (const s of STATIONS) for (const m of String(s.html).matchAll(/<img[^>]+src="([^"]+)"/g)) { const im = new Image(); im.src = m[1]; }   // warm the image cache

// ————— renderer / scene —————
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('#stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#BFE0D6'); scene.fog = new THREE.Fog('#BFE0D6', 120, 420);
const camera = new THREE.PerspectiveCamera(30, 16 / 9, 1, 700);
const hemi = new THREE.HemisphereLight('#fff', '#2C6A4C', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff', 2.5); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .06; sun.shadow.radius = 2.5;
Object.assign(sun.shadow.camera, { left: -72, right: 72, top: 72, bottom: -72, near: 20, far: 320 }); scene.add(sun, sun.target);

const world = buildWorld(scene);
// Stop 7: Ping taken apart, a real model standing on the chaibot pad (hidden elsewhere).
const ping = makePing();
ping.group.position.set(world.pingPad.x, .06, world.pingPad.z); ping.group.rotation.y = world.pingPad.rot; ping.group.visible = false; scene.add(ping.group);
const route = makeRouter();
const hero = makeCharacter(); scene.add(hero.group);

// amber guide pulse: a short comet of beads running along the trace to the next stop
const pulseMat = glowMat(P.amber, 5, P.amber), beads = [];
for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.85, .12, .85), pulseMat); m.scale.setScalar(1 - i * .11); m.visible = false; scene.add(m); beads.push(m); }

// ————— cinematic mode (V toggles; ?cine=1 / ?cine=0 forces; remembered in this browser) —————
// No character: a signal pulse races along the trace to the next landmark and the camera chases it
// (a "glide"; a "crane" that rises over the board when the act changes). Cards at the same landmark
// get a small orbit instead of a static swap, the parked camera pushes in slowly, and number jumps
// dip to black instead of cutting. The walking mode stays the default.
let cine = QS.has('cine') ? QS.get('cine') !== '0' : (() => { try { return localStorage.getItem('cine') === '1'; } catch (_) { return false; } })();
const cometMat = glowMat(P.data, 7, P.data), comet = [];
for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, .16, 1.1), cometMat); m.scale.setScalar(1 - i * .055); m.visible = false; scene.add(m); comet.push(m); }
const cometLight = new THREE.PointLight(P.data, 0, 14, 1.6); scene.add(cometLight);
const CINE_ORBIT = 16;   // degrees each later card at the same landmark swings round, alternating sides

// ————— post-processing (Q toggles) —————
// Quality (Q toggles): 0 fast (no post-processing), 1 high (bloom, reflections, vignette and grain).
// Ambient occlusion (GTAO) was tried on 18 Dec and dropped: it blacked out the glowing screens at night.
let composer = null, bloom = null, finish = null, quality = QS.get('q') === '0' ? 0 : 1;
const QUALITY_NAMES = ['fast (post-processing off)', 'high (bloom, reflections, vignette)'];

// Studio reflections: a small room with bright panels, prefiltered into an environment map, so metal
// pads, gold traces and screens pick up highlights. Built once; its strength follows quality and night.
{
  const room = new THREE.Scene(), box = new THREE.BoxGeometry(1, 1, 1);
  const wall = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: '#5a5f66', side: THREE.BackSide })); wall.scale.set(30, 16, 30); room.add(wall);
  const panel = (x, y, z, sx, sy, sz, c) => { const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); m.scale.set(sx, sy, sz); room.add(m); };
  panel(0, 7.8, 0, 14, .2, 9, '#ffffff'); panel(-14.8, 3, 0, .2, 6, 12, '#ffe6c4'); panel(14.8, 4, -4, .2, 5, 7, '#cfe2ff'); panel(0, 3, -14.8, 10, 4, .2, '#ffffff');
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(room, .04).texture; pmrem.dispose();
}
// Vignette and a fine film grain, applied last, in display colours.
const FinishShader = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, vignette: { value: .32 }, grain: { value: .028 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float time, vignette, grain; varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + time * 7.13) * 43758.5453); }
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      vec2 d = vUv - .5; c.rgb *= 1. - vignette * smoothstep(.25, .85, dot(d, d) * 2.2);
      c.rgb += (hash(vUv * 1024.) - .5) * grain;
      gl_FragColor = c;
    }`,
};
function buildComposer() {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, rt); composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .45, .55, 1.2); composer.addPass(bloom); composer.addPass(new OutputPass());
  finish = new ShaderPass(FinishShader); composer.addPass(finish);
}
function resize() {
  const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, quality ? 1.5 : 1.25);
  renderer.setPixelRatio(pr); renderer.setSize(w, h);
  if (quality && !composer) buildComposer();
  if (composer) { composer.setPixelRatio(pr); composer.setSize(w, h); }
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ————— time of day (per act): day → dusk → night —————
const MOODS = [
  { bg: '#BFE0D6', hemiS: '#F2F8F4', hemiG: '#2C6A4C', hemiI: 1.05, sun: '#FFF0D2', sunI: 2.7, sunEl: 52, exp: 1.0, bloom: .38, led: 1.0, night: 0 },
  { bg: '#F2C79C', hemiS: '#F6DCC6', hemiG: '#3A5C48', hemiI: .85, sun: '#FFAE6B', sunI: 2.5, sunEl: 27, exp: 1.02, bloom: .55, led: 1.5, night: .35 },
  { bg: '#0B1C2A', hemiS: '#8FA2DC', hemiG: '#153F30', hemiI: .82, sun: '#B4C4F2', sunI: 1.35, sunEl: 46, exp: 1.08, bloom: .85, led: 2.3, night: 1 },
];
const mood = { t: 0, goal: 0 }, cA = new THREE.Color(), cB = new THREE.Color(), env = { night: 0, led: 1 };
const moodName = { day: 0, dusk: .5, night: 1 };
function applyMood(t) {
  const x = clamp(t, 0, 1) * (MOODS.length - 1), i = Math.min(MOODS.length - 2, Math.floor(x)), f = x - i, a = MOODS[i], b = MOODS[i + 1];
  const col = (k) => cA.set(a[k]).lerp(cB.set(b[k]), f), num = k => lerp(a[k], b[k], f);
  scene.background.copy(col('bg')); scene.fog.color.copy(scene.background);
  hemi.color.copy(col('hemiS')); hemi.groundColor.copy(col('hemiG')); hemi.intensity = num('hemiI');
  sun.color.copy(col('sun')); sun.intensity = num('sunI');
  const el = num('sunEl') * DEG, az = -38 * DEG; sun.position.set(Math.cos(el) * Math.sin(az) * 150, Math.sin(el) * 150, Math.cos(el) * Math.cos(az) * 150);
  renderer.toneMappingExposure = num('exp'); if (bloom) bloom.strength = num('bloom');
  env.night = num('night'); env.led = num('led');
  scene.environmentIntensity = quality ? lerp(.22, .06, env.night) : 0;   // tuned 18 Dec: higher washed out the colours
  document.body.style.background = '#' + scene.background.getHexString();
}

// ————— camera rig —————
let T = 0;
const cam = { x: 0, y: 0, z: 0, dist: 30, az: 30, el: 30 }, goal = { ...cam };
// In cinematic mode, the 2nd, 3rd… card in a row at one landmark swings the camera round a little,
// alternating sides, so a new card also means a new angle.
function orbitOffset(st) {
  if (!cine || st.kind === 'camera') return 0;
  let k = 0; for (let j = st.n - 2; j >= 0 && STATIONS[j].landmark === st.landmark; j--) k++;
  return k ? (k % 2 ? 1 : -1) * CINE_ORBIT : 0;
}
function frameFor(st) {
  if (st.kind === 'ping') return pingFrame(pingSt.on && STATIONS[cur] === st ? pingSt.i : (navBack ? PING_LAST : 0));
  const lm = LANDMARKS[st.landmark], c = st.camera || {};
  let dist = lm.dist, az = lm.az, el = lm.el, [x, y, z] = lm.focus;
  if (typeof c.distance === 'number') dist = c.distance; else if (c.distance === 'far') { dist = Math.min(105, Math.max(58, lm.dist * 2.4)); el += 9; } else if (c.distance === 'near') dist *= .7;
  if (typeof c.angle === 'number') az = c.angle; if (c.variant === 'other-side') az = lm.altAz ?? az - 78;
  az += orbitOffset(st);
  if (typeof c.elevation === 'number') el = c.elevation;
  // keep the subject clear of the card: slide the look-at point sideways, away from the card's side
  const sided = st.kind === 'card' || st.kind === 'big' || st.kind === 'title';
  if (sided && st.landmark !== 'lookout') {
    const wide = /class="cols"/.test(st.html) ? .24 : .19, s = (st.side === 'left' ? -1 : 1) * wide * 2 * dist * Math.tan(camera.fov * DEG / 2) * camera.aspect;
    x += Math.cos(az * DEG) * s; z += -Math.sin(az * DEG) * s;
  }
  if (c.offset) { x += c.offset[0] || 0; y += c.offset[1] || 0; z += c.offset[2] || 0; }
  return { x, y, z, dist, az, el };
}
let parkedAt = 0;
function placeCamera() {
  // Parked: walking mode breathes (a slow sway); cinematic mode pushes in by up to 4% over 25 s.
  const az = cam.az + (walk || cine ? 0 : Math.sin(T * .22) * 1.6);
  const dist = cam.dist * (cine && !walk ? 1 - .04 * clamp((T - parkedAt) / 25, 0, 1) : 1), ce = Math.cos(cam.el * DEG);
  camera.position.set(cam.x + dist * ce * Math.sin(az * DEG), cam.y + dist * Math.sin(cam.el * DEG), cam.z + dist * ce * Math.cos(az * DEG));
  camera.lookAt(cam.x, cam.y, cam.z);
}

// ————— navigation state —————
let cur = 0, walk = null, heroYaw = 0, heroYawGoal = 0, guide = null, guideFrom = 0, lastSpeed = 0;
const heroPos = new THREE.Vector3(), tmp = { pos: new THREE.Vector3(), dir: 0 };
const SP = k => LANDMARKS[k].S;
const restYaw = st => (frameFor(st).az - 22 * (st.side === 'left' ? 1 : -1)) * DEG;

function setGuide() {       // path from where the character is to the next different landmark
  let j = cur + 1; while (j < STATIONS.length && STATIONS[j].landmark === STATIONS[cur].landmark) j++;
  guide = j < STATIONS.length ? route(SP(STATIONS[cur].landmark), SP(STATIONS[j].landmark)) : null; guideFrom = 0;
}
function settle(i, cut) {
  cur = i; const st = STATIONS[i]; parkedAt = T + (cut ? 0 : 1.2);   // the push-in starts once the move has eased out
  Object.assign(goal, frameFor(st)); heroYawGoal = restYaw(st); hero.setPose(st.pose || 'stand');
  mood.goal = st.mood in moodName ? moodName[st.mood] : st.actT;
  if (cut) { Object.assign(cam, goal); heroPos.set(...SP(st.landmark)); heroYaw = heroYawGoal; mood.t = mood.goal; }
  setGuide(); showContent(st); history.replaceState(null, '', '#' + st.n);
}
// Cinematic number jumps: fade to black, jump while it's dark, fade back in.
let dipping = 0;
function dipTo(i) {
  const id = ++dipping, blank = $('#dip'); blank.classList.add('on');
  setTimeout(() => { if (id !== dipping) return; settle(i, true); blank.classList.remove('on'); }, 260);
}
function go(i, { cut = false, back = false } = {}) {
  i = clamp(i, 0, STATIONS.length - 1); navBack = back;
  if (walk) { const to = walk.to; walk = null; heroPos.set(...SP(STATIONS[to].landmark)); settle(to, false); Object.assign(cam, goal); if (to === i) return; }
  if (i === cur && !cut) return;
  const from = STATIONS[cur], to = STATIONS[i], path = cut || from.landmark === to.landmark ? null : route(SP(from.landmark), SP(to.landmark));
  if (!path) {
    hideContent();
    if (cut && cine) dipTo(i);
    else if (cut) settle(i, true);
    else { cur = i; setTimeout(() => { if (cur === i && !walk) settle(i, false); }, 200); }
    return;
  }
  hideContent();
  const dur = (cine ? clamp(path.len / 16, 1.6, 3.0) : clamp(path.len / 12, 1.5, 4.2)) * (back ? .75 : 1);
  walk = { path, t: 0, dur, to: i, toFrame: frameFor(to), az0: cam.az, el0: cam.el, dist0: cam.dist, crane: from.act !== to.act }; guide = path; mood.goal = to.mood in moodName ? moodName[to.mood] : to.actT;
  history.replaceState(null, '', '#' + to.n); hud();
}
const next = (o) => { if (!o?.cut && (stepBuild(+1) || stepChapter(+1) || stepPing(+1))) return; go((walk ? walk.to : cur) + (walk ? 0 : 1), o); };
const prev = (o) => { if (!o?.cut && (stepBuild(-1) || stepChapter(-1) || stepPing(-1))) return; go((walk ? walk.to : cur) - 1, { back: true, ...o }); };

// ————— overlays —————
const card = $('#card'), heroEl = $('#hero'), videoEl = $('#video'), camEl = $('#cam'), camVideo = $('#cam video');
let stream = null, camIdx = -1, camDevices = [], camRot = false, camMirror = false;
function hideContent() {
  card.classList.remove('on'); heroEl.classList.remove('on');
  if (typeof chapter !== 'undefined') { chapter = { st: null, v: null, i: 0, target: null }; showChapterTag(); }
  if (typeof pingSt !== 'undefined') stopPing();
  if (videoEl.classList.contains('on')) { videoEl.classList.remove('on'); videoEl.querySelectorAll('video').forEach(v => v.pause()); }
  if (camEl.classList.contains('on')) { camEl.classList.remove('on'); stopCam(); stopFlow(); }
  $('#stage').classList.remove('hidden');
}
function showContent(st) {
  hideContent(); hud(); notes();
  const k = st.kind;
  if (k === 'title' || k === 'act') {
    heroEl.className = (k === 'act' ? 'act' : st.side === 'right' ? 'right' : 'left');
    heroEl.querySelector('.kicker').textContent = st.kicker; heroEl.querySelector('h1').innerHTML = st.title; heroEl.querySelector('.sub').innerHTML = st.html;
    requestAnimationFrame(() => heroEl.classList.add('on'));
  } else if (k === 'video') {
    videoEl.innerHTML = /<video/i.test(st.html) ? st.html : `<video src="${st.video || st.src || ''}" autoplay muted loop playsinline></video>${st.html}`;
    videoEl.classList.add('on'); const v = videoEl.querySelector('video');
    if (v && st.chapters) startChapters(st, v);
    else if (v) { v.currentTime = 0; v.play().catch(() => {}); }
  } else if (k === 'ping') {
    startPing(st);
  } else if (k === 'camera' && HOSTED) {
    card.className = 'left';
    card.querySelector('.kicker').textContent = 'Live demo'; card.querySelector('h1').innerHTML = 'Ping, from above';
    card.querySelector('.body').innerHTML = '<img class="photo" src="assets/photos/ping-perfboard.jpg" alt=""><div class="steps"><div><b>In the room</b> This stop is a live camera on Ping. Claude Code asks a question, Ping beeps, and the joystick answers it.</div><div><b>Here</b> The live parts need the speaker\'s laptop, so this copy shows the photo instead.</div></div>';
    requestAnimationFrame(() => card.classList.add('on'));
  } else if (k === 'camera') {
    camEl.querySelector('.badge span').textContent = 'LIVE · ' + (st.title || 'ChaiBot, from above'); camEl.classList.add('on'); startCam(); startFlow();
    setTimeout(() => { if (camEl.classList.contains('on')) $('#stage').classList.add('hidden'); }, 400);
  } else {
    card.className = (st.side === 'left' ? 'left' : 'right') + (k === 'big' ? ' big' : '') + (st.wide || /class="cols"/.test(st.html) ? ' wide' : '');
    card.querySelector('.kicker').textContent = st.kicker; card.querySelector('h1').innerHTML = st.title; card.querySelector('.body').innerHTML = st.html;
    card.querySelectorAll('video').forEach(v => v.play().catch(() => {}));
    requestAnimationFrame(() => card.classList.add('on'));
  }
}
// live camera: prefers a device whose label matches osmo / dji / action
async function startCam(deviceId) {
  const msg = camEl.querySelector('.msg'); msg.textContent = '';
  try {
    stopCam();
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('camera needs http://localhost or https');
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { ...(deviceId ? { deviceId: { exact: deviceId } } : {}), width: { ideal: 1920 }, height: { ideal: 1080 } } });
    if (!camEl.classList.contains('on')) return stopCam();
    camDevices = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
    const active = stream.getVideoTracks()[0]?.getSettings().deviceId;
    if (!deviceId) { const pref = camDevices.find(d => /osmo|dji|action/i.test(d.label)); if (pref && pref.deviceId !== active) return startCam(pref.deviceId); }
    camIdx = Math.max(0, camDevices.findIndex(d => d.deviceId === (deviceId || active)));
    camVideo.srcObject = stream; camVideo.play().catch(() => {}); camStyle(); toast('Camera: ' + (camDevices[camIdx]?.label || 'default'));
  } catch (e) { msg.textContent = 'Camera not available: ' + e.message + '. Allow camera access, then press C.'; }
}
function stopCam() { if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } camVideo.srcObject = null; }
// ————— live stop: build the circuit up, start the demo session, then show it working —————
// On this stop "next" first reveals Ping's parts one at a time (on the camera, between the dots
// placed with L, and in the panel's own diagram, which works even if the camera moved), then
// goes live: S asks serve.py to open Terminal with Claude Code (nothing opens on its own),
// the Ping hook (tools/ping_ask.py) appends each step to live/ping-events.jsonl, read twice a
// second, and the wires in use light up. Pins: devhub-chai-round/firmware/control_unit/board_pins.h.
const flowEl = $('#pingFlow'), flowSteps = [...flowEl.querySelectorAll('li')];
const PART_OF_LABEL = { 'Screen (OLED)': 'oled', 'Joystick': 'joy', 'Beeper': 'beep', 'ESP32-C3': 'c3', 'USB to laptop': 'usb' };
const WIRE_TAGS = { usb: 'USB or Wi-Fi', oled: 'SDA 5 · SCL 6', joy: 'X 3 · Y 4 · SW 7', beep: 'pin 10 → Q1' };
const BUILD = [
  { title: 'Four parts and a cable', note: 'Let’s put it together, one piece at a time.' },
  { part: 'c3', title: 'ESP32-C3', note: 'The brain: runs the firmware and talks to the laptop.' },
  { part: 'usb', title: 'USB or Wi-Fi to the laptop', note: 'Power in over USB. Questions arrive as one line of text, over the cable or over Wi-Fi; answers go back the same way.' },
  { part: 'oled', title: 'Screen', note: 'I²C, two wires (pins 5 and 6): shows the question and the choices.' },
  { part: 'joy', title: 'Joystick', note: 'Two analogue axes (pins 3 and 4) and a push switch (pin 7).' },
  // hardware/README.md: the beeper draws up to 35 mA and is a coil, so it gets a transistor and a flyback diode.
  { part: 'beep', title: 'Beeper', note: 'A coil drawing up to 35 mA, so pin 10 switches it through transistor Q1.' },
  { live: true },
];
const LIVE_STEP = BUILD.length - 1;
// E hides everything recorded so far (say, the dry run), so the live view starts at "Waiting".
let flowTimer = null, flowText = '', flowSince = 0, buildStep = 0, navBack = false, flowEvents = [];
async function startDemo() {
  if (HOSTED) return;
  try {
    const r = await fetch('demo/start', { method: 'POST', headers: { 'X-Demo': '1' } });
    toast(r.ok ? 'Claude Code started in Terminal' : 'Demo session: ' + (await r.text()));
  } catch (e) { toast('Demo session: serve.py not running (' + e.message + ')'); }
}
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// What the live question is doing, and which parts of the circuit that uses right now.
function flowState(events) {
  events = events.filter(e => e.time >= flowSince);
  const ask = events.filter(e => e.event === 'ask').pop(), last = events[events.length - 1], t = Date.now() / 1000;
  const st = { lit: 0, now: -1, q: 'Waiting for Claude…', opts: [], chosen: -1, result: '', act: [] };
  if (last && (last.event === 'no_device' || last.event === 'port_busy' || last.event === 'skipped')) {
    st.q = esc(last.question); st.result = last.event === 'skipped' ? 'Multiple choice: the terminal asks instead' : 'Ping not reachable: the terminal asks instead';
  } else if (ask) {
    const end = events.find(e => e.id === ask.id && e.event !== 'ask');
    st.q = esc(ask.question); st.opts = ask.options || [];
    if (!end) {
      st.lit = 2; st.now = 2;
      // The question just came in (USB or Wi-Fi) and is on the screen; the beeper calls for ~2 s, then the joystick waits.
      st.act = t - ask.time < 2.5 ? ['usb', 'oled', 'beep'] : ['oled', 'joy'];
    } else if (end.event === 'answer' && end.index >= 0 && end.index < st.opts.length - 1) {
      st.lit = 4; st.chosen = end.index; st.result = (end.label === 'Deny' ? '✗ ' : '✓ ') + end.label + ' · ' + end.seconds + ' s';
      if (t - end.time < 3) st.act = ['joy', 'usb'];
    } else { st.lit = 3; st.result = 'Passed to the terminal'; if (end.index === st.opts.length - 1) st.chosen = end.index; }
  }
  return st;
}
function render() {
  const step = BUILD[buildStep], live = !!step.live, st = live ? flowState(flowEvents) : null;
  const built = new Set(BUILD.slice(1, buildStep + 1).map(b => b.part).filter(Boolean));
  const fresh = live ? null : step.part || null, act = new Set(st ? st.act : []);
  const key = [buildStep, labelMode, markerSeen(), JSON.stringify(camLabels), markerCorners && JSON.stringify(markerCorners), st && JSON.stringify(st)].join('|');
  if (key === flowText) return; flowText = key;
  flowEl.classList.toggle('live', live);
  flowEl.querySelector('.pfHead').textContent = live ? 'Live · what’s happening' : buildStep ? `How it’s built · ${buildStep} / ${LIVE_STEP - 1}` : 'How it’s built';
  flowEl.querySelector('.pfCaption b').textContent = step.title || '';
  flowEl.querySelector('.pfCaption span').textContent = step.note || '';
  flowEl.querySelectorAll('.pfDiagram [data-part]').forEach(el => {
    const k = el.dataset.part;
    el.classList.toggle('on', built.has(k)); el.classList.toggle('new', k === fresh); el.classList.toggle('act', act.has(k));
  });
  drawCircuitOnFeed(built, fresh, act);
  if (!st) return;
  flowSteps.forEach((li, i) => { li.classList.toggle('done', i < st.lit && i !== st.now); li.classList.toggle('now', i === st.now); });
  flowEl.querySelector('.pfQ').innerHTML = st.q;
  flowEl.querySelector('.pfOpts').innerHTML = st.opts.map((o, i) => `<span class="${i === st.chosen ? 'chosen' : ''}">${esc(o)}</span>`).join('');
  flowEl.querySelector('.pfResult').textContent = st.result;
}
// Wires from the ESP32-C3 dot to each built part's dot, with the pins on a tag halfway along.
// Positions are fractions of the screen, like the dots, so zoom and pan keep them lined up.
// Only drawn while the board marker is in view: without it a dot could sit on the wrong part.
function drawCircuitOnFeed(built, fresh, act) {
  const wires = $('#camWires'), tags = $('#camWireTags'), at = {}, tracked = markerSeen();
  for (const l of camLabels) if (l.board) at[PART_OF_LABEL[l.name]] = labelPos(l);
  let svg = '', html = '';
  if (!labelMode && tracked && at.c3 && built.has('c3')) {
    for (const k of ['usb', 'oled', 'joy', 'beep']) {
      if (!built.has(k) || !at[k]) continue;
      const a = at.c3, b = at[k], cls = (k === fresh ? ' new' : '') + (act.has(k) ? ' act' : '');
      const line = `x1="${a.x * 100}" y1="${a.y * 100}" x2="${b.x * 100}" y2="${b.y * 100}"`;
      svg += `<line class="under" ${line}/><line class="over${cls}" ${line}/>`;
      html += `<div class="camWireTag${cls}" style="left:${(a.x + b.x) * 50}%;top:${(a.y + b.y) * 50}%">${WIRE_TAGS[k]}</div>`;
    }
  }
  wires.innerHTML = svg; tags.innerHTML = html;
  camLabelsEl.querySelectorAll('.camLabel').forEach(d => {
    const k = PART_OF_LABEL[d.dataset.name];
    d.classList.toggle('off', !labelMode && (!tracked || !at[k] || !built.has(k))); d.classList.toggle('new', k === fresh); d.classList.toggle('act', act.has(k));
  });
}
// Returns true when the build-up used the key, so the slide stays put.
// Stepped video (a stop with "chapters": [[seconds, label], ...]): not a film that runs on its own.
// → plays on to the next chapter and holds there, ← jumps back one; past the last, → leaves the stop.
let chapter = { st: null, v: null, i: 0, target: null };
const chapterTag = document.createElement('div'); chapterTag.className = 'chapterTag'; videoEl.after(chapterTag);
function showChapterTag() {
  chapterTag.classList.remove('right');
  const { st, i } = chapter; if (!st) { chapterTag.classList.remove('on'); return; }
  chapterTag.innerHTML = `<span>${esc(st.title || st.kicker || '')} · ${i + 1} / ${st.chapters.length}</span><b>${esc(st.chapters[i][1])}</b>`;
  chapterTag.classList.add('on');
}
function holdAt(t) { const v = chapter.v; chapter.target = null; if (!v) return; v.pause(); v.currentTime = t; }   // v is null once the stop has been left
function startChapters(st, v) {
  chapter = { st, v, i: navBack ? st.chapters.length - 1 : 0, target: null };
  const go0 = () => holdAt(st.chapters[chapter.i][0]);
  if (v.readyState >= 1) go0(); else v.addEventListener('loadedmetadata', go0, { once: true });
  showChapterTag();
}
function watchChapter() {
  const c = chapter; if (c.target == null || !c.v || !c.st) return;
  if (c.v.currentTime >= c.target - .03 || c.v.ended) holdAt(c.target); else requestAnimationFrame(watchChapter);
}
function stepChapter(dir) {
  const c = chapter, st = STATIONS[cur];
  if (walk || !c.st || c.st !== st || !videoEl.classList.contains('on')) return false;
  if (c.target != null) { holdAt(c.target); return true; }   // pressed mid-move: finish this step at once
  const to = c.i + dir; if (to < 0 || to >= st.chapters.length) return false;
  c.i = to; showChapterTag();
  if (dir < 0) holdAt(st.chapters[to][0]);
  else { c.target = st.chapters[to][0]; c.v.play().catch(() => holdAt(c.target)); requestAnimationFrame(watchChapter); }
  return true;
}
function stepBuild(dir) {
  if (walk || HOSTED || STATIONS[cur].kind !== 'camera') return false;
  const to = buildStep + dir;
  if (to < 0 || to > LIVE_STEP) return false;
  buildStep = to; render();
  if (buildStep === LIVE_STEP) pollFlow();
  return true;
}
async function pollFlow() {
  if (BUILD[buildStep].live) {
    try {
      const r = await fetch('live/ping-events.jsonl', { cache: 'no-store' });
      const text = r.ok ? await r.text() : '';
      flowEvents = text.split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch (_) { return null; } }).filter(Boolean);
    } catch (_) { flowEvents = []; }
  }
  render();
}
function startFlow() {
  buildStep = navBack ? LIVE_STEP : 0; flowText = '';
  pollFlow(); clearInterval(flowTimer); flowTimer = setInterval(pollFlow, 500); startMarker();
}
function stopFlow() { clearInterval(flowTimer); flowTimer = null; stopMarker(); }
const camStyle = () => { camVideo.style.transform = `rotate(${camRot ? 180 : 0}deg) scaleX(${camMirror ? -1 : 1})`; };

// ————— live-camera zoom and part labels —————
// Zoom and labels share one stage, so a label stays on its part when zooming. Labels are
// stored as fractions of the screen in localStorage, placed before the talk with L + clicks.
const camStage = $('#camStage'), camLabelsEl = $('#camLabels'), camModeEl = $('#camMode');
const LABEL_NAMES = ['Screen (OLED)', 'Joystick', 'Beeper', 'ESP32-C3', 'USB to laptop'];
// Saved dots keep their stored names; this only changes what the dot says on screen.
const LABEL_SHOWN = { 'USB to laptop': 'USB or Wi-Fi to laptop' };
let zoom = 1, panX = 0, panY = 0, mouseX = innerWidth / 2, mouseY = innerHeight / 2, labelMode = false, dragging = null;
let camLabels = []; try { camLabels = JSON.parse(localStorage.getItem('pingLabels') || '[]'); } catch (_) { camLabels = []; }
const clampPan = () => { panX = Math.min(0, Math.max(innerWidth * (1 - zoom), panX)); panY = Math.min(0, Math.max(innerHeight * (1 - zoom), panY)); };
// --zoom lets the dots and tags shrink back, so they stay the same size on screen at any zoom.
const applyZoom = () => { clampPan(); camStage.style.transform = `translate(${panX}px, ${panY}px) scale(${zoom})`; camStage.style.setProperty('--zoom', zoom); };
function zoomAt(newZoom, x, y) {
  autoFrame = false;
  newZoom = Math.min(4, Math.max(1, newZoom));
  const sx = (x - panX) / zoom, sy = (y - panY) / zoom;   // the stage point under the cursor stays put
  zoom = newZoom; panX = x - sx * zoom; panY = y - sy * zoom; applyZoom();
}
const resetZoom = () => { zoom = 1; panX = 0; panY = 0; autoFrame = true; framed = null; pendingSince = 0; applyZoom(); frameBoard(); };
function drawCamLabels() {
  // Same dots as last time: only move them (this runs on every camera frame while tracking).
  const els = camLabelsEl.children;
  if (els.length === camLabels.length && camLabels.every((l, i) => els[i].dataset.name === l.name)) {
    camLabels.forEach((l, i) => { const at = labelPos(l); els[i].style.left = (at.x * 100) + '%'; els[i].style.top = (at.y * 100) + '%'; });
    return;
  }
  camLabelsEl.innerHTML = '';
  for (const l of camLabels) {
    const d = document.createElement('div'); d.className = 'camLabel'; d.dataset.name = l.name; const at = labelPos(l); d.style.left = (at.x * 100) + '%'; d.style.top = (at.y * 100) + '%';
    const dot = document.createElement('i'), tag = document.createElement('span'); tag.textContent = LABEL_SHOWN[l.name] || l.name; d.append(dot, tag); camLabelsEl.appendChild(d);
  }
}
const saveCamLabels = () => { try { localStorage.setItem('pingLabels', JSON.stringify(camLabels)); } catch (_) {} drawCamLabels(); flowText = ''; render(); };
function setLabelMode(on) {
  labelMode = on; flowText = ''; render();
  if (on) { zoom = 1; panX = 0; panY = 0; framed = null; applyZoom(); } else frameBoard();
  const anchor = markerSeen() ? 'marker found: labels follow the board' : 'no marker: labels stay put on screen';
  camModeEl.textContent = on ? `Click to place: ${LABEL_NAMES[camLabels.length] || 'done (press L)'} · ${anchor}` : '';
  camModeEl.classList.toggle('on', on);
}

// ————— board marker: keeps the dots on the parts when the camera or the board moves —————
// A printed ArUco marker (marker.html: ARUCO_MIP_36h12 id 7, js-aruco2) is stuck on the board.
// Its four corners give a homography from the marker's own square (0..1) to video pixels, so a
// label placed while the marker is in view is stored in board units and redrawn wherever the
// board is. While the marker is out of sight (a hand over it, the camera moved off) the dots and
// wires on the feed are hidden rather than left on a guess; the panel's diagram carries on. Labels
// placed with no marker in view are kept for the label editor but never shown in the build-up.
const MARKER_ID = 7;
const markerDetector = window.AR ? new AR.Detector({ dictionaryName: 'ARUCO_MIP_36h12' }) : null;
const detectCanvas = document.createElement('canvas'), detectCtx = detectCanvas.getContext('2d', { willReadFrequently: true });
let boardToVideo = null, markerCorners = null, markerSeenAt = 0, markerTimer = null, markerAnnounced = false;
const markerSeen = () => performance.now() - markerSeenAt < 1000;
// Unit square (0,0) (1,0) (1,1) (0,1) to the quad q[0..3] (Heckbert's square-to-quad mapping).
function squareToQuad(q) {
  const [p0, p1, p2, p3] = q, dx1 = p1.x - p2.x, dx2 = p3.x - p2.x, dy1 = p1.y - p2.y, dy2 = p3.y - p2.y;
  const sx = p0.x - p1.x + p2.x - p3.x, sy = p0.y - p1.y + p2.y - p3.y, den = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / den, h = (dx1 * sy - sx * dy1) / den;
  return [p1.x - p0.x + g * p1.x, p3.x - p0.x + h * p3.x, p0.x, p1.y - p0.y + g * p1.y, p3.y - p0.y + h * p3.y, p0.y, g, h, 1];
}
function invert3(m) {
  const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, det = a * A + b * B + c * C;
  return [A / det, (c * h - b * i) / det, (b * f - c * e) / det, B / det, (a * i - c * g) / det, (c * d - a * f) / det, C / det, (b * g - a * h) / det, (a * e - b * d) / det];
}
function project(m, x, y) { const w = m[6] * x + m[7] * y + m[8]; return { x: (m[0] * x + m[1] * y + m[2]) / w, y: (m[3] * x + m[4] * y + m[5]) / w }; }
// Video pixels <-> fractions of the camera stage, matching the CSS: object-fit contain, pinned to
// the top (so a half-screen window keeps the space below for the panel), then rotate / mirror.
function videoBox() {
  const W = innerWidth, H = innerHeight, vw = camVideo.videoWidth || 16, vh = camVideo.videoHeight || 9, s = Math.min(W / vw, H / vh);
  return { W, H, s, ox: (W - vw * s) / 2, oy: 0 };
}
function videoToStage(x, y) {
  const b = videoBox(); let sx = b.ox + x * b.s, sy = b.oy + y * b.s;
  if (camRot) { sx = b.W - sx; sy = b.H - sy; } if (camMirror) sx = b.W - sx;
  return { x: sx / b.W, y: sy / b.H };
}
function stageToVideo(fx, fy) {
  const b = videoBox(); let sx = fx * b.W, sy = fy * b.H;
  if (camMirror) sx = b.W - sx; if (camRot) { sx = b.W - sx; sy = b.H - sy; }
  return { x: (sx - b.ox) / b.s, y: (sy - b.oy) / b.s };
}
function labelPos(l) {
  if (l.board && boardToVideo) { const v = project(boardToVideo, l.board.u, l.board.v); return videoToStage(v.x, v.y); }
  return { x: l.x, y: l.y };
}
// Counters for the D readout (and tests): detections tried and found, time spent, farthest dot's path.
const markerStats = window.markerStats = { tries: 0, hits: 0, ms: 0, far: [] };
const fullCanvas = document.createElement('canvas'), fullCtx = fullCanvas.getContext('2d', { willReadFrequently: true });
// Search: a window around the last sighting at full resolution (more pixels per cell, a fraction
// of the work), else the whole frame at FULL_SEARCH_WIDTH.
const FULL_SEARCH_WIDTH = 1280, WINDOW_MARGIN = 1.2;   // window = marker box grown by 1.2 marker widths each way
function findMarker() {
  const vw = camVideo.videoWidth, vh = camVideo.videoHeight;
  // Copies only the part of the frame that is needed, at full resolution.
  const grab = (x0, y0, w, h) => {
    if (fullCanvas.width < w || fullCanvas.height < h) { fullCanvas.width = Math.max(w, fullCanvas.width); fullCanvas.height = Math.max(h, fullCanvas.height); }
    fullCtx.drawImage(camVideo, x0, y0, w, h, 0, 0, w, h); return fullCtx.getImageData(0, 0, w, h);
  };
  if (markerCorners && performance.now() - markerSeenAt < 600) {
    const xs = markerCorners.map(c => c.x), ys = markerCorners.map(c => c.y), side = Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys);
    const x0 = Math.max(0, Math.floor(Math.min(...xs) - side * WINDOW_MARGIN)), y0 = Math.max(0, Math.floor(Math.min(...ys) - side * WINDOW_MARGIN));
    const x1 = Math.min(vw, Math.ceil(Math.max(...xs) + side * WINDOW_MARGIN)), y1 = Math.min(vh, Math.ceil(Math.max(...ys) + side * WINDOW_MARGIN));
    const img = grab(x0, y0, x1 - x0, y1 - y0);
    const m = markerDetector.detect(img).find(m => m.id === MARKER_ID);
    if (m) return { img, ox: x0, oy: y0, corners: m.corners.map(p => ({ x: p.x + x0, y: p.y + y0 })) };
  }
  const scale = Math.min(1, FULL_SEARCH_WIDTH / vw), w = Math.round(vw * scale), h = Math.round(vh * scale);
  if (detectCanvas.width !== w || detectCanvas.height !== h) { detectCanvas.width = w; detectCanvas.height = h; }
  detectCtx.drawImage(camVideo, 0, 0, w, h);
  const m = markerDetector.detect(detectCtx.getImageData(0, 0, w, h)).find(m => m.id === MARKER_ID);
  if (!m) return null;
  const corners = m.corners.map(p => ({ x: p.x / scale, y: p.y / scale }));
  const xs = corners.map(c => c.x), ys = corners.map(c => c.y), pad = 12;
  const x0 = Math.max(0, Math.floor(Math.min(...xs) - pad)), y0 = Math.max(0, Math.floor(Math.min(...ys) - pad));
  const img = grab(x0, y0, Math.min(vw, Math.ceil(Math.max(...xs) + pad)) - x0, Math.min(vh, Math.ceil(Math.max(...ys) + pad)) - y0);
  return { img, ox: x0, oy: y0, corners };
}
// Sub-pixel corners: the detector's corners are whole pixels on the outline of a thresholded blob,
// and any error there is multiplied for parts several marker widths away. Instead, along each side
// sample the brightness across the edge, take the steepest point (refined with a parabola), fit a
// straight line to those points, and intersect neighbouring sides.
function refineCorners(found) {
  const { img, ox, oy, corners } = found, W = img.width, H = img.height, d = img.data;
  const lum = (x, y) => {   // bilinear brightness at a sub-pixel point of the window
    x -= ox; y -= oy; const xi = Math.floor(x), yi = Math.floor(y);
    if (xi < 0 || yi < 0 || xi + 1 >= W || yi + 1 >= H) return NaN;
    const fx = x - xi, fy = y - yi, at = (X, Y) => { const i = (Y * W + X) * 4; return d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114; };
    return (at(xi, yi) * (1 - fx) + at(xi + 1, yi) * fx) * (1 - fy) + (at(xi, yi + 1) * (1 - fx) + at(xi + 1, yi + 1) * fx) * fy;
  };
  const lines = [];
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4], len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len < 8) return corners;
    const tx = (b.x - a.x) / len, ty = (b.y - a.y) / len, nx = -ty, ny = tx, reach = Math.max(3, len / 12), pts = [];
    for (let k = 1; k < 16; k++) {
      const t = .15 + .7 * k / 16, cx = a.x + (b.x - a.x) * t, cy = a.y + (b.y - a.y) * t;
      const prof = [];   // brightness across the edge, every half pixel
      for (let s = -reach; s <= reach + 1e-9; s += .5) prof.push(lum(cx + nx * s, cy + ny * s));
      if (prof.some(Number.isNaN)) continue;
      const grad = prof.map((_, j) => j > 0 && j < prof.length - 1 ? Math.abs(prof[j + 1] - prof[j - 1]) : 0);
      let bestS = 1; for (let j = 2; j < grad.length - 1; j++) if (grad[j] > grad[bestS]) bestS = j;
      if (grad[bestS] < 20 || bestS < 2 || bestS > grad.length - 3) continue;   // too faint, or at the end of the search
      // Peak of the parabola through the three gradient samples around the steepest one.
      const g0 = grad[bestS - 1], g1 = grad[bestS], g2 = grad[bestS + 1], den = g0 - 2 * g1 + g2;
      const off = den < 0 ? Math.max(-.5, Math.min(.5, .5 * (g0 - g2) / den)) : 0;
      const sAt = -reach + (bestS + off) * .5;
      pts.push({ x: cx + nx * sAt, y: cy + ny * sAt });
    }
    if (pts.length < 6) return corners;
    // Least-squares line through the points (direction from the covariance), as point + direction.
    const mx = pts.reduce((s, p) => s + p.x, 0) / pts.length, my = pts.reduce((s, p) => s + p.y, 0) / pts.length;
    let sxx = 0, sxy = 0, syy = 0; for (const p of pts) { sxx += (p.x - mx) ** 2; sxy += (p.x - mx) * (p.y - my); syy += (p.y - my) ** 2; }
    const ang = .5 * Math.atan2(2 * sxy, sxx - syy);
    lines.push({ x: mx, y: my, dx: Math.cos(ang), dy: Math.sin(ang) });
  }
  const meet = (l1, l2) => {
    const den = l1.dx * l2.dy - l1.dy * l2.dx; if (Math.abs(den) < 1e-6) return null;
    const t = ((l2.x - l1.x) * l2.dy - (l2.y - l1.y) * l2.dx) / den; return { x: l1.x + l1.dx * t, y: l1.y + l1.dy * t };
  };
  // Corner i sits where side i-1 (ending at it) meets side i (starting from it).
  const out = corners.map((c, i) => meet(lines[(i + 3) % 4], lines[i]));
  if (out.some((p, i) => !p || Math.hypot(p.x - corners[i].x, p.y - corners[i].y) > 6)) return corners;   // refinement went astray
  return out;
}
// Steadying for a hand-held camera. The marker's corners are split into centre, size, angle and
// shape (the perspective left over). The centre really moves every frame, so it follows quickly.
// Size, angle and shape barely change in real life but carry most of the detector's noise, and a
// dot several marker widths away magnifies them (that was the shaking and "zooming" dots), so
// they are damped hard unless the change is big enough to be real. Each threshold sits above the
// noise of a ~70 px marker; a simulation (±1 px corner noise, hand sway) cut the far dot's
// frame-to-frame shake from ~199 px to ~2 px rms.
let markerPose = null;
function quadPose(q) {
  const cx = (q[0].x + q[1].x + q[2].x + q[3].x) / 4, cy = (q[0].y + q[1].y + q[2].y + q[3].y) / 4;
  const a = Math.atan2((q[1].y - q[0].y) + (q[2].y - q[3].y), (q[1].x - q[0].x) + (q[2].x - q[3].x));
  const s = Math.sqrt(Math.abs((q[2].x - q[0].x) * (q[3].y - q[1].y) - (q[3].x - q[1].x) * (q[2].y - q[0].y)) / 2);
  const cos = Math.cos(-a), sin = Math.sin(-a);
  const shape = q.map(p => { const dx = (p.x - cx) / s, dy = (p.y - cy) / s; return { x: dx * cos - dy * sin, y: dx * sin + dy * cos }; });
  return { cx, cy, s, a, shape };
}
function poseQuad(p) {
  const cos = Math.cos(p.a), sin = Math.sin(p.a);
  return p.shape.map(q => ({ x: p.cx + (q.x * cos - q.y * sin) * p.s, y: p.cy + (q.x * sin + q.y * cos) * p.s }));
}
const ramp = (v, lo, hi, kMin) => Math.min(1, Math.max(kMin, (v - lo) / (hi - lo)));
function steadyPose(prev, now) {
  const kc = ramp(Math.hypot(now.cx - prev.cx, now.cy - prev.cy) / prev.s, .01, .08, .4);   // in marker widths
  let da = now.a - prev.a; da = Math.atan2(Math.sin(da), Math.cos(da));
  const ka = ramp(Math.abs(da), .04, .2, .02), ks = ramp(Math.abs(now.s / prev.s - 1), .04, .2, .02);
  const kq = ramp(Math.max(...now.shape.map((q, i) => Math.hypot(q.x - prev.shape[i].x, q.y - prev.shape[i].y))), .05, .3, .01);
  return {
    cx: prev.cx + (now.cx - prev.cx) * kc, cy: prev.cy + (now.cy - prev.cy) * kc,
    s: prev.s * Math.pow(now.s / prev.s, ks), a: prev.a + da * ka,
    shape: prev.shape.map((q, i) => ({ x: q.x + (now.shape[i].x - q.x) * kq, y: q.y + (now.shape[i].y - q.y) * kq })),
  };
}
function detectMarker() {
  if (!markerDetector || camVideo.readyState < 2 || !camVideo.videoWidth) { render(); return; }
  const t0 = performance.now(); markerStats.tries++;
  const found = findMarker();
  if (!found) { markerStats.ms += performance.now() - t0; render(); return; }   // render() hides the overlay once the marker has been gone for a second
  const corners = refineCorners(found);
  markerStats.ms += performance.now() - t0; markerStats.hits++;
  const pose = quadPose(corners);
  markerPose = markerPose && performance.now() - markerSeenAt < 1000 ? steadyPose(markerPose, pose) : pose;
  markerCorners = poseQuad(markerPose);
  boardToVideo = squareToQuad(markerCorners); markerSeenAt = performance.now();
  const usb = camLabels.find(l => l.name === 'USB to laptop' && l.board); if (usb) markerStats.far.push(project(boardToVideo, usb.board.u, usb.board.v));
  if (!markerAnnounced) { markerAnnounced = true; toast('Board marker found'); }
  drawCamLabels(); flowText = ''; render(); frameBoard();
}
// Fill the view with the board: the box around the marker and the placed dots, plus a margin,
// fitted above the panel. Stops while the presenter zooms by hand (Esc hands it back).
// Tuned for a hand-held camera: the zoom is set once and only changes when the board stays a
// clearly different size for over a second; the pan only follows a drift that lasts, and auto
// zoom stops at 2.5x because every hand tremor is magnified by the zoom.
let autoFrame = true, framed = null, pendingSince = 0;
const AUTO_ZOOM_MAX = 2.5, ZOOM_CHANGE = .35, PAN_CHANGE = .12, SETTLE_MS = 2000, PAN_SETTLE_MS = 1200;
function frameBoard() {
  if (!autoFrame || labelMode || !boardToVideo || !markerCorners) return;
  const pts = markerCorners.map(c => videoToStage(c.x, c.y)).concat(camLabels.filter(l => l.board).map(labelPos));
  if (pts.length < 6) return;   // the marker alone is too little to frame on
  const W = innerWidth, panelTop = flowEl.classList.contains('hidden') ? innerHeight : flowEl.getBoundingClientRect().top;
  const H = Math.max(innerHeight * .5, panelTop - 12);
  let x0 = Math.min(...pts.map(p => p.x)) * W, x1 = Math.max(...pts.map(p => p.x)) * W, y0 = Math.min(...pts.map(p => p.y)) * innerHeight, y1 = Math.max(...pts.map(p => p.y)) * innerHeight;
  const pad = Math.max(x1 - x0, y1 - y0) * .18; x0 -= pad; x1 += pad; y0 -= pad; y1 += pad;
  const fitZ = Math.min(AUTO_ZOOM_MAX, Math.max(1, Math.min(W / (x1 - x0), H / (y1 - y0))));
  // Keep the current zoom unless the board's size has clearly changed; then a small wobble never zooms.
  const zoomOff = framed && Math.abs(fitZ / framed.z - 1) >= ZOOM_CHANGE;
  const z = !framed || zoomOff ? fitZ : framed.z;
  const target = { z, x: W / 2 - (x0 + x1) / 2 * z, y: H / 2 - (y0 + y1) / 2 * z };
  const panOff = framed && Math.hypot(target.x - framed.x, target.y - framed.y) >= W * PAN_CHANGE;
  if (framed && !zoomOff && !panOff) { pendingSince = 0; return; }
  // A change must last before the view follows it: a shake comes back on its own.
  const now = performance.now();
  if (framed) { if (!pendingSince) pendingSince = now; if (now - pendingSince < (zoomOff ? SETTLE_MS : PAN_SETTLE_MS)) return; }
  pendingSince = 0;
  framed = target; zoom = target.z; panX = target.x; panY = target.y; applyZoom();
}
// Dots are placed in pixels worked out from the window size, so a resize redraws and re-frames them.
addEventListener('resize', () => { drawCamLabels(); flowText = ''; framed = null; if (STATIONS[cur].kind === 'camera') { render(); frameBoard(); } });
// D on the LIVE stop: a small readout of how the tracking is doing, refreshed twice a second.
const markerInfo = document.createElement('div'); markerInfo.id = 'markerInfo'; camEl.appendChild(markerInfo);
let markerInfoTimer = null, markerInfoLast = null;
function toggleMarkerInfo() {
  if (markerInfoTimer) { clearInterval(markerInfoTimer); markerInfoTimer = null; markerInfo.classList.remove('on'); return; }
  markerInfoLast = { ...markerStats, t: performance.now() }; markerInfo.classList.add('on');
  markerInfoTimer = setInterval(() => {
    const now = performance.now(), dt = (now - markerInfoLast.t) / 1000, tries = markerStats.tries - markerInfoLast.tries, hits = markerStats.hits - markerInfoLast.hits;
    const ms = tries ? (markerStats.ms - markerInfoLast.ms) / tries : 0;
    markerInfo.textContent = `marker ${markerSeen() ? 'seen' : 'NOT seen'} · ${(hits / dt).toFixed(0)}/${(tries / dt).toFixed(0)} per s found · ${ms.toFixed(1)} ms each`;
    markerInfoLast = { ...markerStats, t: now };
  }, 500);
}
// On every new camera frame where the browser can say so (requestVideoFrameCallback), else 15 times a second.
let markerRunning = false;
function startMarker() {
  stopMarker(); if (!markerDetector) return; markerRunning = true;
  if (camVideo.requestVideoFrameCallback) { const tick = () => { if (!markerRunning) return; detectMarker(); camVideo.requestVideoFrameCallback(tick); }; camVideo.requestVideoFrameCallback(tick); }
  else markerTimer = setInterval(detectMarker, 66);
}
function stopMarker() { markerRunning = false; clearInterval(markerTimer); markerTimer = null; }
drawCamLabels();
camEl.addEventListener('mousemove', e => { mouseX = e.clientX; mouseY = e.clientY; if (dragging) { panX = dragging.px + e.clientX - dragging.x; panY = dragging.py + e.clientY - dragging.y; applyZoom(); } });
camEl.addEventListener('wheel', e => { e.preventDefault(); zoomAt(zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY); }, { passive: false });
camEl.addEventListener('mousedown', e => {
  if (labelMode) {
    if (camLabels.length < LABEL_NAMES.length) {
      const fx = (e.clientX - panX) / zoom / innerWidth, fy = (e.clientY - panY) / zoom / innerHeight, label = { name: LABEL_NAMES[camLabels.length], x: fx, y: fy };
      if (boardToVideo && markerSeen()) { const v = stageToVideo(fx, fy), b = project(invert3(boardToVideo), v.x, v.y); label.board = { u: b.x, v: b.y }; }
      camLabels.push(label);
      saveCamLabels(); setLabelMode(true);
    }
    return;
  }
  if (zoom > 1) { dragging = { x: e.clientX, y: e.clientY, px: panX, py: panY }; camStage.classList.add('dragging'); }
});
addEventListener('mouseup', () => { dragging = null; camStage.classList.remove('dragging'); });
function hud() { const st = STATIONS[walk ? walk.to : cur]; $('#hud').textContent = (numBuf ? 'go to ' + numBuf + '⏎   ' : '') + st.n + ' / ' + STATIONS.length + (showFps ? '   ' + fps.toFixed(0) + ' fps' : ''); }
function notes() { const st = STATIONS[cur], nx = STATIONS[cur + 1]; $('#notes .nh').textContent = st.n + '. ' + (st.title || st.kind); $('#notes .nb').textContent = st.notes || '(no notes)'; $('#notes .nn').textContent = nx ? 'Next: ' + (nx.title || nx.kind) + ' @ ' + nx.landmark : 'Last stop'; }
let toastT; function toast(s) { const t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 1600); }

// ————— keys —————
let numBuf = '', showFps = QS.has('fps'), fps = 0;
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key, onCam = STATIONS[cur].kind === 'camera' && !walk;
  if (/^[0-9]$/.test(k)) { numBuf = (numBuf + k).slice(-3); hud(); e.preventDefault(); return; }
  if (k === 'Enter') { if (numBuf) { const n = +numBuf; numBuf = ''; if (n >= 1 && n <= STATIONS.length) go(n - 1, { cut: true }); hud(); } e.preventDefault(); return; }
  if (k === 'Escape' && onCam) { resetZoom(); setLabelMode(false); }
  if (k === 'Escape' || k === 'Backspace') { numBuf = ''; $('#help').classList.remove('on'); hud(); return; }
  numBuf = '';
  if (k === 'ArrowRight' || k === ' ' || k === 'PageDown' || k === 'ArrowDown') { next({ cut: e.shiftKey }); e.preventDefault(); }
  else if (k === 'ArrowLeft' || k === 'PageUp' || k === 'ArrowUp') { prev({ cut: e.shiftKey }); e.preventDefault(); }
  else if (k === 'Home') go(0, { cut: true }); else if (k === 'End') go(STATIONS.length - 1, { cut: true });
  else if (k === 'f' || k === 'F') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); }
  else if (k === 'b' || k === 'B' || k === '.') $('#blank').classList.toggle('on');
  else if (k === 'v' || k === 'V') {
    cine = !cine; try { localStorage.setItem('cine', cine ? '1' : '0'); } catch (_) {}
    if (!walk) { Object.assign(goal, frameFor(STATIONS[cur])); parkedAt = T; }
    toast(cine ? 'Cinematic: signal pulse, camera moves' : 'Walking: the character');
  }
  else if (k === 'n' || k === 'N') $('#notes').classList.toggle('on');
  else if (k === 'q' || k === 'Q') { quality = quality ? 0 : 1; resize(); applyMood(mood.t); toast('Quality: ' + QUALITY_NAMES[quality]); }
  else if (k === 'p' || k === 'P') { showFps = !showFps; hud(); }
  else if (k === 'h' || k === 'H' || k === '?') $('#help').classList.toggle('on');
  else if (onCam && (k === 'c' || k === 'C')) { if (camDevices.length) startCam(camDevices[(camIdx + 1) % camDevices.length].deviceId); else startCam(); }
  else if (onCam && (k === 'r' || k === 'R')) { camRot = !camRot; camStyle(); }
  else if (onCam && (k === 'm' || k === 'M')) { camMirror = !camMirror; camStyle(); }
  else if (onCam && (k === 'z' || k === 'Z')) { if (zoom >= 3) resetZoom(); else zoomAt(zoom < 2 ? 2 : 3, mouseX, mouseY); }
  else if (onCam && k === 'L') { camLabels = []; saveCamLabels(); setLabelMode(false); toast('Part labels cleared'); }
  else if (onCam && k === 'l') setLabelMode(!labelMode);
  else if (onCam && (k === 'k' || k === 'K')) camLabelsEl.classList.toggle('hidden');
  else if (onCam && (k === 'o' || k === 'O')) flowEl.classList.toggle('hidden');
  else if (onCam && (k === 's' || k === 'S')) startDemo();
  else if (onCam && (k === 'd' || k === 'D')) toggleMarkerInfo();
  else if (onCam && (k === 'e' || k === 'E')) { flowSince = Date.now() / 1000; flowText = ''; pollFlow(); toast('Live question cleared'); }
});
// Touch and mouse: tap the right side for next, the left side for back; swipes work too.
let tapX = null, tapY = null;
addEventListener('pointerdown', e => { tapX = e.clientX; tapY = e.clientY; });
addEventListener('pointerup', e => {
  if (tapX === null || e.target.closest('a, button, input, textarea, #cam')) { tapX = null; return; }
  const dx = e.clientX - tapX, dy = e.clientY - tapY; tapX = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { if (dx < 0) next(); else prev(); return; }
  if (Math.abs(dx) < 12 && Math.abs(dy) < 12) { if (e.clientX > innerWidth * 0.4) next(); else prev(); }
});
addEventListener('hashchange', () => { const n = parseInt(location.hash.slice(1), 10); if (n >= 1 && n <= STATIONS.length && n - 1 !== (walk ? walk.to : cur)) go(n - 1, { cut: true }); });

// ————— loop —————
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const dampAng = (a, b, k, dt) => { let d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * (1 - Math.exp(-k * dt)); };
let last = performance.now(), fpsN = 0, fpsT = 0;
// ————— stop 7: Ping taken apart, stepped with →/← —————
// Six steps (stations.js "steps"): assembled, apart, the C3, screen + joystick, beeper + helpers,
// closed. → animates to the next step (layers ease over PING_DUR; the camera follows through the
// usual goal/cam damping), ← goes back one, past the last → walks on to stop 8, and arriving
// backwards lands on the last step. Labels are HTML leaders projected from the parts every frame.
const PING_EXPLODE = [0, 1, 1, 1, 1, 1, 1, 0], PING_LAST = PING_EXPLODE.length - 1, PING_DUR = 1.3;
const pingSt = { on: false, i: 0, e0: 0, e1: 0, t: 1, since: 0 };
const pingMid = (names, e) => { const v = new THREE.Vector3(); names.forEach(n => v.add(ping.anchor(n, e))); return v.multiplyScalar(1 / names.length); };
function pingFrame(i) {
  const pad = ping.group.position, at = (o, dist, az, el) => ({ x: o.x, y: o.y, z: o.z, dist, az, el });
  let f;
  switch (i) {
    case 0: f = at({ x: pad.x + 1, y: 1.6, z: pad.z }, 33, 20, 30); break;
    case 1: f = at({ x: pad.x + 1, y: 7.5, z: pad.z }, 42, 32, 20); break;
    case 2: f = at(ping.anchor('board', 1), 24, 22, 42); break;
    case 3: f = at(ping.anchor('c3', 1), 12, -35, 10); break;
    case 4: f = at(ping.anchor('oled', 1), 16, 18, 34); break;
    case 5: { const m = ping.anchor('joy', 1); m.y -= 4; f = at(m, 27, 30, 26); break; }
    case 6: f = at(pingMid(['q1', 'beep', 'r1', 'd1'], 1), 14, 22, 14); break;
    default: f = at({ x: pad.x + 2, y: 1.6, z: pad.z }, 34, 38, 32);
  }
  // a hero's card sits on the left: slide the look-at point left so the part shows on the right
  const c = pingCard(i);
  if (c) {
    const sh = -(c.wide ? .24 : .19) * 2 * f.dist * Math.tan(camera.fov * DEG / 2) * camera.aspect;
    f.x += Math.cos(f.az * DEG) * sh; f.z += -Math.sin(f.az * DEG) * sh;
  }
  return f;
}
function pingCard(i) { const st = STATIONS.find(s => s.kind === 'ping'); return (st && st.stepCards && st.stepCards[i]) || null; }
const PING_LABELS = {
  2: [['board', '01', 'Perfboard', 'holes 2.54 mm apart · 1.6 mm thick', 'r']],
  3: [['c3', '02', 'ESP32-C3 Super Mini', '₹300 · USB-C · Wi-Fi', 'r', 'assets/photos/ping-c3.jpg']],
  4: [['oled', '03', 'OLED screen', '128 × 64 · I²C · GPIO 5 / 6 · ₹250', 'r']],
  5: [['joy', '04', 'Joystick', 'GPIO 3 / 4 · press 7 · ₹99', 'r']],
  6: [['beep', '05', 'Beeper', 'a coil · up to 35 mA', 'r'], ['q1', '06', 'Q1 BC547', 'switches it · GPIO 10', 'r'],
      ['r1', '07', 'R1 1 kΩ', 'limits the base current', 'r'], ['d1', '08', 'D1 1N4148', "absorbs the coil's spike", 'r']],
};
const pingEl = document.createElement('div'); pingEl.id = 'pingLabels';
pingEl.innerHTML = '<svg class="lines" width="100%" height="100%"></svg><div class="boxes"></div>'; document.body.appendChild(pingEl);
let pingDrawn = -1;
function showPingTag() {
  const st = STATIONS[cur], name = (st.steps || [])[pingSt.i] || '';
  chapterTag.innerHTML = `<span>${esc(st.title || 'Ping, taken apart')} · ${pingSt.i + 1} / ${PING_LAST + 1}</span><b>${esc(name)}</b><i>A model from bench measurements</i>`;
  chapterTag.classList.add('on');
  // the hero's card for this step (the same card as any other stop), or none
  const c = (st.stepCards || [])[pingSt.i];
  chapterTag.classList.toggle('right', !!c);   // the card takes the top left
  if (c) {
    card.className = 'left' + (c.wide ? ' wide' : '');
    card.querySelector('.kicker').textContent = c.kicker; card.querySelector('h1').innerHTML = c.title; card.querySelector('.body').innerHTML = c.html;
    requestAnimationFrame(() => card.classList.add('on'));
  } else card.classList.remove('on');
}
function startPing(st) {
  pingSt.on = true; pingSt.i = navBack ? PING_LAST : 0; pingSt.t = 1; pingSt.since = T;
  pingSt.e0 = pingSt.e1 = PING_EXPLODE[pingSt.i]; ping.setExplode(pingSt.e1);
  ping.group.visible = true; world.setPingBox(false); Object.assign(goal, pingFrame(pingSt.i));
  showPingTag(); pingDrawn = -1;
}
function stopPing() {
  if (!pingSt.on) return;
  pingSt.on = false; ping.group.visible = false; world.setPingBox(true); pingEl.classList.remove('on');
}
function stepPing(dir) {
  if (walk || !pingSt.on || STATIONS[cur].kind !== 'ping') return false;
  if (pingSt.t < 1) { pingSt.t = 1; ping.setExplode(pingSt.e1); return true; }    // pressed mid-move: finish this step at once
  const to = pingSt.i + dir; if (to < 0 || to > PING_LAST) return false;
  pingSt.e0 = ping.explode; pingSt.e1 = PING_EXPLODE[to]; pingSt.t = pingSt.e0 === pingSt.e1 ? 1 : 0;
  pingSt.i = to; pingSt.since = T; parkedAt = T + 1.2; Object.assign(goal, pingFrame(to)); showPingTag(); pingDrawn = -1;
  return true;
}
const pingProj = (v) => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight, p.z]; };
function tickPing(dt) {
  if (!pingSt.on) return;
  if (pingSt.t < 1) { pingSt.t = Math.min(1, pingSt.t + dt / PING_DUR); const u = pingSt.t, k = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; ping.setExplode(pingSt.e0 + (pingSt.e1 - pingSt.e0) * k); }
  const set = PING_LABELS[pingSt.i] || [], dim = pingSt.i === PING_LAST, boxes = pingEl.querySelector('.boxes'), svg = pingEl.querySelector('svg');
  if (pingDrawn !== pingSt.i) {
    boxes.innerHTML = set.map(([id, n, name, sub, side, img]) => `<div class="pl ${side}" data-id="${id}"><em>${n}</em><b>${esc(name)}</b><small>${esc(sub)}</small>${img ? `<img src="${img}" alt="">` : ''}</div>`).join('') + (dim ? '<div class="pl dim" data-id="dim"><b>25.4 mm</b><small>joystick board, measured</small></div>' : '');
    pingDrawn = pingSt.i;
  }
  // labels arrive once the camera has mostly settled on the step
  const show = (set.length || dim) && T - pingSt.since > .9; pingEl.classList.toggle('on', !!show);
  if (!show) return;
  const W = innerWidth, H = innerHeight, top = .2 * H, slots = { l: [], r: [] };
  let lines = '';
  for (const el of boxes.children) {
    const id = el.dataset.id;
    if (id === 'dim') {
      const a = pingProj(ping.anchor('dimA')), b = pingProj(ping.anchor('dimB')), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      lines += `<line class="dim" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`;
      for (const p of [a, b]) lines += `<line class="dim" x1="${p[0] - 7}" y1="${p[1] + 7}" x2="${p[0] + 7}" y2="${p[1] - 7}"/>`;
      el.style.left = Math.min(W - el.offsetWidth - .03 * W, mx + .02 * W) + 'px'; el.style.top = Math.min(H - el.offsetHeight - .05 * H, my + .01 * H) + 'px'; continue;
    }
    const a = pingProj(ping.anchor(id)), side = el.classList.contains('l') ? 'l' : 'r', n = slots[side].length; slots[side].push(id);
    const bw = el.offsetWidth, bh = el.offsetHeight;
    const x = side === 'r' ? Math.min(W - bw - .03 * W, Math.max(a[0] + .08 * W, .62 * W)) : Math.max(.03 * W, Math.min(a[0] - .08 * W - bw, .38 * W - bw));
    const y = Math.max(top, Math.min(H - bh - .06 * H, a[1] - .2 * H + n * (bh + .03 * H)));
    el.style.left = x + 'px'; el.style.top = y + 'px';
    const ex = side === 'r' ? x : x + bw, ey = y + bh / 2;
    lines += `<line x1="${a[0]}" y1="${a[1]}" x2="${ex}" y2="${ey}"/><circle cx="${a[0]}" cy="${a[1]}" r="4"/>`;
  }
  svg.innerHTML = lines;
}
function frame(now) {
  const raw = (now - last) / 1000; last = now; const dt = Math.min(.05, Math.max(0, raw)); T += dt;
  fpsN++; fpsT += raw; if (fpsT >= .5) { fps = fpsN / fpsT; fpsN = 0; fpsT = 0; if (showFps) hud(); }
  let speed = 0;
  if (walk) {
    walk.t += dt; const u = clamp(walk.t / walk.dur, 0, 1), e = u * u * (3 - 2 * u), d = walk.path.len * e;
    samplePath(walk.path, d, tmp); speed = walk.path.len * 6 * u * (1 - u) / walk.dur; heroPos.copy(tmp.pos); heroYawGoal = tmp.dir; guideFrom = d;
    const wd = clamp(walk.path.len * .5, 26, 42), f = walk.toFrame, blend = clamp((u - .72) / .28, 0, 1), b2 = blend * blend * (3 - 2 * blend);
    if (cine) {
      // Chase the pulse along an arc: start from where the camera was, lift mid-move (higher on an
      // act change, the crane), and settle on the new stop's framing as the pulse arrives.
      const arc = Math.sin(Math.PI * e), lift = walk.crane ? 1 : .35, land = clamp((u - .55) / .45, 0, 1), l2 = land * land * (3 - 2 * land);
      goal.x = lerp(heroPos.x, f.x, l2); goal.y = lerp(heroPos.y + 1.5, f.y, l2); goal.z = lerp(heroPos.z, f.z, l2);
      const high = walk.crane ? { dist: Math.max(64, wd * 2.2), el: 64 } : { dist: wd * 1.5, el: 50 };
      goal.dist = lerp(lerp(walk.dist0, f.dist, e), high.dist, arc * lift * (1 - l2));
      goal.el = lerp(lerp(walk.el0, f.el, e), high.el, arc * lift * (1 - l2));
      goal.az = lerp(walk.az0, f.az, e);
    } else {
    goal.x = lerp(heroPos.x, f.x, b2); goal.y = lerp(heroPos.y + 2.2, f.y, b2); goal.z = lerp(heroPos.z, f.z, b2);
    goal.dist = lerp(wd, f.dist, b2); goal.el = lerp(33, f.el, b2); goal.az = lerp(walk.az0, f.az, e);
    }
    if (u >= 1) { const to = walk.to; walk = null; heroPos.set(...SP(STATIONS[to].landmark)); settle(to, false); }
  }
  heroYaw = dampAng(heroYaw, heroYawGoal, walk ? 14 : 5, dt);
  hero.group.visible = !cine;
  hero.group.position.copy(heroPos); hero.group.rotation.y = heroYaw; hero.update(dt, speed); lastSpeed = speed;
  // The signal pulse: a comet of beads with a light at its head, only while gliding in cinematic mode.
  const showComet = cine && walk;
  comet.forEach((m, i) => {
    const d = guideFrom - i * .9; m.visible = showComet && d > 0;
    if (m.visible) { samplePath(walk.path, d, tmp); m.position.copy(tmp.pos); m.position.y += .22; m.rotation.y = tmp.dir; }
  });
  if (showComet) { cometLight.position.copy(heroPos); cometLight.position.y += 1.2; }
  cometLight.intensity = showComet ? 60 : 0; cometMat.emissiveIntensity = 6 + env.night * 3;
  const k = walk ? (cine ? 4.5 : 6) : 3.2; for (const key of ['x', 'y', 'z', 'dist', 'az', 'el']) cam[key] = damp(cam[key], goal[key], k, dt);
  placeCamera();
  if (Math.abs(mood.t - mood.goal) > 1e-4) { mood.t = damp(mood.t, mood.goal, 1.2, dt); applyMood(mood.t); }
  // guide pulse
  if (guide) {
    const span = guide.len - guideFrom, cyc = span + 10, head = guideFrom + ((T * 16) % cyc);
    beads.forEach((m, i) => { const d = head - i * 1.15; m.visible = !cine && span > 1.5 && d > guideFrom + 2.2 && d < guide.len - .6; if (m.visible) { samplePath(guide, d, tmp); m.position.copy(tmp.pos); m.position.y += .19; m.rotation.y = tmp.dir; } });
    pulseMat.emissiveIntensity = 4 + env.night * 2;
  } else beads.forEach(m => { m.visible = false; });
  world.tick(T, dt, env); tickPing(dt);
  if ($('#stage').classList.contains('hidden') || $('#blank').classList.contains('on')) { /* world hidden: skip drawing */ }
  else if (quality && composer) { finish.uniforms.time.value = T % 100; composer.render(dt); } else renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

// ————— start —————
{ const n = parseInt(location.hash.slice(1), 10); cur = n >= 1 && n <= STATIONS.length ? n - 1 : 0; }
applyMood(0); settle(cur, true); applyMood(mood.t); placeCamera();
window.APP = { go, next, prev, STATIONS, LANDMARKS, get cur() { return cur; }, get ping() { return { on: pingSt.on, i: pingSt.i, t: pingSt.t, age: T - pingSt.since }; }, get walking() { return !!walk; }, get walkU() { return walk ? walk.t / walk.dur : -1; }, get fps() { return fps; }, world, renderer, scene, camera, cam, goal, get composer() { return composer; } };
requestAnimationFrame(frame);
window.READY = true;
