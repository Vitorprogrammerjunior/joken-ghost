import { Slide } from '../engine/slide.js';
import { C, rand, textFx } from '../engine/objects.js';
import { sky, hover } from './kit.js';
import { sound } from '../engine/audio.js';

/** A entrada do jogo: floresta à meia-noite, olhos no escuro e o logo caindo. */
export class Titulo extends Slide {
  static title = 'Caçada em Turnos';
  static music = null;
  static transition = 'moon';
  static bg = '#070a1c';

  build() {
    sky(this, ['#050714', '#0c1430', '#15294a', '#21474f', '#1b4a3a'], { stars: 220, over: 1.45 });
    this.moonGlow = this.glow(620, '#5a78c8', { x: 520, y: 360, z: -1250, alpha: 0.5 });
    this.sprite('tile/moon', { x: 520, y: 360, z: -1200, scale: 5 });
    this.sprite('tile/mansion_far', { x: 30, y: 60, z: -1000, scale: 9, anchor: 'center', color: '#b9a6e8' });
    this.windowGlow = this.glow(150, C.orange, { x: 20, y: 20, z: -995, alpha: 0.3 });
    for (let i = -6; i <= 6; i++) this.sprite('tile/tree_far', { x: i * 250, y: -40, z: -820, scale: 4, color: '#8fb8c8' });
    this.fogs = [];
    const fog = (z, y, scale, alpha, v) => { for (let i = -4; i <= 4; i++) this.fogs.push(Object.assign(this.sprite('tile/fog', { x: i * 64 * scale, y, z, scale, alpha }), { v, span: 9 * 64 * scale })); };
    fog(-700, -120, 5, 0.6, 16);
    for (let i = -6; i <= 6; i++) this.sprite('tile/tree_far', { x: i * 230 + 90, y: -120, z: -600, scale: 3.6, color: '#4c7a80' });
    // chão
    for (let i = -7; i <= 7; i++) this.sprite('tile/grass_top', { x: i * 190, y: -272, z: -380, scale: 3, color: '#9ac0a0' });
    for (let i = -7; i <= 7; i++) for (let j = 0; j < 2; j++) this.sprite('tile/hedge', { x: i * 190, y: -400 - j * 180, z: -370, scale: 3, color: '#6f9a80' });
    for (const [x, s, z] of [[-520, 2.6, -330], [420, 3, -330], [610, 2.4, -300]]) this.sprite('tile/gravestone', { x, y: -250, z, scale: s, anchor: 'feet', color: '#a8b8d8' });
    this.sprite('tile/cross_grave', { x: -250, y: -258, z: -340, scale: 2.6, anchor: 'feet', color: '#a8b8d8' });
    fog(-300, -220, 5, 0.5, -24);
    for (const [x, s] of [[-470, 3], [470, 3.4], [120, 2.4], [-760, 3.6]]) this.sprite('tile/bush', { x, y: -330, z: -120, scale: s, anchor: 'feet', color: '#c8e0d0' });
    this.sprite('tile/mushrooms', { x: -540, y: -350, z: 20, scale: 3, anchor: 'feet' });
    this.sprite('tile/mushrooms', { x: 520, y: -356, z: 30, scale: 3.4, anchor: 'feet', flip: true });
    this.glow(130, C.cyan2, { x: -540, y: -290, z: 10, alpha: 0.35 });
    this.glow(140, C.cyan2, { x: 520, y: -290, z: 20, alpha: 0.35 });
    // árvores em primeiro plano
    for (const [x, z, tint] of [[-760, -220, '#8a8ab0'], [760, -220, '#8a8ab0'], [-640, 90, '#ffffff'], [655, 100, '#ffffff']]) {
      for (let y = -90; y < 460; y += 190) this.sprite('tile/tree_trunk', { x, y, z, scale: 3, color: tint });
      this.sprite('tile/tree_roots', { x, y: -270, z, scale: 3, color: tint });
    }
    this.crowns = [];
    for (const [x, y, z, s] of [[-560, 300, -150, 5], [-380, 360, -160, 4], [570, 310, -150, 5], [400, 370, -160, 4], [-620, 250, 140, 4.6], [-450, 330, 150, 3.6], [640, 255, 150, 4.6], [470, 330, 160, 3.6]]) this.crowns.push(this.sprite('tile/tree_crown', { x, y, z, scale: s }));
    this.ambient(['#e2ffb0', '#fff3a6', C.cyan], { n: 30, size: 5, rise: 14, y0: -300, y1: 200 });

    this.ghosts = [['fantasma', -900, 110, -180, 3.2], ['fogo_fatuo', 900, 60, -60, 2.6], ['fantasma', 950, 190, -420, 3.4]].map(([k, x, y, z, s]) => this.sprite(`enemy/${k}/idle`, { x, y, z, scale: s, alpha: 0.9, flip: x < 0 }));
    this.hunter = this.sprite('char/cacador/side/idle', { x: -860, y: -316, z: 40, scale: 4, anchor: 'feet' });

    // escuro inicial: só os olhos
    this.dark = this.rect(1500, 900, '#05040a', { order: 90, alpha: 0.965 }, this.ui);
    this.eyes = Array.from({ length: 9 }, (_, i) => {
      const x = [-480, -340, 420, 520, -560, 300, -220, 590, 180][i], y = [60, -110, 30, -120, -20, 150, 190, 130, -200][i], s = [5, 4, 6, 4, 3, 4, 3, 3, 4][i];
      const g = this.group({ x, y }, this.ui);
      for (const d of [-1, 1]) this.rect(s, s, i % 3 ? C.red : C.gold, { x: d * s * 1.6, order: 95, alpha: 0 }, g);
      return g;
    });
    this.hint = this.text('APERTE ENTER', { size: 40, y: -20, color: C.white });
    this.pre = this.text('Shhh... eles estão ouvindo.', { size: 24, y: 60, color: C.mist });
    this.hint.alpha = 0; this.pre.alpha = 0;

    this.logo = this.text('JOKENGHOST', { size: 128, y: 112, spacing: 4, color: (i) => (i < 5 ? C.white : C.cyan), shadow: C.purple, order: 120 });
    this.logo.alpha = 0;
    this.sub = this.text('Caçada em Turnos', { size: 40, y: 6, color: C.gold, order: 121 }); this.sub.alpha = 0;
    this.ribbon = this.group({ y: -118 }, this.ui);
    this.panelR = this.panel('ui/btn_primary', 520, 76, { order: 110 }, this.ribbon);
    this.evo = this.text('A EVOLUÇÃO DO JOGO', { size: 32, order: 122, x: 0 }, this.ribbon);
    this.ribbon.alpha = 0;
    this.cam.y = 420; this.cam.z = 1300; this.cam.rx = -0.06;
  }

  enter() {
    this.after(0.5, () => { if (!this.step) this.fx('type', this.pre); });
    this.after(1.2, () => {
      if (this.step) return;
      this.hint.alpha = 1;
      this.blink = this.to(this.hint, { alpha: 0.15, duration: 0.55, repeat: -1, yoyo: true, ease: 'steps(2)' });
    });
    this.eyes.forEach((g, i) => this.to(g.children, { alpha: 1, duration: 0.08, delay: 1 + i * 0.5, onStart: () => { if (this.step) g.visible = false; }, onComplete: () => {
      this.to(g.children, { sy: 0.05, duration: 0.07, repeat: -1, repeatDelay: rand(1.4, 4), yoyo: true, delay: rand(0.5, 2) });
    } }));
  }

  steps = [function start() {
    this.blink?.kill();
    sound.track('menu');
    this.sfx('thunder', 0.7);
    this.flash(1, '#dbe8ff', 0.9);
    this.shake(10, 0.8);
    this.fx('scatter', this.hint); this.fx('up', this.pre);
    this.to(this.dark, { alpha: 0, duration: 1.6, ease: 'power2.out' });
    for (const g of this.eyes) { this.to(g.children, { alpha: 0, duration: 0.3 }); this.after(0.3, () => { g.visible = false; }); }
    this.to(this.cam, { y: 0, z: 989, rx: 0, duration: 2.6, ease: 'power3.inOut' });
    // logo despenca letra por letra
    const c = this.logo.chars;
    const tl = this.tl({ delay: 1.5 });
    c.forEach((ch, i) => {
      tl.fromTo(ch, { y: 620, rot: rand(-0.8, 0.8), alpha: 1, flash: 1 }, { y: ch.home.y, rot: 0, duration: 0.42, ease: 'power3.in' }, i * 0.11);
      tl.call(() => { this.sfx('beat', 0.5); this.shake(8, 0.22); this.sparks?.burst(this.logo.x + ch.home.x, this.logo.y - 40, { n: 12, speed: 260, z: 60, colors: [i < 5 ? C.white : C.cyan, C.purple2] }); }, null, i * 0.11 + 0.42);
      tl.to(ch, { flash: 0, duration: 0.35 }, i * 0.11 + 0.42);
      tl.fromTo(ch, { sy: 0.72, sx: 1.14 }, { sy: 1, sx: 1, duration: 0.45, ease: 'elastic.out(1.1,.45)', immediateRender: false }, i * 0.11 + 0.42);
    });
    tl.call(() => { this.sfx('slam', 0.6); this.shock(1.4, 0.8); this.flash(0.5, C.cyan); this.shake(22, 0.6); }, null, 1.5);
    tl.add(textFx.rise(this.sub), 1.6);
    tl.call(() => { this.ribbon.alpha = 1; this.evo.alpha = 1; }, null, 2.1);
    tl.fromTo(this.ribbon.scale, { x: 0, y: 0.2 }, { x: 1, y: 1, duration: 0.6, ease: 'back.out(1.7)' }, 2.1);
    tl.call(() => { this.pulse = this.to(this.ribbon.scale, { x: 1.04, y: 1.06, duration: 0.7, yoyo: true, repeat: -1, ease: 'sine.inOut' }); }, null, 2.8);
    // personagens
    this.to(this.hunter, { x: -330, duration: 2.4, delay: 1.2, ease: 'power1.out' });
    this.fromTo(this.hunter, { y: -316 }, { y: -306, duration: 0.13, repeat: 17, yoyo: true, delay: 1.2 });
    const spots = [[-470, -40, -60], [400, -150, 40], [520, 20, -200]];
    this.ghosts.forEach((g, i) => {
      this.to(g, { x: spots[i][0] * 1.15, duration: 2.6, delay: 1.6 + i * 0.35, ease: 'power2.out' });
      hover(this, g, { amp: 16, speed: 1.3 + i * 0.3 });
    });
    this.sparks = this.particles(260, { order: 125 });
    this.live = true;
  }];

  update(dt, t) {
    for (const f of this.fogs) { f.x += f.v * dt; if (f.x > f.span / 2) f.x -= f.span; if (f.x < -f.span / 2) f.x += f.span; }
    this.windowGlow.alpha = 0.22 + 0.1 * Math.sin(t * 7) * Math.sin(t * 3.1);
    this.crowns.forEach((c, i) => { c.rot = Math.sin(t * 0.7 + i) * 0.025; });
    if (this.live && !this.leaving) { this.cam.x = Math.sin(t * 0.35) * 14; this.logo.rot = Math.sin(t * 0.8) * 0.006; }
  }

  exit() {
    this.leaving = true; this.pulse?.kill();
    this.hunter.play('hurt', { hold: true });
    this.sfx('hurt', 0.3);
    this.fx('fall', this.logo); this.fx('up', this.sub);
    this.to(this.ribbon.scale, { x: 0, y: 0.1, duration: 0.3, ease: 'back.in(2)' });
    this.to(this.hunter, { x: '-=90', duration: 0.5, ease: 'power2.out' });
    this.to(this.ghosts[0], { x: 0, y: 40, z: 200, alpha: 0, duration: 0.6, ease: 'power2.in' });
    return 0.5;
  }
}
