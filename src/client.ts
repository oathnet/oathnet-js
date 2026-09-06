/**
 * OathNet API Client
 */

import axios, { AxiosInstance, AxiosResponse } from 'axios';
import {
  OathNetError,
  AuthenticationError,
  ValidationError,
  NotFoundError,
  QuotaExceededError,
  RateLimitError,
} from './types';
import { SearchService } from './services/search';
import { OSINTService } from './services/osint';
import { StealerV2Service } from './services/stealer';
import { VictimsService } from './services/victims';
import { FileSearchService } from './services/fileSearch';
import { ExportsService } from './services/exports';
import { BulkSearchService } from './services/bulkSearch';
import { UtilityService } from './services/utility';
import { ScannersService } from './services/scanners';
import { BreachV2Service } from './services/breach';
import { serializeQuery } from './query';

export interface OathNetClientOptions {
  baseUrl?: string;
  timeout?: number;
}

export interface OathNetRequestOptions {
  /** Upper bound for this request, in milliseconds. The client timeout still applies. */
  timeout?: number;
  signal?: AbortSignal;
}

/** File bytes and response metadata, including headers on access previews. */
export interface DownloadResponse {
  body: Buffer;
  statusCode: number;
  headers: Record<string, string | string[]>;
}

export class OathNetClient {
  private httpClient: AxiosInstance;
  private _search?: SearchService;
  private _osint?: OSINTService;
  private _stealer?: StealerV2Service;
  private _victims?: VictimsService;
  private _fileSearch?: FileSearchService;
  private _exports?: ExportsService;
  private _bulkSearch?: BulkSearchService;
  private _utility?: UtilityService;
  private _scanners?: ScannersService;
  private _breach?: BreachV2Service;

  constructor(
    public readonly apiKey: string,
    options: OathNetClientOptions = {}
  ) {
    if (!apiKey) {
      throw new Error('API key is required');
    }

    const baseUrl = options.baseUrl || 'https://oathnet.org/api';
    const apiOrigin = new URL(baseUrl).origin;
    const timeout = options.timeout ?? 30000;

    this.httpClient = axios.create({
      baseURL: baseUrl,
      timeout: timeout,
      paramsSerializer: { serialize: serializeQuery },
      responseType: 'json',
      beforeRedirect: (redirectOptions: any) => {
        const hostname = String(redirectOptions.hostname);
        const urlHostname = hostname.includes(':') && !hostname.startsWith('[') ? `[${hostname}]` : hostname;
        const redirectedOrigin = new URL(`${redirectOptions.protocol}//${urlHostname}${redirectOptions.port ? `:${redirectOptions.port}` : ''}`).origin;
        if (redirectedOrigin !== apiOrigin) {
          for (const key of Object.keys(redirectOptions.headers || {})) {
            if (key.toLowerCase() === 'x-api-key') delete redirectOptions.headers[key];
          }
        }
      },
      headers: {
        'x-api-key': apiKey,
        'Content-Type': 'application/json',
      },
    });
    this.httpClient.interceptors.request.use(config => {
      const target = new URL(config.url || '', `${config.baseURL?.replace(/\/$/, '')}/`);
      if (target.origin !== apiOrigin) config.headers.delete('x-api-key');
      return config;
    });
  }

  /**
   * Make a GET request to the API
   */
  async get<T>(path: string, params?: Record<string, any>, options: OathNetRequestOptions = {}): Promise<T> {
    try {
      const clientTimeout = this.httpClient.defaults.timeout;
      const timeout = options.timeout === undefined ? undefined
        : clientTimeout && clientTimeout > 0 ? Math.min(clientTimeout, options.timeout) : options.timeout;
      const response = await this.httpClient.get<T>(path, { params, signal: options.signal, ...(timeout !== undefined ? { timeout } : {}) });
      return this.handleResponse(response);
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Make a POST request to the API
   */
  async post<T>(path: string, data?: any): Promise<T> {
    try {
      const response = await this.httpClient.post<T>(path, data);
      return this.handleResponse(response);
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Make a PATCH request to the API
   */
  async patch<T>(path: string, data?: any): Promise<T> {
    try {
      const response = await this.httpClient.patch<T>(path, data);
      return this.handleResponse(response);
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Make a DELETE request to the API
   */
  async delete<T = void>(path: string): Promise<T> {
    try {
      const response = await this.httpClient.delete<T>(path);
      return this.handleResponse(response);
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Download raw bytes from the API
   */
  async getRaw(path: string): Promise<Buffer> {
    return (await this.getRawResponse(path)).body;
  }

  /** Download bytes while retaining content type, filename, and access headers. */
  async getRawResponse(path: string): Promise<DownloadResponse> {
    try {
      const response = await this.httpClient.get(path, {
        responseType: 'arraybuffer',
      });
      this.throwIfJsonDownloadError(response);
      const headers = Object.fromEntries(Object.entries(response.headers)
        .filter(([, value]) => value !== undefined && value !== null && value !== false)
        .map(([key, value]) => [key.toLowerCase(), Array.isArray(value) ? value.map(String) : String(value)]));
      return { body: Buffer.from(response.data), statusCode: response.status, headers };
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Download plain text from the API
   */
  async getText(path: string, params?: Record<string, any>): Promise<string> {
    try {
      const response = await this.httpClient.get<string>(path, {
        params,
        responseType: 'text',
        headers: {
          Accept: 'text/plain',
        },
      });
      this.throwIfJsonDownloadError(response);
      if (typeof response.data !== 'string') {
        throw new OathNetError('Expected a text response', response.status);
      }
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  private handleResponse<T>(response: AxiosResponse<T>): T {
    if (response.status === 204 || response.status === 205) {
      return undefined as T;
    }
    if (response.data === null || typeof response.data !== 'object') {
      throw new OathNetError('Expected a JSON object or array in the API response', response.status);
    }
    return response.data;
  }

  private throwIfJsonDownloadError(response: AxiosResponse): void {
    if (response.headers['content-disposition']) return;
    const contentType = String(response.headers['content-type'] || '').split(';')[0].trim();
    if (contentType !== 'application/json' && !contentType.endsWith('+json')) return;
    let payload: any = response.data;
    if (Buffer.isBuffer(payload)) payload = payload.toString('utf8');
    if (typeof payload === 'string') {
      try { payload = JSON.parse(payload); } catch { return; }
    }
    if (payload?.success === false) {
      const message = typeof payload.message === 'string' ? payload.message : 'Download returned an API error';
      throw new OathNetError(message, response.status, payload);
    }
  }

  private handleError(error: any): Error {
    if (axios.isAxiosError(error) && error.response) {
      const status = error.response.status;
      let data: any = error.response.data;
      if (Buffer.isBuffer(data) || data instanceof ArrayBuffer || ArrayBuffer.isView(data)) {
        data = Buffer.from(data instanceof ArrayBuffer ? new Uint8Array(data) : data as Uint8Array).toString('utf8');
      }
      if (typeof data === 'string') {
        try { data = JSON.parse(data); } catch { /* Preserve non-JSON error text. */ }
      }
      const message = [data?.message, data?.error, data?.detail, error.message]
        .find(value => typeof value === 'string' && value.length > 0) || `HTTP ${status}`;
      let mapped: OathNetError;
      switch (status) {
        case 401:
          mapped = new AuthenticationError(message, data);
          break;
        case 400:
          mapped = new ValidationError(message, data);
          break;
        case 404:
          mapped = new NotFoundError(message, data);
          break;
        case 429:
          mapped = message.toLowerCase().includes('quota')
            ? new QuotaExceededError(message, data)
            : new RateLimitError(message, data);
          break;
        default:
          mapped = new OathNetError(message, status, data);
      }
      const retryAfter = error.response.headers?.['retry-after'];
      if (retryAfter !== undefined && retryAfter !== null) mapped.retryAfter = String(retryAfter);
      return mapped;
    }
    if (axios.isAxiosError(error)) {
      const mapped = new OathNetError(error.message);
      mapped.code = error.code;
      return mapped;
    }
    return error;
  }

  // Service accessors
  get search(): SearchService {
    if (!this._search) {
      this._search = new SearchService(this);
    }
    return this._search;
  }

  get osint(): OSINTService {
    if (!this._osint) {
      this._osint = new OSINTService(this);
    }
    return this._osint;
  }

  get stealer(): StealerV2Service {
    if (!this._stealer) {
      this._stealer = new StealerV2Service(this);
    }
    return this._stealer;
  }

  get victims(): VictimsService {
    if (!this._victims) {
      this._victims = new VictimsService(this);
    }
    return this._victims;
  }

  get fileSearch(): FileSearchService {
    if (!this._fileSearch) {
      this._fileSearch = new FileSearchService(this);
    }
    return this._fileSearch;
  }

  get exports(): ExportsService {
    if (!this._exports) {
      this._exports = new ExportsService(this);
    }
    return this._exports;
  }

  get bulkSearch(): BulkSearchService {
    if (!this._bulkSearch) {
      this._bulkSearch = new BulkSearchService(this);
    }
    return this._bulkSearch;
  }

  get utility(): UtilityService {
    if (!this._utility) {
      this._utility = new UtilityService(this);
    }
    return this._utility;
  }

  get scanners(): ScannersService {
    if (!this._scanners) {
      this._scanners = new ScannersService(this);
    }
    return this._scanners;
  }

  get breach(): BreachV2Service {
    if (!this._breach) {
      this._breach = new BreachV2Service(this);
    }
    return this._breach;
  }
}
