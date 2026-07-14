# Web Automation Toolkit

Scripts de automação em **Node.js + Playwright** que uso na linha de produção da [Orbion](https://orbion-ia.vercel.app). Cada um resolve um gargalo real que aparecia toda semana.

---

## Os scripts

### `md-para-pdf.js`
Converte qualquer arquivo Markdown em **PDF com a identidade visual da marca**, em um comando.

```bash
node md-para-pdf.js documento.md "saida/Documento.pdf"
```

### `html-para-pdf.js`
Renderiza um HTML em PDF via Playwright. Usado pra gerar contrato/termo de serviço on-brand pronto pra mandar pro cliente.

### `render-video.js`
Renderiza um **HTML animado em vídeo MP4**. O HTML expõe uma função `window.seek(t)`; o script captura frame a frame com Playwright e o **ffmpeg** monta o vídeo.

Não é IA de vídeo — é motion graphics renderizado de verdade, com controle total do frame. Gera criativo de anúncio em 1080×1350 (feed) e 1080×1920 (Reels).

### `print-portfolio.js`
Abre todos os sites publicados, tira print em 16:9 e da página inteira, e monta a pasta de portfólio. O que era meia hora de print manual virou um comando.

### `preparar-foto-perfil.js`
Conserta foto que a plataforma recusa: corta em quadrado, redimensiona e exporta JPEG leve.

## Stack

`Node.js` · `Playwright` · `ffmpeg` · `marked`

## Instalação

```bash
npm install playwright marked
npx playwright install chromium
```
