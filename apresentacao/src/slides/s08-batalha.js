import gsap from 'gsap';
import { Slide } from '../engine/slide.js';
import { C, rand, pick } from '../engine/objects.js';

const WEAPONS = [
  { id: 'estaca', move: 'pedra', name: 'Estaca', fx: 'fx/estaca', color: '#ecc58a', mult: 0.5, note: 'Resistiu...' },
  { id: 'aspirador', move: 'papel', name: 'Aspirador', fx: 'fx/aspirador', color: C.green2, mult: 1.6, note: 'SUPER EFETIVO!' },
  { id: 'cruz', move: 'tesoura', name: 'Cruz', fx: 'fx/cruz', color: C.gold, mult: 1, note: '' },
];
const MOVES = { pedra: ['possessao', 'Possessão'], papel: ['assombracao', 'Assombração'], tesoura: ['maldicao', 'Maldição'] };
const BEATS = { pedra: 'tesoura', papel: 'pedra', tesoura: 'papel' };
const at = (gx, gy) => [gx - 640, 360 - gy];

/** Batalha de verdade: quem apresenta joga ao vivo com 1, 2 e 3. */
export class Batalha extends Slide {
  static title = 'A batalha, ao vivo';
  static music = 'batalha';
  static transition = 'encounter';
  static bg = '#0e0b16';
  static enterAt = 0.55;

  build() {
    this.bg = this.backdrop('floresta', { battle: true, z: -60, scale: 1.1, order: -10 });
    const [px, py] = at(300, 566), [ex, ey] = at(930, 362);
    this.hunter = this.sprite('char/cacador/back/idle', { x: px, y: py, scale: 3.6, anchor: 'feet', order: 10 });
    this.foe = this.sprite('enemy/fantasma/idle', { x: ex, y: ey + 46, z: -20, scale: 3.4, anchor: 'feet', order: 8, color: '#ffffff' });
    this.foeGlow = this.glow(190, '#6f88c4', { x: ex, y: ey + 120, z: -30, alpha: 0.3, order: 7 });
    this.ps = this.particles(500, { order: 40 });
    this.ambient(['#e2ffb0', C.cyan], { n: 16, size: 4 });
    this.hpF = this.#hpBox(-360, 232, 'FANTASMA', true); this.hpP = this.#hpBox(370, -86, 'VOCÊ', false);
    this.msgP = this.panel('ui/dialog', 1200, 108, { y: 0, order: 100 });
    this.ui.add(this.msgP);
    this.msgP.position.set(0, -282, 0);
    this.msg = this.text('', { size: 32, y: -268, color: C.ink, outline: null, order: 140 });
    this.msgP.alpha = 0; this.msgP.visible = false;
    this.cards = WEAPONS.map((w, i) => {
      const g = this.group({ x: -330 + i * 330, y: -520 }, this.ui);
      g.bg = this.panel('ui/btn', 310, 104, { order: 130 }, g);
      this.sprite(`icon/${w.id}`, { x: -104, y: 4, scale: 1.1, order: 132 }, g);
      this.text(w.name, { size: 32, x: 34, y: 2, order: 133, color: w.color }, g);
      this.text(String(i + 1), { size: 16, x: 132, y: 34, order: 133, color: C.fog }, g);
      return g;
    });
    this.hunter.x -= 600; this.foe.x += 600; this.foeGlow.x += 600;
    this.hp = 100; this.php = 100; this.combo = 0; this.ready = false; this.over = false;
    this.chips = [];
  }

  #hpBox(x, y, name, foe) {
    const g = this.group({ x: foe ? -1000 : 1000, y }, this.ui);
    g.tx = x;
    this.panel('ui/panel', 400, 104, { order: 110 }, g);
    this.text(name, { size: 24, x: -165, y: 14, align: 'left', order: 112 }, g);
    this.rect(336, 22, C.ink, { y: -20, order: 111 }, g);
    g.ghost = this.rect(328, 14, C.white, { y: -20, order: 112, alpha: 0.7 }, g);
    g.bar = this.rect(328, 14, C.green, { y: -20, order: 113 }, g);
    return g;
  }

  #setHp(box, v) {
    const k = Math.max(0, v) / 100;
    box.bar.color = k > 0.6 ? C.green : k > 0.3 ? C.gold : C.red;
    this.to(box.bar, { sx: Math.max(0.0001, k), x: -164 * (1 - k), duration: 0.18 });
    this.to(box.ghost, { sx: Math.max(0.0001, k), x: -164 * (1 - k), duration: 0.6, delay: 0.35 });
  }

  say(str) { this.msgP.visible = true; this.msgP.alpha = 1; this.msg.set(str); this.fx('type', this.msg, { speed: 0.02 }); }

  enter() {
    this.to(this.hunter, { x: '+=600', duration: 1, ease: 'power3.out' });
    this.to([this.foe, this.foeGlow], { x: '-=600', duration: 1, ease: 'power3.out' });
    this.to(this.hpF, { x: this.hpF.tx, duration: 0.7, delay: 0.6, ease: 'back.out(1.3)' });
    this.to(this.hpP, { x: this.hpP.tx, duration: 0.7, delay: 0.8, ease: 'back.out(1.3)' });
    this.after(0.7, () => { this.say('Um Fantasma apareceu!'); this.sfx('boo', 0.4); });
    this.after(2.3, () => this.#menu());
    ['Pistas no balão', 'Fraquezas', 'Combo'].forEach((s, i) => this.after(1.6 + i * 0.5, () => {
      const g = this.group({ x: -1000, y: 110 - i * 58 }, this.ui);
      this.sprite(['icon/pista', 'icon/alvo', 'icon/espadas'][i], { x: -100, scale: 0.75, order: 121 }, g);
      this.text(s, { size: 24, x: -64, align: 'left', order: 122, color: [C.cyan, C.red2, C.gold][i] }, g);
      this.to(g, { x: -470, duration: 0.6, ease: 'back.out(1.4)' }); this.sfx('card', 0.4);
      this.chips.push(g);
    }));
  }

  #menu() {
    if (this.over || this.dead) return;
    this.next = pick(Object.keys(MOVES));
    const lie = Math.random() < 0.25;
    this.hint = lie ? pick(Object.keys(MOVES).filter((m) => m !== this.next)) : this.next;
    this.msg.set(''); this.msgP.alpha = 0; this.msgP.visible = false;
    this.cards.forEach((c, i) => { c.bg.tint = 1; this.to(c, { y: -276, duration: 0.5, delay: i * 0.08, ease: 'back.out(1.6)' }); });
    this.sfx('card', 0.4);
    // balão com a pista do monstro
    const b = this.bubble = this.group({ x: this.foe.x - 150, y: this.foe.y + 190, s: 0.01 });
    this.panel('ui/parchment', 130, 120, { order: 30 }, b);
    this.sprite(`icon/${MOVES[this.hint][0]}`, { scale: 1.2, order: 32 }, b);
    this.to(b, { s: 1, duration: 0.5, delay: 0.3, ease: 'elastic.out(1,.5)', onStart: () => this.sfx('select', 0.3) });
    this.fromTo(b, { rot: -0.06 }, { rot: 0.06, duration: 0.8, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    this.ready = true;
  }

  onKey(e) {
    const n = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[e.code];
    if (n === undefined) return false;
    this.#attack(n);
    return true;
  }

  onClick(x, y) {
    if (y > -215 || y < -340) return false;
    const i = this.cards.findIndex((c) => Math.abs(c.x - x) < 155 && Math.abs(c.y - y) < 60);
    if (i < 0) return false;
    this.#attack(i);
    return true;
  }

  async #attack(i) {
    if (!this.ready || this.over) return;
    this.ready = false;
    const w = WEAPONS[i];
    this.sfx('go');
    gsap.killTweensOf(this.cards);
    this.tl().to(this.cards[i], { y: -240, duration: 0.15 }).to(this.cards[i], { y: -520, duration: 0.35, delay: 0.1, ease: 'power2.in' });
    this.cards.forEach((c, k) => { if (k !== i) this.to(c, { y: -520, duration: 0.35, delay: 0.1 + k * 0.04, ease: 'power2.in' }); });
    this.to(this.bubble, { s: 0.01, duration: 0.25, ease: 'back.in(2)' });
    const bub = this.bubble;
    // JO! KEN! PÔ!
    for (const [k, word] of ['JO!', 'KEN!', 'PÔ!'].entries()) {
      await this.wait(k ? 0.36 : 0.3);
      const t = this.text(word, { size: 128, y: 60, color: [C.white, C.cyan, C.gold][k], shadow: C.purple, order: 150 });
      this.fromTo(t, { s: 2.4 }, { s: 1, duration: 0.16, ease: 'power3.out' });
      this.to(t, { s: 0.4, alpha: 0, duration: 0.2, delay: 0.26, onComplete: () => this.ui.remove(t) });
      this.sfx(k === 2 ? 'slam' : 'beat', 0.5);
      if (k === 2) { this.shock(1); this.shake(10, 0.3); }
    }
    this.scene.remove(bub);
    await this.wait(0.45);
    // as duas jogadas se chocam no meio
    const [px, py] = [this.hunter.x + 90, this.hunter.y + 150], [ex, ey] = [this.foe.x - 60, this.foe.y + 110];
    const a = this.sprite(`icon/${w.id}`, { x: px, y: py, z: 40, scale: 1.4, order: 36 }), b = this.sprite(`icon/${MOVES[this.next][0]}`, { x: ex, y: ey, z: 40, scale: 1.4, order: 36 });
    this.hunter.play('attack'); this.foe.play('attack'); this.sfx('swing');
    const mx = (px + ex) / 2, my = (py + ey) / 2 + 10;
    this.to(a, { x: mx - 60, y: my, s: 2.6, rot: Math.PI * 2, duration: 0.45, ease: 'power2.in' }); this.to(b, { x: mx + 60, y: my, s: 2.6, rot: -Math.PI * 2, duration: 0.45, ease: 'power2.in' });
    await this.wait(0.46);
    this.sfx('hit'); this.flash(0.5); this.shake(16, 0.4); this.ps.burst(mx, my, { n: 50, speed: 700, colors: [w.color, C.white, C.purple2], z: 60 });
    const win = BEATS[w.move] === this.next, draw = w.move === this.next;
    await this.wait(0.3);
    if (draw) {
      this.to([a, b], { alpha: 0, y: '+=80', duration: 0.5 });
      this.sfx('draw'); this.say('Empate! Os dois golpes se anularam.');
    } else if (win) {
      this.to(b, { dissolve: 1, duration: 0.3 });
      this.to(a, { x: this.foe.x, y: this.foe.y + 110, duration: 0.22, ease: 'power2.in' });
      await this.wait(0.22);
      a.alpha = 0;
      this.combo++;
      const dmg = Math.round(25 * w.mult * (1 + (this.combo - 1) * 0.2));
      this.hp -= dmg; this.#setHp(this.hpF, this.hp);
      const f = this.sprite(w.fx, { x: this.foe.x, y: this.foe.y + 110, z: 30, scale: 4, order: 35, fps: 14 }); f.loop = false; f.hold = true; this.to(f, { alpha: 0, duration: 0.2, delay: 0.45 });
      this.foe.play('hurt'); this.fromTo(this.foe, { flash: 1 }, { flash: 0, duration: 0.4 });
      this.sfx(w.mult > 1 ? 'super' : 'hit'); this.shake(w.mult > 1 ? 24 : 12, 0.4); if (w.mult > 1) { this.shock(1.6); this.flash(0.5, w.color); }
      this.#pop(`-${dmg}`, this.foe.x, this.foe.y + 200, w.mult > 1 ? C.gold : C.white, w.mult > 1 ? 72 : 56);
      if (w.note) this.after(0.2, () => this.#pop(w.note, 0, 170, w.mult > 1 ? C.gold : C.mist, 64));
      if (this.combo > 1) this.after(0.4, () => this.#pop(`COMBO ×${this.combo}`, -220, 40, C.orange, 48));
      this.say(w.mult > 1 ? `${w.name}! Era a fraqueza dele.` : w.mult < 1 ? `O Fantasma resiste à ${w.name}.` : `${w.name} acertou em cheio!`);
    } else {
      this.combo = 0;
      this.to(a, { dissolve: 1, duration: 0.3 });
      this.to(b, { x: this.hunter.x, y: this.hunter.y + 130, duration: 0.22, ease: 'power2.in' });
      await this.wait(0.22);
      b.alpha = 0; this.php -= 18; this.#setHp(this.hpP, this.php);
      this.hunter.play('hurt'); this.fromTo(this.hunter, { flash: 1 }, { flash: 0, duration: 0.4 }); this.sfx('hurt'); this.shake(18, 0.4); this.flash(0.4, C.red);
      this.#pop('-18', this.hunter.x, this.hunter.y + 130, C.red2, 64);
      this.say(`O Fantasma usou ${MOVES[this.next][1]}!`);
    }
    await this.wait(1.5);
    if (this.hp <= 0) return this.#victory();
    if (this.php <= 10) { this.php = 100; this.#setHp(this.hpP, 100); this.sfx('heal'); this.say('Uma Poção salvou você!'); await this.wait(1.2); }
    this.#menu();
  }

  #pop(str, x, y, color, size) {
    const t = this.text(str, { size, x, y, color, shadow: C.ink2, order: 150 });
    this.fromTo(t, { s: 0.2 }, { s: 1, duration: 0.35, ease: 'back.out(3)' });
    this.to(t, { y: y + 60, duration: 1.2, ease: 'power2.out' });
    this.to(t, { alpha: 0, duration: 0.3, delay: 0.95, onComplete: () => this.ui.remove(t) });
  }

  #victory() {
    this.over = true;
    this.chips.forEach((c, k) => this.to(c, { x: -1000, duration: 0.4, delay: k * 0.05, ease: 'power2.in' }));
    this.to(this.hpF, { x: -1000, duration: 0.4, ease: 'power2.in' }); this.to(this.hpP, { x: 1000, duration: 0.4, ease: 'power2.in' });
    this.to(this.foe, { dissolve: 1, y: '+=140', duration: 0.9 }); this.to(this.foeGlow, { alpha: 0, duration: 0.6 });
    this.sfx('poof'); this.ps.burst(this.foe.x, this.foe.y + 110, { n: 80, speed: 600, colors: [C.cyan, '#dbe8ff', C.gold], g: 100 });
    this.hunter.play('win', { loop: true });
    this.say('');
    this.msgP.alpha = 0;
    this.after(0.6, () => {
      this.sfx('win'); this.flash(0.5, C.gold);
      this.vic = this.text('VITÓRIA!', { size: 128, y: 70, color: C.gold, shadow: '#8a5a12', order: 150 }); this.fx('drop', this.vic);
      for (let i = 0; i < 3; i++) { const s = this.sprite('icon/estrela', { x: (i - 1) * 130, y: -70, scale: 0.01, order: 151 }, this.ui); this.to(s, { s: 1.8, rot: Math.PI * 2, duration: 0.6, delay: 0.5 + i * 0.22, ease: 'back.out(1.8)', onStart: () => this.sfx('coin') }); }
      for (let i = 0; i < 24; i++) this.after(rand(0.3, 1.6), () => { const c = this.sprite('fx/coin', { x: rand(-500, 500), y: 420, z: 30, scale: 1.2, order: 45, fps: 10 }); this.to(c, { y: -480, duration: rand(1, 1.7), ease: 'power1.in', onComplete: () => this.scene.remove(c) }); });
    });
  }

  update(dt, t) {
    if (!this.over) { this.foe.y = at(0, 362)[1] + 46 + Math.sin(t * 1.8) * 9; }
    this.cam.x = Math.sin(t * 0.4) * 14;
  }

  exit() {
    this.ready = false; this.over = true;
    this.to(this.hpF, { x: -1000, duration: 0.4, ease: 'power2.in' }); this.to(this.hpP, { x: 1000, duration: 0.4, ease: 'power2.in' });
    this.cards.forEach((c, i) => this.to(c, { y: -560, duration: 0.35, delay: i * 0.05, ease: 'power2.in' }));
    this.chips.forEach((c, i) => this.to(c, { x: -1000, duration: 0.35, delay: i * 0.05, ease: 'power2.in' }));
    this.bubble && this.to(this.bubble, { s: 0.01, duration: 0.25 });
    this.msg.set(''); this.msgP.visible = false; this.vic && this.fx('scatter', this.vic);
    this.hunter.play('attack'); this.sfx('swing');
    return 0.4;
  }
}
