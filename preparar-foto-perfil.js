/**
 * preparar-foto-perfil.js — conserta foto que não sobe em plataforma (Workana, 99Freelas, LinkedIn).
 *
 * Upload de foto costuma falhar calado por 3 motivos: arquivo grande demais, formato
 * que a plataforma não aceita bem (PNG pesado, HEIC), ou dimensão gigante.
 * Este script resolve os três: corta no centro em quadrado, redimensiona e exporta
 * JPEG leve. Usa o Chromium do Playwright (já instalado), sem dependência nova.
 *
 *   node scripts/preparar-foto-perfil.js <entrada> [saida.jpg] [tamanho]
 */

const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

(async () => {
  const input = process.argv[2];
  const output = process.argv[3] || path.join(path.dirname(input), 'foto-perfil.jpg');
  const size = Number(process.argv[4] || 500);

  if (!input || !fs.existsSync(input)) {
    console.error('Arquivo não encontrado:', input);
    process.exit(1);
  }

  const browser = await chromium.launch();
  const page = await browser.newPage();

  // Passar a imagem como data URL, não como file://. A partir de about:blank o
  // Chromium bloqueia leitura de file:// por origem, e o canvas falha em decodificar.
  const ext = path.extname(input).toLowerCase().replace('.', '') || 'png';
  const mime = ext === 'jpg' ? 'jpeg' : ext;
  const dataIn = `data:image/${mime};base64,${fs.readFileSync(path.resolve(input)).toString('base64')}`;

  const result = await page.evaluate(
    async ({ url, size }) => {
      const img = new Image();
      img.src = url;
      await new Promise((res, rej) => {
        img.onload = res;
        img.onerror = () => rej(new Error('não consegui decodificar a imagem'));
      });

      const w = img.naturalWidth;
      const h = img.naturalHeight;

      // Corte quadrado a partir do centro (foto de perfil é sempre redonda/quadrada)
      const lado = Math.min(w, h);
      const sx = (w - lado) / 2;
      const sy = (h - lado) / 2;

      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.fillStyle = '#fff'; // PNG com transparência vira fundo branco, não preto
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, sx, sy, lado, lado, 0, 0, size, size);

      // Baixa a qualidade até caber com folga no limite das plataformas
      let q = 0.92;
      let dataUrl = canvas.toDataURL('image/jpeg', q);
      while (dataUrl.length > 700 * 1024 && q > 0.5) {
        q -= 0.07;
        dataUrl = canvas.toDataURL('image/jpeg', q);
      }

      return { dataUrl, w, h, q };
    },
    { url: dataIn, size }
  );

  const base64 = result.dataUrl.split(',')[1];
  fs.writeFileSync(output, Buffer.from(base64, 'base64'));
  await browser.close();

  const kbAntes = (fs.statSync(input).size / 1024).toFixed(0);
  const kbDepois = (fs.statSync(output).size / 1024).toFixed(0);

  console.log(`origem : ${path.basename(input)}  ${result.w}x${result.h}  ${kbAntes} KB`);
  console.log(`saida  : ${output}  ${size}x${size}  ${kbDepois} KB  (JPEG q=${result.q.toFixed(2)})`);
})();
