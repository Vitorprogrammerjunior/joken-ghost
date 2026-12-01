import gsap from 'gsap';
import { loadArt } from './engine/assets.js';
import { Deck } from './engine/deck.js';
import { sound } from './engine/audio.js';
import { Titulo } from './slides/s01-titulo.js';
import { Ideia } from './slides/s02-ideia.js';
import { Televisao } from './slides/s03-tv.js';
import { Evolucao } from './slides/s04-sprites.js';
import { Monstros } from './slides/s05-monstros.js';
import { Historia } from './slides/s06-historia.js';
import { Chefes } from './slides/s07-chefes.js';
import { Batalha } from './slides/s08-batalha.js';
import { Mochila } from './slides/s09-mochila.js';
import { Noite } from './slides/s10-noite.js';
import { Versus } from './slides/s11-vs.js';
import { Modos } from './slides/s12-modos.js';
import { Cacadores } from './slides/s13-cacadores.js';
import { Cartas } from './slides/s14-cartas.js';
import { Marca } from './slides/s15-marca.js';
import { Placar } from './slides/s16-placar.js';
import { Fim } from './slides/s17-fim.js';

const SLIDES = [Titulo, Ideia, Televisao, Evolucao, Monstros, Historia, Chefes, Batalha, Mochila, Noite, Versus, Modos, Cacadores, Cartas, Marca, Placar, Fim];

gsap.config({ nullTargetWarn: false });
gsap.ticker.lagSmoothing(200, 33);
const bar = document.querySelector('#load i');
loadArt((k) => { bar.style.width = `${k * 100}%`; }).then(() => {
  const deck = new Deck(SLIDES);
  const at = Math.min(SLIDES.length, Math.max(1, parseInt(location.hash.slice(1), 10) || 1)) - 1;
  deck.start(at);
  if (at) sound.track(SLIDES.slice(0, at + 1).findLast((s) => s.music)?.music);
  document.getElementById('load').classList.add('off');
  window.__deck = deck;
}).catch((e) => {
  console.error(e);
  document.querySelector('#load span').textContent = 'Não deu para abrir a apresentação. Recarregue a página.';
});
