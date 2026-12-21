import {albumPrint} from './sleeve.js';
import {pearlDome, radialFinish} from './discman-finish.js?v=47';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Sony CD WALKMAN D-EJ011 (2004). Dimensions in millimetres: 137 mm diameter x 27.6 mm thick.
const tau = Math.PI * 2;
const metal = (color, metalness = 0.58, roughness = 0.32, extras = {}) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, ...extras });

function mount(parent, object, x = 0, y = 0, z = 0) {
  parent.add(object); object.position.set(x, y, z); return object;
}
function mesh(p, geo, mat, ...pos) {
  const m = mount(p, new T.Mesh(geo, mat), ...pos);
  m.castShadow = m.receiveShadow = !mat.transparent;
  return m;
}
function box(p, mat, w, h, d, r, ...pos) {
  return mesh(p, new RoundedBoxGeometry(w, h, d, 3, r), mat, ...pos);
}
function cyl(p, mat, r, h, ...pos) {
  return mesh(p, new T.CylinderGeometry(r, r, h, r > 30 ? 160 : 48), mat, ...pos);
}
function bead(p, mat, r, s, y, x = 0, z = 0) {
  const m = mesh(p, new T.TorusGeometry(r, s, 12, r > 30 ? 192 : 56), mat, x, y, z);
  m.rotation.x = -Math.PI / 2;
  return m;
}
function lathe(p, mat, pts, planarR = 0, ...pos) {
  const geo = new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), 192);
  if (planarR) {
    const { position, uv } = geo.attributes;
    for (let i = 0; i < position.count; i++) {
      uv.setXY(i, 0.5 + position.getX(i) / (2 * planarR), 0.5 - position.getZ(i) / (2 * planarR));
    }
    uv.needsUpdate = true;
  }
  return mesh(p, geo, mat, ...pos);
}
function paint(w, h, scale, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale);
  const c = canvas.getContext('2d');
  c.scale(canvas.width / w, canvas.height / h); c.translate(w / 2, h / 2);
  draw(c);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
  return map;
}
function print(p, w, h, map, x, y, z, under = false, mat = null, circle = false) {
  const m = mesh(p, circle ? new T.CircleGeometry(w / 2, 192) : new T.PlaneGeometry(w, h),
    mat || metal(0xffffff, 0.08, 0.4, { map, transparent: true, depthWrite: false }), x, y, z);
  m.rotation.x = under ? Math.PI / 2 : -Math.PI / 2;
  m.castShadow = false;
  return m;
}
function text(c, str, x, y, size, color = '#22262b', font = 'bold', family = 'Arial, sans-serif') {
  c.fillStyle = color; c.textBaseline = 'middle'; c.textAlign = 'center';
  c.font = `${font} ${size}px ${family}`; c.fillText(str, x, y);
}
function ring(c, r, color, width = 0.1) {
  c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.arc(0, 0, r, 0, tau); c.stroke();
}
function sonyGlyph(c, x, y, w, color) {
  c.save(); c.translate(x - w / 2, y - w * 0.096); c.scale(w / 110, w / 110); c.fillStyle = color;
  c.fill(new Path2D('M25 1H22L21 2C17 0 5 -1 1 4C-3 11 6 12 11 13L19 14Q25 17 14 18Q5 18 3 13H0V21H3L4 19Q11 22 20 21C29 20 30 10 21 9L9 7Q3 6 7 4Q18 1 22 8H25Z M28 10.5C28 -4 58 -4 58 10.5C58 25 28 25 28 10.5Z M35 10.5C35 21 51 21 51 10.5C51 0 35 0 35 10.5Z M59 1H69L81 13V4H78V1H88V4H85V21H79L66 8V18H69V21H59V18H62V4H59Z M85 1H98V4H95L100 10L105 4H102V1H112V4H109L102 13V18H106V21H92V18H96V13L88 4H85Z'), 'evenodd');
  c.restore();
}

// Iconic 2000s Sony Walkman "W." wave + dot emblem.
function walkmanWave(c, cx, cy, scale, color = '#121418') {
  c.save();
  c.translate(cx, cy);
  c.scale(scale, scale);
  c.fillStyle = color;
  c.strokeStyle = color;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  // Left small drop + continuous fluid S-W wave culminating in upper-right bead.
  c.lineWidth = 2.6;
  c.beginPath();
  c.moveTo(-7.2, 0.2);
  c.bezierCurveTo(-5.8, -0.5, -5.2, 3.2, -3.5, 3.2);
  c.bezierCurveTo(-1.7, 3.2, -1.6, -2.5, 0.3, -2.5);
  c.bezierCurveTo(2.2, -2.5, 2.0, 2.5, 4.1, 2.5);
  c.bezierCurveTo(6.1, 2.5, 6.0, -3.2, 8.2, -3.2);
  c.stroke();
  // Weighted bulbous tips & separate trailing lower-right dot characteristic of the Sony W. emblem.
  for (const [x, y, r] of [[-7.3, 0.2, 1.45], [-3.5, 3.0, 1.65], [0.3, -2.3, 1.85], [4.1, 2.2, 2.05], [8.3, -3.1, 2.55], [11.8, 1.2, 2.65]]) {
    c.beginPath(); c.arc(x, y, r, 0, tau); c.fill();
  }
  c.restore();
}

// Arced perimeter text ("C D   W A L K M A N   D - E J 0 1 1") matching Photos 1–5.
function arcText(c, str, radius, startAngle, endAngle, size, color) {
  const chars = [...str];
  c.save();
  c.fillStyle = color;
  c.font = `600 ${size}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  chars.forEach((ch, i) => {
    const t = chars.length > 1 ? i / (chars.length - 1) : 0.5;
    const a = startAngle + (endAngle - startAngle) * t;
    c.save();
    c.rotate(a);
    c.translate(0, radius);
    c.fillText(ch, 0, 0);
    c.restore();
  });
  c.restore();
}

// Top dome lid colour & embossed chrome relief maps mapped cleanly onto the 3D dome.
function buildDomeMaps(R) {
  const colorMap = paint(R * 2, R * 2, 14, c => {
    const grad = c.createRadialGradient(-8, -10, 4, 0, 0, R);
    grad.addColorStop(0, '#dcdfe2');
    grad.addColorStop(0.55, '#d5d8dc');
    grad.addColorStop(0.92, '#c8ccd1');
    grad.addColorStop(1, '#b5b9bf');
    c.fillStyle = grad;
    c.fillRect(-R, -R, R * 2, R * 2);
    // Subtle dark hairline grooves framing the central mirror-chrome ring & outer bevel.
    ring(c, 22.35, '#2b2e3355', 0.35);
    ring(c, 27.45, '#2b2e3355', 0.35);
    // Raised chrome-silver SONY wordmark at left (~9 o'clock, matching Photos 2 & 5).
    sonyGlyph(c, -45.5, -5.2, 22.5, '#f2f4f7');
    // Gloss-black Walkman W. emblem at right (~3 o'clock, matching Photos 2 & 5).
    walkmanWave(c, 45.5, 3.0, 0.94, '#111318');
    // Crisp curved perimeter model legend along lower-right arc.
    // Canvas y points toward +Z (front), so angle 0 is 6 o'clock (+Z), negative angles sweep right toward 3 o'clock!
    arcText(c, 'C D   W A L K M A N   D - E J 0 1 1', 56.5, -0.18, -1.32, 2.35, '#2c3037');
  });

  const reliefMap = paint(R * 2, R * 2, 14, c => {
    c.fillStyle = '#808080';
    c.fillRect(-R, -R, R * 2, R * 2);
    // Raised embossed SONY serif letters catch crisp chrome highlights.
    c.shadowColor = '#ffffff'; c.shadowBlur = 0.7;
    sonyGlyph(c, -45.5, -5.2, 22.5, '#ffffff');
    c.shadowBlur = 0;
    // Slight dark recess line along the chrome ring boundary.
    ring(c, 22.35, '#404040', 0.4);
    ring(c, 27.45, '#404040', 0.4);
  });

  return { colorMap, reliefMap };
}

// Curved front-rim LCD strip (compact single-row 7-segment display in the black rim).
function rimLcd(c, seconds = 0, on = false, track = 1, colon = true) {
  const bg = c.createLinearGradient(0, -4.4, 0, 4.4);
  bg.addColorStop(0, '#6c7c74'); bg.addColorStop(0.28, '#93a498'); bg.addColorStop(1, '#aebea9');
  c.fillStyle = bg; c.fillRect(-16, -4.4, 32, 8.8);
  const ink = '#132122';
  // Top micro status indicators: play/pause, G-PRO, battery
  if (on) {
    c.fillStyle = ink;
    c.beginPath(); c.moveTo(-13.8, -3.5); c.lineTo(-13.8, -1.7); c.lineTo(-12.2, -2.6); c.closePath(); c.fill();
  } else {
    c.fillStyle = ink; c.fillRect(-13.8, -3.5, 0.55, 1.8); c.fillRect(-12.9, -3.5, 0.55, 1.8);
  }
  text(c, 'G-PRO', -6.8, -2.6, 1.45, ink);
  text(c, 'ESP', 1.2, -2.6, 1.35, ink);
  c.strokeStyle = ink; c.lineWidth = 0.28; c.strokeRect(10.0, -3.45, 4.2, 1.7);
  c.fillStyle = ink; c.fillRect(14.3, -2.95, 0.45, 0.7);
  for (let i = 0; i < 3; i++) c.fillRect(10.4 + i * 1.22, -3.12, 0.95, 1.04);

  function digit(x, n) {
    c.save(); c.translate(x, 1.15); c.transform(1, 0, -0.09, 1, 0, 0);
    const segs = [[0, -2.25, 0], [1.4, -1.12, 1], [1.4, 1.12, 1], [0, 2.25, 0], [-1.4, 1.12, 1], [-1.4, -1.12, 1], [0, 0, 0]];
    segs.forEach(([dx, dy, v], i) => {
      c.save(); c.translate(dx, dy); c.rotate(v * Math.PI / 2); c.scale(v ? 0.78 : 1, 1);
      c.fillStyle = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgecd', 'abc', 'abcdefg', 'abcdfg'][n].includes('abcdefg'[i]) ? ink : '#1c2b2c15';
      c.fill(new Path2D('M-1.36 0L-1.02 -.32H1.02L1.36 0L1.02 .32H-1.02Z'));
      c.restore();
    });
    c.restore();
  }
  const mm = Math.floor(seconds / 60) % 100, ss = seconds % 60;
  digit(-12.2, Math.floor(track / 10) % 10);
  digit(-8.0, track % 10);
  digit(-2.2, Math.floor(mm / 10));
  digit(2.0, mm % 10);
  digit(7.4, Math.floor(ss / 10));
  digit(11.6, ss % 10);
  c.fillStyle = colon ? ink : '#1c2b2c15';
  c.fillRect(4.45, -0.25, 0.7, 0.7);
  c.fillRect(4.32, 1.85, 0.7, 0.7);
  // Subtle diagonal glass highlight across curved LCD.
  c.fillStyle = '#ffffff1c';
  c.beginPath(); c.moveTo(-16, -4.4); c.lineTo(2, -4.4); c.lineTo(-6, 4.4); c.lineTo(-16, 4.4); c.fill();
}

function discArt(c) {
  c.fillStyle = '#c5ced7'; c.fillRect(-60, -60, 120, 120);
  const radial = c.createRadialGradient(0, 0, 17, 0, 0, 60);
  for (const [t, v] of [[0, '#9da3af'], [0.15, '#d9dcdf'], [0.18, '#bfc4ca'], [0.94, '#d5d9dc'], [1, '#95979f']]) radial.addColorStop(t, v);
  c.fillStyle = radial; c.fillRect(-60, -60, 120, 120);
  for (let i = 0; i < 195; i++) {
    c.save(); c.rotate(i * 0.009 - 1.08); c.fillStyle = '#192536'; c.fillRect(0, -23, i % 3 ? 0.05 : 0.13, 2.1); c.restore();
  }
  ring(c, 58.5, '#ffffff99', 0.55); ring(c, 57.9, '#272b3a66');
  ring(c, 24.8, '#faffffb3', 0.5); ring(c, 23.9, '#647988', 0.25);
  const ink = '#203449';
  text(c, 'SONY', 0, -44, 5, ink, '900', 'Georgia,serif');
  text(c, 'CD–R', 0, -36, 3, ink);
  text(c, '80', 0, 39, 12, ink, 'italic 900');
  text(c, 'MIN   /   700 MB', 0, 46, 2.3, ink);
}

export function createModel() {
  const root = new T.Group();
  root.name = 'Sony CD WALKMAN D-EJ011';
  const R = 68.5;

  const chrome = new T.MeshPhysicalMaterial({ color: 0xf4f6f9, metalness: 0.99, roughness: 0.055, clearcoat: 0.4, clearcoatRoughness: 0.05, envMapIntensity: 1.45 });
  const satin = metal(0x8c929b, 0.62, 0.34);
  const bodyBlack = new T.MeshPhysicalMaterial({ color: 0x07080a, metalness: 0.05, roughness: 0.36, clearcoat: 0.22, clearcoatRoughness: 0.34, envMapIntensity: 0.45 });
  const rimGloss = new T.MeshPhysicalMaterial({ color: 0x030406, metalness: 0.08, roughness: 0.12, clearcoat: 0.92, clearcoatRoughness: 0.08, envMapIntensity: 0.55 });
  const charcoal = metal(0x121418, 0.16, 0.44, { envMapIntensity: 0.5 });
  const rubber = metal(0x060709, 0.01, 0.84, { envMapIntensity: 0.3 });
  const lensGlass = new T.MeshPhysicalMaterial({ color: 0x4fd5ff, metalness: 0.1, roughness: 0.08, clearcoat: 1, emissive: 0x104a66, emissiveIntensity: 0.35 });
  const yellowJack = metal(0xe4b824, 0.2, 0.32);

  // Sculpted matte-black lower chassis bowl (sleek pebble profile, y = -13.0 .. +6.2 mm).
  const lowerProfile = [
    [0, -13.0], [50.0, -13.0], [55.5, -12.6], [60.2, -11.5], [64.0, -9.6],
    [66.6, -7.0], [68.0, -3.6], [68.55, 0.2], [68.4, 3.6], [67.8, 5.6],
    [66.9, 6.2], [63.2, 6.2], [62.2, 4.6], [61.9, -0.8], [0, -0.8]
  ];
  lathe(root, bodyBlack, lowerProfile);
  // Subtle recessed seam lip & inner CD tray floor.
  bead(root, charcoal, 67.2, 0.28, 6.1);
  cyl(root, charcoal, 61.9, 0.5, 0, -0.65, 0);

  // Rubber base feet, bottom model plate & battery door.
  for (const a of [-0.9, 0.9, Math.PI]) cyl(root, rubber, 4.2, 1.0, 50 * Math.sin(a), -13.2, 50 * Math.cos(a));
  box(root, charcoal, 66, 0.4, 32, 0.2, 0, -13.05, -24);
  print(root, 54, 22, paint(54, 22, 14, c => {
    c.fillStyle = '#1b1d22'; c.fillRect(-27, -11, 54, 22);
    sonyGlyph(c, -15, -6.5, 16, '#e6e8ec');
    text(c, 'CD WALKMAN  D-EJ011', 10, -6.5, 2.0, '#e6e8ec');
    text(c, 'COMPACT DISC PLAYER    DC 4.5V', 0, -0.8, 1.9, '#cfd4dc');
    text(c, 'SONY CORPORATION   CLASS 1 LASER PRODUCT', 0, 3.6, 1.6, '#b8bec7');
    text(c, '3V (2 x LR6 / AA)   G-PROTECTION', 0, 7.6, 1.5, '#9ea4ad');
  }), 0, -13.08, 17, true);

  // Optical laser pickup sled & gleaming iridescent objective lens inside the disc chamber!
  box(root, rubber, 10.5, 0.6, 36, 0.3, 18, -0.35, 16).rotation.y = 0.52;
  const sled = mount(root, new T.Group(), 19, -0.05, 17); sled.rotation.y = 0.52;
  for (const sx of [-3.4, 3.4]) cyl(sled, chrome, 0.55, 34, sx, 0.1, 0).rotation.x = Math.PI / 2;
  box(sled, charcoal, 8.2, 1.4, 9.6, 0.4, 0, 0.25, 2);
  cyl(sled, bodyBlack, 2.4, 0.7, 0, 1.05, 2);
  mesh(sled, new T.SphereGeometry(1.45, 24, 16), lensGlass, 0, 1.25, 2).scale.y = 0.48;

  // Curved front-rim glossy black LCD bezel & live curved segment LCD (at +Z front, angle = 0°!).
  const lcdRadius = 68.72;
  const lcdArc = 0.46; // ~26.4 degrees along the curved front rim
  const bezelGeo = new T.CylinderGeometry(lcdRadius, lcdRadius, 9.2, 48, 1, true, -lcdArc / 2, lcdArc);
  mesh(root, bezelGeo, rimGloss, 0, 1.25, 0);
  const lcdMap = paint(32, 8.8, 28, rimLcd);
  const lcdMat = new T.MeshStandardMaterial({ map: lcdMap, roughness: 0.14, metalness: 0.08 });
  const lcdArcGeo = new T.CylinderGeometry(lcdRadius + 0.14, lcdRadius + 0.14, 6.4, 48, 1, true, -lcdArc * 0.43, lcdArc * 0.86);
  mesh(root, lcdArcGeo, lcdMat, 0, 1.25, 0);
  // Subtle chrome hairline border above/below the curved rim LCD.
  const lcdGlass = new T.MeshPhysicalMaterial({ color: 0x0e1418, transparent: true, opacity: 0.22, roughness: 0.06, clearcoat: 1, depthWrite: false });
  mesh(root, new T.CylinderGeometry(lcdRadius + 0.24, lcdRadius + 0.24, 7.6, 48, 1, true, -lcdArc * 0.46, lcdArc * 0.92), lcdGlass, 0, 1.25, 0).renderOrder = 2;

  const lcdCtx = lcdMap.image.getContext('2d');
  let lastDisplay = '';
  function updateDisplay(seconds, on, track, colon = true) {
    const state = [seconds, on, track, colon].join(':');
    if (state === lastDisplay) return;
    lastDisplay = state;
    rimLcd(lcdCtx, seconds, on, track, colon);
    lcdMap.needsUpdate = true;
  }

  // Curved tactile matte-black rim buttons on the front side walls (interactive via userData.control!).
  const keys = [];
  function rimButton(angle, width, height, control, glyphFn) {
    const g = mount(root, new T.Group(), 68.2 * Math.sin(angle), 1.3, 68.2 * Math.cos(angle));
    g.rotation.y = angle;
    g.userData.control = control;
    g.userData.angle = angle;
    box(g, rimGloss, width + 1.4, height + 1.0, 1.2, 0.45, 0, 0, -0.2);
    box(g, bodyBlack, width, height, 2.2, 0.72, 0, 0, 0.45);
    if (glyphFn) {
      const iconMap = paint(width, height, 24, glyphFn);
      const dec = mesh(g, new T.PlaneGeometry(width * 0.82, height * 0.72),
        metal(0xffffff, 0.05, 0.5, { map: iconMap, transparent: true, depthWrite: false }), 0, 0, 1.6);
      dec.castShadow = false;
    }
    keys.push(g);
    return g;
  }

  // Right of front LCD: Play/Pause, Stop, Prev, Next (matching Photo 5 rim silhouette!).
  rimButton(0.36, 10.5, 4.6, 'play', c => {
    c.fillStyle = '#c8cdd4';
    c.beginPath(); c.moveTo(-3.2, -1.5); c.lineTo(-3.2, 1.5); c.lineTo(-0.4, 0); c.closePath(); c.fill();
    c.fillRect(0.8, -1.4, 0.85, 2.8); c.fillRect(2.3, -1.4, 0.85, 2.8);
  });
  rimButton(0.55, 7.6, 4.4, 'stop', c => { c.fillStyle = '#b8bec6'; c.fillRect(-1.4, -1.4, 2.8, 2.8); });
  rimButton(0.72, 7.8, 4.4, 'previous', c => {
    c.fillStyle = '#b8bec6';
    c.fillRect(-2.8, -1.35, 0.75, 2.7);
    for (const ox of [-1.7, 0.6]) { c.beginPath(); c.moveTo(ox + 2.1, -1.35); c.lineTo(ox + 2.1, 1.35); c.lineTo(ox, 0); c.closePath(); c.fill(); }
  });
  rimButton(0.88, 7.8, 4.4, 'next', c => {
    c.fillStyle = '#b8bec6';
    c.fillRect(2.1, -1.35, 0.75, 2.7);
    for (const ox of [-2.7, -0.4]) { c.beginPath(); c.moveTo(ox, -1.35); c.lineTo(ox, 1.35); c.lineTo(ox + 2.1, 0); c.closePath(); c.fill(); }
  });

  // Left of front LCD: OPEN sliding latch, VOL -/+, P MODE (matching Photo 5!).
  const openSlider = mount(root, new T.Group(), 68.2 * Math.sin(-0.36), 1.3, 68.2 * Math.cos(-0.36));
  openSlider.rotation.y = -0.36;
  box(openSlider, rimGloss, 12.5, 5.0, 1.4, 0.6, 0, 0, -0.2);
  box(openSlider, charcoal, 8.6, 4.0, 2.1, 0.65, 0.5, 0, 0.5);
  for (let i = -2; i <= 2; i++) box(openSlider, satin, 0.42, 2.8, 0.45, 0.14, 0.5 + i * 1.15, 0, 1.55);

  const volRocker = mount(root, new T.Group(), 68.2 * Math.sin(-0.60), 1.3, 68.2 * Math.cos(-0.60));
  volRocker.rotation.y = -0.60;
  box(volRocker, rimGloss, 14.2, 4.6, 1.2, 0.5, 0, 0, -0.2);
  box(volRocker, bodyBlack, 13.0, 3.8, 2.0, 0.7, 0, 0, 0.45);
  const volDecal = mesh(volRocker, new T.PlaneGeometry(11.5, 3.0),
    metal(0xffffff, 0.05, 0.5, { map: paint(11.5, 3.0, 24, c => text(c, '−   VOL   +', 0, 0, 1.55, '#aeb5be')), transparent: true, depthWrite: false }), 0, 0, 1.52);
  volDecal.castShadow = false;

  const pMode = mount(root, new T.Group(), 68.2 * Math.sin(-0.84), 1.3, 68.2 * Math.cos(-0.84));
  pMode.rotation.y = -0.84;
  box(pMode, rimGloss, 8.2, 4.2, 1.2, 0.5, 0, 0, -0.2);
  box(pMode, bodyBlack, 7.0, 3.4, 2.0, 0.65, 0, 0, 0.45);

  // Side / rear jacks: 3.5 mm headphone jack at left-rear (~8 o'clock) + DC IN 4.5V at right-rear.
  function port(angle, ringMat, pin = false) {
    const g = mount(root, new T.Group(), 68.3 * Math.sin(angle), 0.2, 68.3 * Math.cos(angle));
    g.rotation.y = angle;
    cyl(g, rimGloss, 3.2, 1.4, 0, 0, 0).rotation.x = Math.PI / 2;
    cyl(g, ringMat, 2.65, 0.45, 0, 0, 0.65).rotation.x = Math.PI / 2;
    cyl(g, rimGloss, 1.85, 0.5, 0, 0, 0.75).rotation.x = Math.PI / 2;
    if (pin) cyl(g, chrome, 0.55, 0.35, 0, 0, 1.05).rotation.x = Math.PI / 2;
  }
  port(-1.95, chrome, false);      // PHONES 3.5mm
  port(2.28, yellowJack, true);    // DC IN 4.5V

  // Rear hidden low-profile hinge barrel (at -Z).
  for (const x of [-16, 0, 16]) cyl(root, x === 0 ? bodyBlack : charcoal, 3.3, x === 0 ? 22 : 10, x, 5.8, -64.5).rotation.z = Math.PI / 2;
  const hinge = mount(root, new T.Group(), 0, 5.8, -64.5);
  const lid = mount(hinge, new T.Group(), 0, -5.8, 64.5);

  // Inner black lid shell + subtle interior mould ribs & laser caution sticker.
  lathe(lid, bodyBlack, [[0, 6.2], [62.2, 6.2], [64.2, 6.4], [67.4, 6.6], [67.8, 7.6], [67.5, 8.6], [0, 8.6]]);
  for (const r of [60.8, 28.0, 12.2]) bead(lid, charcoal, r, 0.28, 6.12);
  cyl(lid, charcoal, 9.6, 0.45, 0, 6.02, 0);
  print(lid, 38, 12, paint(38, 12, 15, c => {
    c.fillStyle = '#25272c'; c.fillRect(-19, -6, 38, 12);
    text(c, 'CAUTION', 0, -3.2, 2.1, '#f4b84a');
    text(c, 'CLASS 1 LASER PRODUCT', 0, 0.4, 1.55, '#e8eaee');
    text(c, 'AVOID DIRECT EYE EXPOSURE', 0, 3.4, 1.45, '#cfd4dc');
  }), 0, 6.05, 40, true);

  // Sculpted pearl-silver domed lid of the Sony CD WALKMAN D-EJ011!
  // Gently convex saucer curve (centre y = 14.3 mm -> outer rim y = 8.9 mm)
  // interrupted cleanly by the iconic recessed mirror-chrome circular ring (r = 22.4 .. 27.4 mm)!
  const domeY = r => 14.35 - 4.75 * Math.pow(r / 67.6, 2.15);
  const { colorMap: domeColor, reliefMap: domeRelief } = buildDomeMaps(R);
  const domeMat = pearlDome(domeColor, domeRelief);

  // 1. Central flush domed silver medallion (r = 22.35 -> 0 so LatheGeometry normals face +Y!).
  const innerDomePts = [[22.55, domeY(22.35) - 0.55]];
  for (let i = 16; i >= 0; i--) {
    const r = (i / 16) * 22.35;
    innerDomePts.push([r, domeY(r)]);
  }
  lathe(lid, domeMat, innerDomePts, R);

  // 2. Iconic recessed mirror-polished chrome circular ring (r = 27.45 -> 22.45 for +Y normals!).
  const chromeRingPts = [];
  const yIn = domeY(22.45), yOut = domeY(27.45);
  chromeRingPts.push([27.52, yOut - 0.58]);
  for (let i = 14; i >= 0; i--) {
    const t = i / 14;
    const r = 22.55 + t * 4.82;
    const dip = 0.68 * Math.sin(t * Math.PI);
    const yBase = yIn + (yOut - yIn) * t;
    chromeRingPts.push([r, yBase - 0.16 - dip * 0.55]);
  }
  chromeRingPts.push([22.42, yIn - 0.58]);
  lathe(lid, chrome, chromeRingPts);

  // 3. Outer sculpted pearl-silver dome (r = 67.55 -> 27.45 curving up smoothly with +Y normals!).
  const yRim = domeY(66.4);
  const outerDomePts = [
    [67.55, 6.65],
    [67.80, yRim - 2.15],
    [67.65, yRim - 1.15],
    [67.15, yRim - 0.45]
  ];
  for (let i = 32; i >= 0; i--) {
    const r = 27.45 + (i / 32) * (66.4 - 27.45);
    outerDomePts.push([r, domeY(r)]);
  }
  outerDomePts.push([27.38, domeY(27.45) - 0.55]);
  lathe(lid, domeMat, outerDomePts, R);
  // Hairline dark gasket rim around outer silver lid edge.
  bead(lid, rimGloss, 67.72, 0.22, 7.1);

  // Spinning 120 mm iridescent polycarbonate CD with live Spotify album artwork!
  const rotor = mount(root, new T.Group(), 0, 1.35, 0);
  cyl(rotor, chrome, 59.9, 1.2, 0, 0, 0);
  const foil = paint(120, 120, 13, discArt);
  print(rotor, 119.5, 119.5, foil, 0, 0.65, 0, false, radialFinish(foil, true), true);
  cyl(rotor, satin, 18.8, 0.24, 0, 0.68, 0);
  bead(rotor, chrome, 18.6, 0.2, 0.84);
  cyl(rotor, rimGloss, 15.5, 0.3, 0, 0.81, 0);
  bead(rotor, satin, 14.7, 0.2, 0.98);
  cyl(rotor, charcoal, 9.8, 1.1, 0, 1.24, 0);
  bead(rotor, rimGloss, 9.0, 0.44, 1.62);
  cyl(rotor, rimGloss, 7.6, 1.42, 0, 1.42, 0);
  cyl(rotor, satin, 4.7, 0.42, 0, 2.02, 0);
  for (let i = 0; i < 3; i++) {
    const a = i * tau / 3;
    box(rotor, chrome, 2.5, 1.1, 2.5, 0.55, 7.6 * Math.sin(a), 1.85, 7.6 * Math.cos(a)).rotation.y = a;
  }

  const stock = document.createElement('canvas');
  stock.width = stock.height = foil.image.width;
  stock.getContext('2d').drawImage(foil.image, 0, 0);
  let customDisc = false, loadedOasis = false;
  const setAlbum = albumPrint(image => {
    const c = foil.image.getContext('2d');
    c.save(); c.resetTransform(); c.drawImage(stock, 0, 0); c.restore();
    foil.needsUpdate = true;
    if (!image) return;
    c.save(); c.beginPath(); c.arc(0, 0, customDisc ? 58.0 : 56.8, 0, tau); c.clip();
    const r = customDisc ? 59.0 : 57.0;
    c.drawImage(image, -r, -r, r * 2, r * 2);
    c.restore();
    foil.needsUpdate = true;
    window.dispatchEvent(new Event('texture-loaded'));
  });

  let pressed = null, press = 0, speed = 0;
  let clock = 0, trackNum = 1, lastProgress = null, lastReportedPos = -1;
  const setAlbumWithReset = (title, artist, url) => {
    if (!url) { clock = 0; trackNum = 1; lastProgress = null; lastReportedPos = -1; }
    const isOasis = title === 'Definitely Maybe' && artist === 'Oasis';
    if (isOasis && loadedOasis && url) return;
    customDisc = isOasis;
    loadedOasis = isOasis;
    setAlbum(title, artist, isOasis ? 'oasis-cd.jpg' : url);
  };
  return {
    root,
    setAlbum: setAlbumWithReset,
    press(key) { pressed = key; press = 1; },
    update(dt, amount, time, progress, on = false) {
      hinge.rotation.x = -1.44 * amount;
      speed += ((on ? 5.65 : 0) * (1 - amount * 0.83) - speed) * (1 - Math.exp(-dt * 4));
      rotor.rotation.y -= dt * speed;
      if (progress && progress !== lastProgress) {
        lastProgress = progress;
        trackNum = progress.track || 1;
        const pos = progress.position;
        if (Number.isFinite(pos)) {
          const previewClamped = progress.duration > 0 && progress.duration <= 31 && pos >= progress.duration - 0.8;
          const moved = Math.abs(pos - lastReportedPos) > 0.05;
          const stuckAtEnd = on && progress.duration > 0 && pos >= progress.duration - 0.8 && lastReportedPos >= progress.duration - 0.8;
          if (!previewClamped && (lastReportedPos < 0 || moved) && !stuckAtEnd) {
            if (!on || lastReportedPos < 0 || Math.abs(pos - clock) > 1.25 || pos < clock - 0.5) clock = pos;
          }
          lastReportedPos = pos;
        }
      }
      if (on) {
        clock += dt;
        const cap = progress?.duration > 0 ? Math.ceil(progress.duration) : 0;
        if (cap > 0 && clock >= cap + 0.5) clock = clock % cap;
      }
      const secs = Math.max(0, Math.floor(clock));
      const colon = !on || (clock % 1) < 0.65;
      updateDisplay(secs, on, trackNum, colon);
      press = Math.max(0, press - dt * 5.5);
      for (const key of keys) {
        const a = key.userData.angle;
        const inset = pressed === key.userData.control ? Math.sin(press * Math.PI) * 0.65 : 0;
        key.position.set((68.2 - inset) * Math.sin(a), 1.3, (68.2 - inset) * Math.cos(a));
      }
      return on || speed > 0.01 || press > 0;
    }
  };
}
