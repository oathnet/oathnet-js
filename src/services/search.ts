/**
 * Search Service - Breach and Stealer search
 */

import { OathNetClient } from '../client';
import {
  ApiResponse,
  SearchSessionData,
  SearchSessionType,
  BreachSearchData,
  StealerSearchData,
} from '../types';

export interface SearchSessionInitOptions {
  searchType?: SearchSessionType | string;
  search_type?: SearchSessionType | string;
}

export interface BreachSearchOptions {
  page?: number;
  pageSize?: number;
  page_size?: number;
  cursor?: string;
  dbnames?: string;
  searchId?: string;
  search_id?: string;
}

export interface StealerSearchOptions {
  page?: number;
  pageSize?: number;
  page_size?: number;
  cursor?: string;
  dbnames?: string;
  searchId?: string;
  search_id?: string;
}

export class SearchService {
  constructor(private client: OathNetClient) {}

  /**
   * Initialize a search session
   */
  async initSession(
    query: string,
    options: SearchSessionInitOptions | SearchSessionType | string = {}
  ): Promise<ApiResponse<SearchSessionData>> {
    const body: Record<string, any> = { query };
    const searchType =
      typeof options === 'string'
        ? options
        : options.searchType ?? options.search_type;

    if (searchType !== undefined) {
      body.search_type = searchType;
    }

    return this.client.post<ApiResponse<SearchSessionData>>(
      '/service/search/init',
      body
    );
  }

  /**
   * Search breach database
   */
  async breach(
    query: string,
    options: BreachSearchOptions = {}
  ): Promise<ApiResponse<BreachSearchData>> {
    const params: Record<string, any> = { q: query };
    if (options.page !== undefined) params.page = options.page;
    if (options.pageSize !== undefined || options.page_size !== undefined) params.page_size = options.pageSize ?? options.page_size;
    if (options.cursor) params.cursor = options.cursor;
    if (options.dbnames) params.dbnames = options.dbnames;
    if (options.searchId !== undefined || options.search_id !== undefined) params.search_id = options.searchId ?? options.search_id;

    return this.client.get<ApiResponse<BreachSearchData>>(
      '/service/search-breach',
      params
    );
  }

  /**
   * Search stealer database (legacy)
   */
  async stealer(
    query: string,
    options: StealerSearchOptions = {}
  ): Promise<ApiResponse<StealerSearchData>> {
    const params: Record<string, any> = { q: query };
    if (options.page !== undefined) params.page = options.page;
    if (options.pageSize !== undefined || options.page_size !== undefined) params.page_size = options.pageSize ?? options.page_size;
    if (options.cursor) params.cursor = options.cursor;
    if (options.dbnames) params.dbnames = options.dbnames;
    if (options.searchId !== undefined || options.search_id !== undefined) params.search_id = options.searchId ?? options.search_id;

    return this.client.get<ApiResponse<StealerSearchData>>(
      '/service/search-stealer',
      params
    );
  }
}
