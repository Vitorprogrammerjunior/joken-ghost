// Base de cada cena da apresentação.
import * as THREE from 'three';
import gsap from 'gsap';
import { Sprite, Text, Glow, Rays, Rect, Plane, Panel, Backdrop, Particles, Voxels, Group, textFx, C, rand } from './objects.js';
import { DIST, FOV } from './stage.js';
import { sound } from './audio.js';

export class Slide {
  static title = '';
  static music = undefined;       // undefined = continua a anterior
  static transition = 'ecto';     // como esta cena ENTRA
  static bg = '#0e0b16';
  steps = [];                     // cliques dentro da cena

  constructor(deck) {
    this.deck = deck;
    this.stage = deck.stage;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.constructor.bg);
    this.camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 10, 9000);
    this.camera.position.z = DIST;
    this.cam = { x: 0, y: 0, z: DIST, rx: 0, ry: 0, rz: 0, shake: 0 };
    this.ui = new Group();        // fica colado na câmera: não balança nem sai do lugar
    this.ui.position.z = -DIST;
    this.camera.add(this.ui);
    this.scene.add(this.camera);
    this.tickers = [];
    this.anims = new Set();
    this.t = 0; this.step = 0; this.dead = false;
  }

  // ─── fábrica ───
  add(o, parent = this.scene) { parent.add(o); if (o.tick) this.tickers.push(o); return o; }
  sprite(key, o, parent) { return this.add(new Sprite(key, o), parent); }
  text(str, o, parent = this.ui) { return this.add(new Text(str, o), parent); }
  glow(r, color, o, parent) { return this.add(new Glow(r, color, o), parent); }
  rays(r, color, o, parent) { return this.add(new Rays(r, color, o), parent); }
  rect(w, h, color, o, parent) { return this.add(new Rect(w, h, color, o), parent); }
  plane(tex, w, h, o, parent) { return this.add(new Plane(tex, w, h, o), parent); }
  panel(key, w, h, o, parent) { return this.add(new Panel(key, w, h, o), parent); }
  backdrop(kind, o, parent) { return this.add(new Backdrop(kind, o), parent); }
  particles(max, o, parent) { return this.add(new Particles(max, o), parent); }
  voxels(max, o, parent) { return this.add(new Voxels(max, o), parent); }
  group(o = {}, parent = this.scene) { const g = new Group(); parent.add(g); Object.assign(g, o); return g; }

  // ─── animação (tudo morre junto com a cena) ───
  #keep(a) { this.anims.add(a); return a; }
  to(target, vars) { return this.#keep(gsap.to(target, vars)); }
  from(target, vars) { return this.#keep(gsap.from(target, vars)); }
  fromTo(target, a, b) { return this.#keep(gsap.fromTo(target, a, b)); }
  tl(vars) { return this.#keep(gsap.timeline(vars)); }
  after(s, fn) { return this.#keep(gsap.delayedCall(s, () => { if (!this.dead) fn(); })); }
  /** Efeito de texto. Um efeito imediato cancela o anterior (mesmo um que ainda esperava para entrar). */
  fx(name, text, o) {
    if (!o?.delay) { text._fx?.kill(); gsap.killTweensOf(text.chars); }
    return (text._fx = this.#keep(textFx[name](text, o)));
  }
  wait(s) { return new Promise((ok) => this.after(s, ok)); }

  shake(mag = 14, dur = 0.5) { this.fromTo(this.cam, { shake: mag }, { shake: 0, duration: dur, ease: 'power2.out', overwrite: 'auto' }); }
  shock(v = 1, dur = 0.6) { gsap.fromTo(this.stage, { shock: v }, { shock: 0, duration: dur, ease: 'power2.out' }); }
  flash(v = 0.8, color = '#ffffff', dur = 0.45) { this.stage.flashColor = color; gsap.fromTo(this.stage, { flash: v }, { flash: 0, duration: dur, ease: 'power2.out' }); }
  sfx(name, v) { if (!this.dead) sound.play(name, v); }

  /** Poeira, brasas ou vagalumes permanentes. */
  ambient(colors, { n = 26, y0 = -380, y1 = 380, rise = 26, size = 5, z = [-200, 200], wob = 22 } = {}) {
    const ps = this.particles(n * 3, { order: 40 });
    this.tickers.push({ tick: (dt) => {
      if (Math.random() < dt * n / 5) ps.spawn({ x: rand(-760, 760), y: rand(y0, y1), z: rand(...z), vy: rise * rand(0.4, 1.4), vx: rand(-10, 10), life: rand(3, 6), wob, size: size * rand(0.5, 1.2), color: colors[Math.floor(Math.random() * colors.length)] });
    } });
    return ps;
  }

  /** Etiqueta discreta no alto da tela: nome do capítulo. */
  tag(str, color = C.gold) {
    const t = this.text(str, { size: 24, color, y: 312, spacing: 2 });
    this.fx('rise', t, { delay: 0.2 });
    this._tag = t;
    return t;
  }

  // ─── ciclo de vida ───
  build() {}
  enter() {}
  /** Anima a saída e devolve quantos segundos esperar antes da transição. */
  exit() { return 0.15; }
  onKey() { return false; }
  onClick() { return false; }
  update() {}

  tick(dt) {
    this.t += dt;
    for (const o of this.tickers) o.tick(dt);
    this.update(dt, this.t);
    const c = this.cam, s = c.shake;
    this.camera.position.set(c.x + (s ? rand(-s, s) : 0), c.y + (s ? rand(-s, s) : 0), c.z);
    this.camera.rotation.set(c.rx, c.ry, c.rz);
  }

  dispose() {
    this.dead = true;
    for (const a of this.anims) a.kill();
    this.scene.traverse((o) => {
      if (o.own) o.material.uniforms.map.value?.dispose();
      o.geometry?.dispose?.();
      if (o.material?.dispose) o.material.dispose();
      if (o.isInstancedMesh) o.dispose();
      gsap.killTweensOf(o);
    });
  }
}
