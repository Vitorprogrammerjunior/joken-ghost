// Transições entre cenas. Cada uma recebe as duas cenas vivas (A saindo, B entrando) e o progresso p.
import * as THREE from 'three';
import { art } from './assets.js';

const HEAD = `
precision highp float;
uniform sampler2D A, B, mask; uniform float p, time, frames; varying vec2 vUv;
const float ASP = 1.777778, PI = 3.14159265;
float hash(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 q){ vec2 i=floor(q), f=fract(q); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 q){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*noise(q); q*=2.03; a*=.5; } return s; }
vec3 a(vec2 u){ return (u.x<0.||u.x>1.||u.y<0.||u.y>1.) ? vec3(.02,.016,.04) : texture2D(A,u).rgb; }
vec3 b(vec2 u){ return texture2D(B,clamp(u,0.,1.)).rgb; }
float ease(float t){ t=clamp(t,0.,1.); return t<.5?4.*t*t*t:1.-pow(-2.*t+2.,3.)/2.; }
`;

const FRAG = {
  // o fantasma avança e engole a tela; dentro dele está a próxima cena
  ghost: { dur: 1.7, sfx: 'boo', body: `
    vec2 q=(vUv-.5)*vec2(ASP,1.);
    float k=ease(p); float s=.12+10.*pow(k,3.2);
    q+=vec2(.28*(1.-k)*sin(p*9.), .10*(1.-k)*cos(p*7.));
    vec2 m=q/s+vec2(.56,.5);
    vec3 col=a((vUv-.5)*(1.-.22*k)+.5)*(1.-.75*k);
    if(m.x>0.&&m.x<1.&&m.y>0.&&m.y<1.){
      vec4 t=texture2D(mask,vec2((m.x+floor(mod(time*8.,frames)))/frames,m.y));
      float w=smoothstep(.30,.62,p);
      if(t.a>.5) col=mix(t.rgb*1.1,b((vUv-.5)*mix(.72,1.,k)+.5),w*(dot(t.rgb,vec3(.33))<.12&&p<.8?0.:1.));
    }
    if(p>.97) col=mix(col,b(vUv),(p-.97)/.03);
    gl_FragColor=vec4(col,1.);` },
  // fita rebobinando
  rewind: { dur: 1.7, sfx: 'rewind', body: `
    float k=sin(p*PI); vec2 u=vUv;
    float ln=floor(u.y*90.);
    u.x+=(hash(vec2(ln,floor(time*24.)))-.5)*.16*k*k;
    u.x+=sin(u.y*9.+time*30.)*.018*k;
    u.y=fract(u.y+ease(p)*4.);
    float split=.02*k;
    bool second=p>.5; vec3 c;
    if(second){ c=vec3(b(u+vec2(split,0)).r,b(u).g,b(u-vec2(split,0)).b);} else { c=vec3(texture2D(A,u+vec2(split,0)).r,texture2D(A,u).g,texture2D(A,u-vec2(split,0)).b);} 
    float band=smoothstep(.88,1.,noise(vec2(vUv.y*14.-time*9.,time*3.)))*k;
    c+=band*vec3(hash(vUv*900.+time))*.9;
    c*=1.-.25*k*step(.5,fract(vUv.y*180.));
    c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.1,.95,.8),k*.7);
    gl_FragColor=vec4(c,1.);` },
  // ectoplasma dissolve a cena
  ecto: { dur: 1.5, sfx: 'morph', body: `
    vec2 g=floor(vUv*vec2(320.,180.))/vec2(320.,180.);
    float n=fbm(g*vec2(ASP,1.)*5.+vec2(0.,-time*.5))*.75+distance(g,vec2(.5))*.35;
    float t=ease(p)*1.25-.12; float d=t-n;
    vec3 c=d>0.?b(vUv):a(vUv+vec2(noise(g*30.+time)-.5,noise(g*30.-time)-.5)*.03*smoothstep(-.3,0.,d));
    c+=smoothstep(.09,0.,abs(d))*vec3(.35,1.1,.9)*(1.-step(1.,p));
    gl_FragColor=vec4(c,1.);` },
  // relâmpagos: negativo, silhueta e revelação
  lightning: { dur: 1.25, sfx: 'thunder', body: `
    float f=floor(time*18.);
    float fl=p<.12||(p>.2&&p<.27)||(p>.42&&p<.5)||(p>.6&&p<.64)?1.:0.;
    vec3 ca=a(vUv), cb=b(vUv);
    vec3 c=p<.42?ca*.55:cb;
    float x=vUv.x-.5-(noise(vec2(vUv.y*7.,f))-.5)*.5; float y2=vUv.x-.62-(noise(vec2(vUv.y*13.,f+9.))-.5)*.3;
    float bolt=.0035/abs(x)+.0018/abs(y2);
    if(fl>.5){ c=p<.42?vec3(1.)-ca*vec3(1.,.95,.8):mix(vec3(1.),vec3(.82,.88,1.)-cb*.9,.75); c*=vec3(.86,.92,1.); }
    c+=bolt*vec3(.7,.85,1.)*step(p,.64)*step(.5,fl+hash(vec2(f,1.)));
    c=mix(c,cb,smoothstep(.64,.9,p));
    c+=vec3(.9,.95,1.)*exp(-p*7.)*.9;
    gl_FragColor=vec4(c,1.);` },
  // página de livro virando
  page: { dur: 1.6, sfx: 'page', body: `
    float k=ease(p); float R=.12;
    vec2 u=vUv; vec2 dir=normalize(vec2(1.,-.28));
    float fold=mix(1.45,-.75,k);
    float d=dot(u-vec2(0.,.5),dir)-fold*dot(vec2(1.,0.),dir);
    vec3 c;
    if(d>R){ c=b(u)*mix(.5,1.,smoothstep(0.,.5,d-R)+k*.4); }
    else if(d>0.){
      float th=asin(clamp(d/R,0.,1.)); vec2 l=u+dir*(th*R-d); vec2 l2=u+dir*((PI-th)*R-d);
      vec3 paper=vec3(.93,.77,.54);
      if(l2.x<=1.&&l2.y<=1.&&l2.x>=0.&&l2.y>=0.){ float n=noise(floor(l2*vec2(320.,180.))*.5); c=paper*(.82+.14*n)*(.6+.4*cos(th-1.1)); c=mix(c,a(l2),.07); }
      else if(l.x<=1.&&l.y<=1.&&l.x>=0.&&l.y>=0.) c=a(l)*(.65+.35*cos(th));
      else c=b(u)*.65;
    } else {
      vec2 l2=u+dir*(PI*R-d);
      if(l2.x<=1.&&l2.x>=0.&&l2.y<=1.&&l2.y>=0.){ vec3 paper=vec3(.93,.77,.54); float n=noise(floor(l2*vec2(320.,180.))*.5); c=paper*(.8+.14*n)*(.78+.22*smoothstep(0.,-.35,d)); c=mix(c,a(l2),.07); }
      else c=a(u)*(1.-.35*smoothstep(-.18,0.,d));
    }
    c=mix(c,b(u),smoothstep(.93,1.,p));
    gl_FragColor=vec4(c,1.);` },
  // cortina do bobo da corte
  curtain: { dur: 2.0, sfx: 'whoosh', body: `
    float cl=p<.45?ease(p/.45):1.-ease((p-.55)/.45); if(p>=.45&&p<=.55) cl=1.;
    float side=abs(vUv.x-.5)*2.;
    float wave=sin(vUv.y*10.+time*5.)*.02+sin(vUv.y*4.)*.03*(1.-cl);
    float edge=1.-cl*1.06+wave*(1.-cl)+pow(1.-vUv.y,2.)*.12*(1.-cl);
    vec3 c=p<.5?a(vUv):b(vUv);
    if(side>edge){
      float u=(side-edge)/max(.12,cl); float f=sin(u*cl*38.+sin(vUv.y*5.+time*2.)*.5)*.5+.5;
      f=floor(f*5.)/5.;
      c=mix(vec3(.13,.02,.06),vec3(.72,.12,.17),f);
      float dia=step(.86,fract(vUv.y*9.))*step(.5,f); c=mix(c,vec3(.87,.65,.16),dia*.55);
      if(side-edge<.014) c=vec3(.97,.82,.3);
      if(vUv.y<.035) c=vec3(.97,.82,.3)*(.6+.4*step(.5,fract(vUv.x*90.)));
    } else c*=1.-.55*smoothstep(.12,0.,edge-side)*cl;
    gl_FragColor=vec4(c,1.);` },
  // batalha encontrada! espiral de faixas
  encounter: { dur: 1.55, sfx: 'phase', body: `
    vec2 q=(vUv-.5)*vec2(ASP,1.); float r=length(q), an=atan(q.y,q.x);
    if(p<.55){
      float k=p/.55; float bl=step(.5,fract(k*5.))*step(k,.42);
      float sw=k*k*7.*exp(-r*1.4); vec2 u=vec2(cos(an+sw),sin(an+sw))*r*(1.-.5*k*k)/vec2(ASP,1.)+.5;
      vec3 c=a(u); c=mix(c,vec3(1.),bl*.75);
      float seg=fract((an+PI)/(2.*PI)*10.+r*.35); float cut=smoothstep(.38,1.,k)*1.06;
      if(seg<cut) c=vec3(.04,.03,.07);
      gl_FragColor=vec4(c,1.);
    } else {
      float k=ease((p-.55)/.45); float rr=k*1.35; vec3 c=b((vUv-.5)*mix(.8,1.,k)+.5);
      float ed=r-rr; if(ed>0.) c=vec3(.04,.03,.07); c+=vec3(.96,.55,.16)*smoothstep(.03,0.,abs(ed))*(1.-k);
      gl_FragColor=vec4(c,1.);
    }` },
  // o aspirador suga a cena inteira para dentro do bocal
  vacuum: { dur: 1.6, sfx: 'suck', body: `
    vec2 c0=vec2(.24,.27); vec2 q=(vUv-c0)*vec2(ASP,1.); float r=length(q), an=atan(q.y,q.x);
    float k=pow(p,1.6); float pull=k*k*9.;
    float nr=r*(1.+pull*(.35+r*1.8)); float tw=an+k*5.*exp(-r*2.2)+k*1.2;
    vec2 u=vec2(cos(tw),sin(tw))*nr/vec2(ASP,1.)+c0;
    bool ina=u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.;
    vec3 bg=b((vUv-.5)*mix(.86,1.,ease(p))+.5);
    vec3 col=ina?texture2D(A,u).rgb:bg*mix(.35,1.,smoothstep(.2,1.,p));
    float st=smoothstep(.72,1.,noise(vec2(an*9.+k*10.,r*2.+time*9.)))*(1.-p)*smoothstep(.02,.2,r)*p*2.5;
    col+=st*vec3(.6,1.,.45);
    col+=vec3(.66,.88,.44)*smoothstep(.13,0.,r)*sin(p*PI)*1.3;
    gl_FragColor=vec4(col,1.);` },
  // a lua sobe e atravessa a tela
  moon: { dur: 1.7, sfx: 'whoosh', body: `
    vec2 q=(vUv-vec2(.5,.5))*vec2(ASP,1.); float k=ease(p);
    vec2 ctr=vec2(mix(-.75,0.,k),mix(-.85,0.,k)); float R=.18+1.35*k*k; float d=length(q-ctr)-R;
    vec3 col=a(vUv)*(1.-.8*k);
    col+=vec3(.75,.82,1.)*exp(-max(d,0.)*7.)*.65*(1.-k*.6);
    if(d<0.){
      vec2 s=floor((q-ctr)/R*60.)/60.; float cr=smoothstep(.55,.62,fbm(s*3.+3.));
      vec3 mo=mix(vec3(.96,.95,1.),vec3(.74,.74,.86),cr)*(1.-.35*smoothstep(.3,1.,length(s)));
      col=mix(mo,b((vUv-.5)*mix(.8,1.,k)+.5),smoothstep(.42,.72,p));
    }
    gl_FragColor=vec4(col,1.);` },
  // duas faixas batem no meio, como a entrada VS
  versus: { dur: 1.35, sfx: 'slam', body: `
    float line=vUv.x-.5+(vUv.y-.5)*.28; vec3 c;
    float cin=ease(p/.42), cout=ease((p-.55)/.45);
    c=p<.5?a(vUv):b(vUv);
    float gap=p<.5?1.-cin:cout; float w=.72*gap;
    float shade=step(.5,fract((vUv.x-vUv.y*.6)*26.+time*2.))*.12+.88;
    if(line<-w) c=vec3(.24,.11,.39)*shade*1.2; else if(line>w) c=vec3(.56,.10,.18)*shade*1.2;
    c+=vec3(1.,.9,.5)*smoothstep(.014,0.,abs(abs(line)-w))*step(gap,.99)*step(.001,p)*step(p,.999);
    c+=vec3(1.)*exp(-abs(p-.45)*26.)*.9*smoothstep(.5,0.,abs(line));
    gl_FragColor=vec4(c,1.);` },
  // portas da mansão se abrem
  doors: { dur: 1.7, sfx: 'door', body: `
    float k=ease(p); float th=k*1.5; float w=.5*cos(th); vec2 u=vUv; float x=u.x<.5?u.x:1.-u.x;
    vec3 c=b((vUv-.5)*mix(.7,1.,k)+.5)*mix(.25,1.,smoothstep(.15,.8,p));
    if(x<w){ float t=x/w; float pers=1.+sin(th)*.55*t; float uu=.5*t*(1.+.25*sin(th)*(1.-t)); float v=(u.y-.5)/pers+.5;
      if(v>0.&&v<1.){ vec2 s=vec2(u.x<.5?uu:1.-uu,v); c=texture2D(A,s).rgb*(1.-.6*sin(th)*t); 
        if(abs(x-w)<.006) c=vec3(.96,.75,.28); }
      else c=vec3(.03,.02,.05);
    }
    gl_FragColor=vec4(c,1.);` },
  // tudo vira pixel e volta como outra imagem
  mosaic: { dur: 1.35, sfx: 'morph', body: `
    float k=sin(p*PI); float n=mix(640.,9.,pow(k,.45)); vec2 g=vec2(n,n/ASP);
    vec2 u=(floor(vUv*g)+.5)/g; float t=hash(floor(vUv*g));
    float sw=smoothstep(.36,.64,p+(t-.5)*.18);
    vec3 c=mix(texture2D(A,u).rgb,b(u),step(.5,sw));
    if(p<.02) c=a(vUv); if(p>.98) c=b(vUv);
    vec2 f=abs(fract(vUv*g)-.5); c*=1.-.25*k*step(.46,max(f.x,f.y));
    gl_FragColor=vec4(c,1.);` },
  // três garras rasgam a tela
  claws: { dur: 1.35, sfx: 'sword', body: `
    float s=(vUv.x-.5)*.45+(vUv.y-.5); float lane=0.; vec3 c=a(vUv);
    float ang=.0; float open=ease((p-.3)/.7);
    float along=vUv.x*.8+(1.-vUv.y)*.45;
    float best=9.;
    for(int i=0;i<3;i++){ float off=(float(i)-1.)*.26; float jag=(noise(vec2(along*34.,float(i)*7.))-.5)*.02; float d=abs(s-off+jag);
      float reach=smoothstep(0.,1.,clamp((p*3.4-float(i)*.16)-along*.65,0.,1.)); float w=reach*(.006+.02*sin(clamp(along,0.,1.25)/1.25*PI))+open*.36*reach; best=min(best,d-w); }
    if(best<0.) c=b((vUv-.5)*mix(.88,1.,open)+.5);
    else { float side=sign(s); c=a(vUv+vec2(.05,.12)*open*side*-.6); }
    c+=vec3(1.,.35,.25)*smoothstep(.022,0.,abs(best))*step(.001,p)*(1.-smoothstep(.75,1.,p));
    c+=vec3(1.)*exp(-p*14.)*.5;
    if(p>.96) c=mix(c,b(vUv),(p-.96)/.04);
    gl_FragColor=vec4(c,1.);` },
  // amanhecer
  dawn: { dur: 2.1, sfx: 'win', body: `
    float k=ease(p); vec2 q=(vUv-vec2(.5,.25))*vec2(ASP,1.); float r=length(q), an=atan(q.y,q.x);
    float rays=.5+.5*sin(an*22.+time*.8)*sin(an*13.-time*.5);
    float lit=smoothstep(0.,.3,k*2.1-r*.8); float w=sin(p*PI);
    vec3 sun=mix(vec3(1.,.55,.25),vec3(1.,.95,.72),exp(-r*2.2));
    vec3 c=mix(a(vUv),b(vUv),smoothstep(.38,.72,p));
    c=mix(c,sun*(.8+.35*rays),lit*w*.98);
    gl_FragColor=vec4(c,1.);` },
};

const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const quadGeo = new THREE.PlaneGeometry(2, 2);
const flatCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

class ShaderTransition {
  constructor(name) {
    const def = FRAG[name];
    this.dur = def.dur; this.sfx = def.sfx;
    const ghost = art.get('enemy/fantasma/idle');
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: HEAD + `void main(){${def.body}}`, depthTest: false, depthWrite: false,
      uniforms: { A: { value: null }, B: { value: null }, p: { value: 0 }, time: { value: 0 }, mask: { value: ghost.tex }, frames: { value: ghost.frames } },
    });
    this.scene = new THREE.Scene();
    this.scene.add(new THREE.Mesh(quadGeo, this.mat));
  }
  render(r, A, B, p, time, out) {
    const u = this.mat.uniforms;
    u.A.value = A; u.B.value = B; u.p.value = p; u.time.value = time;
    r.setRenderTarget(out); r.render(this.scene, flatCam);
  }
}

/** Base das transições feitas com geometria 3D de verdade. */
class MeshTransition {
  constructor(geo, vert, frag, showB) {
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 50);
    this.cam.position.z = 1 / Math.tan(20 * Math.PI / 180);
    this.back = new THREE.Mesh(quadGeo, new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,.9999,1.); }',
      fragmentShader: `uniform sampler2D B; uniform float k; varying vec2 vUv; void main(){ gl_FragColor=vec4(${showB ? 'texture2D(B,(vUv-.5)*mix(.88,1.,k)+.5).rgb*mix(.35,1.,k)' : 'vec3(.035,.028,.06)'},1.); }`,
      uniforms: { B: { value: null }, k: { value: 0 } }, depthTest: false, depthWrite: false,
    }));
    this.back.renderOrder = -1; this.back.frustumCulled = false;
    this.mat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide, transparent: true, uniforms: { A: { value: null }, B: { value: null }, p: { value: 0 } } });
    const mesh = new THREE.Mesh(geo, this.mat);
    mesh.frustumCulled = false;
    this.scene.add(this.back, mesh);
  }
  render(r, A, B, p, time, out) {
    const u = this.mat.uniforms;
    u.A.value = A; u.B.value = B; u.p.value = p;
    this.back.material.uniforms.B.value = B; this.back.material.uniforms.k.value = Math.min(1, p * 1.2);
    r.setRenderTarget(out); r.clear(); r.render(this.scene, this.cam);
  }
}

function shardGeometry(nx = 13, ny = 8) {
  const pos = [], uv = [], ctr = [], rnd = [];
  const A = 16 / 9, pt = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const jx = i > 0 && i < nx ? (Math.random() - 0.5) * 0.8 : 0, jy = j > 0 && j < ny ? (Math.random() - 0.5) * 0.8 : 0;
    pt.push([((i + jx) / nx * 2 - 1) * A, (j + jy) / ny * 2 - 1]);
  }
  const at = (i, j) => pt[j * (nx + 1) + i];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const [p, q, r, s] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
    for (const tri of Math.random() > 0.5 ? [[p, q, r], [p, r, s]] : [[p, q, s], [q, r, s]]) {
      const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
      const rr = [Math.random() - 0.5, Math.random() - 0.5, Math.random()];
      for (const v of tri) { pos.push(v[0], v[1], 0); uv.push(v[0] / A / 2 + 0.5, v[1] / 2 + 0.5); ctr.push(cx, cy, 0); rnd.push(...rr); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('ctr', new THREE.Float32BufferAttribute(ctr, 3));
  g.setAttribute('rnd', new THREE.Float32BufferAttribute(rnd, 3));
  return g;
}
const ROT = `mat3 rotm(vec3 ax,float a){ ax=normalize(ax); float s=sin(a),c=cos(a),o=1.-c; return mat3(o*ax.x*ax.x+c,o*ax.x*ax.y-ax.z*s,o*ax.z*ax.x+ax.y*s,o*ax.x*ax.y+ax.z*s,o*ax.y*ax.y+c,o*ax.y*ax.z-ax.x*s,o*ax.z*ax.x-ax.y*s,o*ax.y*ax.z+ax.x*s,o*ax.z*ax.z+c); }`;

class Shatter extends MeshTransition {
  constructor() {
    super(shardGeometry(), `${ROT}
      uniform float p; attribute vec3 ctr, rnd; varying vec2 vUv; varying float vL;
      void main(){ vUv=uv; float d=length(ctr.xy)*.16; float t=max(0.,p*1.7-.14-d); 
        vec3 q=rotm(vec3(rnd.xy,.35),t*(4.+rnd.z*7.))*(position-ctr)*(1.-.05*step(.001,p));
        vec3 c=ctr+vec3(ctr.xy*(.5+rnd.z)*t*1.3, t*t*(1.2+rnd.z*3.)); c.y-=t*t*2.6; c.xy+=rnd.xy*t*.7;
        vL=1.+sin(t*(4.+rnd.z*7.)*2.)*.4*step(.001,t);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(q+c,1.); }`,
    `uniform sampler2D A; uniform float p; varying vec2 vUv; varying float vL; void main(){ vec3 c=texture2D(A,vUv).rgb*vL+vec3(.75,.85,1.)*max(0.,vL-1.2)*.5; gl_FragColor=vec4(c+exp(-p*16.)*.6,1.-smoothstep(.85,1.,p)); }`, true);
    this.dur = 1.6; this.sfx = 'glass';
  }
}

function tileGeometry(nx = 16, ny = 9) {
  const A = 16 / 9, pos = [], uv = [], ctr = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x0 = (i / nx * 2 - 1) * A, x1 = ((i + 1) / nx * 2 - 1) * A, y0 = j / ny * 2 - 1, y1 = (j + 1) / ny * 2 - 1;
    for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y0], [x1, y1], [x0, y1]]) { pos.push(x, y, 0); uv.push(x / A / 2 + 0.5, y / 2 + 0.5); ctr.push((x0 + x1) / 2, (y0 + y1) / 2, 0); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('ctr', new THREE.Float32BufferAttribute(ctr, 3));
  return g;
}

/** A tela vira um baralho: cada pedaço gira como uma carta. */
class CardFlip extends MeshTransition {
  constructor() {
    super(tileGeometry(8, 5), `uniform float p; attribute vec3 ctr; varying vec2 vUv, vL; varying float vA;
      void main(){ vL=(position-ctr).xy/vec2(.2222,.2); float d=(ctr.x/3.56+.5)*.42+(.5-ctr.y*.5)*.2; float t=clamp((p-d*.95)/.4,0.,1.); t=t*t*(3.-2.*t); float a=t*3.14159265; vA=a;
        vec3 q=position-ctr; float hump=sin(a); q.xy*=1.-.16*hump;
        vec3 r=vec3(q.x*cos(a),q.y,-q.x*sin(a)); vec3 c=ctr; c.z+=hump*.55; c.y+=hump*.08;
        vUv=uv; if(a>1.5707963) vUv.x=(ctr.x-(position.x-ctr.x))/3.5555556+.5;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(r+c,1.); }`,
    `uniform sampler2D A,B; varying vec2 vUv, vL; varying float vA; void main(){ vec3 c=vA>1.5707963?texture2D(B,vUv).rgb:texture2D(A,vUv).rgb; c*=.6+.4*abs(cos(vA)); float bd=step(.9,max(abs(vL.x),abs(vL.y))); c=mix(c,vec3(.96,.78,.3),bd*min(1.,sin(vA)*1.6)); c+=vec3(1.,.85,.4)*pow(sin(vA),8.)*.22; gl_FragColor=vec4(c,1.); }`, false);
    this.dur = 1.7; this.sfx = 'card';
  }
}

const cache = new Map();
export function transition(name) {
  if (!cache.has(name)) cache.set(name, name === 'shatter' ? new Shatter() : name === 'cards' ? new CardFlip() : new ShaderTransition(FRAG[name] ? name : 'ecto'));
  return cache.get(name);
}
export const TRANSITIONS = [...Object.keys(FRAG), 'shatter', 'cards'];
