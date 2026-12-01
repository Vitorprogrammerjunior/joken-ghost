import * as THREE from 'three';
import { Slide } from '../engine/slide.js';
import { C, rand } from '../engine/objects.js';
import { pixelsOf } from '../engine/assets.js';
import { sky, lights, ROCK, PAPER, SCISSORS } from './kit.js';

/** A ideia: pedra, papel e tesoura explodem em cubos e viram armas de caçar fantasma. */
export class Ideia extends Slide {
  static title = 'A ideia';
  static music = 'conto';
  static transition = 'ghost';
  static bg = '#120a24';
  static enterAt = 0.55;

  build() {
    this.skyA = sky(this, ['#0b0719', '#1e0f33', '#3c1d63', '#2a1450', '#120a24'], { stars: 120 });
    this.rayA = this.rays(900, C.purple, { z: -500, y: 30, alpha: 0.25 });
    this.rayB = this.rays(900, C.gold, { z: -520, y: 30, alpha: 0 });
    lights(this, THREE);
    this.ambient([C.purple2, C.cyan], { n: 24 });
    this.ps = this.particles(500, { order: 50 });
    this.vox = [[ROCK, -370], [PAPER, 0], [SCISSORS, 370]].map(([px, x]) => {
      const v = this.voxels(1900, { size: 4, depth: 7 });
      v.px = px; v.x = x; v.y = 10;
      this.glow(230, C.purple2, { x, y: 10, z: -120, alpha: 0.35 });
      return v;
    });
    this.names = ['PEDRA', 'PAPEL', 'TESOURA'].map((n, i) => { const t = this.text(n, { size: 32, x: (i - 1) * 370, y: -190, color: C.fog }); t.alpha = 0; return t; });
    this.weapons = [['ESTACA', '#c99358'], ['ASPIRADOR', C.green2], ['CRUZ', C.gold]].map(([n, c], i) => { const t = this.text(n, { size: 40, x: (i - 1) * 370, y: -190, color: c }); t.alpha = 0; return t; });
    this.q1 = this.text('E se pedra, papel e tesoura...', { size: 48, y: 250 }); this.q1.alpha = 0;
    this.q2 = this.text('...caçasse fantasmas?', { size: 72, y: 250, color: C.cyan, shadow: C.purple }); this.q2.alpha = 0;
    this.prey = [['fantasma', -520, 60], ['banshee', -180, 190], ['fogo_fatuo', 190, 180], ['morcego', 520, 70]].map(([k, x, y]) => this.sprite(`enemy/${k}/idle`, { x, y, z: -160, scale: 2.4, alpha: 0, order: 5 }));
    this.cam.z = 1250;
  }

  enter() {
    this.to(this.cam, { z: 989, duration: 1.8, ease: 'power3.out' });
    this.fx('rise', this.q1, { delay: 0.2 });
    this.vox.forEach((v, i) => {
      v.aim(v.px, { spread: 420, unit: 2 });
      this.to(v, { k: 1, duration: 1.5, delay: 0.3 + i * 0.28, ease: 'none', onStart: () => this.sfx('morph', 0.4) });
      this.fx('rise', this.names[i], { delay: 1.2 + i * 0.28 });
    });
  }

  steps = [function hunt() {
    this.locked = true;
    this.fx('scatter', this.q1);
    this.names.forEach((n) => this.fx('fall', n));
    const icons = ['icon/estaca', 'icon/aspirador', 'icon/cruz'];
    const cols = [['#c99358', '#ecc58a', '#f08c2a'], [C.green2, '#e2ffb0', C.green], [C.gold, '#fff3a6', C.white]];
    this.vox.forEach((v, i) => {
      const d = 0.25 + i * 0.3;
      this.to(v.position, { y: 60, duration: d, ease: 'power2.out' });
      this.after(d, () => {
        v.aim(pixelsOf(icons[i]), { spread: 620 });
        this.sfx('morph', 0.6);
        this.ps.burst(v.x, 10, { n: 40, speed: 520, colors: cols[i], z: 120 });
        this.to(v, { k: 1, duration: 1.35, ease: 'none' });
        this.to(v.position, { y: 10, duration: 0.9, ease: 'bounce.out', delay: 0.5 });
        this.after(1.0, () => { this.sfx('super', 0.4); this.ps.ring(v.x, 10, { color: cols[i][0], speed: 620 }); this.shake(7, 0.3); this.fx('drop', this.weapons[i]); });
      });
    });
    this.after(1.9, () => {
      this.flash(0.6, C.cyan); this.shock(1.2); this.shake(18, 0.5); this.sfx('slam', 0.5);
      this.fx('slam', this.q2);
      this.to(this.rayB, { alpha: 0.28, duration: 0.8 }); this.to(this.rayA, { alpha: 0.12, duration: 0.8 });
      this.prey.forEach((g, i) => {
        this.to(g, { alpha: 0.8, duration: 0.3, delay: i * 0.1 });
        this.to(g, { x: g.x + (g.x < 0 ? -1 : 1) * rand(420, 560), y: g.y + rand(40, 160), duration: 2.6, delay: 0.6 + i * 0.12, ease: 'power2.in', onStart: () => { g.flip = g.x > 0; g.play('hurt', { loop: true }); } });
      });
      this.locked = false;
    });
  }];

  update(dt, t) {
    this.vox.forEach((v, i) => { if (!this.leaving) v.ry = Math.sin(t * 0.9 + i * 0.8) * 0.55; });
    this.cam.x = Math.sin(t * 0.4) * 24; this.cam.ry = this.cam.x * 0.0006;
  }

  exit() {
    this.leaving = true;
    this.fx('scatter', this.step ? this.q2 : this.q1);
    (this.step ? this.weapons : this.names).forEach((n) => this.fx('squash', n));
    this.vox.forEach((v, i) => { v.aim(null, { spread: 1300 }); this.to(v, { k: 1, duration: 0.8, ease: 'none', delay: i * 0.05 }); this.to(v, { ry: '+=5', duration: 0.8 }); });
    this.sfx('poof', 0.5);
    return 0.5;
  }
}
