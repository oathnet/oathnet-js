/**
 * Tests for UtilityService - utility endpoints.
 */

import { OathNetClient } from '../../src';
import { getApiKey, getTestBaseUrl, liveIt } from '../helpers';

describe('UtilityService', () => {
  let client: OathNetClient | null = null;

  beforeAll(() => {
    const apiKey = getApiKey();
    if (apiKey) {
      client = new OathNetClient(apiKey, { baseUrl: getTestBaseUrl() });
    }
  });

  describe('dbnameAutocomplete', () => {
    it('allows the documented empty request without a query argument', async () => {
      const localClient = new OathNetClient('fixture', { baseUrl: 'http://127.0.0.1:1/api' });
      const transport = (localClient as any).httpClient;
      let preparedUrl: URL | undefined;
      transport.defaults.adapter = async (config: any) => {
        preparedUrl = new URL(transport.getUri(config));
        return { status: 200, statusText: 'OK', data: [], headers: {}, config };
      };

      await expect(localClient.utility.dbnameAutocomplete()).resolves.toEqual([]);
      expect(preparedUrl?.pathname).toBe('/api/service/dbname-autocomplete');
      expect(preparedUrl?.searchParams.has('q')).toBe(false);
    });

    liveIt('should autocomplete database names', async () => {
      if (!client) {
        throw new Error('Required live fixture unavailable: OATHNET_API_KEY not set');
      }

      const result = await client.utility.dbnameAutocomplete('linkedin');
      expect(Array.isArray(result)).toBe(true);
    });

    liveIt('should return results for common prefix', async () => {
      if (!client) {
        throw new Error('Required live fixture unavailable: OATHNET_API_KEY not set');
      }

      const result = await client.utility.dbnameAutocomplete('face');
      expect(Array.isArray(result)).toBe(true);
    });
  });
});
