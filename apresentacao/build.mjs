// Empacota a apresentação num único HTML que abre com dois cliques e funciona sem internet.
import { build, context } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const OUT = new URL('./jokenghost-apresentacao.html', import.meta.url);
const template = () => readFileSync(new URL('./template.html', import.meta.url), 'utf8');

const toHtml = {
  name: 'html-unico',
  setup(b) {
    b.onEnd((res) => {
      if (res.errors.length) return;
      const js = res.outputFiles[0].text.replaceAll('</script', '<\\/script');
      writeFileSync(OUT, template().replace('/*BUNDLE*/', () => js));
      console.log(`ok: jokenghost-apresentacao.html (${(js.length / 1e6).toFixed(1)} MB)`);
    });
  },
};

const options = {
  entryPoints: [new URL('./src/main.js', import.meta.url).pathname],
  bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', charset: 'utf8',
  legalComments: 'none',
  loader: { '.scrim': 'text', '.svg': 'text', '.png': 'dataurl', '.jpg': 'dataurl', '.otf': 'dataurl', '.mp3': 'dataurl', '.glsl': 'text' },
  plugins: [toHtml],
};

if (process.argv.includes('--watch')) await (await context(options)).watch();
else await build(options);
