#!/usr/bin/env node
/** Verify every public operation and option at Axios's prepared-request boundary.
 * Input is an OpenAPI JSON file. No request leaves this process.
 * Build first, then: node scripts/check-openapi-parity.cjs /tmp/openapi.json
 */
const fs = require('fs');
const assert = require('assert/strict');
const { OathNetClient } = require('../dist/src');
const specPath = process.argv[2];
if (!specPath) throw new Error('Pass the path to an OpenAPI JSON document');
const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const handlers = {
  initSearchSession: (c, p, b) => c.search.initSession(b.query, b),
  searchBreach: (c, p) => c.search.breach(p.q, p),
  searchStealerOriginal: (c, p) => c.search.stealer(p.q, p),
  searchStealerV2: (c, p) => c.stealer.searchStealerV2(p),
  searchStealerV2Post: (c, p, b) => c.stealer.searchPost(b),
  extractSubdomainV2: (c, p) => c.stealer.subdomain(p.domain, p),
  investigateStealerV2: (c, p) => c.stealer.investigateStealerV2(p),
  investigateStealerV2Post: (c, p, b) => c.stealer.investigatePost(b),
  getPhonebookV2: (c, p) => c.stealer.phonebook(p),
  searchBreachV2: (c, p) => c.breach.searchBreachV2(p),
  searchBreachV2Post: (c, p, b) => c.breach.searchPost(b),
  autocompleteBreachValuesV2: (c, p) => c.breach.autocompleteValues(p),
  autocompleteBreachDBNamesV2: (c, p) => c.breach.autocompleteDBNames(p),
  autocompleteBreachFieldsV2: (c, p) => c.breach.autocompleteFields(p.field, p),
  createAIFilterV2: (c, p, b) => c.breach.createAIFilter(b),
  getAIFilterContextV2: (c, p, b, ids) => c.breach.getAIFilterContext(ids.filter_id),
  searchVictimsV2: (c, p) => c.victims.searchVictimsV2(p),
  searchVictimsV2Post: (c, p, b) => c.victims.searchPost(b),
  searchFilesMetadataV2: (c, p) => c.fileSearch.searchMetadata(p),
  searchFilesMetadataV2Post: (c, p, b) => c.fileSearch.searchMetadataPost(b),
  searchVictimPropertiesV2: (c, p) => c.victims.searchProperties(p),
  searchVictimPropertiesV2Post: (c, p, b) => c.victims.searchPropertiesPost(b),
  getVictimPropertiesV2: (c, p, b, ids) => c.victims.getProperties(ids.log_id, p),
  getVictimSummaryV2: (c, p, b, ids) => c.victims.getSummary(ids.log_id, p.search_id),
  getVictimCookiesV2: (c, p, b, ids) => c.victims.getCookies(ids.log_id, p),
  inspectVictimCookieDomainV2: (c, p, b, ids) => c.victims.inspectCookieDomain(ids.log_id, p.domain, p),
  getVictimManifestV2: (c, p, b, ids) => c.victims.getManifest(ids.log_id, p),
  getVictimFileV2: (c, p, b, ids) => c.victims.getFile(ids.log_id, ids.file_id, p),
  downloadVictimArchiveV2: (c, p, b, ids) => c.victims.downloadArchive(ids.log_id, undefined, p),
  createFileSearchV2: (c, p, b) => c.fileSearch.create(b.expression, b),
  getFileSearchV2: (c, p, b, ids) => c.fileSearch.getStatus(ids.job_id),
  createBulkSearchV2: (c, p, b) => c.bulkSearch.create(b),
  listBulkSearchV2: (c, p) => c.bulkSearch.list(p),
  getBulkSearchV2: (c, p, b, ids) => c.bulkSearch.get(ids.job_id),
  downloadBulkSearchV2: (c, p, b, ids) => c.bulkSearch.download(ids.job_id),
  createExportV2: (c, p, b) => c.exports.create(b),
  listExportsV2: (c, p) => c.exports.list(p),
  getExportV2: (c, p, b, ids) => c.exports.getStatus(ids.job_id),
  downloadExportV2: (c, p, b, ids) => c.exports.download(ids.job_id),
  getScannerQuota: c => c.scanners.getQuota(),
  listScanners: (c, p) => c.scanners.list(p),
  createScanner: (c, p, b) => c.scanners.create(b),
  getScanner: (c, p, b, ids) => c.scanners.get(ids.scanner_uid),
  updateScanner: (c, p, b, ids) => c.scanners.update(ids.scanner_uid, b),
  deleteScanner: (c, p, b, ids) => c.scanners.delete(ids.scanner_uid),
  testDraftScannerDelivery: (c, p, b) => c.scanners.testDelivery(b),
  testScannerNotification: (c, p, b, ids) => c.scanners.testNotification(ids.scanner_uid),
  getScannerWebhookSecurity: (c, p, b, ids) => c.scanners.getWebhookSecurity(ids.scanner_uid),
  rotateScannerWebhookSecret: (c, p, b, ids) => c.scanners.rotateWebhookSecret(ids.scanner_uid),
  pauseScanner: (c, p, b, ids) => c.scanners.pause(ids.scanner_uid),
  resumeScanner: (c, p, b, ids) => c.scanners.resume(ids.scanner_uid),
  triggerScanner: (c, p, b, ids) => c.scanners.trigger(ids.scanner_uid),
  listScannerRuns: (c, p, b, ids) => c.scanners.listRuns(ids.scanner_uid, p),
  getScannerRun: (c, p, b, ids) => c.scanners.getRun(ids.scanner_uid, ids.run_uid),
  ipInfo: (c, p) => c.osint.ipInfo(p.ip, p),
  steamLookup: (c, p) => c.osint.steam(p.steam_id, p),
  xboxLookup: (c, p) => c.osint.xbox(p.xbl_id, p),
  discordUserinfo: (c, p) => c.osint.discordUserinfo(p.discord_id, p),
  discordUsernameHistory: (c, p) => c.osint.discordUsernameHistory(p.discord_id, p),
  robloxUserinfo: (c, p) => c.osint.robloxUserinfo(p),
  holehe: (c, p) => c.osint.holehe(p.email, p),
  ghunt: (c, p) => c.osint.ghunt(p.email, p),
  extractSubdomain: (c, p) => c.osint.extractSubdomain(p.domain, p),
  dbnameAutocomplete: (c, p) => c.utility.dbnameAutocomplete(p.q),
  minecraftHistory: (c, p) => c.osint.minecraftHistory(p.username),
  enrichIdentity: (c, p) => c.osint.enrich(p),
  enrichIdentityPost: (c, p, b) => c.osint.enrichPost(b),
  listScannerDestinations: c => c.scanners.listDestinations(),
  createScannerDestination: (c, p, b) => c.scanners.createDestination(b),
  deleteScannerDestination: (c, p, b, ids) => c.scanners.deleteDestination(ids.destination_uid),
};
function resolve(schema) {
  if (schema.$ref) return resolve(schema.$ref.slice(2).split('/').reduce((value, key) => value[key], spec));
  return schema;
}
function sample(schema, name = '', depth = 0) {
  schema = resolve(schema);
  if (name === 'filter') return { field: 'domain', operator: 'eq', value: 'example.com' };
  if (depth > 4) return {};
  if (schema.enum) return schema.enum.find(value => value !== null);
  if (schema.const !== undefined) return schema.const;
  const type = Array.isArray(schema.type) ? schema.type.find(value => value !== 'null') : schema.type;
  if (type === 'array') return [sample(schema.items || { type: 'string' }, name, depth + 1)];
  if (type === 'object' || schema.properties) return Object.fromEntries(Object.entries(schema.properties || {}).filter(([, value]) => !value.readOnly).map(([key, value]) => [key, sample(value, key, depth + 1)]));
  if (schema.anyOf || schema.oneOf) return sample((schema.anyOf || schema.oneOf).find(value => value.type !== 'null'), name, depth + 1);
  if (type === 'boolean') return false;
  if (type === 'integer' || type === 'number') return schema.minimum ?? 0;
  if (schema.format === 'uuid') return '00000000-0000-4000-8000-000000000001';
  if (schema.format === 'date-time') return '2026-01-01T00:00:00Z';
  return 'fixture-' + name + '+/ &';
}
async function main() {
  const rows = [];
  const found = new Set();
  for (const [path, methods] of Object.entries(spec.paths)) {
    for (const [method, operation] of Object.entries(methods)) {
      if (!['get', 'post', 'patch', 'delete', 'put'].includes(method)) continue;
      const id = operation.operationId;
      found.add(id);
      const query = {}, ids = {};
      for (const ref of [...(methods.parameters || []), ...(operation.parameters || [])]) {
        const parameter = resolve(ref);
        if (parameter.in === 'query') query[parameter.name] = sample(parameter.schema, parameter.name);
        if (parameter.in === 'path') ids[parameter.name] = sample(parameter.schema, parameter.name);
      }
      const bodySchema = operation.requestBody && resolve(operation.requestBody).content?.['application/json']?.schema;
      const body = bodySchema ? sample(bodySchema) : undefined;
      const client = new OathNetClient('test-only-placeholder', { baseUrl: 'http://127.0.0.1:1/api' });
      const captured = [];
      client.httpClient.defaults.adapter = async config => {
        captured.push({ method: config.method, url: new URL(client.httpClient.getUri(config)), body: typeof config.data === 'string' ? JSON.parse(config.data) : config.data });
        const data = config.responseType === 'arraybuffer' ? Buffer.from('fixture bytes')
          : config.responseType === 'text' ? 'fixture text'
          : { success: true, data: { items: [], job_id: 'fixture-job', status: 'completed' } };
        return { status: method === 'delete' ? 204 : 200, statusText: 'OK', data, config, headers: {} };
      };
      try {
        assert.equal(typeof handlers[id], 'function', 'Missing SDK operation handler');
        if (bodySchema && resolve(bodySchema).properties) {
          assert.equal(typeof body, 'object', 'Expected a sampled JSON object');
          assert.deepEqual(Object.keys(body).sort(), Object.keys(resolve(bodySchema).properties).filter(name => !resolve(bodySchema).properties[name].readOnly).sort(), 'Every declared JSON property must be sampled');
        }
        await handlers[id](client, query, body, ids);
        assert.equal(captured.length, 1, 'Expected exactly one prepared HTTP request');
        const request = captured[0];
        assert.equal(request.method, method, 'HTTP method');
        const expectedPath = '/api' + path.replace(/\{([^}]+)\}/g, (_, name) => encodeURIComponent(String(ids[name])));
        assert.equal(request.url.pathname, expectedPath, 'Path and escaped path parameters');
        for (const [name, value] of Object.entries(query)) {
          const expected = (Array.isArray(value) ? value : [value]).map(item => typeof item === 'object' ? JSON.stringify(item) : String(item));
          assert.deepEqual(request.url.searchParams.getAll(name), expected, `Query parameter ${name}`);
        }
        for (const [name, value] of Object.entries(body || {})) assert.deepEqual(request.body?.[name], value, `JSON property ${name}`);
        rows.push({ operation_id: id, status: 'passed', parameters: Object.keys(query).length + Object.keys(ids).length + Object.keys(body || {}).length });
      } catch (error) {
        rows.push({ operation_id: id, status: 'failed', error: error.message });
      }
    }
  }
  const extra = Object.keys(handlers).filter(id => !found.has(id));
  for (const id of extra) rows.push({ operation_id: id, status: 'failed', error: 'Handler is missing from OpenAPI' });
  for (const row of rows) console.log(JSON.stringify(row));
  const failed = rows.filter(row => row.status === 'failed');
  console.log(JSON.stringify({ operations: rows.length, parameters: rows.reduce((sum, row) => sum + (row.parameters || 0), 0), failed: failed.length }));
  if (failed.length) process.exitCode = 1;
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
