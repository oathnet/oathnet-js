/**
 * Tests for OathNetClient initialization and basic functionality.
 */

import { OathNetClient, ValidationError } from '../src';
import { getApiKey, createTestClient, liveIt } from './helpers';

describe('OathNetClient', () => {
  describe('initialization', () => {
    it('should require API key', () => {
      expect(() => new OathNetClient('')).toThrow('API key is required');
    });

    it('should initialize with API key', () => {
      const client = new OathNetClient('test-api-key');
      expect(client.apiKey).toBe('test-api-key');
    });

    it('should accept custom options', () => {
      const client = new OathNetClient('test-api-key', {
        baseUrl: 'https://custom.api.com',
        timeout: 60000,
      });
      expect(client.apiKey).toBe('test-api-key');
    });
  });

  describe('services', () => {
    const client = new OathNetClient('test-api-key');

    it('should have search service', () => {
      expect(client.search).toBeDefined();
    });

    it('should have osint service', () => {
      expect(client.osint).toBeDefined();
    });

    it('should have stealer service', () => {
      expect(client.stealer).toBeDefined();
    });

    it('should have victims service', () => {
      expect(client.victims).toBeDefined();
    });

    it('should have fileSearch service', () => {
      expect(client.fileSearch).toBeDefined();
    });

    it('should have exports service', () => {
      expect(client.exports).toBeDefined();
    });

    it('should have utility service', () => {
      expect(client.utility).toBeDefined();
    });

    it('should return same service instance on multiple accesses', () => {
      const search1 = client.search;
      const search2 = client.search;
      expect(search1).toBe(search2);
    });
  });

  describe('integration', () => {
    const apiKey = getApiKey();

    liveIt('should make successful API call with valid key', async () => {
      if (!apiKey) {
        throw new Error('Required live fixture unavailable: OATHNET_API_KEY not set');
      }

      const client = createTestClient()!;
      const result = await client.search.breach('winterfox');
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
    });

    it('should handle invalid API key', async () => {
      const client = new OathNetClient('test-only-placeholder') as any;
      const error = client.handleError({
        isAxiosError: true,
        response: { status: 401, data: { message: 'Invalid API key' } },
      });
      expect(error.statusCode).toBe(401);
      expect(error.name).toBe('AuthenticationError');
    });
  });

  describe('error mapping', () => {
    it('does not classify validation messages mentioning credentials as auth', () => {
      const client = new OathNetClient('test-api-key') as any;
      const mapped = client.handleError({
        isAxiosError: true,
        response: {
          status: 400,
          data: {
            message: 'Invalid include section: credentials,victims',
            errors: {
              include: ['Invalid include section: credentials,victims'],
            },
          },
        },
      });

      expect(mapped).toBeInstanceOf(ValidationError);
    });
  });
});
