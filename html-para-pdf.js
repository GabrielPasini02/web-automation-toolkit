// Converte um arquivo HTML em PDF usando Playwright (Chromium headless).
// Reutilizável pra qualquer documento on-brand da Orbion (termo, proposta, relatório).
//
// Uso:
//   node html-para-pdf.js <entrada.html> <saida.pdf> [formato]
//   formato: A4 (padrão) | Letter | etc.
//
// O CSS manda: use @page no HTML pra tamanho/margem. printBackground vem ligado
// (pra sair o degradê do cabeçalho). pathToFileURL cuida do acento no caminho.
const { chromium } = require('playwright');
const path = require('path');
const { pathToFileURL } = require('url');

(async () => {
  const input = process.argv[2];
  const output = process.argv[3];
  const format = process.argv[4] || 'A4';
  if (!input || !output) {
    console.error('Uso: node html-para-pdf.js <entrada.html> <saida.pdf> [formato]');
    process.exit(1);
  }
  const fileUrl = pathToFileURL(path.resolve(input)).href;
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(fileUrl, { waitUntil: 'load', timeout: 30000 });
    // esperar as fontes (Space Grotesk / Inter) carregarem antes de imprimir
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    await page.emulateMedia({ media: 'print' });
    await page.pdf({
      path: output,
      format,
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: '0', right: '0', bottom: '0', left: '0' },
    });
    console.log('PDF gerado: ' + output);
  } finally {
    await browser.close();
  }
})();
