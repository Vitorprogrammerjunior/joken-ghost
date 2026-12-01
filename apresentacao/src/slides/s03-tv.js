import * as THREE from 'three';
import { Slide } from '../engine/slide.js';
import { C, rand, Plane } from '../engine/objects.js';
import { art, canvasTexture } from '../engine/assets.js';
import { tiled } from './kit.js';

const SW = 640, SH = 480;

/** Tela de tubo: curva, linhas de varredura e chiado entre canais. */
const CRT = {
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; vec3 p=position; vec2 q=uv-.5; p.z+=(.25-dot(q,q))*60.; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
  fragmentShader: `uniform sampler2D map; uniform float time, noiseK, power; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    void main(){ vec2 q=vUv-.5; vec2 u=q*(1.+dot(q,q)*.16)+.5;
      u.x+=(hash(vec2(floor(vUv.y*120.),floor(time*20.)))-.5)*(.002+noiseK*.09);
      vec3 c=vec3(texture2D(map,u+vec2(.0022,0.)).r,texture2D(map,u).g,texture2D(map,u-vec2(.0022,0.)).b);
      c=mix(c,vec3(hash(floor(vUv*vec2(160.,120.))+floor(time*30.))),noiseK);
      c*=.82+.18*sin(vUv.y*480.*3.14159); c*=1.+.06*sin(time*50.); c+=smoothstep(.06,0.,abs(fract(vUv.y+time*.13)-.5))*.06;
      float e=smoothstep(.5,.46,abs(q.x))*smoothstep(.5,.455,abs(q.y)); c*=e*(1.-dot(q,q)*.9);
      float ln=smoothstep(.5,.49,abs(q.y)/max(power,.004)); gl_FragColor=vec4(c*1.5*ln,1.); }`,
};

/** 2025 e junho de 2026 passam numa TV de tubo; no fim o fantasma novo sai da tela. */
export class Televisao extends Slide {
  static title = 'Onde tudo começou';
  static music = null;
  static transition = 'rewind';
  static bg = '#0a0710';
  static enterAt = 0.5;

  build() {
    // sala
    const wall = this.plane(tiled(art.get('tile/wallpaper').img, 18, 8), 64 * 18 * 3, 64 * 8 * 3, { z: -620, y: 260, color: '#7a68a6', order: -20 }); wall.own = true;
    const ws = this.plane(tiled(art.get('tile/wainscot').img, 18, 1), 64 * 18 * 3, 192, { z: -612, y: -330, color: '#8a7480', order: -19 }); ws.own = true;
    const floor = this.plane(tiled(art.get('tile/floor_wood').img, 20, 12), 64 * 20 * 3, 64 * 12 * 2.2, { z: 160, y: -410, color: '#8a7078', order: -18 }); floor.own = true;
    floor.rx = -Math.PI / 2;
    this.sprite('tile/portrait', { x: 690, y: 170, z: -600, scale: 4.4, color: '#9a8ab8', order: -15 });
    this.sprite('tile/bookshelf', { x: 860, y: -260, z: -420, scale: 5, color: '#6a5a78', order: -14 });

    this.tvG = this.group({ x: 190, y: -10 });
    const lam = (c) => new THREE.MeshLambertMaterial({ color: c, transparent: true });
    const box = (w, h, d, x, y, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(c)); m.position.set(x, y, z); this.tvG.add(m); return m; };
    box(760, 560, 300, 0, 0, -190, '#4a2c1c');
    box(820, 40, 320, 0, 290, -160, '#6b4029'); box(820, 46, 320, 0, -290, -160, '#6b4029');
    box(46, 560, 320, -390, 0, -160, '#6b4029'); box(46, 560, 320, 390, 0, -160, '#6b4029');
    box(560, 34, 60, -88, 226, -14, '#1c1729'); box(560, 34, 60, -88, -226, -14, '#1c1729');
    box(34, 470, 60, -364, 0, -14, '#1c1729'); box(34, 470, 60, 190, 0, -14, '#1c1729');
    box(146, 500, 40, 284, 0, -24, '#2f2a3d');
    this.knob = box(70, 70, 34, 284, 150, 14, '#c9c7d4'); this.mark = box(10, 34, 6, 0, 14, 20, '#d23a3a'); this.knob.add(this.mark);
    box(52, 52, 30, 284, 52, 12, '#9b98ab');
    for (let i = 0; i < 6; i++) box(96, 9, 10, 284, -50 - i * 26, 0, '#0e0b16');
    for (const sx of [-1, 1]) { const leg = box(34, 130, 34, sx * 300, -370, -150, '#43271a'); leg.rotation.z = sx * 0.14; const an = box(8, 300, 8, sx * 90, 440, -160, '#9b98ab'); an.rotation.z = -sx * 0.5; }
    this.scene.add(new THREE.AmbientLight('#b0a0d8', 2));
    const key = new THREE.DirectionalLight('#ffd9a8', 2.2); key.position.set(-400, 500, 700); this.scene.add(key);
    this.tvLight = new THREE.PointLight('#8fd8a8', 3, 1600, 0.6); this.tvLight.position.set(150, 0, 340); this.scene.add(this.tvLight);

    this.cv = document.createElement('canvas'); this.cv.width = SW; this.cv.height = SH;
    this.cx = this.cv.getContext('2d'); this.cx.imageSmoothingEnabled = false;
    this.tex = canvasTexture(this.cv, { smooth: true });
    this.crt = new THREE.ShaderMaterial({ ...CRT, uniforms: { map: { value: this.tex }, time: { value: 0 }, noiseK: { value: 0 }, power: { value: 1 } } });
    this.screen = new THREE.Mesh(new THREE.PlaneGeometry(540, 428, 24, 24), this.crt);
    this.crt.transparent = true; this.screen.renderOrder = 4; this.screen.position.set(-88, 0, 14); this.tvG.add(this.screen);
    this.halo = this.glow(620, '#6fd8a0', { x: -88, y: 0, z: 60, alpha: 0.14, order: 8 }, this.tvG);

    // legenda à esquerda
    this.month = this.text('AGOSTO', { size: 32, x: -455, y: 170, color: C.mist }); this.month.alpha = 0;
    this.year = this.text('2025', { size: 96, x: -455, y: 80, color: C.gold, shadow: '#8a5a12' }); this.year.alpha = 0;
    this.lines = [['1 cenário', -40], ['1 monstro', -90], ['1 ideia', -140]].map(([s, y], i) => { const t = this.text(s, { size: 32, x: -455, y, color: i === 2 ? C.cyan : C.white }); t.alpha = 0; return t; });
    this.ch = 0; this.hit = 0;
    this.cam.x = 102; this.cam.y = -10; this.cam.z = 600;
    this.ghost = this.sprite('enemy/fantasma/idle', { x: 100, y: -10, z: 20, scale: 0.4, alpha: 0, order: 30 });
    this.ps = this.particles(400, { order: 32 });
  }

  enter() {
    this.sfx('static', 0.5);
    this.fromTo(this.crt.uniforms.noiseK, { value: 1 }, { value: 0.04, duration: 0.9 });
    this.to(this.cam, { x: 0, y: 0, z: 1060, ry: 0.06, duration: 2.4, delay: 0.3, ease: 'power3.inOut', onComplete: () => { this.settled = true; } });
    this.after(1.7, () => { this.fx('rise', this.month); this.fx('slam', this.year); });
    this.lines.forEach((l, i) => this.after(2.5 + i * 0.35, () => { this.sfx('select', 0.3); this.fx('wave', l); }));
  }

  #channel(n, fn) {
    this.sfx('static', 0.7);
    this.to(this.knob.rotation, { z: -n * 0.9, duration: 0.3, ease: 'back.out(3)' });
    this.fromTo(this.crt.uniforms.noiseK, { value: 1 }, { value: 0.04, duration: 0.8, ease: 'power2.in' });
    this.shake(5, 0.3);
    this.after(0.25, () => { this.ch = n; fn?.(); });
  }

  #caption(month, year, lines) {
    const swap = (t, s, fx) => { this.fx('squash', t); this.after(0.4, () => { t.set(s); this.fx(fx, t); }); };
    swap(this.month, month, 'rise');
    if (year !== this.year.str) swap(this.year, year, 'slam');
    this.lines.forEach((l, i) => { this.fx('up', l); this.after(0.5 + i * 0.35, () => { l.set(lines[i] ?? ''); if (lines[i]) { this.fx('wave', l); this.sfx('select', 0.3); } }); });
  }

  steps = [
    function june() {
      this.#channel(1);
      this.#caption('JUNHO', '2026', ['No navegador', '1 fase aberta', '3 trancadas']);
    },
    function escape() {
      this.locked = true;
      this.#channel(2, () => {
        this.sfx('boo', 0.7);
        this.halo.color = C.cyan; this.tvLight.color.set(C.cyan);
        this.to(this.halo, { alpha: 0.5, duration: 1.4 });
        this.to(this.tvLight, { intensity: 9, duration: 1.4 });
        this.to(this.ghost, { alpha: 1, duration: 0.4 });
        this.fromTo(this.ghost, { s: 1 }, { s: 5.2, duration: 2.6, ease: 'power2.inOut' });
        this.to(this.ghost, { z: 360, x: 120, y: 20, duration: 2.6, ease: 'power2.inOut' });
        this.to(this.tvG, { rot: 0.02, duration: 0.06, repeat: 40, yoyo: true });
        this.shake(7, 2.6);
        this.after(2.1, () => { this.flash(0.5, C.cyan); this.shock(2); this.sfx('slam', 0.6); this.ps.burst(100, 0, { n: 90, speed: 900, colors: [C.cyan, '#dbe8ff', C.white], z: 260 }); this.locked = false; });
      });
      this.#caption('OUTUBRO', '2026', ['E aí, ele', 'saiu da tela.']);
    },
  ];

  #drawOld(t) {
    const x = this.cx, f = art.get('old/floresta').img;
    x.drawImage(f, 0, 0, f.width, f.height, -40, 0, 720, SH);
    const beat = t % 3.2, atk = beat > 2 && beat < 2.5;
    const spr = (key, rate, dx, dy, w, h) => { const s = art.get(key); const fr = Math.floor(t * rate) % s.frames; x.drawImage(s.img, fr * s.fw, 0, s.fw, s.fh, dx, dy, w, h); };
    const sh = atk ? Math.sin(t * 60) * 7 : 0;
    spr('old/fantasma', 6, 420 + sh, 130 + Math.sin(t * 2) * 5, 150, 150);
    spr('old/cacador', 6, 60 + (beat > 1.8 && beat < 2 ? 26 : 0), 200, 175, 175);
    const bar = (bx, by, k, n) => { x.fillStyle = '#fff'; x.fillRect(bx - 4, by - 24, 168, 46); x.fillStyle = '#000'; x.font = '16px monospace'; x.fillText(n, bx, by - 6); x.fillStyle = '#888'; x.fillRect(bx, by, 160, 14); x.fillStyle = k > 0.6 ? '#0c0' : k > 0.3 ? '#cc0' : '#c00'; x.fillRect(bx, by, 160 * k, 14); };
    bar(400, 106, 1 - (Math.floor(t / 3.2 + 0.36) % 4) * 0.25, 'GHOST'); bar(60, 190, 1, 'VOCE');
    x.fillStyle = '#2a1508'; x.fillRect(0, 392, SW, 88); x.fillStyle = '#5a3318'; x.fillRect(0, 392, SW, 6);
    ['old/btn_ataques', 'old/btn_monstruario', 'old/btn_loja'].forEach((k, i) => { const b = art.get(k).img; x.drawImage(b, 22 + i * 205, 400, 186, 72); });
  }

  #drawLevels(t) {
    const x = this.cx, f = art.get('old/fases').img;
    x.fillStyle = '#1c0f38'; x.fillRect(0, 0, SW, SH);
    const pan = (Math.sin(t * 0.7 - 1.2) * 0.5 + 0.5) * (f.width - 720);
    x.drawImage(f, pan, 0, 720, f.height, 0, 60, SW, f.height * SW / 720);
    const k = SW / 720, lock = art.get('icon/cadeado').img;
    [0.386, 0.628, 0.871].forEach((u) => { const lx = (u * f.width - pan) * k - 48; x.fillStyle = 'rgba(8,6,16,.55)'; x.fillRect(lx - 92, 110, 280, 190); x.drawImage(lock, lx, 150, 96, 96); });
    if (Math.sin(t * 6) > 0) { x.strokeStyle = C.gold; x.lineWidth = 6; x.strokeRect((0.02 * f.width - pan) * k, 104, 290 * k, 250); }
  }

  #drawVoid(t) {
    const x = this.cx;
    const g = x.createRadialGradient(320, 240, 10, 320, 240, 380);
    g.addColorStop(0, '#d4fff5'); g.addColorStop(0.3, C.cyan); g.addColorStop(0.7, '#16697a'); g.addColorStop(1, '#061820');
    x.fillStyle = g; x.fillRect(0, 0, SW, SH);
    x.strokeStyle = 'rgba(244,242,250,.35)'; x.lineWidth = 8;
    for (let i = 0; i < 7; i++) { x.beginPath(); x.arc(320, 240, ((t * 90 + i * 60) % 420), 0, 7); x.stroke(); }
  }

  update(dt, t) {
    this.crt.uniforms.time.value = t;
    this.acc = (this.acc ?? 0) + dt;
    if (this.acc > 1 / 31) {
      this.acc = 0;
      [this.#drawOld, this.#drawLevels, this.#drawVoid][this.ch].call(this, t);
      this.tex.needsUpdate = true;
    }
    this.tvLight.intensity += (Math.random() - 0.5) * 0.25;
    if (this.settled && !this.leaving) { this.cam.x = Math.sin(t * 0.5) * 34; this.cam.ry = 0.06 + Math.sin(t * 0.5) * 0.03; }
    if (this.step > 1 && Math.random() < 0.6) this.ps.spawn({ x: this.ghost.x + rand(-160, 160), y: this.ghost.y + rand(-140, 100), z: this.ghost.z - 60, vy: rand(20, 80), size: rand(4, 10), life: 1.2, color: C.cyan });
    this.ghost.rot = Math.sin(t * 1.6) * 0.06;
  }

  exit() {
    this.leaving = true;
    this.fx('scatter', this.year); this.fx('up', this.month); this.lines.forEach((l) => this.fx('fall', l));
    this.sfx('whoosh');
    this.to(this.cam, { x: this.step > 1 ? 90 : 102, y: -6, ry: 0, z: 480, duration: 0.8, ease: 'power3.in' });
    return 0.65;
  }
  dispose() { super.dispose(); this.tex.dispose(); }
}
