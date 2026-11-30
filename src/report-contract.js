// Reports from before the public schema was versioned use the same optional fields.
export const reportVersion = 1;

const fields = [
  'id', 'createdAt', 'status', 'progress', 'kind', 'locale', 'market', 'external', 'coverage',
  'events', 'companies', 'relationships', 'findings', 'businessContacts', 'contactCheck',
  'publisherDisclosure', 'registryRecords', 'commercial', 'translations', 'observations',
  'technical', 'engine', 'universal', 'universalHasModel', 'problem', 'cacheHit',
  'publicResearchCacheHit', 'memoryTags', 'businessIdentity', 'corporateDomains',
  'relationshipSubject', 'discrepancies', 'domainIdentity', 'intakeDecision', 'popularity', 'imageReview',
];
const sourceFields = ['id', 'url', 'domain', 'title', 'provider', 'group', 'excerpt'];

function select(record, keys) {
  return Object.fromEntries(keys.filter(key => Object.hasOwn(record, key)).map(key => [key, record[key]]));
}

export function safeSnapshot(run) {
  return { reportVersion, ...select(run, fields), sources: run.sources.map(source => select(source, sourceFields)) };
}
