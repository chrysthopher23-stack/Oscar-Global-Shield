import { send, jsonBody } from './json.js';
import { cancelRun, safeSnapshot, startRun, translateFindings, validate } from '../investigation.js';
import { validateMemory } from '../investigation/case-input.js';
import { exportReport, reportTypes } from '../reports.js';
import { extractDocuments, validBinaryDocuments } from '../documents.js';
import { attachmentLimit, imageByteLimit } from '../../shared/intake.js';

export function createCaseRoutes({ cases, sessions, history, providers }) {
  let activePdfExports = 0;
  const parsingDocuments = new Set();
  return async function handleCases(request, response, { pathname, searchParams }, owner, now) {
    if (request.method === 'GET' && pathname === '/api/cases') {
      const reports = new Map(history.list(owner).map(row => [row.id, row]));
      for (const { id, owner: caseOwner, status, kind, createdAt, coverage } of cases.values()) {
        if (caseOwner === owner) reports.set(id, { id, status, kind, createdAt, coverage });
      }
      return send(response, 200, [...reports.values()].sort((left, right) => right.createdAt - left.createdAt));
    }
    if (request.method === 'POST' && pathname === '/api/cases') {
      const session = sessions.get(owner);
      const active = [...cases.values()].filter(run => run.status === 'running');
      session.starts = session.starts.filter(timestamp => now - timestamp < 60_000);
      if (active.some(run => run.owner === owner) || active.length >= 8 || session.starts.length >= 4 || cases.size >= 400) {
        return send(response, 429, { error: 'capacity' });
      }
      const payload = await jsonBody(request, Math.ceil(imageByteLimit / 3) * 4 * attachmentLimit + 65_536);
      if (!payload || typeof payload.content !== 'string' || !Array.isArray(payload.documents ?? []) || !Array.isArray(payload.images ?? [])) {
        return send(response, 400, { error: 'invalid' });
      }
      const files = payload.files ?? [];
      const otherAttachments = (payload.documents?.length ?? 0) + (payload.images?.length ?? 0);
      if (!validBinaryDocuments(files, otherAttachments)) return send(response, 400, { error: 'invalid' });
      if (files.length) {
        if (parsingDocuments.size >= 2 || parsingDocuments.has(owner)) return send(response, 429, { error: 'capacity' });
        parsingDocuments.add(owner);
        try { payload.documents = [...(payload.documents ?? []), ...await extractDocuments(files)]; }
        catch { return send(response, 422, { error: 'documentUnreadable' }); }
        finally { parsingDocuments.delete(owner); }
      }
      const input = validate(payload);
      if (!input) return send(response, 400, { error: 'invalid' });
      if (input.images.length && !providers.gemini) return send(response, 422, { error: 'imageUnavailable' });
      // Recheck after reading the request body so concurrent starts cannot bypass the cap.
      const busy = [...cases.values()].filter(run => run.status === 'running');
      if (busy.some(run => run.owner === owner) || busy.length >= 8 || session.starts.length >= 4 || cases.size >= 400) {
        return send(response, 429, { error: 'capacity' });
      }
      session.starts.push(now);
      input.memoryFacts = validateMemory(payload.memoryFacts);
      const run = startRun(owner, input, providers, completed => history.save(completed));
      cases.set(run.id, run);
      return send(response, 202, safeSnapshot(run));
    }
    const match = pathname.match(/^\/api\/cases\/([\da-f-]{36})(\/translation|\/export\/(md|pdf|docx))?$/);
    const run = match ? cases.get(match[1]) ?? history.get(owner, match[1]) : undefined;
    if (run?.owner !== owner) return send(response, 404, { error: 'notFound' });
    const format = match[3];
    if (format && request.method === 'GET') {
      if (run.status === 'running') return send(response, 409, { error: 'invalid' });
      const isPdf = format === 'pdf';
      if (isPdf && activePdfExports >= 2) return send(response, 429, { error: 'capacity' });
      if (isPdf) activePdfExports++;
      try {
        const data = await exportReport(run, format, searchParams.get('locale'));
        response.writeHead(200, {
          'content-type': reportTypes[format], 'cache-control': 'no-store',
          'content-disposition': `attachment; filename="soteria-${run.id}.${format}"`,
        });
        return response.end(data);
      } finally {
        if (isPdf) activePdfExports--;
      }
    }
    if (match[2] === '/translation' && request.method === 'POST') {
      const content = await jsonBody(request);
      const findings = await translateFindings(run, content?.locale, providers.gemini);
      if (findings === null) return send(response, 422, { error: 'invalid' });
      history.save(run);
      return send(response, 200, safeSnapshot(run));
    }
    if (match[2]) return send(response, 405, { error: 'method' });
    if (request.method === 'GET') return send(response, 200, safeSnapshot(run));
    if (request.method === 'DELETE') { cancelRun(run); history.save(run); return send(response, 200, safeSnapshot(run)); }
    return send(response, 405, { error: 'method' });
  };
}
