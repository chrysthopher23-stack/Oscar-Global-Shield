import { textDirection } from '../../shared/languages.js';
import { readFile } from 'node:fs/promises';

let fonts;
async function pdfFonts() {
  fonts ??= Promise.all(['@fontsource-variable/noto-sans-devanagari', '@fontsource-variable/noto-sans-sc'].map(async name => {
    const location = import.meta.resolve(name);
    const css = await readFile(new URL(location), 'utf8');
    const files = [...new Set([...css.matchAll(/url\((\.\/files\/[^)]+\.woff2)\)/g)].map(match => match[1]))];
    const embedded = new Map(await Promise.all(files.map(async file =>
      [file, (await readFile(new URL(file, location))).toString('base64')])));
    return css.replace(/url\((\.\/files\/[^)]+\.woff2)\)/g, (_, file) => `url(data:font/woff2;base64,${embedded.get(file)})`);
  }));
  return (await fonts).join('\n');
}

const html = value => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
export async function asPdf({ title, meta, sections }, locale) {
  const [{ default: puppeteer }, styles] = await Promise.all([import('puppeteer'), pdfFonts()]);
  const paragraphs = rows => rows.map(row => `<p>${row.map(({ text, href }) =>
    href ? `<a href="${html(href)}">${html(text)}</a>` : html(text)).join('')}</p>`).join('');
  const pageContent = `<!doctype html><html lang="${locale}" dir="${textDirection(locale)}"><head><meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:">
    <title>${html(title)}</title><style>${styles}
    @page { size: A4; margin: 16mm 17mm 18mm; }
    body { margin: 0; color: #17293c; font: 10pt/1.42 Arial, 'Noto Sans Devanagari Variable', 'Noto Sans SC Variable', sans-serif; }
    h1 { font-size: 19pt; line-height: 1.25; margin: 0 0 10pt; border-bottom: 2px solid #ad822b; padding-bottom: 8pt; }
    h2 { color: #125967; font-size: 12pt; margin: 12pt 0 4pt; break-after: avoid; }
    p { margin: 0 0 4pt; overflow-wrap: anywhere; break-inside: avoid; }
    a { color: #125967; } .meta { color: #3d5266; }
    </style></head><body><h1>${html(title)}</h1><div class="meta">${paragraphs(meta)}</div>
    ${sections.map(({ title, rows }) => `<section><h2>${html(title)}</h2>${paragraphs(rows)}</section>`).join('')}</body></html>`;
  const browser = await puppeteer.launch({ args: ['--disable-background-networking'] });
  try {
    const page = await browser.newPage();
    await page.setJavaScriptEnabled(false);
    await page.setContent(pageContent, { waitUntil: 'load' });
    return await page.pdf({ printBackground: true, preferCSSPageSize: true });
  } finally { await browser.close(); }
}
