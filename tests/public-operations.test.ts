import { OathNetClient } from '../src';

type Transport = 'get' | 'post' | 'patch' | 'delete' | 'getRaw' | 'getText';

// Public OpenAPI operation IDs are recorded here so coverage can be compared without a YAML runtime dependency.
export const operationCases: Array<{
  id: string; transport: Transport; path: string; call: (client: OathNetClient) => Promise<unknown>;
}> = [
  { id: 'initSearchSession', transport: 'post', path: '/service/search/init', call: c => c.search.initSession('user@example.com') },
  { id: 'searchBreach', transport: 'get', path: '/service/search-breach', call: c => c.search.breach('user@example.com') },
  { id: 'searchStealerOriginal', transport: 'get', path: '/service/search-stealer', call: c => c.search.stealer('example.com') },
  { id: 'searchStealerV2', transport: 'get', path: '/service/v2/stealer/search', call: c => c.stealer.searchStealerV2({ q: 'example.com', fields: ['log_id'] }) },
  { id: 'searchStealerV2Post', transport: 'post', path: '/service/v2/stealer/search', call: c => c.stealer.searchStealerV2Post({ q: 'example.com', page_size: 1 }) },
  { id: 'extractSubdomainV2', transport: 'get', path: '/service/v2/stealer/subdomain', call: c => c.stealer.extractSubdomainV2('example.com') },
  { id: 'investigateStealerV2', transport: 'get', path: '/service/v2/stealer/investigation/search', call: c => c.stealer.investigateStealerV2({ q: 'example.com', include: ['credentials'] }) },
  { id: 'investigateStealerV2Post', transport: 'post', path: '/service/v2/stealer/investigation/search', call: c => c.stealer.investigateStealerV2Post({ q: 'example.com', include: ['credentials'] }) },
  { id: 'getPhonebookV2', transport: 'get', path: '/service/v2/phonebook', call: c => c.stealer.getPhonebookV2('example.com') },
  { id: 'searchBreachV2', transport: 'get', path: '/service/v2/breach/search', call: c => c.breach.searchBreachV2({ q: 'user@example.com' }) },
  { id: 'searchBreachV2Post', transport: 'post', path: '/service/v2/breach/search', call: c => c.breach.searchBreachV2Post({ q: 'user@example.com', page_size: 1 }) },
  { id: 'autocompleteBreachValuesV2', transport: 'get', path: '/service/v2/breach/autocomplete', call: c => c.breach.autocompleteBreachValuesV2({ field: 'email_domain', q: 'example' }) },
  { id: 'autocompleteBreachDBNamesV2', transport: 'get', path: '/service/v2/breach/autocomplete/dbnames', call: c => c.breach.autocompleteBreachDBNamesV2({ q: 'example', include_info: true }) },
  { id: 'autocompleteBreachFieldsV2', transport: 'get', path: '/service/v2/breach/autocomplete/fields', call: c => c.breach.autocompleteBreachFieldsV2('email') },
  { id: 'createAIFilterV2', transport: 'post', path: '/service/v2/ai/filter', call: c => c.breach.createAIFilterV2({ index: 'breach', query: 'Records for example.com' }) },
  { id: 'getAIFilterContextV2', transport: 'get', path: '/service/v2/ai/filter/fixture-filter', call: c => c.breach.getAIFilterContextV2('fixture-filter') },
  { id: 'searchVictimsV2', transport: 'get', path: '/service/v2/victims/search', call: c => c.victims.searchVictimsV2({ q: 'example.com' }) },
  { id: 'searchVictimsV2Post', transport: 'post', path: '/service/v2/victims/search', call: c => c.victims.searchVictimsV2Post({ q: 'example.com', page_size: 1 }) },
  { id: 'searchFilesMetadataV2', transport: 'get', path: '/service/v2/files/search', call: c => c.fileSearch.searchFilesMetadataV2({ log_id: 'fixture-log', size_min: 0 }) },
  { id: 'searchFilesMetadataV2Post', transport: 'post', path: '/service/v2/files/search', call: c => c.fileSearch.searchFilesMetadataV2Post({ log_id: 'fixture-log', size_min: 0 }) },
  { id: 'searchVictimPropertiesV2', transport: 'get', path: '/service/v2/victims/properties/search', call: c => c.victims.searchVictimPropertiesV2({ service: 'discord' }) },
  { id: 'searchVictimPropertiesV2Post', transport: 'post', path: '/service/v2/victims/properties/search', call: c => c.victims.searchVictimPropertiesV2Post({ service: 'discord' }) },
  { id: 'getVictimPropertiesV2', transport: 'get', path: '/service/v2/victims/fixture-log/properties', call: c => c.victims.getVictimPropertiesV2('fixture-log', { service: 'discord' }) },
  { id: 'getVictimSummaryV2', transport: 'get', path: '/service/v2/victims/fixture-log/summary', call: c => c.victims.getVictimSummaryV2('fixture-log') },
  { id: 'getVictimCookiesV2', transport: 'get', path: '/service/v2/victims/fixture-log/cookies', call: c => c.victims.getVictimCookiesV2('fixture-log', { include_items: false }) },
  { id: 'inspectVictimCookieDomainV2', transport: 'getText', path: '/service/v2/victims/fixture-log/cookies/domain', call: c => c.victims.inspectVictimCookieDomainV2('fixture-log', 'example.com') },
  { id: 'getVictimManifestV2', transport: 'get', path: '/service/v2/victims/fixture-log', call: c => c.victims.getVictimManifestV2('fixture-log') },
  { id: 'getVictimFileV2', transport: 'getRaw', path: '/service/v2/victims/fixture-log/files/fixture-file', call: c => c.victims.getVictimFileV2('fixture-log', 'fixture-file') },
  { id: 'downloadVictimArchiveV2', transport: 'getRaw', path: '/service/v2/victims/fixture-log/archive', call: c => c.victims.downloadVictimArchiveV2('fixture-log') },
  { id: 'createFileSearchV2', transport: 'post', path: '/service/v2/file-search', call: c => c.fileSearch.createFileSearchV2('example.com', { log_ids: ['fixture-log'] }) },
  { id: 'getFileSearchV2', transport: 'get', path: '/service/v2/file-search/fixture-job', call: c => c.fileSearch.getFileSearchV2('fixture-job') },
  { id: 'createBulkSearchV2', transport: 'post', path: '/service/v2/bulk-search', call: c => c.bulkSearch.createBulkSearchV2({ service: 'breach', terms: ['user@example.com'] }) },
  { id: 'listBulkSearchV2', transport: 'get', path: '/service/v2/bulk-search/list', call: c => c.bulkSearch.listBulkSearchV2({ page: 1 }) },
  { id: 'getBulkSearchV2', transport: 'get', path: '/service/v2/bulk-search/fixture-job', call: c => c.bulkSearch.getBulkSearchV2('fixture-job') },
  { id: 'downloadBulkSearchV2', transport: 'getRaw', path: '/service/v2/bulk-search/fixture-job/download', call: c => c.bulkSearch.downloadBulkSearchV2('fixture-job') },
  { id: 'createExportV2', transport: 'post', path: '/service/v2/exports', call: c => c.exports.createExportV2({ service: 'breach', query_config: { q: 'user@example.com' } }) },
  { id: 'listExportsV2', transport: 'get', path: '/service/v2/exports/list', call: c => c.exports.listExportsV2({ page: 1 }) },
  { id: 'getExportV2', transport: 'get', path: '/service/v2/exports/fixture-job', call: c => c.exports.getExportV2('fixture-job') },
  { id: 'downloadExportV2', transport: 'getRaw', path: '/service/v2/exports/fixture-job/download', call: c => c.exports.downloadExportV2('fixture-job') },
  { id: 'getScannerQuota', transport: 'get', path: '/scanners/quota', call: c => c.scanners.getQuota() },
  { id: 'listScanners', transport: 'get', path: '/scanners', call: c => c.scanners.list({ status: 'active' }) },
  { id: 'createScanner', transport: 'post', path: '/scanners/create', call: c => c.scanners.create({ name: 'Fixture monitor', query_config: { q: 'example.com' } }) },
  { id: 'getScanner', transport: 'get', path: '/scanners/fixture-scanner', call: c => c.scanners.get('fixture-scanner') },
  { id: 'updateScanner', transport: 'patch', path: '/scanners/fixture-scanner/update', call: c => c.scanners.update('fixture-scanner', { name: 'Updated fixture' }) },
  { id: 'deleteScanner', transport: 'delete', path: '/scanners/fixture-scanner/delete', call: c => c.scanners.delete('fixture-scanner') },
  { id: 'testDraftScannerDelivery', transport: 'post', path: '/scanners/test-delivery', call: c => c.scanners.testDelivery({ scanner_type: 'breach', query_config: { q: 'example.com' }, notification_type: 'email' }) },
  { id: 'testScannerNotification', transport: 'post', path: '/scanners/fixture-scanner/test', call: c => c.scanners.testNotification('fixture-scanner') },
  { id: 'getScannerWebhookSecurity', transport: 'get', path: '/scanners/fixture-scanner/webhook-security', call: c => c.scanners.getWebhookSecurity('fixture-scanner') },
  { id: 'rotateScannerWebhookSecret', transport: 'post', path: '/scanners/fixture-scanner/webhook-security/rotate', call: c => c.scanners.rotateWebhookSecret('fixture-scanner') },
  { id: 'pauseScanner', transport: 'post', path: '/scanners/fixture-scanner/pause', call: c => c.scanners.pause('fixture-scanner') },
  { id: 'resumeScanner', transport: 'post', path: '/scanners/fixture-scanner/resume', call: c => c.scanners.resume('fixture-scanner') },
  { id: 'triggerScanner', transport: 'post', path: '/scanners/fixture-scanner/trigger', call: c => c.scanners.trigger('fixture-scanner') },
  { id: 'listScannerRuns', transport: 'get', path: '/scanners/fixture-scanner/runs', call: c => c.scanners.listRuns('fixture-scanner', { limit: 5 }) },
  { id: 'getScannerRun', transport: 'get', path: '/scanners/fixture-scanner/runs/fixture-run', call: c => c.scanners.getRun('fixture-scanner', 'fixture-run') },
  { id: 'ipInfo', transport: 'get', path: '/service/ip-info', call: c => c.osint.ipInfo('192.0.2.1') },
  { id: 'steamLookup', transport: 'get', path: '/service/steam', call: c => c.osint.steam('76561198000000000') },
  { id: 'xboxLookup', transport: 'get', path: '/service/xbox', call: c => c.osint.xbox('example-player') },
  { id: 'discordUserinfo', transport: 'get', path: '/service/discord-userinfo', call: c => c.osint.discordUserinfo('123456789012345678') },
  { id: 'discordUsernameHistory', transport: 'get', path: '/service/discord-username-history', call: c => c.osint.discordUsernameHistory('123456789012345678') },
  { id: 'robloxUserinfo', transport: 'get', path: '/service/roblox-userinfo', call: c => c.osint.robloxUserinfo({ user_id: '12345' }) },
  { id: 'holehe', transport: 'get', path: '/service/holehe', call: c => c.osint.holehe('user@example.com') },
  { id: 'ghunt', transport: 'get', path: '/service/ghunt', call: c => c.osint.ghunt('user@example.com') },
  { id: 'extractSubdomain', transport: 'get', path: '/service/extract-subdomain', call: c => c.osint.extractSubdomain('example.com', false) },
  { id: 'dbnameAutocomplete', transport: 'get', path: '/service/dbname-autocomplete', call: c => c.utility.dbnameAutocomplete('example') },
  { id: 'minecraftHistory', transport: 'get', path: '/service/mc-history', call: c => c.osint.minecraftHistory('example-player') },
  { id: 'enrichIdentity', transport: 'get', path: '/service/enrichment/', call: c => c.osint.enrichIdentity({ input: 'example-player', type: 'username', modules: ['twitch'], include_failures: true }) },
  { id: 'enrichIdentityPost', transport: 'post', path: '/service/enrichment/', call: c => c.osint.enrichIdentityPost({ input: 'example-player', type: 'username', modules: ['twitch'], include_failures: true }) },
  { id: 'listScannerDestinations', transport: 'get', path: '/scanners/destinations', call: c => c.scanners.listScannerDestinations() },
  { id: 'createScannerDestination', transport: 'post', path: '/scanners/destinations', call: c => c.scanners.createScannerDestination({ name: 'Fixture receiver', notification_type: 'webhook', webhook_url: 'https://example.com/receiver', webhook_secret: 'test-only-placeholder' }) },
  { id: 'deleteScannerDestination', transport: 'delete', path: '/scanners/destinations/fixture-destination', call: c => c.scanners.deleteScannerDestination('fixture-destination') },
];

describe('all public OpenAPI operation mappings', () => {
  it.each(operationCases)('$id uses $transport $path exactly once', async operation => {
    const client = new OathNetClient('test-only-placeholder');
    const data = { success: true, data: { items: [], job_id: 'fixture-job', status: 'completed' } };
    const transports = {
      get: jest.spyOn(client, 'get').mockResolvedValue(data),
      post: jest.spyOn(client, 'post').mockResolvedValue(data),
      patch: jest.spyOn(client, 'patch').mockResolvedValue(data),
      delete: jest.spyOn(client, 'delete').mockResolvedValue(undefined),
      getRaw: jest.spyOn(client, 'getRaw').mockResolvedValue(Buffer.from('fixture bytes')),
      getText: jest.spyOn(client, 'getText').mockResolvedValue('fixture text'),
    };
    await operation.call(client);
    expect(transports[operation.transport]).toHaveBeenCalledTimes(1);
    const path = transports[operation.transport].mock.calls[0][0];
    expect(new URL(path, 'http://127.0.0.1').pathname).toBe(operation.path);
    expect(Object.values(transports).reduce((count, mock) => count + mock.mock.calls.length, 0)).toBe(1);
  });
});
