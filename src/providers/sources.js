import { normalizedName, redact, safeWebUrl, sourceGroup } from '../safety.js';
import { contactExcerpt } from '../business.js';

export function addSources(existing, result, provider, contactGroup, limit = contactGroup ? 14 : 10, perGroup = limit > 14 ? 5 : 3, supplement = false) {
  const updated = [];
  const canonicalUrl = value => {
    const url = safeWebUrl(value);
    if (!url) return '';
    const host = url.hostname.replace(/^www\./iu, '');
    const path = url.pathname.replace(/\/+$/u, '') || '/';
    return `${host}${path}`;
  };
  for (const item of result.rows) {
    const url = safeWebUrl(item?.url);
    if (!url) continue;
    const key = canonicalUrl(url.href);
    const previous = existing.find(source => canonicalUrl(source.url) === key);
    if (previous ? !supplement : existing.length >= limit) continue;
    const group = sourceGroup(url);
    if (!previous && existing.filter(source => source.group === group).length >= perGroup) continue;
    const title = typeof item.title === 'string' ? redact(item.title).slice(0, 180) : url.hostname;
    const excerpt = item.snippet ?? item.description;
    const publicLinks = typeof excerpt === 'string' ? [...excerpt.slice(0, 3500)
      .matchAll(/\[([^\]\n]{3,100})\]\((https:\/\/[^\s)]+)\)/gu)].slice(0, 30).flatMap(([, label, address]) => {
      const target = safeWebUrl(address);
      return target && sourceGroup(target) === group && !new URL(address).search ?
        [{ url: target.href, label: redact(label) }] : [];
    }) : [];
    const text = typeof excerpt === 'string' ? excerpt.replace(/\*{0,2}\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)\*{0,2}/giu,
      (_, label, link) => {
        const host = safeWebUrl(link)?.hostname;
        return host && !label.toLowerCase().includes(host) ? `${label} (${host})` : label;
      }) : '';
    const publicExcerpt = redact(text).slice(0, 3200);
    const publishedContacts = group === contactGroup && typeof excerpt === 'string' ? contactExcerpt(excerpt) : '';
    if (previous) {
      const known = normalizedName(`${previous.excerpt} ${previous.pageText ?? ''}`);
      const extra = publicExcerpt.split(/\n+/u).filter(line => {
        const key = normalizedName(line);
        return key.length >= 12 && !known.includes(key);
      }).join('\n').slice(0, 798);
      if (extra) {
        previous.excerpt = [previous.excerpt, extra].filter(Boolean).join('\n\n');
        updated.push(previous);
      }
      if (publishedContacts) {
        const knownContacts = new Set(previous.contactExcerpt?.split('\n').map(normalizedName));
        const newContacts = publishedContacts.split('\n').filter(line => normalizedName(line) && !knownContacts.has(normalizedName(line)));
        if (newContacts.length) {
          previous.contactExcerpt = [previous.contactExcerpt, ...newContacts].filter(Boolean).join('\n').slice(0, 12_000);
          if (!updated.includes(previous)) updated.push(previous);
        }
      }
      const newLinks = publicLinks.filter(link => !previous.publicLinks?.some(known => known.url === link.url));
      if (newLinks.length) {
        previous.publicLinks = [...(previous.publicLinks ?? []), ...newLinks].slice(0, 30);
        if (!updated.includes(previous)) updated.push(previous);
      }
      continue;
    }
    existing.push({
      id: `S${existing.length + 1}`, title, url: url.href, domain: url.hostname, group,
      excerpt: publicExcerpt, provider, ...(publicLinks.length ? { publicLinks } : {}),
      ...(publishedContacts ? { contactExcerpt: publishedContacts } : {}),
    });
  }
  return updated;
}
