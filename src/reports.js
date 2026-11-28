import { readFile } from 'node:fs/promises';
import { dictionaries, formatUsage, milestones } from '../public/i18n.js';
import { recommendationKeys, websiteVerdict } from '../public/recommendations.js';

export const reportTypes = Object.freeze({
  md: 'text/markdown; charset=utf-8',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pdf: 'application/pdf',
});

function makeReport(run, locale) {
  const labels = dictionaries[locale];
  const t = key => labels[key] ?? key;
  const clock = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'long', timeZone: 'UTC' });
  const date = at => clock.format(new Date(at));
  const line = (...pieces) => pieces.filter(Boolean).map(piece => typeof piece === 'string' ? { text: piece } : piece);
  const section = (key, rows) => ({ title: t(key), rows });
  const sourceById = new Map(run.sources.map(source => [source.id, source]));
  const link = (source, text = source.title || source.domain) => ({ text, href: source.url });
  const citations = ids => (ids ?? []).flatMap(id => {
    const source = sourceById.get(id);
    return source ? [line(`${t('sources')} · `, link(source))] : [];
  });
  const findings = run.translations[locale] ?? run.findings;
  const localClaims = run.coverage === 'reviewComplete' ? [] : run.observations.claimExcerpts ?? [];
  const checks = findings.length ? findings.flatMap(row => [
    line(`${t(row.status)} · ${row.claim}`), line(row.explanation), ...citations(row.citations),
  ]) : localClaims.map(claim => line(`${t('unconfirmed')} · ${claim}`));
  if (findings.length && locale !== run.locale && !run.translations[locale]) checks.unshift(line(t('otherLanguage')));
  if (localClaims.length && !findings.length && run.external) checks.push(line(t('claimPending')));
  const signals = run.observations.signals.map(({ type, excerpt }) => line(`${t(type)} · ${excerpt}`));
  if (run.observations.actions.length) signals.push(line(`${t('requestedActions')} · ${run.observations.actions.map(t).join(', ')}`));
  const relationships = run.relationships.flatMap(row => [
    line([row.name, row.domain, t(row.status === 'confirmed' ? 'confirmedRelation' : row.status)].filter(Boolean).join(' · ')),
    ...citations(row.citations),
  ]);
  if (run.relationships.some(row => row.citations.length)) relationships.push(line(t('publishedMeaning')));
  if (run.publisherDisclosure) {
    relationships.push(line(t('publisherAffiliation')), line(run.publisherDisclosure.quote), ...citations([run.publisherDisclosure.sourceId]));
  }
  const commercial = Object.entries(run.commercial).flatMap(([topic, row]) => [
    line(`${t(topic)} · ${t(row.answer)}`), ...(row.reason ? [line(t(row.reason))] : []), ...citations(row.citations),
  ]);
  const timeline = run.events.filter(({ provider, event }) => !provider && Object.hasOwn(milestones, event));
  const calls = run.events.filter(({ provider }) => provider);
  const sections = [
    ...(run.imageReview ? [section('imagesRead', [line(locale === run.locale ? run.imageReview : t('otherLanguage'))])] : []),
    section('findings', checks.length ? checks : [line(t('noFindings'))]),
    section('signals', signals.length ? signals : [line(t('noSignals'))]),
    section('relationshipMap', relationships.length ? relationships : [line(t('noRelations'))]),
    ...(run.registryRecords?.length ? [section('companyRegistry', run.registryRecords.flatMap(({ name, number, status, sourceId }) =>
      [line([name, number, status, 'Companies House via FileClerk'].filter(Boolean).join(' · ')), ...citations([sourceId])]))] : []),
    section('commercial', commercial),
    section('recommendations', recommendationKeys(run).map(key => line(t(key)))),
    section('businessContacts', run.businessContacts?.length ? run.businessContacts.flatMap(({ kind, label, value, sourceId }) =>
      [line([t(kind), label, value].filter(Boolean).join(' · ')), ...citations([sourceId])]) :
      [line(t(run.contactCheck === false ? 'businessContactsNotChecked' : 'noBusinessContacts'))]),
    section('sources', run.sources.length ? run.sources.map(source => line(link(source), ` · ${source.domain} · ${source.provider}`)) : [line(t('noSources'))]),
    section('timelineReport', timeline.map(({ at, event }) => line(`${date(at)} · ${t(milestones[event])}`))),
  ];
  if (run.checklist?.length) sections.push(section('checklist', run.checklist.map(({label, state, count}) =>
    line([t(label), t(state === 'stagePartial' ? 'checklistPartial' : state), count].filter(Boolean).join(' · ')))));
  if (calls.length) sections.push(section('technical', calls.map(({ at, event, provider, usage }) =>
    line([date(at), t(event), provider, ...formatUsage(usage, locale)].join(' · ')))));
  return {
    title: `Oscar Global Shield · ${t('auditTitle')}`,
    meta: [line(`${t('case')} · ${run.id}`), line(date(run.createdAt)), line(t(`${run.kind}Report`)),
      ...(run.observations.senderDomain ? [line(`${t('senderObserved')} · ${run.observations.senderDomain}`)] : []),
      line(t(run.status === 'completed' ? run.coverage : run.status)),
      ...(run.status === 'completed' ? [line(t(websiteVerdict(run) || (run.observations.signals.length ? 'pressure' : 'inconclusive')))] : []),
      ...(run.external ? [] : [line(t('lookupWasOff'))])],
    sections,
  };
}

const markdown = value => value.replace(/\s+/gu, ' ').replace(/[\\`*_{}\[\]<>&|!]/gu, '\\$&');
function asMarkdown({ title, meta, sections }) {
  const list = rows => rows.map(row => `- ${row.map(({ text, href }) => href ? `[${markdown(text)}](<${href}>)` : markdown(text)).join('')}`);
  return [`# ${markdown(title)}`, '', ...list(meta), ...sections.flatMap(({ title, rows }) =>
    ['', `## ${markdown(title)}`, '', ...list(rows)]), ''].join('\n');
}

async function asWord({ title, meta, sections }) {
  const { Document, ExternalHyperlink, HeadingLevel, Packer, Paragraph, TextRun } = await import('docx');
  const paragraph = row => new Paragraph({ children: row.map(({ text, href }) => href ? new ExternalHyperlink({
    link: href, children: [new TextRun({ text, style: 'Hyperlink' })],
  }) : new TextRun({ text })) });
  const heading = (text, level) => new Paragraph({ text, heading: level });
  return Packer.toBuffer(new Document({
    creator: 'Oscar Hive', title,
    styles: { default: { document: { run: { size: 22, color: '17293C' }, paragraph: { spacing: { after: 100 } } } } },
    sections: [{ children: [heading(title, HeadingLevel.TITLE), ...meta.map(paragraph), ...sections.flatMap(({ title, rows }) =>
      [heading(title, HeadingLevel.HEADING_1), ...rows.map(paragraph)])] }],
  }));
}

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
async function asPdf({ title, meta, sections }, locale) {
  const [{ default: puppeteer }, styles] = await Promise.all([import('puppeteer'), pdfFonts()]);
  const paragraphs = rows => rows.map(row => `<p>${row.map(({ text, href }) =>
    href ? `<a href="${html(href)}">${html(text)}</a>` : html(text)).join('')}</p>`).join('');
  const pageContent = `<!doctype html><html lang="${locale}"><head><meta charset="utf-8">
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

export function exportReport(run, format, requestedLocale) {
  const locale = Object.hasOwn(dictionaries, requestedLocale) ? requestedLocale : run.locale;
  const report = makeReport(run, locale);
  if (format === 'pdf') return asPdf(report, locale);
  if (format === 'docx') return asWord(report);
  return asMarkdown(report);
}
