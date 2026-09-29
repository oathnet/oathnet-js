import { createServer, Server } from 'http';
import { AddressInfo } from 'net';
import { OathNetClient } from '../src';

describe('numbered search pagination on the HTTP boundary', () => {
  let server: Server;
  let client: OathNetClient;
  let requests: Array<{ url: URL; body: Record<string, unknown> }>;
  const meta = { page: 4, page_size: 25, total_results: 100, total_pages: 4, result_limit: 100, has_more: false };

  beforeEach(async () => {
    requests = [];
    server = createServer(async (request, response) => {
      const chunks: Buffer[] = [];
      for await (const chunk of request) chunks.push(Buffer.from(chunk));
      const body = Buffer.concat(chunks).toString();
      requests.push({ url: new URL(request.url || '/', 'http://127.0.0.1'), body: body ? JSON.parse(body) : {} });
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify({ success: true, data: { items: [], results: [], meta, credentials: { items: [], meta } } }));
    });
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    client = new OathNetClient('fixture', { baseUrl: `http://127.0.0.1:${(server.address() as AddressInfo).port}` });
  });

  afterEach(async () => new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve())));

  it.each(['breach', 'stealer', 'victims', 'investigation', 'legacy-breach', 'legacy-stealer'])('sends pages and preserves metadata for %s', async service => {
    const options = { q: 'user@example.test', searchId: 'fixture-search', page: 4, page_size: 25, pageSize: 25 };
    const response = service === 'breach' ? await client.breach.search(options)
      : service === 'stealer' ? await client.stealer.search(options)
      : service === 'victims' ? await client.victims.search(options)
      : service === 'investigation' ? await client.stealer.investigate(options)
      : service === 'legacy-breach' ? await client.search.breach(options.q, options)
      : await client.search.stealer(options.q, options);
    expect(requests[0].url.searchParams.get('page')).toBe('4');
    expect(requests[0].url.searchParams.get('page_size')).toBe('25');
    expect(response.data?.meta).toMatchObject(meta);
  });

  it('keeps explicit POST pages and omits page for legacy cursor calls', async () => {
    await client.breach.searchPost({ q: 'user@example.test', page: 4, page_size: 25 });
    await client.stealer.investigatePost({ q: 'user@example.test', include: ['credentials'], page: 4, page_size: 25 });
    expect(requests[0].body).toMatchObject({ page: 4, page_size: 25 });
    expect(requests[1].body).toMatchObject({ page: 4, page_size: 25 });
    await client.breach.search({ q: 'user@example.test', cursor: 'legacy', page_size: 25 });
    expect(requests[2].url.searchParams.get('cursor')).toBe('legacy');
    expect(requests[2].url.searchParams.has('page')).toBe(false);
  });
});
