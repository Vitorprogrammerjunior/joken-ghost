import * as THREE from 'three';
import { Slide } from '../engine/slide.js';
import { C, rand } from '../engine/objects.js';
import { DIST } from '../engine/stage.js';

const GAP = 1250;
const WORLDS = [
  ['floresta', 'Floresta Maldita', [['fantasma', 250], ['fogo_fatuo', -330]], 'loc_floresta'],
  ['patio', 'Pátio da Mansão', [['gargula', 300], ['morcego', -260]], 'loc_patio'],
  ['mansao', 'Interior da Mansão', [['boneca', -290], ['armadura', 290]], 'loc_mansao'],
  ['camara', 'Câmara do Mal', [['kastle', 0]], 'loc_camara'],
  ['cemiterio', 'Cemitério Esquecido', [['zumbi', -300], ['corvo', 260]], 'loc_cemiterio'],
  ['catacumbas', 'Catacumbas', [['coveiro', 0]], 'loc_catacumbas'],
  ['torre', 'Torre do Relógio', [['relojoeiro', 0]], 'loc_torre'],
  ['portal', 'Portal das Sombras', [['morgana', 0]], 'loc_portal'],
];

/** Um voo sem cortes atravessando os 8 mundos da campanha. */
export class Historia extends Slide {
  static title = 'O modo história';
  static music = 'mapa';
  static transition = 'page';
  static bg = '#0b0714';
  static enterAt = 0.7;

  build() {
    this.worlds = WORLDS.map(([kind, name, mobs, loc], i) => {
      const z = -i * GAP;
      const bg = this.backdrop(kind, { z, order: -i * 10, live: i < 1, scale: 1.22 });
      const foes = mobs.map(([m, x]) => this.sprite(`enemy/${m}/idle`, { x, y: ['morcego', 'corvo', 'fantasma', 'fogo_fatuo', 'morgana'].includes(m) ? -150 : -222, z: z + 60, scale: ['kastle', 'coveiro', 'relojoeiro', 'morgana'].includes(m) ? 4.6 : 3.2, anchor: 'feet', order: -i * 10 + 2 }));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(520, 16, 6, 60), new THREE.MeshBasicMaterial({ color: i < 4 ? C.gold : C.purple2, transparent: true, opacity: 0.9, depthWrite: false, depthTest: false }));
      ring.position.z = z - GAP * 0.42; ring.renderOrder = -i * 10 - 1;
      if (i < WORLDS.length - 1) this.scene.add(ring);
      return { bg, foes, ring, z, name, loc };
    });
    this.ps = this.particles(500, { order: 60 });
    this.act = this.text('ATO I', { size: 32, y: 300, color: C.gold }); this.act.alpha = 0;
    this.name = this.text('', { size: 64, y: 235, shadow: C.ink2 });
    // medalhões no rodapé
    this.dock = this.group({ y: -262 }, this.ui);
    this.rect(1160, 96, C.ink, { order: 100, alpha: 0.72 }, this.dock);
    this.rect(1160, 4, C.gold2, { order: 101, y: 48 }, this.dock); this.rect(1160, 4, C.gold2, { order: 101, y: -48 }, this.dock);
    this.rect(1000, 6, C.stone, { order: 102, y: -4 }, this.dock);
    this.path = this.rect(1000, 6, C.gold, { order: 103, y: -4 }, this.dock); this.path.sx = 0.001; this.path.x = -500;
    this.medals = [...WORLDS.map((w) => w[3]), 'loc_cripta'].map((k, i) => this.sprite(`tile/${k}`, { x: -520 + i * 130, scale: 1.2, order: 105, color: '#55506a' }, this.dock));
    this.lock = this.sprite('icon/interrogacao', { x: -520 + 8 * 130, scale: 0.7, order: 107 }, this.dock);
    this.walker = this.sprite('char/cacador/side/idle', { x: -520, y: 26, scale: 1.1, anchor: 'feet', order: 110 }, this.dock);
    this.dock.y = -480;
    this.cam.z = DIST + 160;
  }

  enter() {
    this.to(this.dock, { y: -256, duration: 0.7, ease: 'back.out(1.4)' });
    const tl = this.flight = this.tl();
    this.running = true;
    const label = (i) => {
      const w = this.worlds[i];
      if (i === 0 || i === 4) { this.act.opts.color = i ? C.red2 : C.gold; this.act.set(i ? 'ATO II: O REINO DAS SOMBRAS' : 'ATO I: A MANSÃO'); this.act.alpha = 1; this.fx('rise', this.act); }
      this.name.set(w.name); this.fx(i % 2 ? 'wave' : 'rise', this.name);
      this.to(this.medals[i], { tint: 1, duration: 0.3 });
      this.fromTo(this.medals[i], { s: 1.9 }, { s: 1.2, duration: 0.6, ease: 'back.out(2)' });
      this.sfx('select', 0.35);
      w.foes.forEach((f) => this.after(0.15, () => f.play('attack')));
    };
    tl.to(this.cam, { z: DIST, duration: 0.8, ease: 'power2.out' }, 0);
    tl.call(() => label(0), null, 0.2);
    const STOP = 1.75;
    for (let i = 1; i < this.worlds.length; i++) {
      const t = i * STOP;
      tl.call(() => { this.sfx('whoosh', 0.6); this.fx('up', this.name); this.worlds[i].bg.live = true; if (i === 4) { this.flash(0.5, C.red, 0.8); this.sfx('thunder', 0.4); } }, null, t - 0.15);
      tl.to(this.cam, { z: DIST - i * GAP, duration: 1.05, ease: 'power2.inOut' }, t - 0.15);
      tl.to(this.cam, { rz: i % 2 ? 0.07 : -0.07, duration: 0.5, ease: 'sine.in', yoyo: true, repeat: 1 }, t - 0.15);
      tl.fromTo(this.stage, { shock: 0 }, { shock: 1.3, duration: 0.5, yoyo: true, repeat: 1, ease: 'sine.inOut' }, t - 0.15);
      tl.to(this.walker, { x: -520 + i * 130, duration: 0.8, ease: 'power1.inOut' }, t);
      tl.to(this.walker, { y: 60, duration: 0.2, yoyo: true, repeat: 3, ease: 'sine.out' }, t);
      tl.to(this.path, { sx: i * 130 / 1000, x: -500 + i * 130 / 2 - 20 * 0, duration: 0.8 }, t);
      tl.call(() => label(i), null, t + 0.75);
      tl.call(() => { this.worlds[i - 1].bg.live = false; }, null, t + 0.9);
    }
    tl.call(() => this.#finale(), null, this.worlds.length * STOP + 0.3);
  }

  #finale() {
    this.running = false;
    this.fx('scatter', this.name); this.fx('up', this.act);
    const last = this.worlds.at(-1);
    this.shade = this.rect(1400, 800, C.ink, { order: 95, alpha: 0 }, this.ui);
    this.to(this.shade, { alpha: 0.5, duration: 0.5 });
    this.to(last.foes[0], { tint: 0.5, duration: 0.5 });
    this.sfx('win', 0.5);
    this.to(this.lock, { ry: Math.PI * 4, alpha: 0, s: 1.6, duration: 0.8, delay: 0.5 });
    this.to(this.medals[8], { tint: 1, duration: 0.4, delay: 1.1 });
    this.fromTo(this.medals[8], { ry: Math.PI * 4 }, { ry: 0, duration: 0.9, delay: 0.5, ease: 'power2.out' });
    this.was = this.text('Antes: 1 fase', { size: 32, y: 190, color: C.mist }); this.fx('rise', this.was, { delay: 0.2 });
    this.big = [['2', 'ATOS', C.gold], ['8', 'FASES', C.cyan], ['1', 'SEGREDO', C.purple2]].map(([n, l, c], i) => {
      const g = this.group({ x: (i - 1) * 330, y: 30 }, this.ui);
      const a = this.text(n, { size: 160, color: c, shadow: C.ink2, order: 120 }, g), b = this.text(l, { size: 40, y: -115, order: 121 }, g);
      a.alpha = b.alpha = 0;
      this.after(0.5 + i * 0.35, () => { this.fx('slam', a); this.fx('rise', b, { delay: 0.25 }); this.after(0.32, () => { this.shake(9, 0.25); this.sfx('beat'); this.ps.burst(g.x, 30, { n: 24, speed: 420, colors: [c, C.white], z: this.camera.position.z - DIST + 40 }); }); });
      return [a, b];
    });
  }

  steps = [function hurry() { if (this.running) this.flight.timeScale(4); else this.deck.next(); }];

  update(dt, t) {
    const cz = this.cam.z;
    this.worlds.forEach((w, i) => {
      const d = cz - w.z;                       // distância da câmera até este mundo
      const gone = d < DIST * 0.16;
      const k = Math.min(1, Math.max(0, (DIST * 0.86 - d) / (DIST * 0.66)));
      const far = d > DIST + GAP * 1.4;
      w.bg.visible = !gone && !far;
      w.bg.dissolve = k;
      w.foes.forEach((f) => { f.visible = d - 60 > 60 && d < DIST + GAP * 0.35; f.alpha = f.visible ? Math.min(1, Math.max(0, 1 - k * 1.2)) : 0; });
      w.ring.visible = cz - w.ring.position.z > 40 && d < DIST * 0.95;
      w.ring.rotation.z = t * (i % 2 ? 0.6 : -0.6);
    });
    if (this.running && Math.random() < 0.6) this.ps.spawn({ x: rand(-600, 600), y: rand(-330, 330), z: cz - rand(700, 1400), size: rand(4, 9), life: 1.6, color: this.cam.z > DIST - GAP * 3.5 ? C.gold : C.purple2 });
    this.cam.x = Math.sin(t * 0.6) * 7;
  }

  exit() {
    this.flight.kill();
    this.fx('scatter', this.name); this.was && this.fx('up', this.was);
    this.big?.forEach(([a, b]) => { this.fx('squash', a); this.fx('fall', b); });
    this.to(this.dock, { y: -480, duration: 0.45, ease: 'back.in(1.4)' });
    return 0.5;
  }
}
