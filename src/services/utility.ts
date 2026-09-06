/**
 * Utility Service
 */

import { OathNetClient } from '../client';

export class UtilityService {
  constructor(private client: OathNetClient) {}

  /**
   * Suggest database names from the legacy catalog cache.
   * Returns a string array. An omitted or empty query returns an empty array.
   */
  async dbnameAutocomplete(query?: string): Promise<string[]> {
    return this.client.get<string[]>('/service/dbname-autocomplete', {
      q: query,
    });
  }

}
