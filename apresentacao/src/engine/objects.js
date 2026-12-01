// Peças das cenas: sprites animadas, textos letra a letra, brilhos, partículas e cenários vivos do jogo.
import * as THREE from 'three';
import gsap from 'gsap';
import { art, canvasTexture } from './assets.js';
import { Renderer } from '../../../src/core/Renderer.js';
import { Scenery } from '../../../src/world/Scenery.js';
import { BattleStage } from '../../../src/world/BattleStage.js';

export const W = 1280, H = 720;
export const C = {
  ink: '#0e0b16', ink2: '#1c1729', ink3: '#2f2a3d', stone: '#4a4559', mist: '#9b98ab', fog: '#c9c7d4', white: '#f4f2fa',
  gold: '#f6d548', gold2: '#cf9a22', orange: '#f08c2a', red: '#d23a3a', red2: '#ff7563', green: '#5fb24a', green2: '#a8e070',
  cyan: '#7cf0dc', cyan2: '#2fb5b5', blue: '#6f96f0', purple: '#6a34a3', purple2: '#a35fd9', violet: '#3c1d63',
};
const col = (c) => new THREE.Color(c);
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// ─── material único de sprite: cor, clarão, transparência e dissolução em pixels ───
const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const FRAG = `
uniform sampler2D map; uniform vec3 uColor, uFlashC; uniform float uOpacity, uFlash, uDissolve; uniform vec2 uTex; uniform vec3 uEdge;
varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
void main(){
  vec4 t = texture2D(map, vUv);
  if (t.a < .01) discard;
  vec3 c = mix(t.rgb*uColor, uFlashC, uFlash);
  if (uDissolve > 0.) {
    float n = hash(floor(vUv*uTex/2.));
    if (n < uDissolve) discard;
    if (n < uDissolve + .16) c = mix(c, uEdge, .85);
  }
  gl_FragColor = vec4(c, t.a*uOpacity);
}`;

export function spriteMaterial(map, { color = '#ffffff', add = false, depth = false } = {}) {
  const img = map?.image;
  return new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: depth, depthTest: depth, side: THREE.DoubleSide,
    blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      map: { value: map }, uColor: { value: col(color) }, uFlashC: { value: col('#ffffff') }, uEdge: { value: col(C.cyan) },
      uOpacity: { value: 1 }, uFlash: { value: 0 }, uDissolve: { value: 0 }, uTex: { value: new THREE.Vector2(img?.width ?? 64, img?.height ?? 64) },
    },
  });
}

/** Malha com atalhos que o GSAP anima direto: x, y, z, s, rot, alpha, flash, dissolve. */
export class Piece extends THREE.Mesh {
  constructor(geo, mat) { super(geo, mat); }
  get x() { return this.position.x; } set x(v) { this.position.x = v; }
  get y() { return this.position.y; } set y(v) { this.position.y = v; }
  get z() { return this.position.z; } set z(v) { this.position.z = v; }
  get s() { return this.scale.y; } set s(v) { this.scale.set(v || 1e-4, v || 1e-4, v || 1e-4); }
  get sx() { return this.scale.x; } set sx(v) { this.scale.x = v || 1e-4; }
  get sy() { return this.scale.y; } set sy(v) { this.scale.y = v || 1e-4; }
  get rot() { return this.rotation.z; } set rot(v) { this.rotation.z = v; }
  get ry() { return this.rotation.y; } set ry(v) { this.rotation.y = v; }
  get rx() { return this.rotation.x; } set rx(v) { this.rotation.x = v; }
  get alpha() { return this.material.uniforms.uOpacity.value; }
  set alpha(v) { this.material.uniforms.uOpacity.value = v; this.visible = v > 0.003; }
  get flash() { return this.material.uniforms.uFlash.value; } set flash(v) { this.material.uniforms.uFlash.value = v; }
  get dissolve() { return this.material.uniforms.uDissolve.value; } set dissolve(v) { this.material.uniforms.uDissolve.value = v; }
  set color(c) { this.material.uniforms.uColor.value.set(c); }
  set flashColor(c) { this.material.uniforms.uFlashC.value.set(c); }
  set tint(v) { this.material.uniforms.uColor.value.setScalar(v); }
  get tint() { return this.material.uniforms.uColor.value.r; }
}

export class Group extends THREE.Group {
  get x() { return this.position.x; } set x(v) { this.position.x = v; }
  get y() { return this.position.y; } set y(v) { this.position.y = v; }
  get z() { return this.position.z; } set z(v) { this.position.z = v; }
  get s() { return this.scale.y; } set s(v) { this.scale.setScalar(v || 1e-4); }
  get rot() { return this.rotation.z; } set rot(v) { this.rotation.z = v; }
  get ry() { return this.rotation.y; } set ry(v) { this.rotation.y = v; }
  get rx() { return this.rotation.x; } set rx(v) { this.rotation.x = v; }
  get alpha() { return this._a ?? 1; }
  set alpha(v) { this._a = v; this.traverse((o) => { if (o !== this && 'alpha' in o && !(o instanceof THREE.Group)) o.alpha = v * (o.baseAlpha ?? 1); }); }
}

const FPS = { idle: 6, attack: 12, hurt: 8, win: 6, ko: 1 };

export class Sprite extends Piece {
  constructor(key, { x = 0, y = 0, z = 0, scale = 3, fps, anchor = 'center', flip = false, alpha = 1, color = '#ffffff', add = false, order = 0, frame = 0, rot = 0 } = {}) {
    const sheet = art.get(key);
    if (!sheet) throw new Error(`sprite não existe: ${key}`);
    const geo = new THREE.PlaneGeometry(sheet.fw, sheet.fh);
    if (anchor === 'feet') geo.translate(0, sheet.fh / 2 - 3, 0);
    super(geo, spriteMaterial(sheet.tex, { color, add }));
    this.flip = flip; this.fps = fps; this.f = frame; this.loop = true;
    this.setKey(key);
    this.position.set(x, y, z); this.scale.setScalar(scale); this.rotation.z = rot;
    this.alpha = alpha; this.baseAlpha = alpha; this.renderOrder = order;
  }

  setKey(key) {
    const sheet = art.get(key);
    this.key = key; this.sheet = sheet; this.f = 0;
    this.material.uniforms.map.value = sheet.tex;
    this.material.uniforms.uTex.value.set(sheet.img.width, sheet.img.height);
    this.rate = this.fps ?? FPS[key.split('/').pop()] ?? 6;
    this.#uv(0);
  }

  #uv(frame) {
    const n = this.sheet.frames;
    const f = ((Math.floor(frame) % n) + n) % n;
    if (f === this._f && this._k === this.key) return;
    this._f = f; this._k = this.key;
    let u0 = f / n, u1 = (f + 1) / n;
    if (this.flip) [u0, u1] = [u1, u0];
    const uv = this.geometry.attributes.uv;
    uv.setXY(0, u0, 1); uv.setXY(1, u1, 1); uv.setXY(2, u0, 0); uv.setXY(3, u1, 0);
    uv.needsUpdate = true;
  }

  /** Toca uma animação irmã ('attack', 'hurt'...) e volta para 'idle'. */
  play(anim, { hold = false, loop = false } = {}) {
    const base = this.key.slice(0, this.key.lastIndexOf('/'));
    const key = `${base}/${anim}`;
    if (!art.has(key)) return this;
    this.setKey(key);
    this.loop = loop || anim === 'idle'; this.hold = hold;
    return this;
  }

  tick(dt) {
    if (this.sheet.frames < 2 && this.loop) return;
    this.f += dt * this.rate;
    if (!this.loop && this.f >= this.sheet.frames) {
      if (this.hold) this.f = this.sheet.frames - 0.01;
      else return void this.play('idle');
    }
    this.#uv(this.f);
  }
}

/** Plano com textura qualquer (canvas, cenário, imagem antiga). */
export class Plane extends Piece {
  constructor(tex, w, h, { x = 0, y = 0, z = 0, alpha = 1, color = '#ffffff', add = false, order = 0 } = {}) {
    super(new THREE.PlaneGeometry(w, h), spriteMaterial(tex, { color, add }));
    this.position.set(x, y, z); this.alpha = alpha; this.baseAlpha = alpha; this.renderOrder = order;
  }
}

let whiteTex;
export const white = () => {
  if (!whiteTex) { const c = document.createElement('canvas'); c.width = c.height = 2; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 2, 2); whiteTex = canvasTexture(c); }
  return whiteTex;
};

let glowTex;
const glowTexture = () => {
  if (!glowTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 2, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.38)'); g.addColorStop(0.7, 'rgba(255,255,255,.09)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    glowTex = canvasTexture(c, { smooth: true });
  }
  return glowTex;
};
export class Glow extends Plane {
  constructor(r, color, o = {}) { super(glowTexture(), r * 2, r * 2, { color, add: true, ...o }); }
}

/** Raios de luz girando atrás de algo importante. */
let rayTex;
export class Rays extends Plane {
  constructor(r, color, o = {}) {
    if (!rayTex) {
      const c = document.createElement('canvas'); c.width = c.height = 512;
      const x = c.getContext('2d'); x.translate(256, 256);
      const g = x.createRadialGradient(0, 0, 10, 0, 0, 256);
      g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g;
      for (let i = 0; i < 12; i++) { x.rotate(Math.PI / 6); x.beginPath(); x.moveTo(0, 0); x.lineTo(256, -34); x.lineTo(256, 34); x.fill(); }
      rayTex = canvasTexture(c, { smooth: true });
    }
    super(rayTex, r * 2, r * 2, { color, add: true, ...o });
    this.spin = 0.15;
  }
  tick(dt) { this.rotation.z += dt * this.spin; }
}

// ─── texto ───
const charCache = new Map();
const measure = document.createElement('canvas').getContext('2d');
function charTexture(str, size, color, outline, shadow) {
  const id = `${str}|${size}|${color}|${outline}|${shadow}`;
  let t = charCache.get(id);
  if (t) return t;
  const font = `${size}px JokenPixel, monospace`;
  measure.font = font;
  const o = Math.max(2, Math.round(size / 18)), sh = shadow ? Math.round(size / 8) : 0, adv = measure.measureText(str).width;
  const c = document.createElement('canvas');
  const pad = o * 2 + sh;
  c.width = Math.ceil(adv) + pad * 2; c.height = Math.ceil(size * 1.5) + pad * 2;
  const x = c.getContext('2d');
  x.font = font; x.textBaseline = 'alphabetic';
  const bx = pad, by = pad + Math.round(size * 1.05);
  const ring = [[-o, 0], [o, 0], [0, -o], [0, o], [-o, -o], [o, -o], [-o, o], [o, o]];
  if (outline) { x.fillStyle = outline; for (let d = 0; d <= sh; d += o) for (const [dx, dy] of ring) x.fillText(str, bx + dx, by + dy + d); if (sh) for (const [dx, dy] of ring) x.fillText(str, bx + dx, by + dy + sh); }
  if (shadow) { x.fillStyle = shadow; for (let d = 1; d <= sh; d++) x.fillText(str, bx, by + d); }
  x.fillStyle = color; x.fillText(str, bx, by);
  t = { tex: canvasTexture(c), w: c.width, h: c.height, adv };
  charCache.set(id, t);
  return t;
}

/**
 * Texto em peças (letra ou palavra) para animar cada uma. (x, y) é o centro.
 * `color` aceita função (índice, letra) => cor.
 */
export class Text extends Group {
  constructor(str, { size = 32, color = C.white, outline = C.ink, shadow = null, x = 0, y = 0, z = 0, align = 'center', by = 'char', spacing = 0, order = 100, alpha = 1 } = {}) {
    super();
    this.opts = { size, color, outline, shadow, spacing, by, order, align };
    this.position.set(x, y, z);
    this.set(str);
    if (alpha !== 1) this.alpha = alpha;
  }

  set(str) {
    const { size, color, outline, shadow, spacing, by, order, align } = this.opts;
    for (const c of [...this.children]) { c.geometry.dispose(); c.material.dispose(); this.remove(c); }
    this.str = str; this.chars = [];
    const lines = String(str).split('\n');
    const lh = size * 1.4;
    let idx = 0;
    this.width = 0;
    lines.forEach((line, li) => {
      const parts = by === 'char' ? [...line] : by === 'word' ? line.split(/(?<= )/) : [line];
      const cells = parts.map((p) => {
        const c = typeof color === 'function' ? color(idx, p, li) : color;
        idx++;
        return { p, t: charTexture(p, size, c, outline, shadow) };
      });
      const w = cells.reduce((s, c) => s + c.t.adv + spacing, -spacing);
      this.width = Math.max(this.width, w);
      let cx = align === 'center' ? -w / 2 : align === 'right' ? -w : 0;
      const cy = (lines.length - 1) * lh / 2 - li * lh;
      for (const { p, t } of cells) {
        if (p.trim()) {
          const m = new Plane(t.tex, t.w, t.h, { x: Math.round(cx + t.adv / 2), y: cy - Math.round(size * 0.1), order });
          m.home = { x: m.x, y: m.y };
          this.add(m); this.chars.push(m);
        }
        cx += t.adv + spacing;
      }
    });
    return this;
  }
}

// ─── painel 9-slice do jogo ───
export function panelTexture(key, w, h, scale = 2, border = 20) {
  const s = art.get(key);
  const c = document.createElement('canvas'); c.width = w / scale; c.height = h / scale;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  const b = border, f = s.fw, iw = c.width - 2 * b, ih = c.height - 2 * b, m = f - 2 * b;
  const d = (sx, sy, sw, sh, dx, dy, dw, dh) => x.drawImage(s.img, sx, sy, sw, sh, dx, dy, dw, dh);
  d(b, b, m, m, b, b, iw, ih);
  d(b, 0, m, b, b, 0, iw, b); d(b, f - b, m, b, b, c.height - b, iw, b);
  d(0, b, b, m, 0, b, b, ih); d(f - b, b, b, m, c.width - b, b, b, ih);
  d(0, 0, b, b, 0, 0, b, b); d(f - b, 0, b, b, c.width - b, 0, b, b);
  d(0, f - b, b, b, 0, c.height - b, b, b); d(f - b, f - b, b, b, c.width - b, c.height - b, b, b);
  return canvasTexture(c);
}
export class Panel extends Plane {
  constructor(key, w, h, { slice = 2, border = 20, ...o } = {}) { super(panelTexture(key, w, h, slice, border), w, h, o); this.own = true; }
}

/** Retângulo liso. */
export class Rect extends Plane {
  constructor(w, h, color, o = {}) { super(white(), w, h, { color, ...o }); }
}

// ─── cenário do jogo, animado ao vivo numa textura ───
export class Backdrop extends Plane {
  constructor(kind, { battle = false, scale = 1, live = true, ...o } = {}) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const r = new Renderer(c, art);
    const tex = canvasTexture(c);
    super(tex, W, H, o);
    this.own = true;
    this.r = r; this.scenery = battle ? new BattleStage(art, kind) : new Scenery(art, kind);
    this.battle = battle; this.live = live; this.acc = 1;
    this.scale.setScalar(scale);
    this.tick(0);
  }

  tick(dt) {
    this.acc += dt;
    if (this.acc < 1 / 31) return; // o cenário do jogo não precisa de mais que 30 quadros por segundo
    if (this._done && !this.live) return;
    this._done = true;
    this.scenery.update(Math.min(50, this.acc * 1000));
    this.acc = 0;
    this.r.begin();
    this.scenery.drawBack(this.r);
    if (this.battle && this.platforms !== false) this.scenery.drawPlatforms(this.r, {});
    this.scenery.drawFront(this.r);
    this.material.uniforms.map.value.needsUpdate = true;
  }
}

// ─── partículas (quadradinhos instanciados) ───
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), K = new THREE.Color();
export class Particles extends THREE.InstancedMesh {
  constructor(max = 300, { add = true, order = 60 } = {}) {
    super(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }), max);
    this.max = max; this.list = []; this.renderOrder = order; this.frustumCulled = false; this.count = 0; this.additive = add;
    this.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
  }

  spawn(p) {
    if (this.list.length >= this.max) this.list.shift();
    this.list.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, drag: 0, size: 6, life: 1, t: 0, wob: 0, seed: Math.random() * 9, color: '#ffffff', grow: 0, ...p });
  }

  burst(x, y, { n = 30, speed = 400, colors = [C.gold, '#fff3a6', C.white], life = 0.9, g = -600, size = 8, z = 20, up = 0.3 } = {}) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, 6.283), v = speed * rand(0.25, 1);
      this.spawn({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v + speed * up, vz: rand(-0.4, 0.6) * v, g, size: size * rand(0.5, 1.3), life: life * rand(0.6, 1.2), color: pick(colors), drag: 1.2 });
    }
  }

  /** Anel que se abre (onda de choque). */
  ring(x, y, { n = 48, speed = 700, color = C.white, life = 0.6, size = 8, z = 10 } = {}) {
    for (let i = 0; i < n; i++) { const a = i / n * 6.283; this.spawn({ x, y, z, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, size, life, color, drag: 3 }); }
  }

  tick(dt) {
    let n = 0;
    for (const p of this.list) {
      p.t += dt;
      const k = 1 - p.t / p.life;
      if (k <= 0) continue;
      const d = Math.exp(-p.drag * dt);
      p.vx *= d; p.vy = p.vy * d + p.g * dt; p.vz *= d;
      p.x += (p.vx + Math.sin(p.t * 2 + p.seed) * p.wob) * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const fade = Math.min(1, k * 2.2) * Math.min(1, p.t * 8 + (p.wob ? 0 : 1));
      const s = p.size * (this.additive ? 1 : fade) * (1 + p.grow * p.t);
      P.set(p.x, p.y, p.z); S.set(s, s, 1);
      this.setMatrixAt(n, M.compose(P, Q, S));
      this.setColorAt(n, K.set(p.color).multiplyScalar(this.additive ? fade : 1));
      n++;
    }
    this.list = this.list.filter((p) => p.t < p.life);
    this.count = n;
    this.instanceMatrix.needsUpdate = true;
    this.instanceColor.needsUpdate = true;
  }
}

// ─── voxels: a sprite vira cubos em 3D e se transforma em outra ───
const cube = () => new THREE.BoxGeometry(1, 1, 1);
export class Voxels extends THREE.InstancedMesh {
  constructor(max = 2200, { size = 6, depth = 4 } = {}) {
    super(cube(), new THREE.MeshLambertMaterial({ transparent: true }), max);
    this.max = max; this.vs = size; this.depth = depth; this.frustumCulled = false; this.count = 0;
    this.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.cur = Array.from({ length: max }, () => ({ x: 0, y: 0, z: 0, s: 0, r: 0, g: 0, b: 0 }));
    this.k = 1; this.pairs = []; this.renderOrder = 10;
  }
  get x() { return this.position.x; } set x(v) { this.position.x = v; }
  get y() { return this.position.y; } set y(v) { this.position.y = v; }
  get z() { return this.position.z; } set z(v) { this.position.z = v; }
  get ry() { return this.rotation.y; } set ry(v) { this.rotation.y = v; }
  get s() { return this.scale.x; } set s(v) { this.scale.setScalar(v || 1e-4); }

  /** Prepara a ida até outra imagem; depois é só animar `k` de 0 a 1. */
  aim(pixels, { spread = 300, unit = 1 } = {}) {
    const to = pixels ? [...pixels] : [];
    const n = Math.min(this.max, Math.max(to.length, this.pairs.length));
    const center = { x: 0, y: 0 };
    this.pairs = [];
    for (let i = 0; i < n; i++) {
      const c = this.cur[i], p = to[i];
      const target = p ? { x: p.x * unit, y: p.y * unit, z: 0, s: unit, r: p.r, g: p.g, b: p.b } : { x: c.x, y: c.y, z: 0, s: 0, r: c.r, g: c.g, b: c.b };
      const from = c.s > 0.01 ? { ...c } : { x: target.x * 0.2, y: target.y * 0.2 - 20, z: rand(-40, 40), s: 0, r: 1, g: 1, b: 1 };
      const a = rand(0, 6.283), v = rand(0.25, 1) * spread / this.vs;
      const ex = Math.cos(a) * v, ey = Math.sin(a) * v * 0.8, ez = rand(-1, 1) * v;
      this.pairs.push({ from, target, ex, ey, ez, delay: 0.35 * (target.y + 32) / 64 + rand(0, 0.1), tumble: rand(-4, 4) });
    }
    void center;
    this.k = 0;
  }

  /** Coloca a imagem na hora, sem animação. */
  snap(pixels, unit = 1) { this.aim(pixels, { unit }); this.k = 1; this.apply(); }

  apply() {
    const span = 0.55;
    let n = 0;
    this.pairs.forEach((p, i) => {
      const t = Math.max(0, Math.min(1, (this.k - p.delay) / span));
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const arc = Math.sin(t * Math.PI);
      const c = this.cur[i];
      c.x = p.from.x + (p.target.x - p.from.x) * e + p.ex * arc;
      c.y = p.from.y + (p.target.y - p.from.y) * e + p.ey * arc;
      c.z = p.from.z + (p.target.z - p.from.z) * e + p.ez * arc;
      c.s = p.from.s + (p.target.s - p.from.s) * e;
      const hot = arc * 0.5;
      c.r = p.from.r + (p.target.r - p.from.r) * e; c.g = p.from.g + (p.target.g - p.from.g) * e; c.b = p.from.b + (p.target.b - p.from.b) * e;
      if (c.s < 0.01) return;
      const v = this.vs;
      P.set(c.x * v, c.y * v, c.z * v); S.set(c.s * v * 1.005, c.s * v * 1.005, v * this.depth * c.s * (1 - arc * 0.6));
      Q.setFromAxisAngle(AX, arc * p.tumble);
      this.setMatrixAt(n, M.compose(P, Q, S));
      this.setColorAt(n, K.setRGB(c.r + hot * 0.3, c.g + hot, c.b + hot));
      n++;
    });
    Q.identity();
    this.count = n;
    this.instanceMatrix.needsUpdate = true;
    this.instanceColor.needsUpdate = true;
  }

  tick() { if (this.k !== this._k) { this._k = this.k; this.apply(); } }
}
const AX = new THREE.Vector3(0.4, 0.8, 0.45).normalize();

// ─── entradas e saídas de texto ───
export const textFx = {
  slam: (t, o = {}) => gsap.timeline(o).fromTo(t.chars, { s: 5, alpha: 0 }, { s: 1, alpha: 1, duration: 0.32, ease: 'power3.in', stagger: 0.05 }),
  drop: (t, o = {}) => gsap.timeline(o)
    .fromTo(t.chars, { y: (i, c) => c.home.y + 260, rot: () => rand(-0.6, 0.6), alpha: 0 }, { y: (i, c) => c.home.y, rot: 0, duration: 0.75, ease: 'bounce.out', stagger: 0.035 }, 0)
    .to(t.chars, { alpha: 1, duration: 0.1, stagger: 0.035 }, 0),
  rise: (t, o = {}) => gsap.timeline(o).fromTo(t.chars, { y: (i, c) => c.home.y - 60, alpha: 0, rx: -1.4 }, { y: (i, c) => c.home.y, alpha: 1, rx: 0, duration: 0.6, ease: 'back.out(1.8)', stagger: 0.022 }),
  type: (t, o = {}) => gsap.timeline(o).fromTo(t.chars, { alpha: 0 }, { alpha: 1, duration: 0.01, stagger: o.speed ?? 0.032 }),
  spin: (t, o = {}) => gsap.timeline(o).fromTo(t.chars, { ry: -Math.PI, alpha: 0, s: 0.4 }, { ry: 0, alpha: 1, s: 1, duration: 0.6, ease: 'back.out(1.6)', stagger: 0.03 }),
  wave: (t, o = {}) => gsap.timeline(o).fromTo(t.chars, { x: (i, c) => c.home.x - 80, alpha: 0 }, { x: (i, c) => c.home.x, alpha: 1, duration: 0.55, ease: 'power3.out', stagger: 0.02 }),
  // saídas
  scatter: (t, o = {}) => gsap.timeline(o).to(t.chars, { x: () => `+=${rand(-500, 500)}`, y: () => `+=${rand(-300, 300)}`, z: () => rand(-200, 400), rot: () => rand(-3, 3), alpha: 0, duration: 0.5, ease: 'power2.in', stagger: { each: 0.008, from: 'random' } }),
  fall: (t, o = {}) => gsap.timeline(o).to(t.chars, { y: '-=420', rot: () => rand(-1.2, 1.2), alpha: 0, duration: 0.5, ease: 'power2.in', stagger: 0.012 }),
  up: (t, o = {}) => gsap.timeline(o).to(t.chars, { y: '+=120', alpha: 0, duration: 0.35, ease: 'power2.in', stagger: 0.01 }),
  squash: (t, o = {}) => gsap.timeline(o).to(t.chars, { sy: 0, duration: 0.25, ease: 'power2.in', stagger: 0.012 }),
};
