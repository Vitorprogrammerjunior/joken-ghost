// Renderizador: cenas -> transição -> brilho (bloom), aberração e vinheta -> tela.
import * as THREE from 'three';
import { W, H } from './objects.js';

THREE.ColorManagement.enabled = false;
export const FOV = 40;
export const DIST = (H / 2) / Math.tan(FOV / 2 * Math.PI / 180); // a esta distância, 1 unidade = 1 pixel de 1280x720

const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const quadGeo = new THREE.PlaneGeometry(2, 2);
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

class Pass {
  constructor(frag, uniforms) {
    this.u = uniforms;
    this.mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: `precision highp float; varying vec2 vUv; ${frag}`, uniforms, depthTest: false, depthWrite: false });
    this.scene = new THREE.Scene();
    this.scene.add(new THREE.Mesh(quadGeo, this.mat));
  }
  render(r, out) { r.setRenderTarget(out); r.render(this.scene, cam); }
}

export class Stage {
  constructor() {
    this.r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', alpha: false });
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.r.autoClear = true;
    this.r.setClearColor('#07060c');
    document.body.append(this.r.domElement);
    const rt = (opt = {}) => new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, type: THREE.UnsignedByteType, ...opt });
    this.a = rt({ samples: 2 }); this.b = rt({ samples: 2 }); this.mix = rt();
    this.b1 = rt(); this.b2 = rt(); this.b3 = rt(); this.b4 = rt();
    this.bright = new Pass('uniform sampler2D t; void main(){ vec3 c=texture2D(t,vUv).rgb; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.7,1.05,l),1.); }', { t: { value: null } });
    this.blur = new Pass(`uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture2D(t,vUv).rgb*.227; 
      c+=(texture2D(t,vUv+d*1.38).rgb+texture2D(t,vUv-d*1.38).rgb)*.316; c+=(texture2D(t,vUv+d*3.23).rgb+texture2D(t,vUv-d*3.23).rgb)*.07; gl_FragColor=vec4(c,1.); }`, { t: { value: null }, d: { value: new THREE.Vector2() } });
    this.final = new Pass(`uniform sampler2D t,g1,g2; uniform float shock,fade,bloom,time; uniform vec3 flashC; uniform float flash;
      void main(){ vec2 q=vUv-.5; vec2 off=q*dot(q,q)*(.004+shock*.06);
        vec3 c=vec3(texture2D(t,vUv+off).r,texture2D(t,vUv).g,texture2D(t,vUv-off).b);
        c+=(texture2D(g1,vUv).rgb*.34+texture2D(g2,vUv).rgb*.6)*bloom;
        c*=1.-dot(q,q)*.55; c=mix(c,flashC,flash); gl_FragColor=vec4(c*fade,1.); }`,
    { t: { value: null }, g1: { value: null }, g2: { value: null }, shock: { value: 0 }, fade: { value: 1 }, bloom: { value: 0.55 }, time: { value: 0 }, flash: { value: 0 }, flashC: { value: new THREE.Color('#fff') } });
    this.quality = 1;
    addEventListener('resize', () => this.fit());
    this.fit();
  }

  get shock() { return this.final.u.shock.value; } set shock(v) { this.final.u.shock.value = v; }
  get flash() { return this.final.u.flash.value; } set flash(v) { this.final.u.flash.value = v; }
  set flashColor(c) { this.final.u.flashC.value.set(c); }
  get fade() { return this.final.u.fade.value; } set fade(v) { this.final.u.fade.value = v; }

  fit() {
    const k = Math.min(innerWidth / W, innerHeight / H);
    const cw = Math.max(2, Math.round(W * k)), ch = Math.max(2, Math.round(H * k));
    const pr = Math.min(devicePixelRatio || 1, 2, 1920 / cw) * this.quality;
    this.r.setPixelRatio(pr);
    this.r.setSize(cw, ch);
    const w = Math.max(2, Math.round(cw * pr)), h = Math.max(2, Math.round(ch * pr));
    for (const t of [this.a, this.b, this.mix]) t.setSize(w, h);
    for (const t of [this.b1, this.b2]) t.setSize(w >> 2 || 1, h >> 2 || 1);
    for (const t of [this.b3, this.b4]) t.setSize(w >> 3 || 1, h >> 3 || 1);
    this.rect = this.r.domElement.getBoundingClientRect();
  }

  /** Posição do ponteiro em coordenadas da cena. */
  toScene(cx, cy) {
    const b = this.r.domElement.getBoundingClientRect();
    return { x: ((cx - b.left) / b.width - 0.5) * W, y: (0.5 - (cy - b.top) / b.height) * H };
  }

  drawSlide(slide, target) { this.r.setRenderTarget(target); this.r.clear(); this.r.render(slide.scene, slide.camera); }

  draw(cur, next, trans, p, time, overlay) {
    const { r } = this;
    this.drawSlide(cur, this.a);
    let src = this.a;
    if (next) {
      this.drawSlide(next, this.b);
      trans.render(r, this.a.texture, this.b.texture, p, time, this.mix);
      src = this.mix;
    }
    this.bright.u.t.value = src.texture; this.bright.render(r, this.b1);
    const blur = (from, via, to, w, h) => {
      this.blur.u.t.value = from.texture; this.blur.u.d.value.set(1 / w, 0); this.blur.render(r, via);
      this.blur.u.t.value = via.texture; this.blur.u.d.value.set(0, 1 / h); this.blur.render(r, to);
    };
    blur(this.b1, this.b2, this.b1, this.b1.width, this.b1.height);
    this.blur.u.t.value = this.b1.texture; this.blur.u.d.value.set(1 / this.b3.width, 0); this.blur.render(r, this.b3);
    blur(this.b3, this.b4, this.b3, this.b3.width * 0.6, this.b3.height * 0.6);
    const u = this.final.u;
    u.t.value = src.texture; u.g1.value = this.b1.texture; u.g2.value = this.b3.texture; u.time.value = time;
    this.final.render(r, null);
    if (overlay) { r.autoClear = false; r.setRenderTarget(null); r.render(overlay.scene, overlay.camera); r.autoClear = true; }
  }
}
