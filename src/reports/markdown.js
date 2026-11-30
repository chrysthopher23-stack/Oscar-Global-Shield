const markdown = value => value.replace(/\s+/gu, ' ').replace(/[\\`*_{}\[\]<>&|!]/gu, '\\$&');
export function asMarkdown({ title, meta, sections }) {
  const list = rows => rows.map(row => `- ${row.map(({ text, href }) => href ? `[${markdown(text)}](<${href}>)` : markdown(text)).join('')}`);
  return [`# ${markdown(title)}`, '', ...list(meta), ...sections.flatMap(({ title, rows }) =>
    ['', `## ${markdown(title)}`, '', ...list(rows)]), ''].join('\n');
}
