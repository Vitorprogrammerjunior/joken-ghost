// Arte do jogo (a mesma do bundle de sprites) + a arte antiga, tudo embutido no HTML.
import * as THREE from 'three';
import bundle from '../../../assets/sprites/bundle.json';
import { SPRITES } from '../../../src/config/sprites.generated.js';
import font from '../../../assets/fonts/jokenpixel.otf';
import oldGhost from '../../antes/fantasma.png';
import midGhost from '../../antes/fantasma_meio.svg';
import oldHunter from '../../antes/cacador.png';
import oldKastle from '../../antes/kastle.png';
import oldKastleAtk from '../../antes/kastle_attack.png';
import midKastle from '../../antes/kastle_meio.svg';
import oldForest from '../../antes/floresta.jpg';
import oldLevels from '../../antes/fases.jpg';
import btnAtk from '../../antes/btn_ataques.png';
import btnShop from '../../antes/btn_loja.png';
import btnBook from '../../antes/btn_monstruario.png';

/** key -> { img (canvas), frames, fw, fh, tex } */
const sheets = new Map();

export const art = {
  get(key) { return sheets.get(key) ?? null; },
  has(key) { return sheets.has(key); },
  frames(key) { return sheets.get(key)?.frames ?? 1; },
};

const loadImage = (src) => new Promise((ok) => {
  const i = new Image();
  i.onload = () => ok(i);
  i.onerror = () => { console.warn('imagem não carregou', src.slice(0, 60)); ok(null); };
  i.src = src;
});

const toCanvas = (img) => {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  c.getContext('2d').drawImage(img, 0, 0);
  return c;
};

export function canvasTexture(canvas, { smooth = false } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.magFilter = t.minFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter;
  t.generateMipmaps = false;
  return t;
}

function register(key, img, frames, smooth) {
  const c = toCanvas(img);
  sheets.set(key, { img: c, frames, fw: c.width / frames, fh: c.height, get tex() { return (this._tex ??= canvasTexture(c, { smooth })); } });
}

const OLD = [
  ['old/fantasma', oldGhost, 12], ['old/cacador', oldHunter, 12], ['old/kastle', oldKastle, 2],
  ['old/kastle_attack', oldKastleAtk, 9], ['old/floresta', oldForest, 1, true], ['old/fases', oldLevels, 1, true],
  ['old/btn_ataques', btnAtk, 1, true], ['old/btn_loja', btnShop, 1, true], ['old/btn_monstruario', btnBook, 1, true],
];

export async function loadArt(onProgress) {
  const face = new FontFace('JokenPixel', `url(${font})`);
  document.fonts.add(await face.load());

  const jobs = [];
  for (const [key, { frames }] of Object.entries(SPRITES)) {
    if (bundle[key]) jobs.push([key, bundle[key], frames, false]);
  }
  jobs.push(['mid/fantasma', midGhost, 4, false], ['mid/kastle', midKastle, 4, false]);
  for (const j of OLD) jobs.push(j);

  let done = 0;
  await Promise.all(jobs.map(async ([key, src, frames, smooth]) => {
    const isSvg = src.startsWith('<svg');
    const url = isSvg ? URL.createObjectURL(new Blob([src], { type: 'image/svg+xml' })) : src;
    const img = await loadImage(url);
    if (img) register(key, img, frames, smooth);
    if (isSvg) URL.revokeObjectURL(url);
    onProgress(++done / jobs.length);
  }));
}

/** Pixels opacos de um quadro: [{ x, y, r, g, b }] com a origem no centro e y para cima. */
export function pixelsOf(key, frame = 0) {
  const s = sheets.get(key);
  const d = s.img.getContext('2d').getImageData(Math.round(frame * s.fw), 0, s.fw, s.fh).data;
  const out = [];
  for (let y = 0; y < s.fh; y++) for (let x = 0; x < s.fw; x++) {
    const i = (y * s.fw + x) * 4;
    if (d[i + 3] > 110) out.push({ x: x - s.fw / 2 + 0.5, y: s.fh / 2 - y - 0.5, r: d[i] / 255, g: d[i + 1] / 255, b: d[i + 2] / 255 });
  }
  return out;
}
