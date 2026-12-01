// Conduz a apresentação: cliques, teclado, transições e a trilha no rodapé.
import * as THREE from 'three';
import gsap from 'gsap';
import { Stage, DIST, FOV } from './stage.js';
import { Sprite, Rect, Group, Text, C, W } from './objects.js';
import { transition } from './transitions.js';
import { sound } from './audio.js';

/** Caminho no rodapé: o caçador anda uma casa por cena e o fantasma vem atrás. */
class Trail {
  constructor(n) {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 10, 9000);
    this.camera.position.z = DIST;
    this.root = new Group();
    this.root.y = -338; this.scene.add(this.root);
    this.n = n;
    this.dots = Array.from({ length: n }, (_, i) => {
      const d = new Rect(6, 6, C.mist, { x: this.at(i), order: 500, alpha: 0.5 });
      this.root.add(d);
      return d;
    });
    this.ghost = new Sprite('enemy/fantasma/idle', { scale: 0.5, flip: true, y: 10, x: this.at(0) - 60, order: 501, alpha: 0.85 });
    this.hunter = new Sprite('char/cacador/side/idle', { scale: 0.5, anchor: 'feet', y: -2, x: this.at(0), order: 502 });
    this.root.add(this.ghost, this.hunter);
    this.toast = new Text('', { size: 16, y: 300, order: 600 });
    this.scene.add(this.toast);
    this.root.alpha = 0; this.shown = false;
  }
  at(i) { return (i - (this.n - 1) / 2) * 30; }
  go(i) {
    const show = i > 0 && i < this.n - 1;
    if (show !== this.shown) { this.shown = show; gsap.to(this.root, { alpha: show ? 0.9 : 0, duration: 0.5 }); }
    const x = this.at(i);
    this.hunter.flip = x < this.hunter.x; this.hunter._f = -1;
    gsap.to(this.hunter, { x, duration: 0.9, ease: 'power1.inOut' });
    gsap.fromTo(this.hunter, { y: -2 }, { y: 5, duration: 0.11, repeat: 7, yoyo: true });
    gsap.to(this.ghost, { x: x - 34, duration: 1.4, ease: 'power2.inOut', delay: 0.2 });
    this.dots.forEach((d, k) => { d.color = k <= i ? C.gold : C.mist; });
  }
  say(str) {
    this.toast.set(str);
    gsap.killTweensOf(this.toast);
    this.toast.alpha = 1;
    gsap.to(this.toast, { alpha: 0, duration: 0.4, delay: 1.4 });
  }
  tick(dt) { this.hunter.tick(dt); this.ghost.tick(dt); this.ghost.y = 10 + Math.sin(performance.now() / 400) * 3; }
}

export class Deck {
  constructor(slides) {
    this.slides = slides;
    this.stage = new Stage();
    this.trail = new Trail(slides.length);
    this.i = -1; this.busy = false; this.p = { v: 0 };
    this.time = 0; this.slow = 0;
    this.#input();
  }

  start(i) {
    this.i = i;
    this.cur = new this.slides[i](this);
    this.cur.build();
    this.cur.enter();
    this.trail.go(i);
    let last = performance.now();
    const loop = (now) => {
      requestAnimationFrame(loop);
      this.frame(Math.min(0.05, (now - last) / 1000));
      last = now;
    };
    requestAnimationFrame(loop);
    this.#announce();
  }

  frame(dt) {
    this.time += dt;
    this.cur.tick(dt);
    this.nextSlide?.tick(dt);
    this.trail.tick(dt);
    this.stage.draw(this.cur, this.nextSlide, this.trans, this.p.v, this.time, this.trail);
    // computador lento: baixa a resolução em vez de travar
    this.slow = dt > 0.03 ? this.slow + 1 : Math.max(0, this.slow - 2);
    if (this.slow > 90 && this.stage.quality > 0.55 && !document.hidden) { this.stage.quality -= 0.2; this.stage.fit(); this.slow = 0; }
  }

  next() {
    if (this.busy) return;
    sound.unlock();
    if (this.cur.locked) return;
    const step = this.cur.steps[this.cur.step];
    if (step) { this.cur.step++; step.call(this.cur); return; }
    if (this.i < this.slides.length - 1) this.go(this.i + 1);
  }
  prev() { if (!this.busy && this.i > 0) { sound.unlock(); this.go(this.i - 1, true); } }

  async go(i, back = false) {
    if (this.busy || i === this.i || !this.slides[i]) return;
    this.busy = true;
    const Next = this.slides[i];
    const old = this.cur;
    const hold = back ? 0.1 : old.exit() ?? 0;
    await new Promise((ok) => gsap.delayedCall(hold, ok));
    const next = new Next(this);
    next.build();
    this.stage.r.compile(next.scene, next.camera);
    this.trans = transition(back ? 'mosaic' : Next.transition);
    this.p.v = 0;
    this.nextSlide = next;
    sound.play(this.trans.sfx, 0.6);
    if (Next.music !== undefined) sound.track(Next.music);
    this.i = i;
    this.trail.go(i);
    history.replaceState(null, '', `#${i + 1}`);
    this.#announce();
    const dur = this.trans.dur;
    gsap.delayedCall(dur * (Next.enterAt ?? 0.5), () => next.enter());
    await new Promise((ok) => gsap.to(this.p, { v: 1, duration: dur, ease: 'none', onComplete: ok }));
    this.cur = next; this.nextSlide = null;
    old.dispose();
    this.busy = false;
  }

  #announce() {
    document.title = `JokenGhost: ${this.slides[this.i].title}`;
    document.getElementById('sr').textContent = this.slides[this.i].title;
  }

  fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  }

  #input() {
    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      sound.unlock();
      if (!this.busy && this.cur.onKey(e)) return void e.preventDefault();
      switch (e.code) {
        case 'ArrowRight': case 'Space': case 'Enter': case 'NumpadEnter': case 'PageDown': case 'ArrowDown': if (!e.repeat) this.next(); e.preventDefault(); break;
        case 'ArrowLeft': case 'PageUp': case 'ArrowUp': case 'Backspace': if (!e.repeat) this.prev(); e.preventDefault(); break;
        case 'Home': this.go(0, true); break;
        case 'End': this.go(this.slides.length - 1); break;
        case 'KeyF': this.fullscreen(); break;
        case 'KeyM': this.trail.say(sound.toggle() ? 'Som ligado' : 'Som desligado'); break;
        default:
      }
    });
    addEventListener('pointerdown', (e) => {
      sound.unlock();
      if (this.busy || e.button) return;
      const q = this.stage.toScene(e.clientX, e.clientY);
      if (this.cur.onClick(q.x, q.y)) return;
      this.next();
    });
    let idle;
    addEventListener('pointermove', (e) => {
      document.body.classList.remove('idle');
      clearTimeout(idle);
      idle = setTimeout(() => document.body.classList.add('idle'), 1800);
      const q = this.stage.toScene(e.clientX, e.clientY);
      this.mouse = { x: q.x / (W / 2), y: q.y / 360 };
    });
  }
}
