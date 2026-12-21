import {albumPrint} from './sleeve.js';
import {anodizedAluminium, chromeBack, screenGlass} from './ipod-finish.js?v=43';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Apple iPod Classic (6th/7th Gen · 160 GB · Silver Anodized Aluminium · 2007).
// All dimensions in millimetres: 61.8 x 103.5 x 10.5 mm.
const HW = 24.3, HH = 45.15, CR = 6.6;

function roundedRect(path, x, y, w, h, r) {
  const l = x - w / 2, b = y - h / 2, a = l + w, t = b + h;
  path.moveTo(l + r, b); path.lineTo(a - r, b); path.quadraticCurveTo(a, b, a, b + r);
  path.lineTo(a, t - r); path.quadraticCurveTo(a, t, a - r, t); path.lineTo(l + r, t);
  path.quadraticCurveTo(l, t, l, t - r); path.lineTo(l, b + r); path.quadraticCurveTo(l, b, l + r, b);
  return path;
}

// Lofted rounded housing profile. Optionally cap back/front ends.
function loft(profile, capBack = true, capFront = true) {
  const pos = [], idx = [], n = 24, count = 4 * n;
  for (const [z, inset] of profile) {
    const r = Math.max(0.2, CR - inset);
    for (let corner = 0; corner < 4; corner++) {
      const cx = corner === 0 || corner === 3 ? HW : -HW;
      const cy = corner < 2 ? HH : -HH;
      for (let j = 0; j < n; j++) {
        const a = (corner + j / (n - 1)) * Math.PI / 2;
        pos.push(cx + r * Math.cos(a), cy + r * Math.sin(a), z);
      }
    }
  }
  for (let k = 1; k < profile.length; k++) for (let i = 0; i < count; i++) {
    const a = (k - 1) * count + i, b = (k - 1) * count + (i + 1) % count;
    idx.push(a, b, a + count, b, b + count, a + count);
  }
  const ends = [];
  if (capBack) ends.push(0);
  if (capFront) ends.push(profile.length - 1);
  for (const end of ends) {
    const center = pos.length / 3;
    pos.push(0, 0, profile[end][0]);
    for (let i = 0; i < count; i++) {
      const a = end * count + i, b = end * count + (i + 1) % count;
      idx.push(center, end ? a : b, end ? b : a);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function surface(w, h, scale = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = w * scale; canvas.height = h * scale;
  const c = canvas.getContext('2d'); c.scale(scale, scale);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace; texture.anisotropy = 8;
  return { c, texture };
}

function tri(c, x, y, w, h) {
  c.beginPath(); c.moveTo(x, y - h / 2); c.lineTo(x + w, y); c.lineTo(x, y + h / 2); c.closePath(); c.fill();
}

// Laser-etched stainless steel back engraving matching the 160 GB Classic.
function backEngraving() {
  const { c, texture } = surface(540, 920, 3);
  c.fillStyle = '#4e5259'; c.textAlign = 'center';
  c.save(); c.translate(203, 134);
  c.fill(new Path2D('M69 36 C60 36 50 28 37 30 C6 34 -5 70 9 109 C16 129 32 151 44 151 C53 151 58 144 70 144 C82 144 88 151 97 150 C110 150 124 126 130 110 C99 97 99 59 124 45 C106 19 79 36 69 36 Z M68 30 Q65 7 94 0 Q95 25 68 30 Z'));
  c.restore();
  c.font = '500 66px "Helvetica Neue", Helvetica, Arial'; c.fillText('iPod', 270, 368);
  c.lineWidth = 2.6; c.strokeStyle = c.fillStyle;
  c.beginPath(); c.roundRect(198, 706, 144, 44, 10); c.stroke();
  c.font = 'bold 28px "Helvetica Neue", Helvetica, Arial'; c.fillText('160GB', 270, 738);
  c.font = '12.5px "Helvetica Neue", Helvetica, Arial';
  c.fillText('Designed by Apple in California   Assembled in China', 270, 782);
  c.fillText('Model No. A1238   EMC 2173   Rated 5-30Vdc 1.0A Max.', 270, 800);
  c.font = 'bold 24px Arial'; c.fillText('FC   CE   VCCI   ✓', 270, 840);
  c.font = '11.5px Arial'; c.fillText('© 2007 Apple Inc. All rights reserved.', 270, 866);
  return texture;
}

// 2.5-inch 320x240 QVGA colour LCD rendered at 2x (640x480).
// Defaults to the iconic split-screen Classic menu with full-colour album art
// on the right half; clicking the silver centre button toggles Now Playing.
function classicDisplay() {
  const W = 640, H = 480;
  const { c, texture } = surface(W, H, 1);
  let album = 'Discovery', artist = 'Daft Punk', artImage = null, last = '', view = 'menu';

  const setAlbum = albumPrint((image, name, by) => {
    album = name; artist = by; artImage = image || null; last = '';
  });

  const clock = n => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;

  function drawBattery(x, y, w, h) {
    // Silver metallic battery shell + glossy green Aqua fill.
    c.save();
    c.fillStyle = '#6f7782';
    c.fillRect(x, y, w, h);
    c.fillRect(x + w, y + h * 0.27, 4, h * 0.46);
    c.fillStyle = '#e7ecef';
    c.fillRect(x + 2, y + 2, w - 4, h - 4);
    const fillW = Math.round((w - 6) * 0.88);
    const g = c.createLinearGradient(0, y + 2, 0, y + h - 2);
    g.addColorStop(0, '#a6f28a'); g.addColorStop(0.45, '#4ed13b'); g.addColorStop(0.5, '#33b826'); g.addColorStop(1, '#5de14c');
    c.fillStyle = g;
    c.fillRect(x + 3, y + 3, fillW, h - 6);
    c.fillStyle = 'rgba(255,255,255,0.45)';
    c.fillRect(x + 3, y + 3, fillW, Math.round((h - 6) * 0.38));
    c.restore();
  }

  function drawStatusBar(title, width, playing) {
    const bh = 46;
    const g = c.createLinearGradient(0, 0, 0, bh);
    g.addColorStop(0, '#fcfdfe'); g.addColorStop(0.48, '#e8ecf1'); g.addColorStop(0.52, '#d9dfe6'); g.addColorStop(1, '#cdd4dc');
    c.fillStyle = g; c.fillRect(0, 0, width, bh);
    c.fillStyle = '#8b939e'; c.fillRect(0, bh - 2, width, 2);
    c.fillStyle = '#14171c';
    c.font = '700 24px "Helvetica Neue", Helvetica, Arial';
    c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillText(title, 16, bh / 2 + 1, width - 108);
    // Glossy blue play / pause glyph.
    const gx = width - 86;
    c.save();
    const bg = c.createLinearGradient(0, 12, 0, 34);
    bg.addColorStop(0, '#6bc0ff'); bg.addColorStop(1, '#126bd6');
    c.fillStyle = bg; c.strokeStyle = '#0d4791'; c.lineWidth = 1.6;
    if (playing) {
      c.beginPath(); c.moveTo(gx, 13); c.lineTo(gx + 16, 23); c.lineTo(gx, 33); c.closePath();
      c.fill(); c.stroke();
    } else {
      c.fillRect(gx, 13, 5, 20); c.fillRect(gx + 9, 13, 5, 20);
    }
    c.restore();
    drawBattery(width - 54, 12, 38, 22);
    return bh;
  }

  function drawCoverArt(x, y, w, h, drift = 0) {
    c.save();
    c.beginPath(); c.rect(x, y, w, h); c.clip();
    if (artImage) {
      const iw = artImage.naturalWidth || artImage.width || 1;
      const ih = artImage.naturalHeight || artImage.height || 1;
      const zoom = drift ? 1.04 : 1.0;
      const scale = Math.max(w / iw, h / ih) * zoom;
      const dw = iw * scale, dh = ih * scale;
      const ox = (w - dw) / 2 + Math.sin(drift) * Math.min(10, (dw - w) * 0.4);
      const oy = (h - dh) / 2;
      c.drawImage(artImage, x + ox, y + oy, dw, dh);
    } else {
      const g = c.createLinearGradient(x, y, x + w, y + h);
      g.addColorStop(0, '#2a1848'); g.addColorStop(0.5, '#b83280'); g.addColorStop(1, '#161130');
      c.fillStyle = g; c.fillRect(x, y, w, h);
    }
    c.restore();
  }

  function drawSplitMenu(playing, t) {
    const split = 320;
    // Right half: vibrant full-bleed album cover with soft split-edge shadow.
    drawCoverArt(split, 0, W - split, H, playing ? t * 0.25 : 0);
    const sh = c.createLinearGradient(split, 0, split + 20, 0);
    sh.addColorStop(0, 'rgba(0,0,0,0.34)'); sh.addColorStop(0.45, 'rgba(0,0,0,0.1)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = sh; c.fillRect(split, 0, 20, H);

    // Left half: crisp white iPod Classic menu + Aqua blue highlight on Music.
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, split, H);
    const bh = drawStatusBar('iPod', split, playing);
    const items = ['Music', 'Videos', 'Photos', 'Podcasts', 'Extras', 'Settings', 'Shuffle Songs', 'Now Playing'];
    const rowH = 48;
    items.forEach((label, idx) => {
      const y = bh + 2 + idx * rowH;
      if (idx === 0) {
        const bg = c.createLinearGradient(0, y, 0, y + rowH);
        bg.addColorStop(0, '#5db4f8'); bg.addColorStop(0.48, '#2886eb'); bg.addColorStop(0.52, '#1670dc'); bg.addColorStop(1, '#2d8bf0');
        c.fillStyle = bg; c.fillRect(0, y, split, rowH);
        c.fillStyle = '#1b5db6'; c.fillRect(0, y, split, 1.5); c.fillRect(0, y + rowH - 1.5, split, 1.5);
        c.fillStyle = '#ffffff';
        c.font = '700 26px "Helvetica Neue", Helvetica, Arial';
        c.textAlign = 'left'; c.textBaseline = 'middle';
        c.fillText(label, 16, y + rowH / 2 + 1);
        // Crisp white disclosure chevron ›
        c.strokeStyle = '#ffffff'; c.lineWidth = 4.2; c.lineCap = 'round'; c.lineJoin = 'round';
        c.beginPath(); c.moveTo(split - 28, y + rowH / 2 - 9); c.lineTo(split - 18, y + rowH / 2); c.lineTo(split - 28, y + rowH / 2 + 9); c.stroke();
      } else {
        c.fillStyle = '#111317';
        c.font = '700 25px "Helvetica Neue", Helvetica, Arial';
        c.textAlign = 'left'; c.textBaseline = 'middle';
        c.fillText(label, 16, y + rowH / 2 + 1);
      }
    });
    c.fillStyle = '#adb4be'; c.fillRect(split - 1, 0, 1.5, H);
  }

  function drawNowPlaying(playing, elapsed, duration, progress) {
    // Crisp white Classic Now Playing with subtle lower studio sheen.
    const bg = c.createLinearGradient(0, 46, 0, H);
    bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.75, '#f6f8fb'); bg.addColorStop(1, '#e7ecf3');
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    drawStatusBar('Now Playing', W, playing);

    // 3D perspective-tilted album art on the left + mirror reflection below.
    const ax = 28, ay = 82, aw = 232, ah = 232;
    c.save();
    c.translate(ax, ay);
    c.transform(1, 0.065, 0, 1, 0, 0);
    // Floor reflection (clipped cleanly above the progress scrubber bar)
    c.save();
    c.beginPath(); c.rect(-2, ah + 2, aw + 4, 70); c.clip();
    c.translate(0, ah * 2 + 4);
    c.scale(1, -1);
    drawCoverArt(0, 0, aw, ah);
    c.restore();
    const fade = c.createLinearGradient(0, ah + 2, 0, ah + 72);
    fade.addColorStop(0, 'rgba(246,248,251,0.58)'); fade.addColorStop(0.65, 'rgba(246,248,251,0.95)'); fade.addColorStop(1, '#f0f3f8');
    c.fillStyle = fade; c.fillRect(-2, ah + 1, aw + 4, 72);
    // Main cover + fine border
    drawCoverArt(0, 0, aw, ah);
    c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = 2; c.strokeRect(0, 0, aw, ah);
    c.restore();

    // Right column metadata.
    const first = album === 'Discovery';
    const trackLabel = progress?.total ? `${progress.track} of ${progress.total}` : (first ? '1 of 14' : '1 of 10');
    const songTitle = progress?.title || (first ? 'One More Time' : album);
    const tx = 290, tw = W - tx - 24;
    c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillStyle = '#5c6470'; c.font = '600 20px "Helvetica Neue", Helvetica, Arial';
    c.fillText(trackLabel, tx, 108, tw);
    c.fillStyle = '#101216'; c.font = '700 30px "Helvetica Neue", Helvetica, Arial';
    c.fillText(songTitle, tx, 174, tw);
    c.fillStyle = '#383e47'; c.font = '600 24px "Helvetica Neue", Helvetica, Arial';
    c.fillText(artist, tx, 218, tw);
    c.fillStyle = '#626a75'; c.font = '500 22px "Helvetica Neue", Helvetica, Arial';
    c.fillText(album, tx, 256, tw);

    // Classic 3D Aqua blue progress scrubber bar.
    const bx = 36, by = 408, bw = W - 72, bh = 22;
    const tr = c.createLinearGradient(0, by, 0, by + bh);
    tr.addColorStop(0, '#c8cfd9'); tr.addColorStop(0.5, '#e8edf3'); tr.addColorStop(1, '#f4f7fa');
    c.fillStyle = tr; c.fillRect(bx, by, bw, bh);
    c.strokeStyle = '#9aa3b0'; c.lineWidth = 1.6; c.strokeRect(bx, by, bw, bh);
    const frac = Math.max(0.03, Math.min(1, elapsed / Math.max(1, duration)));
    const fw = Math.round(bw * frac);
    const fg = c.createLinearGradient(0, by, 0, by + bh);
    fg.addColorStop(0, '#72c2ff'); fg.addColorStop(0.45, '#2b88ec'); fg.addColorStop(0.52, '#146ad4'); fg.addColorStop(1, '#4ca6f7');
    c.fillStyle = fg; c.fillRect(bx + 1, by + 1, Math.max(4, fw - 2), bh - 2);
    c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(bx + 1, by + 1, Math.max(4, fw - 2), 6);

    c.fillStyle = '#252a32'; c.font = '700 21px "Helvetica Neue", Helvetica, Arial';
    c.textAlign = 'left'; c.fillText(clock(elapsed), bx, 452);
    c.textAlign = 'right'; c.fillText('-' + clock(Math.max(0, duration - elapsed)), bx + bw, 452);
  }

  function draw(t, amount, progress) {
    const playing = amount > 0.2;
    const duration = Math.ceil(progress?.duration || 320);
    const elapsed = Math.floor(Math.min(duration, progress?.position ?? t % duration));
    const bucket = view === 'menu' ? (playing ? Math.floor(t * 4) : 0) : elapsed;
    const key = [view, album, artist, !!artImage, playing, bucket, duration, progress?.title].join('|');
    if (key === last) return;
    last = key;
    if (view === 'menu') drawSplitMenu(playing, t);
    else drawNowPlaying(playing, elapsed, duration, progress);
    texture.needsUpdate = true;
  }

  draw(0, 0);
  return {
    texture,
    draw,
    setAlbum,
    toggleView() { view = view === 'menu' ? 'now' : 'menu'; last = ''; }
  };
}

export function createModel() {
  const root = new T.Group();
  root.name = 'iPod Classic • 160 GB • 2007';
  const mat = (color, roughness = 0.4, metalness = 0, options = {}) => new T.MeshStandardMaterial({ color, roughness, metalness, ...options });
  function mesh(geo, m, x = 0, y = 0, z = 0) {
    const o = new T.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = !m.transparent;
    root.add(o);
    return o;
  }
  const box = (w, h, d, r, m, x, y, z) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m, x, y, z);

  const aluminium = anodizedAluminium();
  const steel = chromeBack();
  const darkSeam = mat(0x181a1f, 0.52, 0.25, { envMapIntensity: 0.45 });
  const black = mat(0x040507, 0.45, 0.04, { envMapIntensity: 0.4 });
  const bezelGlass = new T.MeshPhysicalMaterial({ color: 0x030406, roughness: 0.10, metalness: 0.04, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.45 });
  const wheelWhite = new T.MeshPhysicalMaterial({ color: 0xf9fbfd, roughness: 0.42, metalness: 0, clearcoat: 0.06, clearcoatRoughness: 0.4 });
  const portGrey = mat(0xd8dbdf, 0.48, 0.05);
  const goldPin = mat(0xd6a94e, 0.24, 0.85);
  const holdOrange = mat(0xf06b22, 0.38, 0);

  // Mirror-polished stainless steel rear housing (-5.25 .. +0.96 mm).
  const backProfile = [];
  for (let i = 0; i <= 18; i++) {
    const a = i * Math.PI / 36;
    backProfile.push([-0.35 - 4.9 * Math.cos(a), 4.35 * (1 - Math.sin(a))]);
  }
  backProfile.push([0.85, 0], [0.96, 0.05]);
  mesh(loft(backProfile, true, false), steel);

  // Razor-thin machined seam between stainless back and anodized front.
  mesh(loft([[0.93, 0.1], [1.14, 0.1]], false, false), darkSeam);

  // Pillowed anodized silver aluminium front perimeter (+1.10 .. +5.25 mm).
  // Ends flat at inset = 2.65 so normals match the flat front plate with zero overlap.
  const frontProfile = [];
  for (let i = 0; i <= 14; i++) {
    const a = i * Math.PI / 28;
    frontProfile.push([1.12 + 4.13 * Math.sin(a), 2.55 * (1 - Math.cos(a))]);
  }
  frontProfile.push([5.25, 2.65]);
  mesh(loft(frontProfile, false, false), aluminium);

  // Machined flat anodized front plate with real punched openings for screen + Click Wheel.
  const screenY = 27.22, screenW = 52.6, screenH = 40.0, wheelY = -21.3, wheelR = 18.96;
  const plateShape = roundedRect(new T.Shape(), 0, 0, (HW + CR - 2.64) * 2, (HH + CR - 2.64) * 2, CR - 2.64);
  plateShape.holes.push(roundedRect(new T.Path(), 0, screenY, screenW, screenH, 2.0));
  const wheelHole = new T.Path();
  wheelHole.absarc(0, wheelY, wheelR, 0, Math.PI * 2, true);
  plateShape.holes.push(wheelHole);
  mesh(new T.ExtrudeGeometry(plateShape, { depth: 0.45, curveSegments: 36, bevelEnabled: false }), aluminium, 0, 0, 4.8);

  // Subtle metallic chamfer rim around the display opening.
  const rimShape = roundedRect(new T.Shape(), 0, screenY, screenW + 0.34, screenH + 0.34, 2.15);
  rimShape.holes.push(roundedRect(new T.Path(), 0, screenY, screenW - 0.06, screenH - 0.06, 1.96));
  mesh(new T.ExtrudeGeometry(rimShape, { depth: 0.08, curveSegments: 16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 }), aluminium, 0, 0, 5.18);

  // Mirror back laser engraving.
  const backDecal = mesh(new T.PlaneGeometry(46, 78.5), mat(0xffffff, 0.55, 0.35, { map: backEngraving(), transparent: true, depthWrite: false }), 0, 0, -5.27);
  backDecal.rotation.y = Math.PI;

  // 2.5-inch QVGA colour display seated behind flush optical glass.
  const screen = classicDisplay();
  const bezelGeo = new T.ShapeGeometry(roundedRect(new T.Shape(), 0, screenY, screenW + 0.1, screenH + 0.1, 1.98), 24);
  mesh(bezelGeo, bezelGlass, 0, 0, 5.15);
  mesh(new T.PlaneGeometry(50.5, 37.9), new T.MeshBasicMaterial({ map: screen.texture, toneMapped: false }), 0, screenY, 5.21);
  const coverGlass = mesh(new T.ShapeGeometry(roundedRect(new T.Shape(), 0, screenY, screenW - 0.08, screenH - 0.08, 1.92), 24), screenGlass(), 0, 0, 5.255);
  coverGlass.renderOrder = 2;

  // Recessed Click Wheel well + seamless flush matte-white wheel + concave silver centre button.
  function disc(radius, z, m, depth = 0.25) {
    const o = mesh(new T.CylinderGeometry(radius, radius, depth, 128), m, 0, wheelY, z);
    o.rotation.x = Math.PI / 2;
    return o;
  }
  disc(wheelR + 0.08, 4.82, darkSeam, 0.16);

  // Outer matte-white Click Wheel rim (bevelled cylinder edge) + 4 seamless interactive quadrants.
  const wheelShape = new T.Shape();
  wheelShape.absarc(0, 0, 18.84, 0, Math.PI * 2, false);
  const innerHole = new T.Path();
  innerHole.absarc(0, 0, 7.05, 0, Math.PI * 2, true);
  wheelShape.holes.push(innerHole);
  mesh(new T.ExtrudeGeometry(wheelShape, { depth: 0.22, curveSegments: 64, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 }), wheelWhite, 0, wheelY, 4.96);

  // Four seamless flush interactive quadrants sitting cleanly on the wheel face (zero visible seam).
  ['next', 'menu', 'previous', 'play'].forEach((control, i) => {
    const start = (i - 0.5) * Math.PI / 2;
    const sector = mesh(new T.RingGeometry(7.08, 18.8, 36, 1, start, Math.PI / 2), wheelWhite, 0, wheelY, 5.235);
    sector.userData.control = control;
  });

  // Silk-screened cool-grey Click Wheel legends matching the Classic photo.
  const wheelArt = surface(600, 600, 2), wc = wheelArt.c;
  wc.fillStyle = '#848990';
  wc.font = '600 35px "Helvetica Neue", Helvetica, Arial';
  wc.textAlign = 'center'; wc.textBaseline = 'middle';
  wc.fillText('MENU', 300, 60);
  // Left |◀◀ and Right ▶▶|
  for (const sign of [-1, 1]) {
    wc.save(); wc.translate(300 + 234 * sign, 300); wc.scale(sign, 1);
    tri(wc, -24, 0, 19, 23); tri(wc, -4, 0, 19, 23); wc.fillRect(16, -11.5, 5.2, 23);
    wc.restore();
  }
  // Bottom ▶ ||
  tri(wc, 272, 538, 21, 24);
  wc.fillRect(302, 526, 6, 24); wc.fillRect(314, 526, 6, 24);
  const legends = mesh(new T.PlaneGeometry(37.6, 37.6), mat(0xffffff, 0.5, 0, { map: wheelArt.texture, transparent: true, depthWrite: false }), 0, wheelY, 5.25);
  legends.renderOrder = 1;

  // Subtly concave anodized silver aluminium centre select button (ordered outer -> inner so LatheGeometry normals face +Z!).
  const cbR = 6.92;
  const dishPts = [new T.Vector2(cbR, 4.90)];
  for (let i = 18; i >= 0; i--) {
    const t = i / 18;
    const r = t * cbR;
    const z = 5.04 + 0.22 * (t * t) - (t > 0.92 ? (t - 0.92) * 0.45 : 0);
    dishPts.push(new T.Vector2(r, z));
  }
  const centerBtn = mesh(new T.LatheGeometry(dishPts, 96), aluminium, 0, wheelY, 0);
  centerBtn.rotation.x = Math.PI / 2;
  centerBtn.userData.control = 'center';

  // Top edge hardware: recessed HOLD slide switch (left) + flush 3.5 mm headphone jack (right).
  box(11.4, 0.35, 3.6, 0.14, darkSeam, -16.2, 51.62, -0.35);
  box(10.6, 0.25, 3.0, 0.1, black, -16.2, 51.72, -0.35);
  box(3.2, 0.22, 2.6, 0.08, holdOrange, -12.6, 51.78, -0.35);
  box(6.6, 0.65, 2.75, 0.25, aluminium, -17.6, 51.92, -0.35);
  for (let i = -2; i <= 2; i++) box(0.28, 0.16, 2.1, 0.04, darkSeam, -17.6 + i * 0.95, 52.26, -0.35);

  for (const [r, y, m] of [[2.85, 51.66, wheelWhite], [2.42, 51.73, steel], [1.75, 51.78, black]]) {
    mesh(new T.CylinderGeometry(r, r, 0.16, 64), m, 17.5, y, -0.45);
  }

  // Bottom edge hardware: authentic Apple 30-pin Dock Connector.
  box(21.6, 0.45, 3.5, 0.22, portGrey, 0, -51.62, -0.3);
  box(20.0, 0.35, 2.45, 0.12, black, 0, -51.72, -0.3);
  box(18.2, 0.24, 0.65, 0.06, darkSeam, 0, -51.75, -0.3);
  for (let i = -7; i <= 7; i++) {
    box(0.42, 0.16, 0.28, 0.03, goldPin, i * 1.12, -51.84, 0.12);
  }

  return {
    root,
    setAlbum: screen.setAlbum,
    toggleView: screen.toggleView,
    update(dt, amount, time, progress) {
      screen.draw(time, amount, progress);
      return amount > 0.2;
    }
  };
}
