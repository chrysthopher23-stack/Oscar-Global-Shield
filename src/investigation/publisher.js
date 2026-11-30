import { getPublisherSource } from '../checklist.js';
import { normalizedName, sourceGroup } from '../safety.js';
import { institutionalContactPath } from './case-input.js';

export function publisherFor(sources, target, run) {
  if (target.contactGroup) {
    const institutional = sources.find(source => source.group === target.contactGroup &&
      (source.provider === 'Keenable' || source.provider === 'akta.pro' && source.pageText) &&
      source.url.startsWith('https://') && institutionalContactPath.test(new URL(source.url).pathname));
    if (institutional) return institutional;
  }
  const organization = target.organization;
  if (organization) {
    const identity = normalizedName(organization);
    const registrable = input => input && sourceGroup(new URL(`https://${input}`));
    const candidate = run.companies.find(item => normalizedName(item.name) === identity && item.domain);
    if (candidate) return getPublisherSource(sources, candidate.domain, organization) ??
      sources.find(row => row.group === registrable(candidate.domain));
    const exact = sources.filter(source => source.group !== 'rdap' && source.group !== 'threatProvider' &&
      normalizedName(source.group.split('.')[0]).replaceAll(' ', '') === identity.replaceAll(' ', ''));
    if (new Set(exact.map(row => row.group)).size === 1) return exact[0];
  }
  return null;
}
