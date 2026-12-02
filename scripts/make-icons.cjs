// Generates PWA icons from the emblem SVG using Playwright's Chromium (run once; output is committed).
// Usage: node scripts/make-icons.cjs
const { chromium } = require('playwright');
const { readFileSync } = require('fs');
const path = require('path');

const emblem = readFileSync(path.join(__dirname, '../public/emblem.svg'), 'utf8');
const html = (size, pad, round) => `<html><body style="margin:0;background:transparent">
<div style="width:${size}px;height:${size}px;display:grid;place-items:center;background:radial-gradient(circle at 50% 35%,#323b62,#232a47 70%);border-radius:${round ? size * 0.22 : 0}px">
<div style="width:${size - pad * 2}px;height:${size - pad * 2}px">${emblem.replace('<svg ', '<svg width="100%" height="100%" ')}</div></div></body></html>`;

(async () => {
  const b = await chromium.launch();
  const out = [
    ['icon-192.png', 192, 28, true], ['icon-512.png', 512, 72, true],
    ['icon-maskable-512.png', 512, 128, false], ['apple-touch-icon.png', 180, 26, false],
  ];
  for (const [name, size, pad, round] of out) {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.setContent(html(size, pad, round));
    await p.screenshot({ path: path.join(__dirname, '../public', name), omitBackground: true });
    await p.close();
  }
  await b.close();
  console.log('icons written');
})();
