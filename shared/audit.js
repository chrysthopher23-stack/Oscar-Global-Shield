export function auditRows(events, status) {
  const rows = [];
  const attempts = new Map();
  for (const [index, entry] of events.entries()) {
    if (!entry.provider) continue;
    const id = entry.call?.id;
    if (!id) {
      rows.push({ key: `old-${index}`, entry, outcome: entry, status: entry.event });
    } else if (entry.event === 'request') {
      const row = { key: String(id), entry, status: status === 'running' ? 'running' : status === 'completed' ? 'auditNoResponse' : status };
      rows.push(row);
      attempts.set(id, row);
    } else {
      const row = attempts.get(id);
      if (row) {
        row.outcome = entry;
        row.status = entry.event;
      }
    }
  }
  return rows;
}

export function auditUsage(events) {
  const attempts = events.filter(entry => entry.provider && entry.event === 'request').length;
  const responses = events.filter(entry => entry.provider && entry.event === 'response');
  const sum = key => {
    const values = responses.map(entry => entry.usage?.[key]).filter(Number.isFinite);
    return values.length ? values.reduce((total, value) => total + value, 0) : null;
  };
  return { attempts, costUsd: sum('costUsd'), credits: sum('credits'),
    inputTokens: sum('inputTokens'), outputTokens: sum('outputTokens'), thinkingTokens: sum('thinkingTokens'),
    partialCost: responses.some(entry => !Number.isFinite(entry.usage?.costUsd)),
  };
}

export function auditFields(run, { entry, outcome }) {
  const { query, excluded, checkRefs, sourceRefs } = entry.call ?? {};
  const urls = outcome?.call?.urls ?? [];
  const returnedRefs = outcome?.event === 'response' ? outcome.usage?.sourceRefs ?? [] : [];
  const relevant = new Set([...run.findings, ...run.relationships, ...(run.registryRecords ?? []),
    ...(run.businessContacts ?? []), ...Object.values(run.commercial), run.publisherDisclosure].flatMap(row =>
    row ? [...(row.citations ?? []), row.sourceId, row.answerSourceId] : []).filter(Boolean));
  const sources = run.sources.filter(source => relevant.has(source.id) &&
    (urls.includes(source.url) || returnedRefs.includes(source.id) || sourceRefs?.includes(source.id)));
  const checks = refs => (refs ?? []).map(id => {
    const finding = run.findings.find(row => row.checkId === id);
    return finding ? `${id} · ${finding.claim}` : id;
  });
  return [
    ['auditQuery', query ? [query] : []],
    ['auditExcluded', excluded ?? []],
    ['auditCheckRefs', checks(checkRefs)],
    ['auditReturnedChecks', outcome?.call?.findingRefs ?? []],
    ['auditSentSources', sourceRefs ?? (entry.event === 'request' ? entry.usage?.sourceRefs ?? [] : [])],
    ['auditReturned', urls],
    ['auditReadSources', returnedRefs],
    ['auditCited', sources.map(source => `${source.id} · ${source.title || source.domain}`)],
  ].filter(([, values]) => values.length);
}
