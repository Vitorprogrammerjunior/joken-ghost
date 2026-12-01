import { Slide } from '../engine/slide.js';
import { C, rand, pick } from '../engine/objects.js';
import { sky, tiled } from './kit.js';
import { art } from '../engine/assets.js';

const POOL = ['fantasma', 'fogo_fatuo', 'morcego', 'gargula', 'boneca', 'zumbi', 'corvo', 'esqueleto', 'armadura', 'mumia', 'lobisomem', 'banshee'];
const FLY = new Set(['fantasma', 'fogo_fatuo', 'morcego', 'corvo', 'banshee', 'morgana']);
const RULES = [[21, 'MADRUGADA', '#6f96f0'], [26, 'NÉVOA FRIA', '#c9c7d4'], [31, 'ECO DAS ALMAS', '#d23a3a']];
const RELICS = [['espadas', 'Lâmina Benta', 'raro'], ['perk_vampirismo', 'Presas de Vampiro', 'epico'], ['perk_juizo', 'Canhão de Vidro', 'lendario']];

/** Noite Sem Fim: ondas que não param, relíquias e o Desafio do Dia. */
export class Noite extends Slide {
  static title = 'Noite Sem Fim';
  static music = 'sombras';
  static transition = 'moon';
  static bg = '#05060f';
  static enterAt = 0.6;

  build() {
    this.sky = sky(this, ['#04050f', '#0b1030', '#1b1f55', '#2b2560', '#14122a'], { stars: 260 });
    this.moon = this.sprite('tile/moon', { x: 0, y: 250, z: -1200, scale: 7 });
    this.moonG = this.glow(700, '#6f88c4', { x: 0, y: 250, z: -1240, alpha: 0.5 });
    for (let i = -8; i <= 8; i++) this.sprite('tile/tree_far', { x: i * 250, y: -50, z: -960, scale: 4, color: '#3a4470' });
    this.floor = this.plane(tiled(art.get('tile/dirt').img, 34, 22), 64 * 34 * 2, 64 * 22 * 2, { z: -700, y: -270, color: '#5a4a6a', order: -12 }); this.floor.own = true; this.floor.rx = -Math.PI / 2;
    for (const [x, z, s] of [[-620, -300, 4], [640, -260, 4], [-460, -640, 4], [480, -700, 4], [-760, 0, 4]]) this.sprite(pick(['tile/gravestone', 'tile/cross_grave', 'tile/dead_tree']), { x, y: -270, z, scale: s, anchor: 'feet', color: '#8a86b0' });
    this.hunter = this.sprite('char/cacador/back/idle', { x: 0, y: -330, z: 180, scale: 4.2, anchor: 'feet', order: 30 });
    this.beam = this.glow(240, C.green2, { x: 60, y: -130, z: 170, alpha: 0, order: 31 });
    this.ps = this.particles(700, { order: 50 });
    this.lab = this.text('ONDA', { size: 32, x: 0, y: 320, color: C.mist }); this.lab.alpha = 0;
    this.num = this.text('1', { size: 128, y: 225, color: C.white, shadow: C.violet }); this.num.alpha = 0;
    this.rule = this.text('', { size: 64, y: 90, order: 130, shadow: C.ink2 });
    this.mobs = []; this.wave = 1;
    this.cam.y = 10;
  }

  enter() {
    this.ttl = this.text('NOITE SEM FIM', { size: 112, y: 40, color: C.cyan, shadow: C.violet, order: 130 });
    this.fx('drop', this.ttl); this.sfx('boo', 0.4);
    this.after(1.9, () => { this.fx('scatter', this.ttl); this.fx('rise', this.lab); this.fx('slam', this.num); this.running = true; this.#nextMob(); });
    const o = { v: 1 };
    let last = 1;
    this.run = this.to(o, { v: 35, duration: 9, delay: 2.2, ease: 'power1.in', onUpdate: () => {
      const n = Math.floor(o.v);
      if (n === last) return;
      last = this.wave = n;
      this.num.opts.color = n > 30 ? C.red2 : n > 25 ? C.fog : n > 20 ? C.blue : C.white;
      this.num.set(n); this.fromTo(this.num, { s: 1.35 }, { s: 1, duration: 0.25, ease: 'power2.out' });
      this.sfx('tick', 0.8);
      const r = RULES.find(([w]) => w === n);
      if (r) this.#rule(r);
    }, onComplete: () => { this.running = false; this.num.set('∞'); this.#infinity(); } });
  }

  #rule([, name, color]) {
    this.sfx('thunder', 0.5); this.flash(0.7, color, 0.6); this.shake(16, 0.5); this.shock(1.2);
    this.rule.opts.color = color; this.rule.set(name); this.fx('slam', this.rule);
    this.after(0.95, () => this.fx('squash', this.rule));
    this.moon.color = color; this.moonG.color = color;
    this.to(this.moon, { s: '+=1.2', duration: 0.8, ease: 'back.out(2)' });
  }

  #infinity() {
    this.num.alpha = 0;
    const a = this.sprite('icon/caveira', { y: 220, scale: 0.01, order: 130 }, this.ui);
    this.skull = a;
    this.to(a, { s: 2.6, duration: 0.6, ease: 'back.out(2)' });
    this.lab.set('ATÉ ONDE VOCÊ AGUENTA?'); this.lab.y = 110; this.fx('rise', this.lab);
    for (const m of this.mobs) this.#kill(m);
  }

  #nextMob() {
    if (!this.running || this.dead) return;
    const boss = this.wave % 5 === 0 && !this.bossOn;
    const k = boss ? pick(['kastle', 'coveiro', 'relojoeiro', 'morgana']) : pick(POOL.slice(0, Math.min(12, 3 + Math.floor(this.wave / 3))));
    if (boss) { this.bossOn = true; this.after(1.5, () => { this.bossOn = false; }); }
    const x = rand(-520, 520);
    const m = this.sprite(`enemy/${k}/idle`, { x: x * 1.2, y: FLY.has(k) ? rand(-190, -20) : -272, z: -950, scale: boss ? 6 : 3.4, anchor: 'feet', alpha: 0, order: 4 });
    this.mobs.push(m);
    this.to(m, { alpha: 1, duration: 0.3 });
    const speed = Math.max(0.5, 2.1 - this.wave * 0.05);
    this.to(m, { z: -60, x: x * 0.8, duration: speed, ease: 'none', onComplete: () => this.#kill(m) });
    this.after(Math.max(0.09, 0.5 - this.wave * 0.014), () => this.#nextMob());
  }

  #kill(m) {
    if (m.gone || this.dead) return;
    m.gone = true;
    this.hunter.x += (Math.max(-260, Math.min(260, m.x * 0.35)) - this.hunter.x) * 0.5;
    if (this.hunter.key.endsWith('idle')) { this.hunter.play('attack'); this.hunter.rate = 22; }
    this.fromTo(this.beam, { alpha: 0.9 }, { alpha: 0, duration: 0.2 }); this.beam.x = this.hunter.x + 70;
    this.ps.burst(m.x, m.y + 90, { n: 16, speed: 420, colors: [C.cyan, C.green2, C.white], z: m.z + 20, g: -200 });
    m.flash = 1; m.play('hurt');
    this.to(m, { dissolve: 1, duration: 0.25, onComplete: () => { this.scene.remove(m); this.mobs = this.mobs.filter((q) => q !== m); } });
  }

  steps = [
    function relics() {
      this.run.kill(); this.running = false;
      for (const m of [...this.mobs]) this.#kill(m);
      this.fx('up', this.num); this.fx('up', this.lab); this.fx('squash', this.ttl);
      if (this.skull) this.to(this.skull, { s: 0.01, duration: 0.3 });
      this.shade = this.rect(1500, 900, C.ink, { order: 90, alpha: 0 }, this.ui); this.to(this.shade, { alpha: 0.6, duration: 0.5 });
      this.rt = this.text('Sobreviveu? Escolha um poder.', { size: 48, y: 265, color: C.gold }); this.fx('rise', this.rt, { delay: 0.3 });
      this.relics = RELICS.map(([ic, name, rar], i) => {
        const g = this.group({ x: (i - 1) * 330, y: -700 }, this.ui);
        g.back = this.sprite('card/card_verso', { scale: 5, order: 110 }, g);
        g.front = this.group({ ry: Math.PI }, g);
        this.glow(230, { raro: C.blue, epico: C.purple2, lendario: C.gold }[rar], { alpha: 0.3, order: 108 }, g.front);
        this.sprite(`card/card_${rar}`, { scale: 5, order: 112 }, g.front);
        this.sprite(`icon/${ic}`, { scale: 2, y: 40, order: 114 }, g.front);
        g.front.visible = false;
        g.label = this.text(name, { size: 24, x: (i - 1) * 330, y: -215, color: C.white, order: 130 }); g.label.alpha = 0;
        this.to(g, { y: 10, duration: 0.7, delay: 0.2 + i * 0.12, ease: 'back.out(1.3)', onStart: () => this.sfx('card') });
        this.to(g, { ry: Math.PI, duration: 0.7, delay: 1 + i * 0.18, ease: 'power2.inOut', onStart: () => this.sfx('card') });
        this.after(1.35 + i * 0.18, () => { g.back.visible = false; g.front.visible = true; });
        this.fx('rise', g.label, { delay: 1.6 + i * 0.15 });
        return g;
      });
      this.after(2.6, () => {
        const g = this.relics[2];
        this.relicPick = true;
        this.to(g, { s: 1.16, y: 30, duration: 0.5, ease: 'back.out(2)' });
        this.sfx('super'); this.flash(0.35, C.gold); this.ps.burst(g.x, 20, { n: 70, speed: 700, colors: [C.gold, '#fff3a6', C.white], z: 150 });
        [0, 1].forEach((k) => this.to(this.relics[k], { y: -20, s: 0.9, duration: 0.4 }));
        this.hunter.play('win', { loop: true });
      });
    },
    function daily() {
      this.relics.forEach((g, i) => { this.to(g, { y: 700, rot: rand(-0.5, 0.5), duration: 0.5, delay: i * 0.06, ease: 'power2.in' }); this.fx('fall', g.label); });
      this.fx('scatter', this.rt);
      this.after(0.5, () => {
        this.dt = this.text('DESAFIO DO DIA', { size: 96, y: 250, color: C.gold, shadow: '#8a5a12' }); this.fx('drop', this.dt);
        this.ds = this.text('A mesma noite para todo mundo. Quem chega mais longe?', { size: 32, y: 160, color: C.white, by: 'word' }); this.fx('rise', this.ds, { delay: 0.5 });
        const H = [[1, 0, 190, 'luna', C.gold], [2, -290, 130, 'ze', C.fog], [3, 290, 90, 'helga', C.orange]];
        this.pod = H.map(([n, x, h, who, c], i) => {
          const g = this.group({ x, y: -700 }, this.ui);
          this.rect(240, h, C.ink3, { y: h / 2, order: 110 }, g); this.rect(240, 10, c, { y: h - 5, order: 111 }, g);
          this.text(String(n), { size: 64, y: h / 2 - 10, color: c, order: 112 }, g);
          this.sprite(`char/${who}/side/win`, { y: h - 2, scale: 3, anchor: 'feet', order: 113 }, g);
          this.to(g, { y: -320, duration: 0.7, delay: 0.5 + (2 - i) * 0.3, ease: 'back.out(1.3)', onComplete: () => { this.shake(8, 0.25); this.sfx('beat'); if (n === 1) { this.sfx('win'); const cr = this.sprite('icon/coroa', { y: h + 360, scale: 1.5, order: 115 }, g); this.to(cr, { y: h + 205, duration: 0.6, ease: 'bounce.out' }); } } });
          return g;
        });
        this.hunter.alpha = 0;
      });
    },
  ];

  update(dt, t) {
    this.cam.x = Math.sin(t * 0.5) * 26;
    this.moon.rot = Math.sin(t * 0.2) * 0.1;
    if (Math.random() < 0.3) this.ps.spawn({ x: rand(-700, 700), y: rand(-300, 0), z: rand(-600, 100), vx: rand(20, 70), wob: 20, size: rand(3, 6), life: 3, color: this.wave > 30 ? C.red : '#8fa8e8' });
    this.relics?.forEach((g, i) => { if (!this.relicPick || i === 2) g.rot = Math.sin(t * 1.5 + i) * 0.025; });
  }

  exit() {
    this.run?.kill(); this.running = false;
    this.fx('fall', this.num); this.fx('up', this.lab); this.ttl && this.fx('fall', this.ttl);
    this.dt && this.fx('scatter', this.dt); this.ds && this.fx('up', this.ds); this.rt && this.fx('up', this.rt);
    this.pod?.forEach((g, i) => this.to(g, { y: -800, duration: 0.45, delay: i * 0.06, ease: 'power2.in' }));
    this.relics?.forEach((g) => this.to(g, { y: 800, duration: 0.4, ease: 'power2.in' }));
    return 0.5;
  }
}
