import { textDirection } from '../../shared/languages.js';
export async function asWord({ title, meta, sections }, locale) {
  const { Document, ExternalHyperlink, HeadingLevel, Packer, Paragraph, TextRun } = await import('docx');
  const bidi = textDirection(locale) === 'rtl' ? { bidirectional: true } : {};
  const paragraph = row => new Paragraph({ ...bidi, children: row.map(({ text, href }) => href ? new ExternalHyperlink({
    link: href, children: [new TextRun({ text, style: 'Hyperlink' })],
  }) : new TextRun({ text })) });
  const heading = (text, level) => new Paragraph({ ...bidi, text, heading: level });
  return Packer.toBuffer(new Document({
    creator: 'Oscar Hive', title,
    styles: { default: { document: { run: { size: 22, color: '17293C' }, paragraph: { spacing: { after: 100 } } } } },
    sections: [{ children: [heading(title, HeadingLevel.TITLE), ...meta.map(paragraph), ...sections.flatMap(({ title, rows }) =>
      [heading(title, HeadingLevel.HEADING_1), ...rows.map(paragraph)])] }],
  }));
}
