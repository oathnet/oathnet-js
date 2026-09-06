/**
 * Test helpers for OathNet SDK tests.
 */

import { OathNetClient } from '../src';

/**
 * Get API key from environment.
 * Returns undefined if not set, allowing tests to skip.
 */
export function getApiKey(): string | undefined {
  if (process.env.OATHNET_RUN_LIVE_TESTS !== '1') return undefined;
  getTestBaseUrl();
  const key = process.env.OATHNET_API_KEY;
  if (!key) throw new Error('Set OATHNET_API_KEY for authorized isolated live tests');
  return key;
}

/** Live tests require an explicitly configured loopback API and disposable data. */
export function getTestBaseUrl(): string {
  const value = process.env.OATHNET_TEST_BASE_URL;
  if (!value) throw new Error('Set OATHNET_TEST_BASE_URL for authorized isolated live tests');
  const url = new URL(value);
  if (!['127.0.0.1', '[::1]'].includes(url.hostname) || url.protocol !== 'http:' || !url.port) {
    throw new Error('SDK live tests require an HTTP loopback API target with an explicit port');
  }
  return value;
}

export const liveIt = process.env.OATHNET_RUN_LIVE_TESTS === '1' ? it : it.skip;

/**
 * Create a test client.
 * Returns null if API key is not available.
 */
export function createTestClient(): OathNetClient | null {
  const apiKey = getApiKey();
  if (!apiKey) {
    return null;
  }
  return new OathNetClient(apiKey, { baseUrl: getTestBaseUrl() });
}

/**
 * Skip test if API key is not available.
 */
export function skipIfNoApiKey(): void {
  if (!getApiKey()) {
    console.log('Skipping test: OATHNET_API_KEY not set');
  }
}

/**
 * Require API key or skip test.
 */
export function requireApiKey(): string {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('OATHNET_API_KEY required for this test');
  }
  return apiKey;
}

/**
 * Sleep for specified milliseconds.
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Test data constants
 */
export const TEST_DATA = {
  // Fixture Discord IDs
  discordId: '123456789012345678',
  discordIdWithHistory: '123456789012345678',
  discordIdWithRoblox: '123456789012345678',

  // Fixture Steam ID
  steamId: '76561198000000000',

  // Fixture Xbox gamertag
  xboxGamertag: 'example-player',

  // Fixture Roblox username
  robloxUsername: 'example-player',

  // Test email for holehe
  holeheEmail: 'user@example.com',

  // Test IP address
  testIp: '192.0.2.1',

  // Test domain for subdomain extraction
  testDomain: 'example.com',

  // Breach search queries
  breachQuery: process.env.OATHNET_TEST_BREACH_QUERY || 'user@example.com',
  stealerQuery: process.env.OATHNET_TEST_STEALER_QUERY || 'example.com',
  victimsQuery: process.env.OATHNET_TEST_VICTIMS_QUERY || 'example.com',
};
