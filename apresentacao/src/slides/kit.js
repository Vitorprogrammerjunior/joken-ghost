// Ferramentas usadas por várias cenas.
import { canvasTexture } from '../engine/assets.js';
import { W, H, rand } from '../engine/objects.js';

/** Céu em faixas pontilhadas (o mesmo visual 8-bit dos cenários do jogo). */
export function skyTexture(stops, { stars = 0, w = 640, h = 360, band = 6 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  const cols = stops.map((s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)));
  const at = (k) => { const seg = Math.min(cols.length - 2, Math.floor(k * (cols.length - 1))); const kk = k * (cols.length - 1) - seg; return `rgb(${cols[seg].map((v, i) => Math.round(v + (cols[seg + 1][i] - v) * kk)).join(',')})`; };
  const n = Math.ceil(h / band);
  for (let i = 0; i < n; i++) {
    x.fillStyle = at(i / n); x.fillRect(0, i * band, w, band);
    x.fillStyle = at(Math.min(1, (i + 1) / n));
    for (let px = i % 2; px < w; px += 2) x.fillRect(px, (i + 1) * band - 1, 1, 1);
  }
  for (let i = 0; i < stars; i++) { x.fillStyle = `rgba(219,232,255,${rand(0.25, 0.9)})`; x.fillRect(Math.floor(rand(0, w)), Math.floor(rand(0, h * 0.7)), 1, 1); }
  return canvasTexture(c);
}

export const sky = (slide, stops, o = {}) => {
  const p = slide.plane(skyTexture(stops, o), W, H, { z: o.z ?? -1400, order: -50 });
  p.own = true;
  p.s = (989 - (o.z ?? -1400)) / 989 * (o.over ?? 1.35);
  return p;
};

/** Textura repetida de um tile, para pisos e paredes. */
export function tiled(img, nx, ny) {
  const c = document.createElement('canvas'); c.width = 64 * nx; c.height = 64 * ny;
  const x = c.getContext('2d');
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) x.drawImage(img, 0, 0, 64, 64, i * 64, j * 64, 64, 64);
  return canvasTexture(c);
}

/** Fundo de sunburst pontilhado (igual ao interior das cartas). */
export function burstTexture(c1, c2, n = 16) {
  const w = 320, h = 180;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const a = Math.atan2(j - h / 2, i - w / 2) / (Math.PI * 2) * n;
    const on = ((a % 1) + 1) % 1 < 0.5;
    const r = Math.hypot(i - w / 2, j - h / 2) / 190;
    x.fillStyle = on && ((i + j) % 2 === 0 || r < 0.35) ? c2 : c1;
    x.fillRect(i, j, 1, 1);
  }
  return canvasTexture(c);
}

// ─── pedra, papel e tesoura desenhados em pixel (grade 32x32) ───
function grid(draw) {
  const px = new Map();
  const set = (x, y, c) => px.set(`${x},${y}`, [x, y, c]);
  draw(set);
  const out = [];
  const near = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [x, y] of [...px.values()]) for (const [dx, dy] of near) if (!px.has(`${x + dx},${y + dy}`)) set(x + dx, y + dy, '#0e0b16');
  for (const [x, y, c] of px.values()) out.push({ x: x - 15.5, y: 15.5 - y, r: parseInt(c.slice(1, 3), 16) / 255, g: parseInt(c.slice(3, 5), 16) / 255, b: parseInt(c.slice(5, 7), 16) / 255 });
  return out;
}
export const ROCK = grid((s) => {
  const ramp = ['#f4f2fa', '#aab0c0', '#7f8496', '#5a5e70', '#3c3f4f'];
  for (let y = 4; y < 28; y++) for (let x = 3; x < 29; x++) {
    const dx = (x - 16) / 12.4, dy = (y - 16.5) / 10.6;
    const bump = 0.05 * Math.sin(Math.atan2(dy, dx) * 5 + 1);
    if (dx * dx + dy * dy < 1 + bump) { const l = Math.hypot(x - 10, y - 9) / 22; s(x, y, ramp[Math.min(4, Math.floor(l * 5.2))]); }
  }
  for (const [x, y] of [[18, 12], [19, 13], [19, 14], [20, 15], [12, 20], [13, 21], [14, 21], [22, 21]]) s(x, y, '#3c3f4f');
});
export const PAPER = grid((s) => {
  for (let y = 3; y < 29; y++) for (let x = 7; x < 26; x++) { if (x - 7 + 0 > 18 - Math.max(0, 6 - (y - 3)) - 0 && y < 9) continue; s(x, y, x > 23 ? '#c9c7d4' : '#f4f2fa'); }
  for (let k = 0; k < 6; k++) for (let j = 0; j <= k; j++) s(20 + j, 3 + k, '#c9c7d4');
  for (const y of [12, 16, 20, 24]) for (let x = 10; x < (y === 24 ? 17 : 22); x++) s(x, y, '#6f96f0');
});
export const SCISSORS = grid((s) => {
  const line = (x0, y0, x1, y1, w, c) => { const n = 60; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; for (let dx = 0; dx < w; dx++) for (let dy = 0; dy < w; dy++) s(Math.round(x + dx), Math.round(y + dy), c); } };
  const ring = (cx, cy, r0, r1) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const d = Math.hypot(x - cx, y - cy); if (d < r1 && d >= r0) s(x, y, x + y < cx + cy ? '#ff7563' : '#d23a3a'); } };
  line(11, 20, 22, 2, 3, '#aab0c0'); line(19, 20, 8, 2, 3, '#f4f2fa');
  ring(9.5, 24.5, 2.6, 5.6); ring(21.5, 24.5, 2.6, 5.6);
  for (const [x, y] of [[15, 14], [16, 14], [15, 15], [16, 15]]) s(x, y, '#f6d548');
});

/** Iluminação padrão para voxels. */
export function lights(slide, THREE, { amb = 1.25, key = 2.1, rim = '#7cf0dc' } = {}) {
  slide.scene.add(new THREE.AmbientLight('#ffffff', amb));
  const k = new THREE.DirectionalLight('#fff3d8', key); k.position.set(-300, 400, 600); slide.scene.add(k);
  const r = new THREE.DirectionalLight(rim, 0.9); r.position.set(500, 100, -200); slide.scene.add(r);
}

/** Contador que gira até o valor. */
export function countTo(slide, text, from, to, dur, { prefix = '', suffix = '', ease = 'power2.out', tick = true, delay = 0 } = {}) {
  const o = { v: from };
  let last = from;
  return slide.to(o, { v: to, duration: dur, ease, delay, onUpdate: () => {
    const n = Math.round(o.v);
    if (n === last) return;
    last = n; text.set(prefix + n + suffix);
    if (tick) slide.sfx('tick');
  } });
}

/** Balança de leve (flutuar). */
export const hover = (slide, obj, { amp = 10, speed = 1.6, seed = rand(0, 6) } = {}) => {
  const base = { y: obj.y };
  const ref = { tick: () => { if (ref.on !== false) obj.y = (ref.base ?? base.y) + Math.sin(slide.t * speed + seed) * amp; } };
  slide.tickers.push(ref);
  return ref;
};
