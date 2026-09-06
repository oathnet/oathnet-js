/**
 * OathNet SDK for Node.js
 *
 * Official Node.js SDK for the OathNet API.
 *
 * @example
 * ```typescript
 * import { OathNetClient } from 'oathnet';
 *
 * const key = process.env.OATHNET_API_KEY;
 * if (!key) throw new Error('Set OATHNET_API_KEY');
 * const client = new OathNetClient(key);
 *
 * const breachResults = await client.breach.search({
 *   q: 'user@example.com', fields: ['email', 'dbname'], page_size: 10,
 * });
 * ```
 */

export { OathNetClient, OathNetClientOptions, OathNetRequestOptions, DownloadResponse } from './client';

// Export all types
export * from './types';

// Export services for advanced use cases
export { SearchService, SearchSessionInitOptions, BreachSearchOptions } from './services/search';
export { OSINTService, OSINTRequestOptions, RobloxUserinfoOptions, SubdomainRequestOptions } from './services/osint';
export { StealerV2Service, StealerSubdomainOptions, StealerSearchOptions } from './services/stealer';
export { VictimsService, VictimSearchIdOptions, VictimsSearchOptions } from './services/victims';
export { FileSearchService, FileSearchCreateOptions } from './services/fileSearch';
export { ExportsService, ExportCreateOptions, ExportCreateRequest } from './services/exports';
export { BulkSearchService } from './services/bulkSearch';
export { UtilityService } from './services/utility';
export { ScannersService, ScannerListParams, ScannerRunsParams } from './services/scanners';
export { BreachV2Service } from './services/breach';
