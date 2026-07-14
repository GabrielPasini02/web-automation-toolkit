/**
 * md-para-pdf.js — transforma qualquer .md do projeto num PDF on-brand da Orbion.
 *
 * O Gabriel não lê markdown fora do VS Code. Todo documento novo (abordagem, plano,
 * playbook) precisa virar PDF pra ser útil. Este script tira o trabalho de montar
 * HTML à mão a cada vez.
 *
 *   node scripts/md-para-pdf.js <entrada.md> [saida.pdf]
 *
 * Sem saída, grava em saidas/pdf/<nome-do-md>.pdf.
 *
 * ⚠️ Rode SEMPRE de dentro da pasta do projeto — o node_modules (playwright, marked)
 *    mora na RAIZ, não em scripts/.
 */

const { marked } = require('marked');
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');
@page { size: A4; margin: 16mm 0 12mm; }
* { margin:0; padding:0; box-sizing:border-box; }
:root { --roxo:#7C3AED; --azul:#3B82F6; --lilas:#A78BFA; --tinta:#1A1A24;
        --suave:#6B6B7B; --linha:#E6E4F0; --box:#F6F4FF; }
html, body { background:#fff; }
body { font-family:'Inter',system-ui,sans-serif; color:var(--tinta); font-size:10pt;
       line-height:1.55; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
.topo { background:linear-gradient(120deg,#7C3AED 0%,#3B82F6 100%); color:#fff;
        padding:24px 40px 20px; margin-bottom:22px; display:flex;
        justify-content:space-between; align-items:flex-end; }
.marca { font-family:'Space Grotesk'; font-size:23pt; font-weight:700; letter-spacing:-.5px; }
.marca small { display:block; font-family:'Inter'; font-size:8.5pt; font-weight:500;
        opacity:.9; margin-top:3px; letter-spacing:0; }
.doc-tag { font-size:8.5pt; font-weight:600; letter-spacing:2px; text-transform:uppercase;
        border:1px solid rgba(255,255,255,.5); border-radius:6px; padding:6px 12px; }
.pg { padding:0 40px; }
h1,h2,h3,h4 { font-family:'Space Grotesk',sans-serif; page-break-after:avoid; }
h1 { font-size:17pt; color:var(--roxo); margin:22px 0 10px; padding-bottom:6px;
     border-bottom:2px solid var(--linha); }
h1:first-child { margin-top:0; }
h2 { font-size:14pt; color:var(--roxo); margin:20px 0 8px; padding-bottom:5px;
     border-bottom:1px solid var(--linha); }
h3 { font-size:11.5pt; margin:15px 0 5px; }
h4 { font-size:10pt; color:var(--suave); text-transform:uppercase; letter-spacing:1px; margin:12px 0 4px; }
p { margin-bottom:7px; }
strong { font-weight:700; }
a { color:var(--azul); text-decoration:none; }
ul, ol { margin:6px 0 10px 20px; }
li { margin-bottom:4px; }
ul li::marker { color:var(--lilas); }
blockquote { background:var(--box); border-left:4px solid var(--roxo); border-radius:7px;
     padding:11px 15px; margin:10px 0; font-size:9.5pt; page-break-inside:avoid; }
blockquote p:last-child { margin-bottom:0; }
pre { background:#FAFAFC; border:1px solid var(--linha); border-left:4px solid var(--azul);
     border-radius:7px; padding:13px 16px; margin:8px 0 12px; white-space:pre-wrap;
     page-break-inside:avoid; }
pre code { font-family:'JetBrains Mono',monospace; font-size:8.6pt; line-height:1.62;
     background:none; color:var(--tinta); padding:0; }
code { font-family:'JetBrains Mono',monospace; font-size:8.6pt; background:var(--box);
     color:var(--roxo); padding:1px 5px; border-radius:4px; }
table { width:100%; border-collapse:collapse; margin:10px 0 14px; font-size:9.5pt;
     page-break-inside:avoid; }
th { background:var(--box); color:var(--roxo); font-weight:700; text-align:left; padding:8px 11px;
     font-size:8.5pt; text-transform:uppercase; letter-spacing:.5px; border-bottom:2px solid var(--linha); }
td { padding:8px 11px; border-bottom:1px solid var(--linha); vertical-align:top; }
hr { border:none; border-top:1px solid var(--linha); margin:18px 0; }
img { max-width:100%; border-radius:7px; border:1px solid var(--linha); }
.rodape { margin-top:26px; background:linear-gradient(120deg,#7C3AED 0%,#3B82F6 100%);
     color:#fff; padding:11px 40px; font-size:8pt; display:flex; justify-content:space-between; }
.rodape span:last-child { opacity:.9; }
`;

(async () => {
  const input = process.argv[2];
  if (!input || !fs.existsSync(input)) {
    console.error('Uso: node scripts/md-para-pdf.js <entrada.md> [saida.pdf]');
    process.exit(1);
  }

  const nome = path.basename(input, '.md');
  const output = process.argv[3] || path.join('saidas', 'pdf', `${nome}.pdf`);
  fs.mkdirSync(path.dirname(output), { recursive: true });

  const md = fs.readFileSync(input, 'utf8');
  const corpo = marked.parse(md, { gfm: true, breaks: false });

  // Título do documento: o primeiro "# " do markdown, se houver.
  const h1 = md.match(/^#\s+(.+)$/m);
  const titulo = h1 ? h1[1].trim() : nome;

  const hoje = new Date().toLocaleDateString('pt-BR');

  const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8">
<title>${titulo} · Orbion</title><style>${CSS}</style></head><body>
<div class="topo">
  <div class="marca">Orbion<small>${titulo}</small></div>
  <div class="doc-tag">${hoje}</div>
</div>
<div class="pg">${corpo}</div>
<div class="rodape"><span>Orbion · coloque seu negócio em órbita</span><span>${nome}.md · ${hoje}</span></div>
</body></html>`;

  // O HTML temporário fica ao lado do PDF pra que caminhos relativos de imagem
  // dentro do markdown continuem resolvendo a partir da pasta de saída.
  const tmp = path.join(path.dirname(output), `.${nome}.tmp.html`);
  fs.writeFileSync(tmp, html, 'utf8');

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(pathToFileURL(path.resolve(tmp)).href, { waitUntil: 'load', timeout: 30000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    await page.emulateMedia({ media: 'print' });
    await page.pdf({
      path: output,
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: '0', right: '0', bottom: '0', left: '0' },
    });
  } finally {
    await browser.close();
    fs.unlinkSync(tmp);
  }

  console.log(`PDF gerado: ${output}  (${(fs.statSync(output).size / 1024).toFixed(0)} KB)`);
})();
