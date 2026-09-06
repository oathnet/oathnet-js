import { createServer, Server } from 'http';
import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import { AddressInfo } from 'net';
import { AxiosError } from 'axios';
import { OathNetClient, OathNetError, RateLimitError, V2BreachResult } from '../src';

describe('public SDK contract regressions', () => {
  let server: Server;
  let baseUrl: string;
  let requests: Array<{ method: string; url: URL; body: any }>;
  let reply: { status: number; body: any; headers?: Record<string, string> };

  beforeAll(async () => {
    server = createServer((request, response) => {
      let body = '';
      request.on('data', chunk => { body += chunk; });
      request.on('end', () => {
        requests.push({
          method: request.method!,
          url: new URL(request.url!, 'http://127.0.0.1'),
          body: body ? JSON.parse(body) : undefined,
        });
        response.writeHead(reply.status, { 'content-type': 'application/json', ...reply.headers });
        response.end(typeof reply.body === 'string' ? reply.body : JSON.stringify(reply.body));
      });
    });
    await new Promise<void>(done => server.listen(0, '127.0.0.1', done));
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  });
  afterAll(async () => { await new Promise<void>(done => server.close(() => done())); });
  beforeEach(() => {
    requests = [];
    reply = { status: 200, body: { success: true, data: { items: [] } } };
  });

  it.each(['breach', 'stealer', 'victims'] as const)(
    '%s sends plain repeated query keys and retains legacy option aliases', async family => {
      const client = new OathNetClient('test-only-placeholder', { baseUrl });
      await (client[family] as any).search({
        domain: ['example.com', 'example.org'],
        'email[]': ['user@example.com'],
        fields: ['email', 'log_id'],
        page_size: 2,
        wildcard: false,
      });
      const params = requests[0].url.searchParams;
      expect(requests[0].method).toBe('GET');
      expect(params.getAll('domain')).toEqual(['example.com', 'example.org']);
      expect(params.getAll('email')).toEqual(['user@example.com']);
      expect(params.getAll('fields')).toEqual(['email', 'log_id']);
      expect([...params.keys()].some(key => key.includes('['))).toBe(false);
      expect(params.get('wildcard')).toBe('false');
    }
  );

  it('preserves all investigation GET controls', async () => {
    const client = new OathNetClient('test-only-placeholder', { baseUrl });
    await client.stealer.investigate({
      q: 'example.com', from: '2026-01-01', to: '2026-02-01',
      date_field: 'indexed_at', sort: 'indexed_at:desc',
      fields: ['log_id'], wildcard: false, log_id: 'fixture-log', has_log_id: true,
      include: ['credentials', 'victims'],
    } as any);
    const params = requests[0].url.searchParams;
    for (const [key, value] of Object.entries({
      from: '2026-01-01', to: '2026-02-01', date_field: 'indexed_at',
      sort: 'indexed_at:desc', fields: 'log_id', wildcard: 'false',
      log_id: 'fixture-log', has_log_id: 'true',
    })) expect(params.get(key)).toBe(value);
    expect(params.getAll('include')).toEqual(['credentials', 'victims']);
  });

  it.each(['breach', 'stealer', 'victims'] as const)('%s accepts filters when the positional query is omitted', async family => {
    const client = new OathNetClient('test-only-placeholder', { baseUrl });
    await (client[family] as any).search(undefined, { domain: ['example.com'], pageSize: 1 });
    expect(requests[0].url.searchParams.get('domain')).toBe('example.com');
    expect(requests[0].url.searchParams.get('page_size')).toBe('1');
  });

  it.each(['breach', 'stealer', 'victims'] as const)('%s preserves complete JSON bodies and normalizes documented aliases', async family => {
    const client = new OathNetClient('test-only-placeholder', { baseUrl });
    await (client[family] as any).searchPost({
      q: 'example.com', domain: ['example.com'], 'fields[]': ['log_id'],
      pageSize: 1, searchId: 'fixture-session', wildcard: false,
      filter: { field: 'domain', operator: 'eq', value: 'example.com' },
    });
    expect(requests[0].body).toEqual({
      q: 'example.com', domain: ['example.com'], fields: ['log_id'],
      page_size: 1, search_id: 'fixture-session', wildcard: false,
      filter: { field: 'domain', operator: 'eq', value: 'example.com' },
    });
  });

  it('keeps explicit GET aliases on GET even with a filter', async () => {
    const client = new OathNetClient('test-only-placeholder', { baseUrl });
    const filter = { field: 'domain', operator: 'eq', value: 'example.com' } as const;
    await client.breach.searchBreachV2({ filter });
    await client.stealer.searchStealerV2({ filter });
    await client.victims.searchVictimsV2({ filter });
    expect(requests.map(request => request.method)).toEqual(['GET', 'GET', 'GET']);
    for (const request of requests) expect(JSON.parse(request.url.searchParams.get('filter')!)).toEqual(filter);
  });

  it('sends include_info to database-name autocomplete', async () => {
    const client = new OathNetClient('test-only-placeholder', { baseUrl });
    await client.breach.autocompleteDBNames({ q: 'example', include_info: false } as any);
    expect(requests[0].url.searchParams.get('include_info')).toBe('false');
  });

  it('supports both legacy subdomain alive names without dropping false', async () => {
    const client = new OathNetClient('test-only-placeholder', { baseUrl });
    await client.osint.extractSubdomain('example.com', { alive: false, is_alive: false });
    expect(requests[0].url.searchParams.get('alive')).toBe('false');
    expect(requests[0].url.searchParams.get('is_alive')).toBe('false');
  });

  it('does not forward the API key to a different redirect origin', async () => {
    let receivedKey: string | string[] | undefined;
    const destination = createServer((request, response) => {
      receivedKey = request.headers['x-api-key'];
      response.setHeader('content-type', 'application/json');
      response.end(JSON.stringify({ success: true, data: { items: [] } }));
    });
    await new Promise<void>(done => destination.listen(0, '127.0.0.1', done));
    try {
      const destinationUrl = `http://127.0.0.1:${(destination.address() as AddressInfo).port}/fixture`;
      reply = { status: 302, body: {}, headers: { location: destinationUrl } };
      const client = new OathNetClient('test-only-placeholder', { baseUrl });
      await client.breach.search('example.com');
      expect(receivedKey).toBeUndefined();
      await client.get(destinationUrl);
      expect(receivedKey).toBeUndefined();
    } finally {
      await new Promise<void>(done => destination.close(() => done()));
    }
  });

  it('handles the unbracketed IPv6 hostname supplied by follow-redirects', () => {
    const client = new OathNetClient('test-only-placeholder', { baseUrl: 'http://[::1]:1234/api' });
    const redirect = (client as any).httpClient.defaults.beforeRedirect;
    const sameOrigin = { protocol: 'http:', hostname: '::1', port: '1234', headers: { 'x-api-key': 'test-only-placeholder' } };
    expect(() => redirect(sameOrigin)).not.toThrow();
    expect(sameOrigin.headers['x-api-key']).toBe('test-only-placeholder');
    const otherOrigin = { ...sameOrigin, port: '1235', headers: { 'x-api-key': 'test-only-placeholder' } };
    redirect(otherOrigin);
    expect(otherOrigin.headers['x-api-key']).toBeUndefined();
  });

  it.each(['getRaw', 'getText'] as const)('%s rejects an HTTP-200 JSON API error without file headers', async method => {
    const client = new OathNetClient('test-only-placeholder', { baseUrl });
    reply = { status: 200, body: { success: false, message: 'File unavailable' } };
    await expect(client[method]('/fixture')).rejects.toMatchObject({ statusCode: 200, message: 'File unavailable' });
  });

  it('preserves JSON attachment bytes even when their content resembles an API error', async () => {
    const client = new OathNetClient('test-only-placeholder', { baseUrl });
    reply = { status: 200, body: { success: false, message: 'This is file content' }, headers: { 'content-disposition': 'attachment; filename="fixture.json"' } };
    const result = await client.getRaw('/fixture');
    expect(result.toString('utf8')).toBe(JSON.stringify(reply.body));
  });

  it('preserves a successful access preview returned by a file endpoint', async () => {
    const client = new OathNetClient('test-only-placeholder', { baseUrl });
    reply = { status: 200, body: { success: true, message: 'File content is hidden', data: { policy_redacted: true } } };
    const result = await client.getRaw('/fixture');
    expect(JSON.parse(result.toString('utf8')).data.policy_redacted).toBe(true);
  });

  it('retains file response headers so callers can distinguish access previews from attachments', async () => {
    const client = new OathNetClient('test-only-placeholder', { baseUrl });
    reply = { status: 200, body: { success: true, data: { policy_redacted: true } } };
    const preview = await client.victims.getFileResponse('fixture-log', 'fixture-file', { search_id: 'fixture-session' });
    expect(preview.statusCode).toBe(200);
    expect(preview.headers['content-type']).toContain('application/json');
    expect(preview.headers['content-disposition']).toBeUndefined();
    expect(JSON.parse(preview.body.toString('utf8')).data.policy_redacted).toBe(true);
    expect(requests[0].url.searchParams.get('search_id')).toBe('fixture-session');
    reply = { status: 200, body: 'fixture bytes', headers: { 'content-type': 'application/zip', 'content-disposition': 'attachment; filename="fixture.zip"' } };
    const archive = await client.victims.downloadArchiveResponse('fixture-log');
    const exported = await client.exports.downloadResponse('fixture-job');
    const bulk = await client.bulkSearch.downloadResponse('fixture-job');
    for (const result of [archive, exported, bulk]) {
      expect(result.headers['content-disposition']).toBe('attachment; filename="fixture.zip"');
      expect(result.body.toString('utf8')).toBe('fixture bytes');
    }
  });

  it('decodes a JSON download error and preserves Retry-After', async () => {
    const client = new OathNetClient('test-only-placeholder', { baseUrl });
    reply = { status: 429, body: { success: false, message: 'Slow down', errors: { code: 'rate_limit' } }, headers: { 'retry-after': '7' } };
    let error: any;
    try { await client.exports.download('fixture-job'); } catch (caught) { error = caught; }
    expect(error).toBeInstanceOf(RateLimitError);
    expect(error.message).toBe('Slow down');
    expect(error.responseData.errors.code).toBe('rate_limit');
    expect(error.retryAfter).toBe('7');
    expect(error.statusCode).toBe(429);
  });

  it('does not replace an HTTP validation status because its message mentions an API key', async () => {
    const client = new OathNetClient('test-only-placeholder', { baseUrl });
    reply = { status: 400, body: { message: 'API key option is not accepted for this destination' } };
    await expect(client.get('/fixture')).rejects.toMatchObject({ statusCode: 400 });
  });

  it('preserves an HTTP error status when the server returns non-JSON text', async () => {
    const client = new OathNetClient('test-only-placeholder', { baseUrl });
    reply = { status: 502, body: '<html>upstream unavailable</html>', headers: { 'content-type': 'text/html' } };
    await expect(client.get('/fixture')).rejects.toMatchObject({ statusCode: 502 });
  });

  it('does not expose the API key in a transport error object', async () => {
    const client = new OathNetClient('test-only-placeholder', { baseUrl });
    (client as any).httpClient.defaults.adapter = async (config: any) => {
      throw new AxiosError('Connection failed', 'ERR_NETWORK', config);
    };
    let error: any;
    try { await client.breach.search('user@example.com'); } catch (caught) { error = caught; }
    expect(error).toBeInstanceOf(OathNetError);
    expect(error.code).toBe('ERR_NETWORK');
    expect(error.statusCode).toBeUndefined();
    expect(JSON.stringify(error)).not.toContain('test-only-placeholder');
    expect(error.config).toBeUndefined();
  });

  it('preserves logical non-success replies instead of hiding module or delivery outcomes', async () => {
    const client = new OathNetClient('test-only-placeholder', { baseUrl });
    reply = { status: 200, body: { success: false, message: 'No results', data: { total: 1, not_found: 1 } } };
    const result = await client.osint.enrich({ input: 'example-player', type: 'username', modules: ['twitch'] });
    expect(result.success).toBe(false);
    expect(result.data?.not_found).toBe(1);
  });

  it('rejects malformed JSON instead of returning an apparent API result', async () => {
    const client = new OathNetClient('test-only-placeholder', { baseUrl });
    reply = { status: 200, body: '<html>upstream unavailable</html>' };
    await expect(client.breach.search('example.com')).rejects.toThrow();
  });

  it('does not turn an invalid unwrapped job response into success', async () => {
    const client = new OathNetClient('test-only-placeholder', { baseUrl });
    reply = { status: 200, body: { error: 'missing job snapshot' } };
    await expect(client.exports.getStatus('fixture-job')).rejects.toBeInstanceOf(OathNetError);
  });

  it('preserves the typed JSON values of dynamic breach source fields', async () => {
    const client = new OathNetClient('test-only-placeholder', { baseUrl });
    const document: V2BreachResult = {
      id: 'fixture-record', email: ['user@example.com'], dbname: ['example-source'],
      age: 0, username: null, extra: [{ enabled: false, nested: { count: 2, items: null } }],
    };
    reply = { status: 200, body: { success: true, data: { items: [document] } } };
    const result = await client.breach.search('user@example.com');
    expect(result.data?.items).toEqual([document]);
  });

  const listCalls: Array<[string, (client: OathNetClient) => Promise<any>, boolean]> = [
    ['breach GET', c => c.breach.searchBreachV2({ q: 'example.com' }), true],
    ['breach POST', c => c.breach.searchPost({ q: 'example.com' }), true],
    ['stealer GET', c => c.stealer.searchStealerV2({ q: 'example.com' }), true],
    ['stealer POST', c => c.stealer.searchPost({ q: 'example.com' }), true],
    ['victims GET', c => c.victims.searchVictimsV2({ q: 'example.com' }), true],
    ['victims POST', c => c.victims.searchPost({ q: 'example.com' }), true],
    ['metadata GET', c => c.fileSearch.searchMetadata({ name: 'fixture' }), true],
    ['metadata POST', c => c.fileSearch.searchMetadataPost({ name: 'fixture' }), true],
    ['properties GET', c => c.victims.searchProperties({ q: 'fixture' }), true],
    ['properties POST', c => c.victims.searchPropertiesPost({ q: 'fixture' }), true],
    ['victim properties', c => c.victims.getProperties('fixture-log'), false],
    ['cookie inventory', c => c.victims.getCookies('fixture-log'), false],
    ['value autocomplete', c => c.breach.autocompleteValues({ field: 'email', q: 'fixture' }), false],
    ['database autocomplete', c => c.breach.autocompleteDBNames({ q: 'fixture' }), false],
    ['field autocomplete', c => c.breach.autocompleteFields('email'), false],
  ];
  it.each(listCalls)('%s normalizes a documented null result list', async (_label, call, wrapped) => {
    const client = new OathNetClient('test-only-placeholder', { baseUrl });
    const data = { items: null, meta: { total: 0, count: 0 } };
    reply = { status: 200, body: wrapped ? { success: true, data } : data };
    const result = await call(client);
    expect(wrapped ? result.data.items : result.items).toEqual([]);
    expect(wrapped ? result.data.meta : result.meta).toEqual({ total: 0, count: 0 });
  });
  it.each(listCalls)('%s rejects a malformed result list', async (_label, call, wrapped) => {
    const client = new OathNetClient('test-only-placeholder', { baseUrl });
    const data = { items: { error: 'invalid shape' } };
    reply = { status: 200, body: wrapped ? { success: true, data } : data };
    await expect(call(client)).rejects.toBeInstanceOf(OathNetError);
  });
  it.each(['GET', 'POST'])('normalizes only documented investigation containers for %s', async method => {
    const client = new OathNetClient('test-only-placeholder', { baseUrl });
    reply = { status: 200, body: { success: true, data: {
      credentials: { items: null }, evidence: null,
      sections: { victims: { items: null }, files: { items: [{ file_id: 'fixture', custom: { items: null } }] } },
      section_errors: { evidence: { message: 'Unavailable' } },
    } } };
    const result = method === 'GET' ? await client.stealer.investigateStealerV2({ q: 'fixture' })
      : await client.stealer.investigatePost({ q: 'fixture' });
    expect(result.data?.credentials?.items).toEqual([]);
    expect(result.data?.sections?.victims?.items).toEqual([]);
    expect(result.data?.evidence).toBeNull();
    expect(result.data?.sections?.files?.items?.[0]).toEqual({ file_id: 'fixture', custom: { items: null } });
    expect(result.data?.section_errors).toEqual({ evidence: { message: 'Unavailable' } });
  });

  it('escapes the file-search job path segment', async () => {
    const client = new OathNetClient('test-only-placeholder', { baseUrl });
    reply = { status: 200, body: { job_id: 'fixture/id', status: 'completed' } };
    await client.fileSearch.getStatus('fixture/id');
    expect(requests[0].url.pathname).toBe('/api/service/v2/file-search/fixture%2Fid');
  });

  it('points package consumers at the compiled entry points', () => {
    const root = resolve(__dirname, '..');
    const manifest = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
    expect(manifest.main).toBe('dist/src/index.js');
    expect(manifest.types).toBe('dist/src/index.d.ts');
    expect(existsSync(resolve(root, manifest.main))).toBe(true);
  });
});
