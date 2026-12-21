import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const PI = Math.PI;
const green = '#1ed760';
function canvas(w, h) {
  const el = document.createElement('canvas');
  el.width = w; el.height = h;
  return el.getContext('2d');
}

// Clean dark Spotify placeholder while cover artwork loads (never flashes an unrelated image).
function emptySleeve() {
  const c = canvas(800, 800);
  const bg = c.createLinearGradient(0, 0, 800, 800);
  bg.addColorStop(0, '#23252a'); bg.addColorStop(1, '#141518');
  c.fillStyle = bg; c.fillRect(0, 0, 800, 800);
  c.strokeStyle = 'rgba(255,255,255,0.08)'; c.lineWidth = 4;
  c.strokeRect(2, 2, 796, 796);
  // Subtle centered music-note emblem in muted grey.
  c.fillStyle = 'rgba(255,255,255,0.14)';
  c.beginPath(); c.arc(348, 468, 42, 0, PI * 2); c.arc(466, 444, 42, 0, PI * 2); c.fill();
  c.fillRect(378, 300, 18, 168); c.fillRect(496, 276, 18, 168);
  c.beginPath(); c.moveTo(378, 300); c.lineTo(514, 272); c.lineTo(514, 306); c.lineTo(378, 334); c.closePath(); c.fill();
  return c.canvas;
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  const l = (max + min) / 2;
  if (d === 0) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function hslCss(h, s, l) {
  return `hsl(${Math.round(h)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
}

// Extract the Spotify Now Playing ambient gradient directly from the album artwork.
function sampleMood(img) {
  try {
    const p = canvas(24, 24);
    p.drawImage(img, 0, 0, 24, 24);
    const d = p.getImageData(0, 0, 24, 24).data;
    // Bucket pixels into 18 hue bins weighted by saturation & mid-luminance so vivid
    // cover accents (e.g. Currents purple, IGOR pink, SOS ocean blue, After Hours crimson)
    // dominate while monochrome covers stay clean neutral charcoal.
    const bins = Array.from({ length: 18 }, () => ({ w: 0, hSin: 0, hCos: 0, s: 0, l: 0 }));
    let totalW = 0, satSum = 0, lumSum = 0;
    for (let i = 0; i < d.length; i += 4) {
      const [h, s, l] = rgbToHsl(d[i], d[i + 1], d[i + 2]);
      const midWeight = 1 - Math.abs(l - 0.5) * 1.5;
      const w = Math.max(0.05, midWeight) * (0.12 + s * s * 3.8);
      const b = bins[Math.floor(((h % 360) + 360) % 360 / 20) % 18];
      const rad = h * PI / 180;
      b.w += w; b.hSin += Math.sin(rad) * w; b.hCos += Math.cos(rad) * w; b.s += s * w; b.l += l * w;
      totalW += 1; satSum += s; lumSum += l;
    }
    const avgSat = satSum / Math.max(1, totalW);
    const avgLum = lumSum / Math.max(1, totalW);
    if (avgSat < 0.11) {
      // Monochrome / B&W cover (e.g. Adele 21, Billie Eilish): crisp charcoal Spotify gradient.
      const topL = avgLum > 0.45 ? 0.28 : 0.22;
      return [hslCss(220, 0.05, topL), hslCss(220, 0.05, topL * 0.52)];
    }
    let best = bins[0];
    for (const b of bins) if (b.w > best.w) best = b;
    const hue = (Math.atan2(best.hSin, best.hCos) * 180 / PI + 360) % 360;
    const sat = Math.min(0.68, Math.max(0.28, (best.s / best.w) * 0.88));
    const topL = Math.min(0.42, Math.max(0.26, (best.l / best.w) * 0.72));
    return [hslCss(hue, sat, topL), hslCss(hue, sat * 0.72, topL * 0.48)];
  } catch {
    return ['#3b3d42', '#1d1e22'];
  }
}

function player() {
  const c = canvas(900, 1950), placeholder = emptySleeve();
  const texture = new T.CanvasTexture(c.canvas);
  texture.colorSpace = T.SRGBColorSpace; texture.anisotropy = 8;
  let art = placeholder, mood = ['#2b2d33', '#16171b'], title = 'Messy', artist = 'Lola Young';
  let request = 0, elapsed = 0, duration = 228, playing = false;
  const white = '#ffffff', muted = '#d2cbc9';
  function text(str, x, y, size, weight = 500, align = 'left', color = white, width = 800) {
    c.fillStyle = color; c.textAlign = align;
    c.font = `${weight} ${size}px -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif`;
    c.fillText(str, x, y, width);
  }
  function round(x, y, w, h, r, color) {
    c.beginPath(); c.roundRect(x, y, w, h, r);
    if (color) { c.fillStyle = color; c.fill(); }
  }
  function dot(x, y, r, color = white) {
    c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.fill();
  }
  function line(path, w = 6, color = white) {
    c.strokeStyle = color; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(new Path2D(path));
  }
  function fill(path, color = white) { c.fillStyle = color; c.fill(new Path2D(path)); }
  function clock(sec) { return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; }
  function paint() {
    const bg = c.createLinearGradient(0, 0, 0, 1950);
    bg.addColorStop(0, mood[0]); bg.addColorStop(.54, mood[1]); bg.addColorStop(1, '#0e0f12');
    c.fillStyle = bg; c.fillRect(0, 0, 900, 1950);
    // System status and Dynamic Island
    text('9:41', 150, 77, 39, 700, 'center');
    round(315, 24, 270, 78, 39, '#030304');
    dot(545, 63, 20, '#0c0c13'); dot(545, 63, 13, '#121528'); dot(540, 57, 4, '#343854');
    for (let i = 0; i < 4; i++) round(625 + i * 13, 74 - i * 7 - 9, 9, 9 + i * 7, 3, white);
    for (const r of [8, 18, 28]) {
      c.beginPath(); c.arc(716, 75, r, -PI * .73, -PI * .27);
      c.lineWidth = 6; c.strokeStyle = white; c.stroke();
    }
    round(758, 47, 54, 27, 7); c.lineWidth = 3; c.stroke(); round(763, 52, 44, 17, 4, white); round(816, 55, 4, 11, 2, white);
    line('M70 181 l25 24 25 -24', 7);
    for (let i = 0; i < 3; i++) dot(786 + i * 18, 192, 5);
    const album21 = title === 'Rolling in the Deep' && artist === 'Adele';
    const brandY = album21 ? 169 : 190;
    dot(375, brandY, 29, green);
    for (let j = 0; j < 3; j++) line(`M${357 + j * 3} ${brandY - 8 + j * 8} q${18 - j * 2} -6 ${36 - j * 5} 3`, 5 - j * .8, '#13221c');
    text('Spotify', 414, brandY + 14, 40, 750);
    if (album21) text('ALBUM  •  21', 450, 242, 25, 600, 'center', muted);
    // Album sleeve
    c.save(); c.shadowColor = '#0006'; c.shadowBlur = 42; c.shadowOffsetY = 15;
    round(63, 296, 774, 774, 15, '#191a1f'); c.restore();
    c.save(); round(63, 296, 774, 774, 15); c.clip();
    const s = Math.min(art.width, art.height);
    c.drawImage(art, (art.width - s) / 2, (art.height - s) / 2, s, s, 63, 296, 774, 774); c.restore();
    text(title, 63, 1208, 58, 750, 'left', white, 658);
    text(artist, 65, 1270, 43, 500, 'left', muted, 650);
    dot(797, 1210, 37, green); line('M780 1209 l12 12 22 -24', 7, '#14201b');
    const length = 774 * elapsed / duration;
    round(63, 1359, 774, 10, 5, '#ffffff45'); round(63, 1359, Math.max(length, 10), 10, 5, white);
    dot(63 + length, 1364, 15);
    text(clock(elapsed), 63, 1419, 32, 500, 'left', muted); text('−' + clock(duration - elapsed), 837, 1419, 32, 500, 'right', muted);
    // Shuffle, previous, play, next, repeat
    line('M68 1521 h5 C103 1521 105 1573 132 1573 M68 1573 h5 Q83 1573 91 1559 M110 1536 Q119 1521 132 1521 M121 1510 l12 11 -12 11 M121 1562 l12 11 -12 11', 7, green);
    dot(100, 1600, 5, green);
    for (const sign of [-1, 1]) {
      c.save(); c.translate(450 + sign * 189, 1547); c.scale(sign, 1);
      fill('M-30 -35 Q-30 -40 -24 -36 L27 -4 Q33 0 27 4 L-24 36 Q-30 40 -30 35 Z');
      round(24, -37, 11, 74, 3, white); c.restore();
    }
    dot(450, 1547, 90);
    if (playing) { round(418, 1511, 23, 72, 4, '#111'); round(459, 1511, 23, 72, 4, '#111'); }
    else fill('M428 1508 Q428 1502 434 1506 L493 1543 Q500 1547 493 1551 L434 1588 Q428 1592 428 1586 Z', '#111');
    line('M768 1550 v-12 q0 -15 16 -15 h38 l-11 -11 M822 1523 l-11 11 M832 1544 v12 q0 15 -16 15 h-38 l11 11 M778 1571 l11 -11', 7);
    // Device picker, sharing and queue
    line('M87 1791 H67 V1750 H105 M99 1758 h25 v44 H99 Z M108 1794 h7', 5);
    line('M684 1769 h-13 v31 h43 v-31 h-13 M693 1781 v-41 m-14 14 14 -14 14 14', 5);
    fill('M785 1748 l17 10 -17 10 Z'); line('M811 1758 h24 M786 1776 h49 M786 1794 h49', 5);
    round(292, 1916, 316, 11, 6, white);
    texture.needsUpdate = true;
  }
  paint();
  return {
    texture,
    setAlbum(name, by, url) {
      title = name || 'Messy'; artist = by || 'Lola Young';
      const token = ++request;
      if (!url) { art = placeholder; mood = ['#2b2d33', '#16171b']; paint(); return; }
      const image = new Image(); image.crossOrigin = 'anonymous';
      image.onload = () => {
        if (token === request) {
          art = image;
          mood = sampleMood(image);
          paint();
          window.dispatchEvent(new Event('texture-loaded'));
        }
      };
      image.src = url;
    },
    tick(amount, time, progress) {
      duration = Math.ceil(progress?.duration || 228);
      const sec = Math.min(duration, Math.floor(progress?.position ?? time % 228)), active = amount > .35;
      if (progress?.title && progress.title !== title) { title = progress.title; paint(); }
      if (sec !== elapsed || active !== playing) { elapsed = sec; playing = active; paint(); }
    }
  };
}

// Extruded rounded outline allows broad corner radii on a thin phone.
function outline(w, h, r) {
  const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r;
  s.moveTo(-x, -h / 2);
  s.absarc(x, -y, r, -PI / 2, 0); s.absarc(x, y, r, 0, PI / 2);
  s.absarc(-x, y, r, PI / 2, PI); s.absarc(-x, -y, r, PI, PI * 1.5); s.closePath();
  return s;
}

export function createModel() {
  const root = new T.Group(), ui = player();
  root.name = 'Phone';

  const metal = (color, metalness = .8, roughness = .28, extra = {}) =>
    new T.MeshStandardMaterial({ color, metalness, roughness, ...extra });
  const black = new T.MeshPhysicalMaterial({ color: 0x060709, metalness: .12, roughness: .18, clearcoat: .9, clearcoatRoughness: .12, envMapIntensity: .85 });
  const titanium = metal(0x52555b, .88, .28, { envMapIntensity: 1.05 });
  const edge = metal(0x8c8f96, .94, .18, { envMapIntensity: 1.15 });
  const backGlass = new T.MeshPhysicalMaterial({ color: 0x1a1c22, metalness: .22, roughness: .46, clearcoat: .38, clearcoatRoughness: .34, envMapIntensity: .75 });
  const cameraIsland = new T.MeshPhysicalMaterial({ color: 0x12141a, metalness: .18, roughness: .22, clearcoat: .85, clearcoatRoughness: .14, envMapIntensity: .9 });
  const hole = metal(0x030305, .06, .85, { envMapIntensity: .3 });

  function mesh(g, m, x = 0, y = 0, z = 0) {
    const obj = new T.Mesh(g, m);
    obj.position.set(x, y, z);
    obj.castShadow = !m.transparent;
    obj.receiveShadow = !m.transparent;
    root.add(obj);
    return obj;
  }
  function slab(w, h, d, r, b, z, m, x = 0, y = 0) {
    const g = new T.ExtrudeGeometry(outline(w - 2 * b, h - 2 * b, r - b), {
      depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 6, curveSegments: 20
    });
    g.translate(0, 0, -d / 2 + b);
    return mesh(g, m, x, y, z);
  }
  function box(w, h, d, r, x, y, z, m) { return mesh(new RoundedBoxGeometry(w, h, d, 3, r), m, x, y, z); }
  function disc(r, d, x, y, z, m) {
    const obj = mesh(new T.CylinderGeometry(r, r, d, 56), m, x, y, z);
    obj.rotation.x = PI / 2;
    return obj;
  }

  // Main brushed titanium chassis: flat faces span 70.0 × 147.0 mm, z ∈ [-3.90, +3.90].
  slab(72, 149, 7.8, 11.8, 1.0, 0, titanium);

  // Rear frosted glass & front Ceramic Shield bezel fit strictly inside the 70.0 × 147.0 mm
  // flat plane (zero bevel intersection or corner z-fighting).
  slab(69.5, 146.5, .76, 10.6, .24, -3.74, backGlass);   // back outer face at z = -4.12
  slab(69.6, 146.6, .76, 10.6, .24, 3.74, black);        // front outer face at z = +4.12

  // OLED screen sits a generous 0.22 mm proud of the bezel with polygonOffset so it can
  // never z-fight from any orbit angle or zoom distance.
  const screenGeo = new T.ShapeGeometry(outline(66.6, 143.6, 9.3), 24);
  const { position, uv } = screenGeo.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) / 66.6 + .5, position.getY(i) / 143.6 + .5);
  const screenMesh = mesh(
    screenGeo,
    new T.MeshBasicMaterial({ map: ui.texture, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
    0, 0, 4.34
  );
  screenMesh.castShadow = false;
  screenMesh.receiveShadow = false;

  // Dynamic Island live equalizer bars sit cleanly 0.10 mm proud of the OLED display.
  const bars = [];
  const led = new T.MeshBasicMaterial({ color: green, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  for (let i = 0; i < 5; i++) {
    const b = mesh(new T.PlaneGeometry(.45, 1), led, -6.7 + i * .9, 67.15, 4.44);
    b.castShadow = false; b.receiveShadow = false;
    bars.push(b);
  }

  // Subtle front Ceramic Shield reflection sheet, cleanly above the OLED & EQ bars.
  const glassMesh = mesh(
    screenGeo,
    new T.MeshPhysicalMaterial({ color: 0x161820, roughness: .14, metalness: .08, clearcoat: 1, clearcoatRoughness: .08, transparent: true, opacity: .07, depthWrite: false }),
    0, 0, 4.54
  );
  glassMesh.renderOrder = 2;

  // Recessed top earpiece speaker slot in the top bezel (clear of OLED & outer glass).
  box(9.8, .44, .22, .08, 0, 72.52, 4.22, hole);

  // Side keys, flush antenna bands and bottom USB-C / speaker grille with clean clearances.
  for (const [side, y, len] of [[-1, 45, 7.6], [-1, 29, 11.2], [-1, 14, 11.2], [1, 23, 18.4]]) {
    box(.34, len + .7, 3.35, .12, side * 36.02, y, 0, hole);
    box(.96, len, 2.94, .42, side * 36.32, y, 0, titanium);
  }
  for (const s of [-1, 1]) {
    for (const y of [-55, 55]) box(.32, 1.25, 5.4, .09, s * 35.98, y, 0, backGlass);
  }
  // Bottom edge of titanium sits at y = -74.50; port collar, recess, tongue and grilles step cleanly proud.
  box(10.2, .34, 3.55, .14, 0, -74.52, 0, edge);
  box(9.3, .30, 2.95, .12, 0, -74.60, 0, hole);
  box(6.4, .22, .62, .09, 0, -74.68, 0, titanium);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) mesh(new T.CylinderGeometry(.72, .72, .26, 20), hole, s * (11 + i * 2.2), -74.52, 0);
    mesh(new T.CylinderGeometry(.70, .70, .28, 20), edge, s * 7.65, -74.52, 0);
  }

  // Rear glossy camera plateau (protrudes cleanly from backGlass z = -4.12 out to z = -5.88).
  slab(35.8, 36.4, 1.96, 8.6, .75, -4.90, cameraIsland, 12.8, 51.2);

  // Triple pro camera lenses — strictly stepped Z planes (≥ 0.18 mm clearance per layer, zero z-fighting).
  const optics = new T.MeshPhysicalMaterial({ color: 0x091124, metalness: .45, roughness: .08, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1.2 });
  const iris = new T.MeshPhysicalMaterial({ color: 0x182b4a, metalness: .52, roughness: .12, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1.1 });
  const sapphireDomeMat = new T.MeshPhysicalMaterial({ color: 0x162238, roughness: .05, metalness: .1, clearcoat: 1, clearcoatRoughness: .04, transparent: true, opacity: .24, depthWrite: false });
  for (const [x, y] of [[20.9, 59.7], [20.9, 42.7], [5.5, 51.2]]) {
    disc(7.9, 1.80, x, y, -6.60, titanium);   // outer face z = -7.50
    disc(7.55, .36, x, y, -7.54, edge);       // outer face z = -7.72
    disc(6.95, .34, x, y, -7.75, black);      // outer face z = -7.92
    disc(4.95, .32, x, y, -7.94, optics);     // outer face z = -8.10
    disc(3.25, .30, x, y, -8.13, iris);       // outer face z = -8.28
    disc(1.95, .26, x, y, -8.31, hole);       // outer face z = -8.44
    const dome = mesh(new T.SphereGeometry(4.8, 32, 16, 0, PI * 2, 0, PI * 0.42), sapphireDomeMat, x, y, -8.12);
    dome.rotation.x = -PI / 2;
    dome.scale.set(1, 0.09, 1);
    dome.renderOrder = 2;
  }
  // True Tone flash, LiDAR scanner and rear microphone cleanly stepped above plateau (z = -5.88).
  disc(3.30, .34, 5.5, 63.7, -5.96, titanium);
  disc(2.75, .28, 5.5, 63.7, -6.12, metal(0xffe5bd, .06, .38));
  disc(3.30, .34, 5.5, 38.7, -5.96, black);
  disc(2.75, .26, 5.5, 38.7, -6.10, optics);
  disc(.72, .32, 10.9, 38.7, -5.96, hole);

  return {
    root,
    setAlbum: ui.setAlbum,
    update(dt, amount, time, progress) {
      ui.tick(amount, time, progress);
      bars.forEach((bar, i) => {
        bar.scale.y = .53 + amount * (1.82 + 1.22 * Math.sin(11 * time + i * 2.6) + .58 * Math.sin(18 * time + i));
      });
    }
  };
}
