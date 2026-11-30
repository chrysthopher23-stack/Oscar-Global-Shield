export const $ = id => document.getElementById(id);
export function element(tag, text, className) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
}

export function pill(text, style) { return element('span', text, `pill ${style || ''}`); }

export function icon(name) {
  const image = element('span', undefined, 'icon');
  image.dataset.icon = name;
  image.setAttribute('aria-hidden', 'true');
  return image;
}

export function listEntry(list, title, subtitle) {
  const entry = element('li');
  entry.append(element('strong', title));
  if (subtitle) entry.append(element('span', subtitle, 'muted'));
  list.append(entry);
  return entry;
}
export function sourceLink(source, label = source.title || source.domain) {
  const link = element('a', label, 'source-link');
  link.href = source.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  const arrow = element('span', '\u202f↗', 'external-arrow');
  arrow.setAttribute('aria-hidden', 'true');
  link.append(arrow);
  return link;
}
