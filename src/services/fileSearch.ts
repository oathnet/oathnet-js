import { normalizeSearchResponse } from '../responses';
/**
 * File Search V2 Service
 */

import { OathNetClient, OathNetRequestOptions } from '../client';
import { waitForJob, wrapJobResponse } from '../jobs';
import {
  ApiResponse,
  FileSearchJobData,
  V2FileMetadataSearchRequest,
  V2FileMetadataSearchResponse,
} from '../types';

const FILE_METADATA_SEARCH_PATH = '/service/v2/files/search';

export interface FileSearchCreateOptions {
  searchMode?: 'literal' | 'regex' | 'wildcard';
  search_mode?: 'literal' | 'regex' | 'wildcard';
  logIds?: string[];
  log_ids?: string[];
  includeMatches?: boolean;
  include_matches?: boolean;
  caseSensitive?: boolean;
  case_sensitive?: boolean;
  contextLines?: number;
  context_lines?: number;
  filePattern?: string;
  file_pattern?: string;
  maxMatches?: number;
  max_matches?: number;
}

export class FileSearchService {
  constructor(private client: OathNetClient) {}

  /**
   * Search sanitized victim file metadata.
   */
  async searchMetadata(
    request: V2FileMetadataSearchRequest = {}
  ): Promise<V2FileMetadataSearchResponse> {
    const params = this.normalizeMetadataRequest(request);
    return normalizeSearchResponse(await this.client.get<V2FileMetadataSearchResponse>(
      FILE_METADATA_SEARCH_PATH,
      params
    ));
  }

  /**
   * OperationId-compatible alias for GET /service/v2/files/search.
   */
  async searchFilesMetadataV2(
    request: V2FileMetadataSearchRequest = {}
  ): Promise<V2FileMetadataSearchResponse> {
    return this.searchMetadata(request);
  }

  /**
   * Search sanitized victim file metadata with a JSON body.
   */
  async searchMetadataPost(
    request: V2FileMetadataSearchRequest = {}
  ): Promise<V2FileMetadataSearchResponse> {
    const data = this.normalizeMetadataRequest(request);
    return normalizeSearchResponse(await this.client.post<V2FileMetadataSearchResponse>(
      FILE_METADATA_SEARCH_PATH,
      data
    ));
  }

  /**
   * OperationId-compatible alias for POST /service/v2/files/search.
   */
  async searchFilesMetadataV2Post(
    request: V2FileMetadataSearchRequest = {}
  ): Promise<V2FileMetadataSearchResponse> {
    return this.searchMetadataPost(request);
  }

  /**
   * Create a file search job
   */
  async create(
    expression: string,
    options: FileSearchCreateOptions = {}
  ): Promise<ApiResponse<FileSearchJobData>> {
    const body: Record<string, any> = {
      expression,
      search_mode: options.searchMode ?? options.search_mode ?? 'literal',
      include_matches: options.includeMatches ?? options.include_matches ?? true,
      case_sensitive: options.caseSensitive ?? options.case_sensitive ?? false,
      context_lines: options.contextLines ?? options.context_lines ?? 2,
      max_matches: options.maxMatches ?? options.max_matches ?? 100,
    };

    if (options.logIds !== undefined || options.log_ids !== undefined) body.log_ids = options.logIds ?? options.log_ids;
    if (options.filePattern !== undefined || options.file_pattern !== undefined) body.file_pattern = options.filePattern ?? options.file_pattern;

    const data = await this.client.post<any>('/service/v2/file-search', body);
    return wrapJobResponse<FileSearchJobData>(data);
  }

  /**
   * Get file search job status
   */
  async getStatus(jobId: string, options?: OathNetRequestOptions): Promise<ApiResponse<FileSearchJobData>> {
    const requestPath = `/service/v2/file-search/${encodeURIComponent(jobId)}`;
    const data = options
      ? await this.client.get<unknown>(requestPath, undefined, options)
      : await this.client.get<unknown>(requestPath);
    return wrapJobResponse<FileSearchJobData>(data, true);
  }

  /** Create a content-search job scoped to the supplied victim log IDs. */
  async createFileSearchV2(expression: string, options: FileSearchCreateOptions = {}): Promise<ApiResponse<FileSearchJobData>> {
    return this.create(expression, options);
  }

  /** Read the current content-search snapshot without polling. */
  async getFileSearchV2(jobId: string): Promise<ApiResponse<FileSearchJobData>> { return this.getStatus(jobId); }

  /**
   * Wait for file search job to complete
   */
  async waitForCompletion(
    jobId: string,
    pollInterval: number = 2000,
    timeout: number = 300000
  ): Promise<ApiResponse<FileSearchJobData>> {
    return waitForJob((remaining, signal) => this.getStatus(jobId, { timeout: remaining, signal }), pollInterval, timeout);
  }

  /**
   * Create a file search and wait for results
   */
  async search(
    expression: string,
    options: FileSearchCreateOptions = {},
    timeout: number = 300000
  ): Promise<ApiResponse<FileSearchJobData>> {
    const job = await this.create(expression, options);
    if (!job.data?.job_id) {
      throw new Error('Failed to create file search job');
    }
    return this.waitForCompletion(job.data.job_id, 2000, timeout);
  }

  private normalizeMetadataRequest(
    request: V2FileMetadataSearchRequest
  ): Record<string, any> {
    const params: Record<string, any> = {};
    this.assign(params, 'q', request.q);
    this.assign(params, 'log_id', request.logId ?? request.log_id);
    this.assign(params, 'name', request.name);
    this.assign(params, 'folder', request.folder);
    this.assign(params, 'kind', request.kind);
    this.assign(params, 'ext', request.ext);
    this.assign(params, 'size_min', request.sizeMin ?? request.size_min);
    this.assign(params, 'size_max', request.sizeMax ?? request.size_max);
    this.assign(params, 'page_size', request.pageSize ?? request.page_size);
    this.assign(params, 'cursor', request.cursor);
    this.assign(params, 'search_id', request.searchId ?? request.search_id);

    for (const [key, value] of Object.entries(request)) {
      if (
        value !== undefined &&
        !(key in params) &&
        !['logId', 'sizeMin', 'sizeMax', 'pageSize', 'searchId'].includes(key)
      ) {
        params[key] = value;
      }
    }

    return params;
  }

  private assign(
    params: Record<string, any>,
    key: string,
    value: unknown
  ): void {
    if (value !== undefined) {
      params[key] = value;
    }
  }
}
