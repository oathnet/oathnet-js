import { createServer, Server } from 'http';
import { AddressInfo } from 'net';
import { OathNetClient, V2SearchMeta } from '../src';

describe.each([true, false, undefined])('numbered search pagination on the HTTP boundary with partial=%s', partial => {
  let server: Server;
  let client: OathNetClient;
  let requests: Array<{ url: URL; body: Record<string, unknown> }>;
  const meta = { page: 4, page_size: 25, total_results: 100, total_pages: 4, result_limit: 100, has_more: false, ...(partial === undefined ? {} : { partial }) };

  beforeEach(async () => {
    requests = [];
    server = createServer(async (request, response) => {
      const chunks: Buffer[] = [];
      for await (const chunk of request) chunks.push(Buffer.from(chunk));
      const body = Buffer.concat(chunks).toString();
      const url = new URL(request.url || '/', 'http://127.0.0.1');
      requests.push({ url, body: body ? JSON.parse(body) : {} });
      const data = url.pathname.includes('/investigation/') ? { credentials: { items: [], meta } }
        : url.pathname.includes('/v2/') ? { items: [], meta }
        : { results: [], results_found: 100, results_shown: 0, meta };
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify({ success: true, data }));
    });
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    client = new OathNetClient('fixture', { baseUrl: `http://127.0.0.1:${(server.address() as AddressInfo).port}` });
  });

  afterEach(async () => new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve())));

  it.each(['breach', 'stealer', 'victims', 'investigation', 'legacy-breach', 'legacy-stealer'])('sends pages and preserves metadata for %s', async service => {
    const options = { q: 'user@example.test', searchId: 'fixture-search', page: 4, page_size: 25, pageSize: 25 };
    let responseMeta: V2SearchMeta | undefined;
    if (service === 'investigation') {
      responseMeta = (await client.stealer.investigate(options)).data?.credentials?.meta;
    } else {
      const response = service === 'breach' ? await client.breach.search(options)
        : service === 'stealer' ? await client.stealer.search(options)
        : service === 'victims' ? await client.victims.search(options)
        : service === 'legacy-breach' ? await client.search.breach(options.q, options)
        : await client.search.stealer(options.q, options);
      responseMeta = response.data?.meta;
    }
    expect(requests[0].url.searchParams.get('page')).toBe('4');
    expect(requests[0].url.searchParams.get('page_size')).toBe('25');
    expect(responseMeta).toMatchObject(meta);
    expect(responseMeta?.partial).toBe(partial);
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
