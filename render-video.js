// Renderiza um HTML animado (com window.seek(t)) em frames PNG deterministicos.
// Uso: node render-video.js <pasta-de-trabalho> [duracao_s] [fps]
// A pasta precisa conter o HTML (2o arg opcional muda o nome) e os assets.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const dir = process.argv[2];
  const duration = parseFloat(process.argv[3] || '12');
  const fps = parseInt(process.argv[4] || '30', 10);
  const htmlName = process.argv[5] || 'video-a.html';
  const W = parseInt(process.argv[6] || '1080', 10);
  const H = parseInt(process.argv[7] || '1350', 10);
  if (!dir) { console.error('faltou a pasta de trabalho'); process.exit(1); }

  const htmlFile = path.join(dir, htmlName);
  const framesDir = path.join(dir, 'frames');
  fs.rmSync(framesDir, { recursive: true, force: true });
  fs.mkdirSync(framesDir, { recursive: true });

  const total = Math.round(duration * fps);
  const fileUrl = 'file://' + htmlFile.replace(/\\/g, '/');
  console.log(`Renderizando ${total} frames @ ${fps}fps (${duration}s) de ${htmlName}`);

  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: W, height: H },
    deviceScaleFactor: 1,
  });
  await page.goto(fileUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__ready === true, { timeout: 15000 });
  // garante fontes + imagens carregadas antes de capturar
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(async () => {
    await Promise.all([...document.images].map(img =>
      img.complete ? Promise.resolve() : new Promise(r => { img.onload = img.onerror = r; })));
  });

  for (let i = 0; i < total; i++) {
    const t = i / fps;
    await page.evaluate(tt => window.seek(tt), t);
    const name = 'frame_' + String(i).padStart(4, '0') + '.png';
    await page.screenshot({
      path: path.join(framesDir, name),
      clip: { x: 0, y: 0, width: W, height: H },
      animations: 'disabled',
    });
    if (i % 30 === 0) process.stdout.write(`  ${i}/${total}\r`);
  }
  await browser.close();
  console.log(`\nOK: ${total} frames em ${framesDir}`);
})();
