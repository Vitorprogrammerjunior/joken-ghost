import * as THREE from 'three';
import { Slide } from '../engine/slide.js';
import { C, rand, Plane, textFx } from '../engine/objects.js';
import { canvasTexture } from '../engine/assets.js';

function stripeTex(c1, c2) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { x.fillStyle = ((i + j) >> 4) % 2 ? c1 : c2; x.fillRect(i, j, 1, 1); }
  const t = canvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** A entrada VS: a campanha solitária vira caçador contra caçador. */
export class Versus extends Slide {
  static title = 'Caçador contra caçador';
  static music = 'duelo';
  static transition = 'versus';
  static bg = '#0e0b16';
  static enterAt = 0.45;

  build() {
    const half = (side, c1, c2) => {
      const s = new THREE.Shape();
      const a = 150; // inclinação da divisa
      if (side < 0) { s.moveTo(-900, -480); s.lineTo(a * 0.7, -480); s.lineTo(-a * 0.7, 480); s.lineTo(-900, 480); } else { s.moveTo(900, -480); s.lineTo(a * 0.7, -480); s.lineTo(-a * 0.7, 480); s.lineTo(900, 480); }
      const g = new THREE.ShapeGeometry(s);
      const uv = g.attributes.uv, p = g.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 256, p.getY(i) / 256);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: stripeTex(c1, c2), depthWrite: false, depthTest: false }));
      m.position.z = -40; m.renderOrder = -5;
      this.scene.add(m);
      return m;
    };
    this.L = half(-1, '#4a2480', '#3c1d63'); this.R = half(1, '#a32030', '#8e1a2e');
    this.gl = [this.glow(420, C.purple2, { x: -350, y: 0, z: -20, alpha: 0.45 }), this.glow(420, C.red2, { x: 350, y: 0, z: -20, alpha: 0.4 })];
    this.a = this.sprite('char/cacador/side/idle', { x: -1100, y: -275, z: 20, scale: 8.4, anchor: 'feet', order: 10 });
    this.b = this.sprite('char/helga/side/idle', { x: 1100, y: -275, z: 20, scale: 8.4, anchor: 'feet', order: 10, flip: true });
    this.ps = this.particles(700, { order: 60 });
    this.line = this.rect(16, 1100, C.gold, { z: 5, order: 12 }); this.line.rot = 0.214; this.line.sy = 0.001;
    this.lineG = this.glow(380, C.gold, { z: 4, alpha: 0, order: 11 });
    this.vs = this.text('VS', { size: 240, color: (i) => (i ? C.red2 : C.white), shadow: C.ink2, spacing: 8, y: 20, order: 130 }); this.vs.alpha = 0;
    this.n1 = this.text('VOCÊ', { size: 64, x: -420, y: 270, color: C.white, shadow: C.violet }); this.n2 = this.text('O MUNDO', { size: 64, x: 400, y: 270, color: C.white, shadow: '#4a0e1e' });
    this.n1.alpha = this.n2.alpha = 0;
    this.L.position.x = -900; this.R.position.x = 900;
  }

  enter() {
    this.to(this.L.position, { x: 0, duration: 0.5, ease: 'power4.out' }); this.to(this.R.position, { x: 0, duration: 0.5, ease: 'power4.out' });
    this.to(this.a, { x: -350, duration: 0.8, delay: 0.35, ease: 'power4.out' }); this.to(this.b, { x: 350, duration: 0.8, delay: 0.45, ease: 'power4.out' });
    this.after(0.4, () => { this.sfx('swing'); });
    this.fx('wave', this.n1, { delay: 0.8 }); this.fx('wave', this.n2, { delay: 1 });
    this.to(this.line, { sy: 1, duration: 0.25, delay: 1.2, ease: 'power4.in' });
    this.after(1.4, () => {
      const c = this.vs.chars;
      this.vs.alpha = 1;
      this.fromTo(c[0], { x: c[0].home.x - 700, rot: -1.5, s: 4 }, { x: c[0].home.x, rot: 0, s: 1, duration: 0.3, ease: 'power3.in' });
      this.fromTo(c[1], { x: c[1].home.x + 700, rot: 1.5, s: 4 }, { x: c[1].home.x, rot: 0, s: 1, duration: 0.3, ease: 'power3.in' });
    });
    this.after(1.72, () => {
      this.flash(1, '#ffffff', 0.6); this.shock(2.6, 0.9); this.shake(36, 0.8); this.sfx('slam', 0.8); this.sfx('thunder', 0.4);
      this.ps.burst(0, 10, { n: 160, speed: 1300, colors: [C.gold, C.white, C.red2, C.purple2], z: 60, size: 10 });
      this.ps.ring(0, 10, { color: C.gold, speed: 1100, n: 70 }); this.to(this.lineG, { alpha: 0.5, duration: 0.2 });
      this.a.play('attack'); this.b.play('attack');
      this.pulse = this.fromTo(this.vs, { s: 1 }, { s: 1.06, duration: 0.42, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    });
  }

  steps = [function arena() {
    this.pulse?.kill();
    this.vsOut = true;
    this.fx('scatter', this.vs); this.fx('up', this.n1); this.fx('up', this.n2);
    this.sfx('whoosh');
    this.to(this.a, { x: -470, duration: 0.6, ease: 'power2.inOut' }); this.to(this.b, { x: 470, duration: 0.6, ease: 'power2.inOut' });
    this.after(0.45, () => {
      this.band = this.rect(1500, 270, C.ink, { order: 100, alpha: 0.82, y: 10 }, this.ui); this.fromTo(this.band, { sy: 0.001 }, { sy: 1, duration: 0.35, ease: 'power3.out' });
      this.t1 = this.text('ARENA', { size: 160, y: 56, color: C.gold, shadow: '#8a5a12', spacing: 10, order: 130 }); this.fx('slam', this.t1);
      this.t2 = this.text('DOS CAÇADORES', { size: 64, y: -60, color: C.white, order: 131 }); this.fx('drop', this.t2, { delay: 0.5 });
      this.after(0.35, () => { this.shake(18, 0.4); this.sfx('slam'); this.flash(0.4, C.gold); });
      this.a.play('win', { loop: true }); this.b.play('win', { loop: true });
    });
    this.after(1.5, () => {
      this.foot = this.text('Antes: uma sala, dois jogadores.', { size: 32, y: -255, color: C.mist, by: 'word' }); this.fx('rise', this.foot);
      this.after(1.4, () => { this.fx('squash', this.foot); this.after(0.35, () => { this.foot.opts.color = C.cyan; this.foot.set('Agora: um lugar cheio de gente.'); this.fx('rise', this.foot); this.#crowd(); }); });
    });
  }];

  #crowd() {
    const who = ['luna', 'bento', 'ze', 'sombra', 'helga', 'cacador'];
    this.crowd = Array.from({ length: 14 }, (_, i) => {
      const s = this.sprite(`char/${who[i % 6]}/portrait/idle`, { x: (i - 6.5) * 96, y: -520, scale: 1.9, order: 98, fps: 4 }, this.ui);
      s.f = rand(0, 9);
      this.to(s, { y: 265 + (i % 2) * 30, duration: 0.001, delay: 0 });
      this.fromTo(s, { y: 520 }, { y: 262 + (i % 2) * 26, duration: 0.6, delay: i * 0.05, ease: 'back.out(1.6)', onStart: () => this.sfx('tick', 1) });
      return s;
    });
  }

  update(dt, t) {
    this.L.material.map.offset.x -= dt * 0.12; this.R.material.map.offset.x += dt * 0.12;
    if (Math.random() < 0.7) { const y = rand(-400, 400); this.ps.spawn({ x: -y * 0.217 + rand(-8, 8), y, z: 30, vx: rand(-260, 260), vy: rand(-60, 160), size: rand(3, 9), life: 0.7, color: pickC() }); }
    this.cam.x = Math.sin(t * 0.6) * 10;
    this.crowd?.forEach((s, i) => { s.position.x = (i - 6.5) * 96 + Math.sin(t * 2 + i) * 2; });
  }

  exit() {
    this.pulse?.kill();
    if (!this.vsOut) this.fx('scatter', this.vs);
    this.t1 && this.fx('scatter', this.t1); this.t2 && this.fx('fall', this.t2); this.foot && this.fx('up', this.foot);
    this.crowd?.forEach((s, i) => this.to(s, { y: 560, duration: 0.3, delay: i * 0.02, ease: 'power2.in' }));
    this.a.play('attack'); this.b.play('attack');
    this.to(this.a, { x: -120, duration: 0.3, ease: 'power3.in' }); this.to(this.b, { x: 120, duration: 0.3, ease: 'power3.in' });
    this.after(0.3, () => { this.flash(1); this.shake(30, 0.4); this.sfx('hit'); this.ps.burst(0, 0, { n: 100, speed: 1100, z: 60 }); });
    return 0.45;
  }
  dispose() { super.dispose(); this.L.material.map.dispose(); this.R.material.map.dispose(); }
}
const PC = [C.gold, C.white, C.orange];
const pickC = () => PC[Math.floor(Math.random() * 3)];
