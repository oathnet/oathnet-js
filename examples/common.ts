import { OathNetClient, OathNetError } from '../src';

export function createClient(): OathNetClient {
  const key = process.env.OATHNET_API_KEY;
  if (!key) throw new Error('Set OATHNET_API_KEY');
  return new OathNetClient(key, { baseUrl: process.env.OATHNET_BASE_URL });
}

export function requireInput(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name}`);
  return value;
}

export function runExample(main: () => Promise<void>): void {
  main().catch((error: unknown) => {
    if (error instanceof OathNetError) {
      console.error(`API request failed: HTTP ${error.statusCode ?? 'unknown'}: ${error.message}`);
      if (error.retryAfter !== undefined) console.error(`Retry-After: ${error.retryAfter}`);
    } else {
      console.error(error instanceof Error ? error.message : 'Request failed');
    }
    process.exitCode = 1;
  });
}
