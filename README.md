# OathNet for Node.js

Use the JavaScript and TypeScript SDK to search OathNet, inspect linked Victims,
run enrichment modules, manage Monitors, and create downloadable jobs. The SDK
covers the public operations in the [API reference](https://docs.oathnet.org/api-reference/overview).

The package runs in Node.js. File helpers return `Buffer` values and can write to
the filesystem. Keep the API key on your server or in your script's environment.
For a browser application, call OathNet through your own server.

## Install and make a request

```bash
npm install oathnet
export OATHNET_API_KEY="YOUR_API_KEY"
```

Save this as `search.mjs` and run `node search.mjs`:

```javascript
import { OathNetClient } from 'oathnet';

const key = process.env.OATHNET_API_KEY;
if (!key) throw new Error('Set OATHNET_API_KEY');
const client = new OathNetClient(key);

const result = await client.breach.search({
  q: 'user@example.com',
  fields: ['email', 'dbname'],
  page_size: 10,
});
if (!result.success || !result.data) {
  throw new Error(result.message || 'Search unavailable');
}
console.log(`Returned ${result.data.items.length} records`);
```

TypeScript uses the same import. Request and response types are exported from
`oathnet`, including `V2BreachSearchOptions`, `EnrichmentRequest`,
`ScannerCreateRequest`, and `ExportCreateRequest`.

## Choose the service

Each method uses the same API-key, access, quota, and validation rules as a direct
HTTP request. The SDK does not retry requests automatically.

| Task | SDK methods | Guide |
| --- | --- | --- |
| Search Data Breaches | `breach.search`, `breach.searchPost` | [Breach search](https://docs.oathnet.org/guides/breach-search) |
| Suggest breach values and sources | `breach.autocompleteValues`, `autocompleteDBNames`, `autocompleteFields` | [Search controls](https://docs.oathnet.org/guides/structured-filters) |
| Create or retrieve an AI filter | `breach.createAIFilter`, `breach.getAIFilterContext` | [Search controls](https://docs.oathnet.org/guides/structured-filters) |
| Search Stealer credentials | `stealer.search`, `stealer.searchPost` | [Stealer](https://docs.oathnet.org/guides/stealer-search) |
| Query linked sections together | `stealer.investigate`, `stealer.investigatePost` | [Investigations](https://docs.oathnet.org/guides/investigations) |
| Find domain intelligence | `stealer.phonebook`, `stealer.subdomain` | [Utilities](https://docs.oathnet.org/guides/utilities) |
| Search affected devices | `victims.search`, `victims.searchPost` | [Victims](https://docs.oathnet.org/guides/victims) |
| Search properties | `victims.searchProperties`, `searchPropertiesPost`, `getProperties` | [Victims](https://docs.oathnet.org/guides/victims) |
| Inspect one Victim | `victims.getSummary`, `getManifest`, `getCookies`, `inspectCookieDomain` | [Victims](https://docs.oathnet.org/guides/victims) |
| Read files or download an archive | `victims.getFile`, `victims.downloadArchive` | [Victims](https://docs.oathnet.org/guides/victims) |
| Search file metadata | `fileSearch.searchMetadata`, `searchMetadataPost` | [File search](https://docs.oathnet.org/guides/file-search) |
| Search selected file contents | `fileSearch.create`, `getStatus`, `waitForCompletion`, `search` | [File search](https://docs.oathnet.org/guides/file-search) |
| Run a bulk search | `bulkSearch.create`, `list`, `get`, `download` | [Bulk search](https://docs.oathnet.org/guides/bulk-search) |
| Export matching records | `exports.create`, `list`, `getStatus`, `waitForCompletion`, `download`, `export` | [Exports](https://docs.oathnet.org/guides/exports) |
| Manage Monitors | `scanners.getQuota`, `list`, `create`, `get`, `update`, `pause`, `resume`, `trigger`, `delete` | [Monitors](https://docs.oathnet.org/guides/scanners) |
| Inspect runs | `scanners.listRuns`, `scanners.getRun` | [Monitors](https://docs.oathnet.org/guides/scanners) |
| Set up notifications | `scanners.testDelivery`, `testNotification`, `getWebhookSecurity`, `rotateWebhookSecret` | [Webhooks](https://docs.oathnet.org/guides/webhooks) |
| Save notification destinations | `scanners.listDestinations`, `createDestination`, `deleteDestination` | [Webhooks](https://docs.oathnet.org/guides/webhooks) |
| Run selected account modules | `osint.enrich`, `osint.enrichPost` | [Account lookups](https://docs.oathnet.org/guides/osint-lookups) |
| Use individual lookup routes | `osint.ipInfo`, `steam`, `xbox`, `discordUserinfo`, `discordUsernameHistory`, `robloxUserinfo`, `holehe`, `ghunt`, `extractSubdomain` | [Account lookups](https://docs.oathnet.org/guides/osint-lookups) |
| Group related API lookups | `search.initSession` | [Search sessions](https://docs.oathnet.org/guides/search-sessions) |
| Call compatibility routes | `search.breach`, `search.stealer`, `osint.minecraftHistory`, `utility.dbnameAutocomplete` | [Compatibility](https://docs.oathnet.org/guides/legacy) |

Legacy investigation aliases and `osint.discordToRoblox` remain available for
existing integrations. A retained method does not imply its provider is enabled.
Use the canonical routes for new integrations.

## Parameters and filters

Use the plain names shown in the API reference. Arrays become repeated query
parameters, such as `fields=email&fields=dbname`:

```typescript
const result = await client.stealer.search({
  domain: ['example.com', 'example.org'],
  has_log_id: true,
  page_size: 10,
});
```

Existing camelCase and plural SDK aliases remain supported, including `pageSize`,
`searchId`, `domains`, and `emails`. Existing bracketed input aliases also remain
accepted; the SDK sends plain query keys. For a full JSON request, use `searchPost`:

```typescript
const result = await client.breach.searchPost({
  filter: { field: 'email_domain', operator: 'eq', value: 'example.com' },
  page_size: 10,
  fields: ['email', 'dbname'],
});
```

The `search` convenience methods choose POST when an inline filter or stored
filter ID is supplied. Explicit operation aliases such as `searchBreachV2` and
`searchStealerV2` always use GET. Prefer `searchPost` when specifying a JSON filter.
Use `field:asc` or `field:desc` for primary search sorting, not a leading minus.

## Pagination and sessions

Use `page` and `page_size` to jump directly to a numbered page.

```typescript
const result = await client.breach.search({
  q: 'user@example.com', page: 4, page_size: 25,
});
if (result.success && result.data?.meta) {
  console.log(result.data.meta.page, result.data.meta.total_pages);
  console.log(result.data.meta.total_results, result.data.meta.result_limit);
}
```

Pages start at 1. The default page size is 25; the backend caps it at 500. Your plan limits the total accessible results, with no separate plan page-count or page-size limit. `total_pages` describes that accessible window; it is 0 for an empty or incomplete response. There is no fixed total-result ceiling below your plan allowance. Deep page jumps can take longer because the backend traverses bounded Elasticsearch batches. Existing cursor tokens remain supported; changing page size during cursor pagination continues from the previous row position.

`meta.count` is the number of rows returned. `meta.total` can exceed the accessible window; `total_relation: 'gte'` means that count is a lower bound. The [pagination example](examples/pagination.ts) reads at most three pages as a caller request budget.

Existing cursor calls remain supported. Send the returned cursor unchanged with the original search options, and omit `page`. Do not combine a page number with a cursor. Keep the query, filters, sort and search session stable. Large authenticated searches reuse a snapshot for up to five idle minutes or thirty minutes total. HTTP 410 `cursor_expired` means restart with page 1 and no cursor. Smaller searches can reflect index changes between requests. See the [pagination guide](https://docs.oathnet.org/guides/pagination) for partial responses and section counts.

For related lookups, call `search.initSession(query)` and pass the returned
`data.session.id` as `search_id`. Follow the returned expiry and service
allowances. A session groups interactive lookups; it does not schedule work or
make every request free.

## Response shapes

Most search and lookup methods preserve the `success`, `message`, `data`, and
`_meta` envelope. Other APIs intentionally return different shapes:

| Method | Result |
| --- | --- |
| `victims.getProperties` | Raw object with `items`, `meta`, and `next_cursor` |
| `victims.getSummary`, `getManifest`, `getCookies` | Raw endpoint object |
| `victims.inspectCookieDomain` | Text |
| `victims.getFile` | Node `Buffer` |
| `exports.create`, `exports.getStatus`, `fileSearch.create`, `fileSearch.getStatus` | SDK job envelope, access the snapshot at `data` |
| `bulkSearch.create` | Envelope with `data.job_id` |
| `bulkSearch.get` | Raw job snapshot |
| Job lists | Raw object with `count`, `next`, `previous`, and `results` |
| Monitor reads, writes, and run lists | Raw object or array |
| Delete methods | `undefined` on HTTP 204 |

Search result lists use `[]` when the API sends `items: null` for no matches.
The same applies to autocomplete, file metadata, properties, and investigation
sections. Missing or failed sections keep their original state.

Breach source fields keep their original JSON values. An `email` or `dbname`
can be a string, an array, or another source value. Check its type before using
string or array methods; the SDK does not flatten or coerce records.

The SDK preserves HTTP-200 `success:false` results from enrichment and delivery
tests. Read the module outcomes or delivery result. HTTP failures throw an
`OathNetError` subclass with `statusCode`, `responseData`, and the original
`retryAfter` header when present. Transport failures also use `OathNetError` and
retain their `code`, with no HTTP status or request headers. Missing headers stay undefined.

```typescript
import { OathNetError, RateLimitError } from 'oathnet';

try {
  await client.breach.search({ q: 'user@example.com', page_size: 10 });
} catch (error) {
  if (error instanceof RateLimitError) console.error(error.retryAfter);
  if (error instanceof OathNetError) console.error(error.statusCode, error.message);
  throw error;
}
```

## Jobs and downloads

Create a job once and retain its ID. An uncertain network outcome after creation
is a reason to check the job list, not immediately create another job.

```typescript
const created = await client.exports.create({
  service: 'breach', query_config: { q: 'user@example.com' },
  fields: ['email', 'dbname'], format: 'jsonl', limit: 100,
});
if (!created.success || !created.data?.job_id) throw new Error('Export was not created');
const result = await client.exports.waitForCompletion(created.data.job_id);
if (result.data?.status !== 'completed') throw new Error(`Export ended with ${result.data?.status}`);
const bytes = await client.exports.download(created.data.job_id);
```

Polling helpers follow `next_poll_after_ms`, stop at terminal states, and enforce
a finite polling deadline. Each HTTP request also uses the client's timeout,
which defaults to 30 seconds. `exports.export` checks completion before downloading.

Raw helpers reject JSON API errors while preserving JSON attachments. File access
can return a redacted JSON preview with HTTP 200. Use `victims.getFileResponse`
to receive `{ body, statusCode, headers }` and check the content type and disposition
before saving it. `victims.downloadArchiveResponse`, `exports.downloadResponse`,
and `bulkSearch.downloadResponse` retain the same metadata. Downloads are buffered
in memory. For large files, use a streaming HTTP client against the same route.

## Enrichment and Monitors

Choose enrichment modules explicitly to control which lookups run:

```typescript
const result = await client.osint.enrichPost({
  input: 'example-player', type: 'username', modules: ['twitch'],
  include_failures: true, timeout: '30s',
});
for (const outcome of result.data?.results ?? []) {
  console.log(outcome.module, outcome.status);
}
```

A Monitor stores a reusable query. Creation, manual triggers, and notification
tests have side effects. Saving a destination first sends a real verification
notification. See [Monitors](https://docs.oathnet.org/guides/scanners) and
[Webhooks](https://docs.oathnet.org/guides/webhooks) before creating them.

```typescript
const monitor = await client.scanners.create({
  name: 'Example domain', scanner_type: 'breach',
  query_config: { filter: { field: 'email_domain', operator: 'eq', value: 'example.com' } },
  notification_type: 'email',
});
```

## CLI and complete examples

The CLI covers common search, lookup, file, and export workflows. Use
`oathnet --help` and each command's `--help` for its supported options. Its command
set is smaller than the SDK method set above.

```bash
oathnet --format json stealer search --domain example.com --page-size 10
```

Run the [examples](examples/) with the package's `example:*` scripts. They use
fake search values, print counts, and fail clearly on missing inputs. Victim/file
examples require `OATHNET_LOG_ID`; enrichment requires `OATHNET_USERNAME`.
`OATHNET_BASE_URL` can point examples and the CLI at an isolated API.

## Upgrading to 2.0.0

Version 2.0.0 fixes the package entry point, adds enrichment and Monitor
destination methods, and sends repeated plain query names. Existing camel-case
and bracketed option aliases still work.

Breach field types now match the JSON returned by the API. Strict TypeScript
callers that assumed strings need a type guard before calling string methods:

```typescript
const record = result.data?.items[0];
if (typeof record?.email === 'string') {
  const normalizedEmail = record.email.toLowerCase();
}
```

An array or another JSON value remains available unchanged on the record.
`victims.getProperties` is also typed as its actual raw response, so read
`result.items` directly. Connection failures now use `OathNetError` with a
transport `code`; HTTP failures retain their status and parsed response data.

## Development and release checks

```bash
npm install
npm test -- --runInBand
npm run build
npm run check:examples
npm pack --dry-run
```

Tests are deterministic by default and block outbound HTTP. The 70-operation
mapping suite checks method/path selection. The prepared-request checker also
verifies every documented query, path, and JSON property against an OpenAPI JSON
file without making network requests:

```bash
node scripts/check-openapi-parity.cjs /tmp/openapi.json
```

Live tests require all of `OATHNET_RUN_LIVE_TESTS=1`, `OATHNET_API_KEY`, and an
explicit HTTP loopback `OATHNET_TEST_BASE_URL`. Use dedicated fixture data and a
proven disposable backend. A passing deterministic suite does not prove live
provider availability or account entitlements.

`npm pack` builds the package and typechecks the complete examples. Publish only
after the resulting archive's package import and CLI entry point have been
verified. The package license is MIT.
