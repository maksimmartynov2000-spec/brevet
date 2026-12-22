// Рисует значки приложения из одного SVG: icon-512-v2.png, icon-192-v2.png, apple-touch-icon-v2.png
// и icon-maskable-512-v2.png (рисунок в «безопасной зоне» — Android обрезает такой значок кругом или скруглённым квадратом).
// Запуск: node tools/icons.js   (нужен Playwright). Значки лежат в репозитории; перерисовывать — только если меняется рисунок.
// Рисунок «Корень» (решение владельца от 22.12.2026): янтарный знак корня над кремовой «B» (шрифт Lora из src/vendor/fonts.css) на тёмно-синем.
// Тот же рисунок — LOGO в src/js/80-views.js. Меняется рисунок — дать файлам новые имена (-v3 и т. д.)
// здесь, в manifest.webmanifest, src/page.html, src/js/93-splash.js, sw.js, tools/check.js и tests/pdf.js и поднять номер CACHE в sw.js:
// Chrome на Android обновляет иконку установленного приложения, только если изменился адрес файла.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const FONT = fs.readFileSync(path.join(ROOT, 'src', 'vendor', 'fonts.css'), 'utf8');
const svg = (scale) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <rect width="120" height="120" fill="#1F3558"/><path d="M0 0H120V46C80 58 40 58 0 46Z" fill="#294672"/>
  <g transform="translate(60 60) scale(${scale}) translate(-60 -60)">
    <path d="M16 67L27 60L42 96L56 25H106" fill="none" stroke="#E3A94B" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="79" y="95" text-anchor="middle" font-family="Lora B" font-weight="600" font-size="72" fill="#FBFAF7">B</text>
  </g>
</svg>`;

(async () => {
  const browser = await chromium.launch();
  for (const [name, size, scale] of [['icon-512-v2.png', 512, 1], ['icon-192-v2.png', 192, 1], ['apple-touch-icon-v2.png', 180, 1], ['icon-maskable-512-v2.png', 512, 0.8]]) {
    const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    await page.setContent(`<style>${FONT}html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg(scale)}`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(ROOT, name), clip: { x: 0, y: 0, width: size, height: size } });
    await page.close();
    console.log('  ✓ ' + name);
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
