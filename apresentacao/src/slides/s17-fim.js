import { Slide } from '../engine/slide.js';
import { C, rand, textFx } from '../engine/objects.js';
import { sky } from './kit.js';

const PARADE = ['fantasma', 'fogo_fatuo', 'morcego', 'gargula', 'boneca', 'armadura', 'kastle', 'zumbi', 'corvo', 'esqueleto', 'mumia', 'lobisomem', 'banshee', 'coveiro', 'relojoeiro', 'morgana'];
const FLY = new Set(['fantasma', 'fogo_fatuo', 'morcego', 'corvo', 'banshee', 'morgana']);
const HUNTERS = ['cacador', 'luna', 'bento', 'helga', 'ze', 'sombra'];
const BOSS = new Set(['kastle', 'coveiro', 'relojoeiro', 'morgana']);
const FEET = -244;
const GAP = 150;                     // espaço entre caçadores
const gapOf = (k) => (BOSS.has(k) ? 216 : 162);

/** Amanhece: todo o elenco corre atrás do caçador e o jogo convida a jogar. */
export class Fim extends Slide {
  static title = 'A caçada continua';
  static music = 'menu';
  static transition = 'dawn';
  static bg = '#f0a060';
  static enterAt = 0.55;

  build() {
    sky(this, ['#2b2560', '#6a34a3', '#d2607a', '#f08c2a', '#ffc04d', '#fff3a6'], { stars: 30, over: 1.45 });
    this.sun = this.glow(900, '#ffb050', { x: 0, y: -20, z: -1250, alpha: 0.95 });
    this.disc = this.sprite('tile/moon', { x: 0, y: -260, z: -1200, scale: 8, color: '#fff0a0' });
    this.ray = this.rays(1500, '#ffd27a', { x: 0, y: -20, z: -1190, alpha: 0.35 }); this.ray.spin = 0.05;
    this.sprite('tile/mansion_far', { x: 420, y: 10, z: -1000, scale: 8, color: '#c86a90' });
    for (let i = -8; i <= 8; i++) this.sprite('tile/tree_far', { x: i * 250, y: -70, z: -880, scale: 4, color: '#d88a78' });
    for (let i = -8; i <= 8; i++) this.sprite('tile/tree_far', { x: i * 220 + 70, y: -150, z: -640, scale: 3.6, color: '#8a5060' });
    // mata fechada atrás das árvores e campo até a estrada: nada de céu aparecendo no chão
    this.rect(3400, 260, '#10201e', { x: 0, y: -235, z: -875, order: 0 });
    this.rect(3400, 130, '#0b1416', { x: 0, y: -262, z: -636, order: 0 });
    for (let i = -7; i <= 7; i++) this.sprite('tile/grass_top', { x: i * 192, y: -286, z: -260, scale: 3, color: '#b98a5c', order: 1 });
    this.rect(3000, 320, '#1c3a22', { x: 0, y: -396, z: -258, order: 1 });
    this.ground = [];
    for (let i = -5; i <= 5; i++) this.ground.push(this.sprite('tile/grass_top', { x: i * 192, y: -298, z: -20, scale: 3, color: '#ffd8a8', order: 3 }));
    this.props = [];
    for (let i = 0; i < 6; i++) this.props.push(this.sprite(['tile/bush', 'tile/mushrooms', 'tile/gravestone', 'tile/bush', 'tile/lamp', 'tile/mushrooms'][i], { x: i * 340 - 800, y: -236, z: -60, scale: 2.4, anchor: 'feet', order: 2, color: '#ffd0a0' }));
    this.ps = this.particles(500, { order: 60 });
    this.ambient(['#fff3a6', '#ffc04d', C.white], { n: 40, rise: 40 });
    // fila única: os caçadores no centro e, atrás, o elenco inteiro no mesmo passo
    this.line = HUNTERS.map((k, i) => {
      const o = this.sprite(`char/${k}/side/idle`, { x: -2000, y: FEET, z: 8, scale: 2.9, anchor: 'feet', order: 22 - i, fps: 12 });
      o.slot = GAP * 2.5 - i * GAP; o.base = FEET; o.amp = 8; o.phase = i * 0.8;
      return o;
    });
    let x = -GAP * 2.5 - 70;
    PARADE.forEach((k, i) => {
      x -= gapOf(k) / 2;
      const fly = FLY.has(k);
      const o = this.sprite(`enemy/${k}/idle`, { x: -2000, y: FEET, z: 8, scale: BOSS.has(k) ? 3 : 2.4, anchor: 'feet', order: 12, flip: true, fps: 10 });
      o.slot = x - 40; o.base = FEET + (fly ? 45 : 0); o.amp = fly ? 12 : 7; o.phase = i; o.fly = fly;
      x -= gapOf(k) / 2;
      this.line.push(o);
    });
    this.length = GAP * 2.5 - x + 160;
    this.lead = -1150; this.march = 0; this.pace = 0;
    this.t1 = this.text('A caçada continua.', { size: 80, y: 180, color: C.white, shadow: '#6a34a3' }); this.t1.alpha = 0;
    this.logo = this.text('JOKENGHOST', { size: 144, y: 215, spacing: 4, color: (i) => (i < 5 ? C.white : C.cyan), shadow: C.purple, order: 130 }); this.logo.alpha = 0;
    this.btn = this.group({ y: 62 }, this.ui);
    this.panel('ui/btn_primary', 560, 104, { order: 110 }, this.btn); this.sprite('icon/jogar', { x: -205, scale: 1, order: 112 }, this.btn);
    this.text('JOGUE AGORA', { size: 48, x: 36, y: 2, order: 113 }, this.btn); this.btn.s = 0.01;
    this.free = this.text('Grátis, no navegador, no PC e no celular', { size: 24, y: -14, color: C.white, outline: C.ink, order: 112 }); this.free.alpha = 0;
    this.thanks = this.text('OBRIGADO!', { size: 160, y: 120, color: C.gold, shadow: '#8e1a2e', order: 140 }); this.thanks.alpha = 0;
    this.speed = 0;
    this.cam.y = -60; this.cam.z = 1120;
  }

  enter() {
    this.to(this.cam, { y: 0, z: 989, duration: 3, ease: 'power2.out' });
    this.to(this.disc, { y: 120, duration: 5, ease: 'power2.out' });
    this.to(this, { speed: 260, duration: 1.5 });
    this.to(this, { lead: 0, duration: 3, ease: 'power2.out' });
    this.fx('wave', this.t1, { delay: 0.7 });
    this.after(5.5, () => { this.sfx('boo', 0.4); this.to(this, { pace: 95, duration: 2 }); });
  }

  steps = [
    function play() {
      this.fx('scatter', this.t1);
      this.after(0.4, () => {
        const tl = this.tl();
        this.logo.chars.forEach((c, i) => {
          tl.fromTo(c, { y: 560, rot: rand(-0.8, 0.8), alpha: 1 }, { y: c.home.y, rot: 0, duration: 0.5, ease: 'bounce.out' }, i * 0.06);
          tl.call(() => this.sfx('beat', 0.35), null, i * 0.06 + 0.2);
        });
        tl.call(() => { this.flash(0.4, '#fff3a6'); this.shock(1); this.shake(14, 0.4); this.ps.burst(0, 215, { n: 90, speed: 900, colors: [C.gold, C.white, C.cyan], z: 60 }); this.sfx('slam', 0.4); }, null, 1);
        tl.to(this.btn, { s: 1, duration: 0.7, ease: 'elastic.out(1,.5)' }, 1.1);
        tl.add(textFx.rise(this.free), 1.4);
        tl.call(() => { this.fromTo(this.btn, { s: 1 }, { s: 1.06, duration: 0.6, yoyo: true, repeat: -1, ease: 'sine.inOut' }); }, null, 2);
      });
    },
    function bye() {
      this.fx('fall', this.logo); this.fx('up', this.free);
      this.to(this.btn, { x: 1200, duration: 0.5, ease: 'back.in(1.4)', overwrite: 'auto' });
      this.after(0.5, () => {
        this.fx('drop', this.thanks); this.sfx('win'); this.flash(0.5, C.gold);
        this.fire = this.tl({ repeat: -1 });
        for (let i = 0; i < 4; i++) this.fire.call(() => { this.ps.burst(rand(-450, 450), rand(60, 300), { n: 50, speed: 560, colors: [C.gold, C.red2, C.cyan, C.white, C.purple2], z: 40, g: -260, up: 0, life: 1.2 }); this.sfx('hit', 0.12); }, null, i * 0.7);
        this.fire.to({}, { duration: 0.7 });
      });
    },
  ];

  update(dt, t) {
    for (const g of this.ground) { g.x -= this.speed * dt; if (g.x < -1056) g.x += 192 * 11; }
    for (const g of this.props) { g.x -= this.speed * dt; if (g.x < -1000) g.x += 2040; }
    this.march += this.pace * dt;
    this.line.forEach((o, i) => {
      o.x = o.slot + this.lead + this.march;
      while (o.x > 760) { o.slot -= this.length; o.x -= this.length; }
      o.y = o.base + (o.fly ? Math.sin(t * 3 + o.phase) * o.amp : Math.abs(Math.sin(t * (i < 6 ? 9 : 7) + o.phase)) * o.amp);
    });
    const feet = this.line[0].x;
    if (Math.random() < 0.5 && Math.abs(feet) < 700) this.ps.spawn({ x: feet - 30, y: -236, z: 12, vx: -rand(60, 160), vy: rand(10, 60), size: rand(4, 8), life: 0.5, color: '#8a5a30' });
    this.cam.x = Math.sin(t * 0.35) * 6;
  }
}
