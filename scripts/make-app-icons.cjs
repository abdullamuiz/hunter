// Renders the PWA / iOS icons from public/hp-logo.svg with the pre-installed Chromium.
// Usage: npm run app-icons
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const pub = path.join(__dirname, '..', 'public');
const svg = fs.readFileSync(path.join(pub, 'hp-logo.svg'), 'utf8');
const mark = svg.replace(/<rect[^>]*\/>/, ''); // the mark without its rounded tile
const BG = '#050c1a';

const jobs = [
  { file: 'icon-192.png', size: 192, html: (s) => `<img src="${uri(svg)}" width="${s}" height="${s}">` },
  { file: 'icon-512.png', size: 512, html: (s) => `<img src="${uri(svg)}" width="${s}" height="${s}">` },
  // Maskable and Apple icons: full-bleed background, mark inside the safe zone.
  { file: 'icon-maskable-512.png', size: 512, html: (s) => full(s, 0.72) },
  { file: 'apple-touch-icon.png', size: 180, html: (s) => full(s, 0.86) },
];

function uri(s) { return 'data:image/svg+xml;base64,' + Buffer.from(s).toString('base64'); }
function full(s, k) {
  const m = Math.round(s * k);
  return `<div style="width:${s}px;height:${s}px;background:${BG};display:grid;place-items:center"><img src="${uri(mark)}" width="${m}" height="${m}"></div>`;
}

(async () => {
  const browser = await chromium.launch();
  for (const j of jobs) {
    const page = await browser.newPage({ viewport: { width: j.size, height: j.size }, deviceScaleFactor: 1 });
    await page.setContent(`<body style="margin:0;background:transparent">${j.html(j.size)}</body>`);
    await page.screenshot({ path: path.join(pub, j.file), omitBackground: true });
    await page.close();
    console.log('wrote', j.file);
  }
  await browser.close();
})();
