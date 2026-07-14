/**
 * print-portfolio.js — gera as imagens de portfólio (Workana, 99Freelas, LinkedIn).
 *
 * As duas plataformas pedem proporções DIFERENTES, então saem três peças por site:
 *   <slug>-capa.jpg    1600x900  (16:9) → WORKANA (aceita 1:1 / 16:9 / 4:3)
 *   <slug>-99.jpg      1600x1067 (3:2)  → 99FREELAS (recomenda proporcional a 250x167)
 *   <slug>-full.jpg    1600 de largura, página inteira até 2600px → galeria nas duas
 *
 * Limite de tamanho é ~4MB nas duas. JPEG q=82 num print de site dá 200-400 KB,
 * então não precisa de compressão adaptativa.
 *
 * O viewport é sempre 1600x900 — as proporções saem por RECORTE, não por mudança de
 * viewport, senão o layout responsivo muda e o print deixa de ser o site real.
 *
 *   node scripts/print-portfolio.js [saida]
 */

const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const SITES = [
  { slug: 'orbion',        url: 'https://orbion-ia.vercel.app' },
  { slug: 'painel',        url: 'https://orbionpainel.vercel.app' },
  { slug: 'briefing',      url: 'https://orbionbriefing.vercel.app' },
  { slug: 'scf',           url: 'https://scfmanutencoesgerais.vercel.app' },
  { slug: 'adeson',        url: 'https://adesoneletronicos.vercel.app' },
  { slug: 'imperio',       url: 'https://barbeariaimperiopremium.vercel.app' },
  { slug: 'chayen',        url: 'https://drachayencarvalho.vercel.app' },
  { slug: 'evergreen',     url: 'https://evergreencleaningma.vercel.app' },
  { slug: 'summit',        url: 'https://summitremodelingma.vercel.app' },
];

const OUT = process.argv[2] || 'saidas/portfolio';

(async () => {
  fs.mkdirSync(OUT, { recursive: true });

  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 1600, height: 900 },
    deviceScaleFactor: 1,
  });

  for (const s of SITES) {
    try {
      await page.goto(s.url, { waitUntil: 'networkidle', timeout: 45000 });
    } catch {
      // Sites com Pixel/analytics nunca chegam em networkidle. Cai pro load e segue.
      await page.goto(s.url, { waitUntil: 'load', timeout: 45000 });
    }

    // Animações de entrada (reveal on scroll) precisam de um respiro, senão o
    // print sai com metade da hero invisível.
    await page.waitForTimeout(2500);

    // 16:9 — Workana. É o viewport inteiro, sem recorte.
    const capa = path.join(OUT, `${s.slug}-capa.jpg`);
    await page.screenshot({ path: capa, type: 'jpeg', quality: 82 });

    // Rola até o fim pra disparar os reveals, volta ao topo, e tira os recortes altos.
    await page.evaluate(async () => {
      const h = document.body.scrollHeight;
      for (let y = 0; y < h; y += 600) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 90));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(800);

    const alturaPag = await page.evaluate(() => document.body.scrollHeight);

    // 3:2 — 99Freelas. 1600x1067 pega a hero inteira e um pouco da seção seguinte.
    const p99 = path.join(OUT, `${s.slug}-99.jpg`);
    await page.screenshot({
      path: p99, type: 'jpeg', quality: 82, fullPage: true,
      clip: { x: 0, y: 0, width: 1600, height: Math.min(1067, alturaPag) },
    });

    const full = path.join(OUT, `${s.slug}-full.jpg`);
    await page.screenshot({
      path: full, type: 'jpeg', quality: 82, fullPage: true,
      clip: { x: 0, y: 0, width: 1600, height: Math.min(2600, alturaPag) },
    });

    const kb = (n) => (fs.statSync(n).size / 1024).toFixed(0);
    console.log(`${s.slug.padEnd(10)} 16:9 ${kb(capa)} KB · 3:2 ${kb(p99)} KB · full ${kb(full)} KB`);
  }

  await browser.close();
  console.log(`\npronto → ${path.resolve(OUT)}`);
})();
