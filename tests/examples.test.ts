import { createServer, Server } from 'http';
import { AddressInfo } from 'net';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { mkdtempSync, readFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join, resolve } from 'path';

const execute = promisify(execFile);
const examples = ['basic-usage', 'breach-search', 'stealer-search', 'victims-search', 'file-search', 'exports', 'osint-lookups', 'error-handling', 'pagination', 'bulk-search', 'monitors'];

describe('complete examples against a local synthetic API', () => {
  let server: Server;
  let baseUrl: string;
  let directory: string;
  let requests: string[];

  beforeAll(async () => {
    directory = mkdtempSync(join(tmpdir(), 'oathnet-js-example-tests-'));
    server = createServer((request, response) => {
      requests.push(`${request.method} ${new URL(request.url!, 'http://127.0.0.1').pathname}`);
      request.resume();
      const path = new URL(request.url!, 'http://127.0.0.1').pathname;
      response.setHeader('content-type', 'application/json');
      let result: unknown = { success: true, data: { items: [], meta: { count: 0 } } };
      if (path.includes('/autocomplete/')) result = { items: [], took_ms: 1 };
      if (path.endsWith('/victims/fixture-log')) result = { log_id: 'fixture-log', victim_tree: { id: 'root', name: 'fixture', type: 'directory', children: [] } };
      if (path.endsWith('/properties')) result = { items: [], meta: { count: 0 } };
      if (path.includes('/file-search') || path.includes('/exports') || path.includes('/bulk-search')) result = { job_id: 'fixture-job', status: 'completed', matches: [] };
      if (path.endsWith('/download')) {
        response.setHeader('content-type', 'application/octet-stream');
        response.setHeader('content-disposition', 'attachment; filename="fixture.jsonl"');
        response.end('{"fixture":true}\n');
        return;
      }
      if (path.endsWith('/enrichment/')) result = { success: true, data: { results: [{ module: 'twitch', status: 'not_found' }], found: 0, errors: 0 } };
      if (path.endsWith('/scanners/quota')) result = { remaining: 2 };
      if (path.endsWith('/scanners') || path.endsWith('/scanners/destinations')) result = [];
      response.end(JSON.stringify(result));
    });
    await new Promise<void>(done => server.listen(0, '127.0.0.1', done));
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  });
  afterAll(async () => {
    await new Promise<void>(done => server.close(() => done()));
    rmSync(directory, { recursive: true, force: true });
  });
  beforeEach(() => { requests = []; });

  it.each(examples)('%s runs the documented workflow with fake responses', async example => {
    const outputPath = join(directory, `${example}.jsonl`);
    const result = await execute(process.execPath, ['-r', 'ts-node/register', `examples/${example}.ts`], {
      cwd: resolve(__dirname, '..'),
      env: { ...process.env, NODE_OPTIONS: `--require=${resolve(__dirname, 'block-outbound.cjs')}`, OATHNET_API_KEY: 'test-only-placeholder', OATHNET_BASE_URL: baseUrl, OATHNET_LOG_ID: 'fixture-log', OATHNET_USERNAME: 'example-player', OATHNET_OUTPUT_PATH: outputPath },
      timeout: 15000,
    });
    expect(result.stderr).toBe('');
    expect(result.stdout.length).toBeGreaterThan(0);
    expect(requests.length).toBeGreaterThan(0);
    if (example === 'exports') expect(readFileSync(outputPath, 'utf8')).toBe('{"fixture":true}\n');
  }, 20000);
});
