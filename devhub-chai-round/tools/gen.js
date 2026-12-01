// Hand-drawn SVG diagrams for the Chai Round deck (md/devhub-chai-round.md).
// Original drawings made with rough.js; Kalam font (OFL) embedded so text renders inside <img>.
// Usage: npm run gen   (writes to ../../md/assets/devhub)
const fs = require('fs');
const path = require('path');
const rough = require('roughjs');

const out = process.argv[2] || path.join(__dirname, '../../md/assets/devhub');
const gen = rough.generator();
const f400 = fs.readFileSync(path.join(__dirname, 'fonts/kalam-400.woff2')).toString('base64');
const f700 = fs.readFileSync(path.join(__dirname, 'fonts/kalam-700.woff2')).toString('base64');

const C = {
  ink: '#2B2118', chai: '#8B5A2B', tea: '#B9772E', saffron: '#F2A33A', terra: '#C0643A',
  red: '#D64545', blue: '#3A7BD5', green: '#3E9B5C', yellow: '#E8B923', muted: '#8A7F72',
  paper: '#FBF6EC', cream: '#E9DFCF', white: '#FFFFFF', sticky: '#FFE89A',
};

let seed = 1;
const base = (o = {}) => ({ seed: seed++, roughness: 1.3, bowing: 1.1, stroke: C.ink, strokeWidth: 2.6, ...o });
const draw = d => gen.toPaths(d).map(p =>
  `<path d="${p.d}" stroke="${p.stroke}" stroke-width="${p.strokeWidth}" fill="${p.fill || 'none'}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
const rect = (x, y, w, h, o) => draw(gen.rectangle(x, y, w, h, base(o)));
const line = (x1, y1, x2, y2, o) => draw(gen.line(x1, y1, x2, y2, base(o)));
const ell = (x, y, w, h, o) => draw(gen.ellipse(x, y, w, h, base(o)));
const circ = (x, y, d, o) => draw(gen.circle(x, y, d, base(o)));
const pth = (d, o) => draw(gen.path(d, base(o)));
const poly = (pts, o) => draw(gen.polygon(pts, base(o)));
const arc = (x, y, w, h, s, e, closed, o) => draw(gen.arc(x, y, w, h, s, e, closed, base(o)));
const solid = (fill, o = {}) => ({ fill, fillStyle: 'solid', ...o });
const hatch = (fill, o = {}) => ({ fill, fillStyle: 'hachure', hachureGap: 9, fillWeight: 1.5, ...o });

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const text = (x, y, s, { size = 28, weight = 400, color = C.ink, anchor = 'start', rotate = 0 } = {}) =>
  `<text x="${x}" y="${y}" font-family="Kalam" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}"${rotate ? ` transform="rotate(${rotate} ${x} ${y})"` : ''}>${esc(s)}</text>`;
const mono = (x, y, s, { size = 26, color = '#7CFFB2', anchor = 'middle' } = {}) =>
  `<text x="${x}" y="${y}" font-family="Menlo, Consolas, monospace" font-size="${size}" font-weight="700" fill="${color}" text-anchor="${anchor}">${esc(s)}</text>`;

const badge = (x, y, n, fill = C.saffron) => circ(x, y, 44, solid(fill, { strokeWidth: 2.2 })) + text(x, y + 10, n, { size: 28, weight: 700, anchor: 'middle' });
const arrow = (x1, y1, x2, y2, o = {}) => {
  const a = Math.atan2(y2 - y1, x2 - x1), l = 16;
  return line(x1, y1, x2, y2, o) +
    line(x2, y2, x2 - l * Math.cos(a - 0.5), y2 - l * Math.sin(a - 0.5), o) +
    line(x2, y2, x2 - l * Math.cos(a + 0.5), y2 - l * Math.sin(a + 0.5), o);
};
const bubble = (x, y, w, h, tx, ty, s, size = 26) =>
  rect(x, y, w, h, solid(C.white)) + line(tx, ty, x + w / 2, y + h) + text(x + w / 2, y + h / 2 + size * 0.35, s, { size, anchor: 'middle' });
const cross = (x, y, r = 26) => line(x - r, y - r, x + r, y + r, { stroke: C.red, strokeWidth: 5 }) + line(x + r, y - r, x - r, y + r, { stroke: C.red, strokeWidth: 5 });
const tick = (x, y, s = 1) => pth(`M${x - 18 * s} ${y} L${x - 4 * s} ${y + 16 * s} L${x + 22 * s} ${y - 18 * s}`, { stroke: C.green, strokeWidth: 5 });

// stick person; arms: list of [dx, dy] end points relative to shoulder
function person(x, y, { face = 'smile', arms = [[-40, 70], [40, 70]], legs = 'stand', scale = 1, sign, signColor = C.blue } = {}) {
  const s = scale; let b = '';
  b += circ(x, y, 64 * s, solid(C.white));
  b += line(x - 12 * s, y - 6 * s, x - 5 * s, y - 6 * s, { strokeWidth: 3 }) + line(x + 6 * s, y - 6 * s, x + 13 * s, y - 6 * s, { strokeWidth: 3 });
  if (face === 'smile') b += arc(x, y + 10 * s, 26 * s, 16 * s, 0, Math.PI, false, { strokeWidth: 2.4 });
  if (face === 'frown') b += arc(x, y + 20 * s, 26 * s, 14 * s, Math.PI, Math.PI * 2, false, { strokeWidth: 2.4 });
  if (face === 'flat') b += line(x - 10 * s, y + 14 * s, x + 10 * s, y + 14 * s, { strokeWidth: 2.4 });
  if (face === 'o') b += circ(x, y + 15 * s, 12 * s, { strokeWidth: 2.4 });
  const sh = y + 62 * s, hip = y + 150 * s;
  b += line(x, y + 32 * s, x, hip);
  arms.forEach(([dx, dy]) => { b += line(x, sh, x + dx * s, sh + dy * s); });
  if (legs === 'walk') b += line(x, hip, x - 45 * s, hip + 85 * s) + line(x, hip, x + 40 * s, hip + 80 * s);
  else b += line(x, hip, x - 30 * s, hip + 90 * s) + line(x, hip, x + 30 * s, hip + 90 * s);
  if (sign) { b += rect(x - 56 * s, sh + 12 * s, 112 * s, 46 * s, solid(signColor, { strokeWidth: 2.2 })); b += text(x, sh + 45 * s, sign, { size: 24 * s, weight: 700, color: C.white, anchor: 'middle' }); }
  return b;
}

const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
<style>@font-face{font-family:Kalam;font-weight:400;src:url(data:font/woff2;base64,${f400}) format('woff2');}
@font-face{font-family:Kalam;font-weight:700;src:url(data:font/woff2;base64,${f700}) format('woff2');}</style>
${body}
</svg>`;

const D = {};

// 1. title: kulhad whose steam becomes circuit traces lighting an LED
D['title-art'] = () => {
  seed = 100; let b = '';
  b += poly([[150, 300], [370, 300], [340, 470], [180, 470]], hatch(C.terra));
  b += ell(260, 300, 220, 44, solid(C.chai)) + ell(260, 300, 220, 44);
  b += pth('M215 270 C 195 235, 240 210, 215 175 S 220 120, 215 100', { stroke: C.muted, strokeWidth: 2.4 });
  b += pth('M262 268 C 242 230, 290 205, 262 165', { stroke: C.muted, strokeWidth: 2.4 });
  b += pth('M308 270 C 290 238, 330 215, 308 180', { stroke: C.muted, strokeWidth: 2.4 });
  const pad = (x, y) => circ(x, y, 12, solid(C.green, { stroke: C.green }));
  b += line(215, 100, 215, 60, { stroke: C.green }) + line(215, 60, 330, 60, { stroke: C.green }) + pad(215, 100);
  b += line(262, 165, 262, 120, { stroke: C.green }) + line(262, 120, 330, 120, { stroke: C.green }) + pad(262, 165);
  b += line(308, 180, 380, 180, { stroke: C.green }) + pad(308, 180) + circ(384, 180, 14, { stroke: C.green, strokeWidth: 2.4 });
  b += line(330, 60, 440, 60, { stroke: C.red }) + line(330, 120, 470, 120) + line(440, 60, 440, 200, { stroke: C.red }) + line(470, 120, 470, 200);
  b += pth('M420 200 L420 250 A35 35 0 0 0 490 250 L490 200 Z', solid(C.saffron)) + line(410, 200, 500, 200, { strokeWidth: 3 });
  [[395, 235, 365, 225], [400, 270, 368, 285], [515, 235, 545, 225], [510, 270, 542, 285], [455, 300, 455, 335]].forEach(([a, b2, c, d]) => { b += line(a, b2, c, d, { stroke: C.saffron, strokeWidth: 3 }); });
  b += text(470, 395, 'chai → circuit', { size: 30, color: C.muted, anchor: 'middle', rotate: -6 });
  return svg(600, 500, b);
};

// 2. the problem: Sanketbhai doing rounds
D['sanket-problem'] = () => {
  seed = 150; let b = '';
  b += person(170, 190, { face: 'o', legs: 'walk', arms: [[-60, 20], [70, 10]] });
  b += rect(220, 228, 90, 14, solid(C.cream)); // tray
  b += poly([[232, 228], [252, 228], [249, 206], [235, 206]], solid(C.terra)) + poly([[268, 228], [288, 228], [285, 206], [271, 206]], solid(C.terra));
  b += bubble(40, 20, 270, 70, 150, 140, 'Tea or coffee?!', 30);
  // thought cloud
  b += ell(500, 72, 250, 80, solid(C.white, { strokeWidth: 2.4 }));
  b += text(500, 82, '14 tea... or 15?', { size: 26, anchor: 'middle' });
  b += circ(352, 132, 14, solid(C.white, { strokeWidth: 2 })) + circ(330, 158, 9, solid(C.white, { strokeWidth: 2 }));
  // desks with people answering
  const desk = (x, label) => person(x, 250, { scale: 0.62, arms: [[-30, 50], [30, 50]] }) +
    rect(x - 80, 330, 160, 30, solid(C.cream)) + rect(x - 80, 330, 160, 30, hatch('#C9B79C', { hachureGap: 7 })) +
    line(x - 65, 360, x - 65, 430) + line(x + 65, 360, x + 65, 430) + bubble(x - 95, 160, 190, 52, x, 220, label, 23);
  b += desk(470, 'Tea!') + desk(700, 'Coffee, less sugar') + desk(930, 'I told you already!');
  return svg(1080, 440, b);
};

// 3. system comic: four panels
D['system-comic'] = () => {
  seed = 200; let b = '';
  const P = [[20, 'Sanketbhai presses'], [300, 'Speaker shouts'], [580, 'Phones vote'], [860, 'Screen counts']];
  P.forEach(([x, cap], i) => { b += rect(x, 20, 250, 250, solid(C.white)); b += badge(x + 26, 46, String(i + 1)); b += text(x + 125, 305, cap, { size: 26, weight: 700, anchor: 'middle' }); });
  for (let i = 0; i < 3; i++) b += arrow(275 + i * 280, 145, 296 + i * 280, 145, { strokeWidth: 3 });
  // 1 button
  b += ell(145, 200, 170, 50, solid(C.ink)) + rect(70, 160, 150, 40, solid(C.ink)) + ell(145, 160, 150, 44, solid(C.red));
  b += pth('M145 70 L145 128 M133 116 L145 128 L157 116', { strokeWidth: 3.4 }) + text(200, 110, 'press!', { size: 26, color: C.red });
  // 2 speaker
  b += rect(355, 90, 50, 80, solid(C.ink)) + poly([[405, 90], [455, 55], [455, 205], [405, 170]], solid(C.muted));
  [40, 70].forEach(r => { b += arc(470, 130, r, r * 1.6, -Math.PI / 3, Math.PI / 3, false, { stroke: C.saffron, strokeWidth: 3 }); });
  b += text(425, 250, '"Chaaaai!"', { size: 30, weight: 700, color: C.terra, anchor: 'middle' });
  // 3 phone
  b += rect(650, 50, 110, 200, solid(C.white, { strokeWidth: 3 }));
  ['Tea', 'Coffee', 'Skip'].forEach((t, i) => { b += rect(665, 75 + i * 55, 80, 40, solid([C.tea, C.chai, C.cream][i])); b += text(705, 103 + i * 55, t, { size: 22, weight: 700, color: i === 2 ? C.ink : C.white, anchor: 'middle' }); });
  // 4 OLED
  b += rect(885, 80, 200, 120, solid('#111111')) + rect(885, 200, 200, 22, solid(C.blue));
  b += mono(985, 130, 'TEA 14') + mono(985, 172, 'COFFEE 6');
  return svg(1130, 330, b);
};

// 4. Ohm's law with chai
D['ohm-chai'] = () => {
  seed = 250; let b = ''; const floor = 372;
  b += line(30, floor, 650, floor, { stroke: C.muted, strokeWidth: 2 });
  b += arrow(52, floor - 6, 52, 70, { strokeWidth: 2.4 }) + arrow(52, 80, 52, floor - 6, { strokeWidth: 2.4 });
  b += badge(92, 230, '1');
  b += ell(200, 118, 170, 118, hatch('#D9CBB5', { hachureGap: 10 })) + ell(200, 56, 60, 18, solid(C.ink));
  b += arc(128, 118, 60, 56, Math.PI * 0.5, Math.PI * 1.5, false, { strokeWidth: 3.4 });
  b += pth('M270 128 L335 82 L342 92 L280 146 Z', solid('#D9CBB5'));
  b += pth('M340 90 C 430 86, 482 150, 480 252', { stroke: C.tea, strokeWidth: 7, roughness: 0.8 });
  b += pth('M346 96 C 420 98, 470 160, 470 252', { stroke: C.chai, strokeWidth: 2, roughness: 0.8 });
  b += badge(440, 128, '2');
  b += pth('M405 252 Q 480 330 555 252', { fill: C.cream, fillStyle: 'cross-hatch', hachureGap: 8, fillWeight: 1.2 });
  b += ell(480, 252, 150, 22, { strokeWidth: 3 }) + line(555, 250, 650, 226, { strokeWidth: 5 });
  b += badge(618, 290, '3');
  b += poly([[400, 300], [560, 300], [540, floor], [420, floor]], solid(C.white));
  b += ell(480, 300, 160, 26, solid(C.tea)) + ell(480, 300, 160, 26);
  const L = 720;
  [['1', 'Voltage (V)', 'how high you hold the kettle: the push'], ['2', 'Current (I)', 'how much chai actually flows'], ['3', 'Resistance (R)', 'the chhanni: a finer mesh slows the flow']]
    .forEach(([n, t, s], i) => { const y = 80 + i * 110; b += badge(L, y, n) + text(L + 40, y - 2, t, { size: 34, weight: 700 }) + text(L + 40, y + 32, s, { size: 23, color: C.muted }); });
  return svg(1180, 400, b);
};

// 5. LED + resistor circuit, and the RIP LED
D['led-resistor'] = () => {
  seed = 300; let b = '';
  // loop wire
  b += rect(60, 80, 120, 70, solid(C.red)) + text(120, 126, '3.3 V', { size: 30, weight: 700, color: C.white, anchor: 'middle' });
  b += line(180, 115, 260, 115, { stroke: C.red, strokeWidth: 3.5 }) + text(192, 104, '+', { size: 26, weight: 700, color: C.red }) + text(130, 176, 'GND', { size: 18, weight: 700, anchor: 'start' });
  b += pth('M260 115 l12 -22 l20 44 l20 -44 l20 44 l20 -44 l20 44 l12 -22', { strokeWidth: 3 });
  b += text(325, 70, '220 Ω', { size: 30, weight: 700, anchor: 'middle' }) + text(325, 172, 'resistor', { size: 24, color: C.muted, anchor: 'middle' });
  b += line(384, 115, 470, 115, { stroke: C.yellow, strokeWidth: 3.5 });
  b += poly([[470, 85], [470, 145], [525, 115]], solid(C.saffron)) + line(525, 82, 525, 148, { strokeWidth: 3.5 });
  [[540, 80, 565, 55], [550, 100, 580, 88]].forEach(([a, c, d, e]) => { b += arrow(a, c, d, e, { stroke: C.saffron, strokeWidth: 2.6 }); });
  b += text(500, 190, 'LED', { size: 26, weight: 700, anchor: 'middle' }) + text(470, 218, 'long leg (+) on this side', { size: 18, color: C.muted, anchor: 'middle' }) + arrow(470, 200, 470, 150, { stroke: C.muted, strokeWidth: 2 });
  b += line(525, 115, 610, 115) + line(610, 115, 610, 250) + line(610, 250, 120, 250) + line(120, 250, 120, 150);
  b += text(365, 285, 'back to GND (0 V)', { size: 24, color: C.muted, anchor: 'middle' });
  b += rect(140, 300, 460, 70, solid(C.white)) + text(370, 345, '(3.3 − 1.9) V ÷ 220 Ω ≈ 6 mA ✓', { size: 28, weight: 700, color: C.green, anchor: 'middle' });
  // tombstone
  b += pth('M760 360 L760 170 Q 760 90 850 90 Q 940 90 940 170 L940 360 Z', solid(C.cream, { strokeWidth: 3 }));
  b += text(850, 175, 'RIP', { size: 44, weight: 700, anchor: 'middle' }) + text(850, 220, 'LED', { size: 32, weight: 700, anchor: 'middle' });
  b += text(850, 262, 'forgot the', { size: 22, anchor: 'middle' }) + text(850, 290, 'resistor', { size: 22, anchor: 'middle' });
  b += line(700, 362, 1000, 362, { stroke: C.green, strokeWidth: 4 });
  [[960, 80], [985, 50], [1010, 30]].forEach(([x, y], i) => { b += circ(x, y, 22 + i * 10, { stroke: C.muted, strokeWidth: 2 }); });
  return svg(1040, 390, b);
};

// 6. breadboard: rails, strips, wrong vs right LED placement
D['breadboard'] = () => {
  seed = 350; let b = '';
  const X0 = 40, Y0 = 30, W = 760, cols = 18, gap = 38, colX = i => X0 + 70 + i * gap;
  b += rect(X0, Y0, W, 440, solid(C.white, { strokeWidth: 3 }));
  const hole = (x, y) => `<rect x="${x - 6}" y="${y - 6}" width="12" height="12" rx="2" fill="#D8D0C2" stroke="#8A7F72" stroke-width="1.2"/>`;
  const legIn = (x, y) => circ(x, y, 13, solid(C.ink, { roughness: 0.4, strokeWidth: 1.5 }));
  // rails: each colour line sits on the outer side of its own row
  const rails = [[Y0 + 30, C.red, '+', -14], [Y0 + 54, C.blue, '−', 14], [Y0 + 388, C.red, '+', -14], [Y0 + 412, C.blue, '−', 14]];
  rails.forEach(([y, c, sgn, off]) => {
    b += line(X0 + 50, y + off, X0 + W - 30, y + off, { stroke: c, strokeWidth: 2.4, roughness: 0.6 });
    for (let i = 0; i < cols; i++) b += hole(colX(i), y);
    b += text(X0 + 26, y + 9, sgn, { size: 30, weight: 700, color: c, anchor: 'middle' });
  });
  // main area: 5 rows, gap, 5 rows
  const top = [0, 1, 2, 3, 4].map(i => Y0 + 100 + i * 24), bot = [0, 1, 2, 3, 4].map(i => Y0 + 232 + i * 24);
  for (let i = 0; i < cols; i++) [...top, ...bot].forEach(y => { b += hole(colX(i), y); });
  const gapY = (top[4] + bot[0]) / 2;
  b += rect(X0 + 50, gapY - 7, W - 80, 14, solid('#EFE7D8', { stroke: C.muted, strokeWidth: 1.4, roughness: 0.5 }));
  // highlight one strip (top half only) and one rail
  b += rect(colX(2) - 15, top[0] - 16, 30, top[4] - top[0] + 32, { stroke: C.green, strokeWidth: 4 });
  b += rect(colX(2) - 15, bot[0] - 16, 30, bot[4] - bot[0] + 32, { stroke: C.green, strokeWidth: 2.4, strokeLineDash: [8, 6] });
  b += rect(X0 + 52, Y0 + 14, W - 84, 32, { stroke: C.red, strokeWidth: 3.5 });
  // WRONG: both legs in one strip (column 8, rows 1 and 3)
  const wx = colX(8);
  b += line(wx, top[1], wx, top[3], { strokeWidth: 3 }) + legIn(wx, top[1]) + legIn(wx, top[3]);
  b += circ(wx + 26, top[2], 30, solid(C.saffron, { strokeWidth: 2.4 })) + line(wx, top[2], wx + 12, top[2], { strokeWidth: 3 });
  b += cross(colX(10) + 6, top[2], 16);
  // RIGHT: legs in two neighbouring strips (columns 12 and 13, row 2)
  const rx1 = colX(12), rx2 = colX(13);
  b += line(rx1, top[2], rx2, top[2], { strokeWidth: 3 }) + legIn(rx1, top[2]) + legIn(rx2, top[2]);
  b += circ((rx1 + rx2) / 2, top[2] - 24, 30, solid(C.saffron, { strokeWidth: 2.4 })) + line((rx1 + rx2) / 2, top[2] - 10, (rx1 + rx2) / 2, top[2], { strokeWidth: 3 });
  b += tick(colX(15), top[2], 0.9);
  // legend
  const L = 850;
  b += rect(L, 40, 36, 30, { stroke: C.red, strokeWidth: 3.5 }) + text(L + 52, 66, 'Rail: the whole line is joined', { size: 26 });
  b += text(L + 52, 98, 'red = 3.3 V (+), blue = GND (−)', { size: 21, color: C.muted });
  b += rect(L + 6, 128, 24, 56, { stroke: C.green, strokeWidth: 4 }) + text(L + 52, 154, 'Strip: these 5 holes are joined', { size: 26 });
  b += text(L + 52, 186, 'below the gap is a separate strip', { size: 21, color: C.muted });
  b += cross(L + 18, 238, 16) + text(L + 52, 246, 'Both LED legs in one strip', { size: 26 });
  b += text(L + 52, 278, '= joined to each other, nothing else', { size: 21, color: C.muted });
  b += tick(L + 18, 322, 0.9) + text(L + 52, 334, 'Legs in two different strips', { size: 26 });
  b += text(L + 52, 366, '= current has to go through the LED', { size: 21, color: C.muted });
  return svg(1280, 490, b);
};

// 7. potentiometer as a voltage divider → timer knob
D['pot-divider'] = () => {
  seed = 400; let b = '';
  b += circ(250, 170, 190, hatch(C.cream)) + circ(250, 170, 90, solid(C.ink)) + line(250, 170, 290, 120, { stroke: C.white, strokeWidth: 6 });
  b += arc(250, 170, 250, 250, Math.PI * 0.8, Math.PI * 2.2, false, { stroke: C.saffron, strokeWidth: 4 });
  b += text(95, 290, '3 min', { size: 24, color: C.muted, anchor: 'middle' }) + text(405, 290, '10 min', { size: 24, color: C.muted, anchor: 'middle' });
  [[150, C.red, '3.3 V'], [250, C.yellow, 'GPIO34'], [350, C.ink, 'GND']].forEach(([x, c, t], i) => {
    b += line(x === 250 ? 250 : (x < 250 ? 200 : 300), 262, x, 360, { stroke: c, strokeWidth: 5 });
    b += text(x, 395, t, { size: 24, weight: 700, color: c === C.yellow ? C.terra : c, anchor: 'middle' });
  });
  // divider explanation
  const L = 520;
  b += rect(L, 40, 120, 320, solid(C.white));
  b += rect(L + 35, 70, 50, 110, hatch(C.terra)) + rect(L + 35, 220, 50, 110, hatch(C.blue)) + line(L + 60, 180, L + 60, 220, { strokeWidth: 3.4 }) + circ(L + 60, 200, 12, solid(C.ink));
  b += text(L + 60, 62, '3.3 V', { size: 22, weight: 700, color: C.red, anchor: 'middle' }) + text(L + 60, 355, 'GND', { size: 22, weight: 700, anchor: 'middle' });
  b += arrow(L + 190, 200, L + 92, 200, { stroke: C.terra, strokeWidth: 3 });
  b += text(L + 200, 192, 'middle pin', { size: 26, weight: 700 }) + text(L + 200, 224, 'anywhere from 0 V to 3.3 V', { size: 22, color: C.muted });
  b += text(L + 200, 110, 'turning the knob moves', { size: 22, color: C.muted }) + text(L + 200, 138, 'where the split happens', { size: 22, color: C.muted });
  b += text(L + 200, 300, 'ESP32 reads it as a number', { size: 22, color: C.muted }) + text(L + 200, 328, '→ the round timer', { size: 22, color: C.muted });
  return svg(1000, 410, b);
};

// 8. pin traffic lights
D['pin-lights'] = () => {
  seed = 450; let b = '';
  const groups = [
    [C.green, 'Use freely', 'our build uses these', ['18', '19', '21|SDA', '22|SCL', '23', '27']],
    [C.yellow, 'Careful at boot', 'strapping pins', ['0', '2', '5', '12|boot!', '15']],
    [C.blue, 'Input only', 'no internal pull-up', ['34', '35', '36', '39']],
  ];
  groups.forEach(([c, t, s, pins], i) => {
    const x = 30 + i * 400;
    b += circ(x + 40, 60, 56, solid(c, { strokeWidth: 2.4 }));
    b += text(x + 80, 58, t, { size: 32, weight: 700 }) + text(x + 80, 90, s, { size: 22, color: C.muted });
    pins.forEach((p, j) => {
      const px = x + (j % 3) * 118, py = 130 + Math.floor(j / 3) * 78;
      b += rect(px, py, 104, 58, solid(C.white, { stroke: c, strokeWidth: 3.2 }));
      const [num, role] = p.split('|');
      b += role ? text(px + 52, py + 28, 'GPIO ' + num, { size: 22, weight: 700, anchor: 'middle' }) + text(px + 52, py + 50, role, { size: 17, color: c === C.yellow ? C.terra : C.muted, anchor: 'middle' })
                : text(px + 52, py + 39, 'GPIO ' + num, { size: 24, weight: 700, anchor: 'middle' });
    });
  });
  b += rect(30, 310, 1150, 70, solid(C.sticky, { strokeWidth: 2 }));
  b += text(605, 354, '12 pulled high at boot → the board won\'t boot.  Analog reads: use ADC1 pins, ADC2 stops working with Wi-Fi on.', { size: 23, anchor: 'middle' });
  return svg(1210, 400, b);
};

// 9. floating input vs pull-up
D['pullup'] = () => {
  seed = 500; let b = '';
  // left panel
  b += rect(20, 20, 520, 360, solid(C.white));
  b += text(280, 64, 'Floating: nothing connected', { size: 28, weight: 700, color: C.red, anchor: 'middle' });
  b += rect(60, 150, 110, 80, solid(C.ink)) + text(115, 198, 'GPIO', { size: 26, weight: 700, color: C.white, anchor: 'middle' });
  b += line(170, 190, 260, 190, { stroke: C.yellow, strokeWidth: 4 }) + pth('M260 190 q 15 -20 30 0 t 30 0', { stroke: C.yellow, strokeWidth: 4 });
  b += text(345, 205, '?', { size: 60, weight: 700, color: C.red, anchor: 'middle' });
  b += text(280, 300, 'reads: 1 0 1 1 0 0 1 0 1', { size: 30, weight: 700, color: C.red, anchor: 'middle' });
  b += text(280, 345, 'random, changes if you wave a hand', { size: 22, color: C.muted, anchor: 'middle' });
  // right panel
  const X = 580;
  b += rect(X, 20, 560, 360, solid(C.white));
  b += text(X + 280, 64, 'Pull-up: a steady default', { size: 28, weight: 700, color: C.green, anchor: 'middle' });
  b += rect(X + 40, 180, 110, 80, solid(C.ink)) + text(X + 95, 228, 'GPIO', { size: 26, weight: 700, color: C.white, anchor: 'middle' });
  b += line(X + 150, 220, X + 260, 220, { stroke: C.yellow, strokeWidth: 4 });
  b += text(X + 260, 100, '3.3 V', { size: 24, weight: 700, color: C.red, anchor: 'middle' }) + line(X + 260, 108, X + 260, 125, { stroke: C.red, strokeWidth: 4 });
  b += pth(`M${X + 260} 125 l-12 8 l24 12 l-24 12 l24 12 l-24 12 l12 8`, { strokeWidth: 3 }) + line(X + 260, 189, X + 260, 220);
  b += text(X + 290, 165, 'resistor', { size: 20, color: C.muted });
  b += line(X + 260, 220, X + 260, 244) + circ(X + 260, 246, 8, solid(C.white));
  b += line(X + 260, 272, X + 302, 248, { strokeWidth: 3.5 }) + circ(X + 260, 274, 8, solid(C.white));
  b += text(X + 312, 266, 'button (open)', { size: 20, color: C.muted }) + line(X + 260, 278, X + 260, 296) + line(X + 228, 296, X + 292, 296, { strokeWidth: 4 }) + text(X + 260, 322, 'GND', { size: 22, weight: 700, anchor: 'middle' });
  b += text(X + 470, 200, 'not pressed:', { size: 22, color: C.muted, anchor: 'middle' }) + text(X + 470, 236, '1', { size: 40, weight: 700, color: C.green, anchor: 'middle' });
  b += text(X + 470, 290, 'pressed:', { size: 22, color: C.muted, anchor: 'middle' }) + text(X + 470, 326, '0', { size: 40, weight: 700, color: C.green, anchor: 'middle' });
  b += text(X + 280, 365, 'ESP32 has one built in: INPUT_PULLUP', { size: 22, color: C.muted, anchor: 'middle' });
  return svg(1160, 400, b);
};

// 10. "nope / yes" two-panel meme (original stick figure)
D['claude-verify-meme'] = () => {
  seed = 550; let b = '';
  b += rect(20, 20, 300, 200, solid('#FDECEC')) + rect(320, 20, 760, 200, solid(C.white));
  b += rect(20, 220, 300, 200, solid('#E7F4EC')) + rect(320, 220, 760, 200, solid(C.white));
  b += person(150, 62, { face: 'frown', scale: 0.55, arms: [[110, -50], [-50, 70]] });
  b += rect(205, 40, 50, 56, solid(C.white, { strokeWidth: 2.4 }));
  b += person(150, 262, { face: 'smile', scale: 0.55, arms: [[150, -10], [-50, 70]] });
  b += text(700, 110, 'Ask Claude → wire it → power on', { size: 34, anchor: 'middle' }) + text(700, 160, '(GPIO12 says hi)', { size: 24, color: C.red, anchor: 'middle' });
  b += text(700, 300, 'Ask Claude → check the datasheet', { size: 34, weight: 700, anchor: 'middle' }) + text(700, 345, '→ then wire it → then power on', { size: 34, weight: 700, anchor: 'middle' });
  b += cross(1040, 60, 20) + tick(1040, 260, 1.2);
  return svg(1100, 440, b);
};

// 11. why a speaker needs an amplifier
D['speaker-amp'] = () => {
  seed = 600; let b = '';
  b += rect(30, 140, 150, 90, solid(C.ink)) + text(105, 195, 'GPIO', { size: 30, weight: 700, color: C.white, anchor: 'middle' });
  b += text(105, 270, '≈ 40 mA', { size: 30, weight: 700, color: C.green, anchor: 'middle' }) + text(105, 300, '(typical)', { size: 20, color: C.muted, anchor: 'middle' });
  b += pth('M180 178 L330 178 M180 192 L330 192', { stroke: C.tea, strokeWidth: 3 }); // thin straw
  b += rect(330, 110, 200, 150, hatch(C.saffron)) + text(430, 195, 'amplifier', { size: 30, weight: 700, anchor: 'middle' });
  b += line(430, 60, 430, 110, { stroke: C.red, strokeWidth: 4 }) + text(430, 50, '5 V supply', { size: 22, weight: 700, color: C.red, anchor: 'middle' });
  b += rect(530, 150, 170, 70, solid(C.tea, { strokeWidth: 2 })); // fat pipe
  b += rect(700, 130, 50, 110, solid(C.ink)) + poly([[750, 130], [810, 90], [810, 280], [750, 240]], solid(C.muted));
  [50, 85].forEach(r => { b += arc(825, 185, r, r * 1.7, -Math.PI / 3, Math.PI / 3, false, { stroke: C.saffron, strokeWidth: 3 }); });
  b += text(890, 330, 'speaker wants ≈ 400 mA', { size: 28, weight: 700, color: C.red, anchor: 'end' });
  b += text(890, 362, 'if a 3.3 V pin drove it: 3.3 V ÷ 8 Ω ≈ 0.4 A', { size: 21, color: C.muted, anchor: 'end' });
  b += text(255, 160, 'thin straw', { size: 20, color: C.muted, anchor: 'middle' }) + text(615, 140, 'big pipe', { size: 20, color: C.muted, anchor: 'middle' });
  return svg(900, 380, b);
};

// 12. the agent loop
D['agent-loop'] = () => {
  seed = 650; let b = '';
  const cx = 360, cy = 220, R = 165;
  b += circ(cx, cy, 170, solid(C.sticky)) + text(cx, cy - 4, 'Claude', { size: 34, weight: 700, anchor: 'middle' }) + text(cx, cy + 32, 'Code', { size: 34, weight: 700, anchor: 'middle' });
  const steps = [['writes firmware', C.white], ['compiles', C.white], ['uploads', C.white], ['reads serial', C.white], ['YOU: press the button', '#FDE3CF']];
  steps.forEach(([t, fill], i) => {
    const a = -Math.PI / 2 + i * 2 * Math.PI / steps.length;
    const x = cx + R * 1.45 * Math.cos(a), y = cy + R * Math.sin(a);
    const w = t.length > 14 ? 270 : 190;
    b += rect(x - w / 2, y - 30, w, 60, solid(fill, { strokeWidth: i === 4 ? 3.4 : 2.6, stroke: i === 4 ? C.terra : C.ink }));
    b += text(x, y + 9, t, { size: 25, weight: i === 4 ? 700 : 400, color: i === 4 ? C.terra : C.ink, anchor: 'middle' });
    const a2 = a + 2 * Math.PI / steps.length * 0.5;
    const ax = cx + R * 1.2 * Math.cos(a2), ay = cy + R * 0.82 * Math.sin(a2);
    b += arrow(ax - 18 * Math.sin(a2) * -1, ay - 18 * Math.cos(a2), ax + 18 * Math.sin(a2) * -1, ay + 18 * Math.cos(a2), { stroke: C.muted, strokeWidth: 2.4 });
  });
  b += text(820, 120, 'The agent can\'t', { size: 30, weight: 700 }) + text(820, 158, 'see the wires.', { size: 30, weight: 700 });
  b += text(820, 210, 'You are its eyes', { size: 26, color: C.muted }) + text(820, 244, 'and hands.', { size: 26, color: C.muted });
  return svg(1120, 440, b);
};

// 13. the ESP32 is the server: office vs home
D['local-server'] = () => {
  seed = 700; let b = '';
  b += pth('M30 400 L30 120 L330 30 L630 120 L630 400 Z', solid(C.white, { strokeWidth: 3 }));
  b += text(330, 100, 'Office Wi-Fi', { size: 30, weight: 700, anchor: 'middle' });
  b += rect(270, 250, 120, 70, solid(C.green)) + text(330, 294, 'ESP32', { size: 26, weight: 700, color: C.white, anchor: 'middle' });
  const phone = (x, y) => rect(x, y, 46, 80, solid(C.white, { strokeWidth: 2.6 })) + rect(x + 8, y + 10, 30, 50, solid('#D6E6FA', { strokeWidth: 1.4 }));
  [[80, 160], [90, 290], [530, 170]].forEach(([x, y]) => { b += phone(x, y); b += line(x + (x < 300 ? 46 : 0), y + 40, x < 300 ? 270 : 390, 285, { stroke: C.green, strokeWidth: 2.4, strokeLineDash: [8, 8] }); b += tick(x + 23, y - 20, 0.7); });
  // home
  b += pth('M780 400 L780 230 L900 150 L1020 230 L1020 400 Z', solid(C.cream, { strokeWidth: 3 }));
  b += text(900, 215, 'Home', { size: 28, weight: 700, anchor: 'middle' });
  b += person(900, 260, { scale: 0.55, arms: [[-30, 40], [35, 20]] }) + phone(930, 280);
  b += line(780, 300, 640, 300, { stroke: C.red, strokeWidth: 3, strokeLineDash: [10, 10] }) + cross(710, 300, 18);
  b += text(710, 350, 'can\'t reach', { size: 24, weight: 700, color: C.red, anchor: 'middle' });
  return svg(1050, 420, b);
};

// 14. isolation meme
D['isolation-meme'] = () => {
  seed = 750; let b = '';
  const rx = 550;
  b += rect(rx - 80, 40, 160, 60, hatch(C.cream, { hachureGap: 8 })) + line(rx - 50, 40, rx - 66, 6) + line(rx + 50, 40, rx + 66, 6);
  b += text(rx, 80, 'Office Wi-Fi', { size: 24, weight: 700, anchor: 'middle' });
  [40, 70].forEach(r => { b += arc(rx - 160, 70, r, r, Math.PI * 0.75, Math.PI * 1.25, false, { stroke: C.blue, strokeWidth: 2.4 }); b += arc(rx + 160, 70, r, r, -Math.PI * 0.25, Math.PI * 0.25, false, { stroke: C.blue, strokeWidth: 2.4 }); });
  b += person(260, 170, { arms: [[140, -12], [-40, 70]], sign: 'PHONE', signColor: C.blue, scale: 1.08 });
  b += person(840, 170, { arms: [[-140, -12], [40, 70]], sign: 'ESP32', signColor: C.green, scale: 1.08 });
  b += circ(rx, 228, 86, { stroke: C.red, strokeWidth: 5, fill: C.white, fillStyle: 'solid' }) + line(rx - 30, 258, rx + 30, 198, { stroke: C.red, strokeWidth: 5 });
  b += text(rx, 310, 'client isolation', { size: 26, weight: 700, color: C.red, anchor: 'middle' });
  b += bubble(60, 14, 250, 66, 230, 125, 'Where are you??', 28) + bubble(790, 14, 260, 66, 870, 125, 'I\'m right HERE!', 28);
  return svg(1100, 425, b);
};

// 15. live scoreboard
D['scoreboard'] = () => {
  seed = 800; let b = '';
  b += rect(20, 20, 760, 330, solid('#1F2A24', { strokeWidth: 4 }));
  b += text(400, 80, 'TEA  vs  COFFEE', { size: 40, weight: 700, color: C.white, anchor: 'middle' });
  b += text(80, 160, 'TEA', { size: 30, weight: 700, color: C.white }) + rect(200, 128, 420, 44, solid(C.tea, { strokeWidth: 2, stroke: C.white })) + text(660, 162, '14', { size: 36, weight: 700, color: C.white });
  b += text(80, 240, 'COFFEE', { size: 30, weight: 700, color: C.white }) + rect(200, 208, 180, 44, solid(C.chai, { strokeWidth: 2, stroke: C.white })) + text(660, 242, '6', { size: 36, weight: 700, color: C.white });
  b += text(400, 318, 'round closes in 02:41 · coffee needs a miracle', { size: 24, color: '#BFD8C9', anchor: 'middle' });
  return svg(800, 370, b);
};

fs.mkdirSync(out, { recursive: true });
for (const [name, fn] of Object.entries(D)) fs.writeFileSync(path.join(out, name + '.svg'), fn());
console.log('wrote', Object.keys(D).length, 'diagrams to', out);
