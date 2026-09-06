/**
 * Exports V2 Service
 */

import { DownloadResponse, OathNetClient, OathNetRequestOptions } from '../client';
import { waitForJob, wrapJobResponse } from '../jobs';
import {
  ApiResponse,
  ExportJobData,
  V2ExportJobListOptions,
  V2ExportJobListResponse,
  OathNetError,
} from '../types';
import * as fs from 'fs';
import * as path from 'path';

export interface ExportCreateOptions {
  format?: 'json' | 'jsonl' | 'csv' | 'txt' | 'html';
  limit?: number;
  fields?: string[];
  search?: Record<string, any>;
  service?: 'stealer' | 'victims' | 'breach';
  queryConfig?: Record<string, any>;
  query_config?: Record<string, any>;
}

/** Complete POST /service/v2/exports body. Supply type or service and a search definition. */
export interface ExportCreateRequest extends ExportCreateOptions {
  type?: 'docs' | 'victims' | 'breach';
}

export class ExportsService {
  constructor(private client: OathNetClient) {}

  /**
   * Create an export job
   */
  async create(
    exportType: 'docs' | 'victims' | 'breach' | ExportCreateRequest,
    options: ExportCreateOptions = {}
  ): Promise<ApiResponse<ExportJobData>> {
    const request = typeof exportType === 'string' ? { ...options, type: exportType } : exportType;
    const body: Record<string, any> = {
      ...(request.type !== undefined ? { type: request.type } : {}),
      format: request.format ?? 'jsonl',
    };

    if (request.limit !== undefined) body.limit = request.limit;
    if (request.fields !== undefined) body.fields = request.fields;
    if (request.search !== undefined) body.search = request.search;
    if (request.service !== undefined) body.service = request.service;
    if (request.queryConfig !== undefined || request.query_config !== undefined) {
      body.query_config = request.queryConfig ?? request.query_config;
    }

    const data = await this.client.post<any>('/service/v2/exports', body);
    return wrapJobResponse<ExportJobData>(data);
  }

  /**
   * OperationId-compatible alias for POST /service/v2/exports.
   */
  async createExportV2(
    exportType: 'docs' | 'victims' | 'breach' | ExportCreateRequest,
    options: ExportCreateOptions = {}
  ): Promise<ApiResponse<ExportJobData>> {
    return this.create(exportType, options);
  }

  /**
   * Get export job status
   */
  async getStatus(jobId: string, options?: OathNetRequestOptions): Promise<ApiResponse<ExportJobData>> {
    const requestPath = `/service/v2/exports/${this.encode(jobId)}`;
    if (options) {
      const data = await this.client.get<unknown>(requestPath, undefined, options);
      return wrapJobResponse<ExportJobData>(data, true);
    }
    const data = await this.client.get<any>(
      requestPath
    );
    return wrapJobResponse<ExportJobData>(data, true);
  }

  /**
   * OperationId-compatible alias for GET /service/v2/exports/{job_id}.
   */
  async getExportV2(jobId: string): Promise<ApiResponse<ExportJobData>> {
    return this.getStatus(jobId);
  }

  /**
   * List export jobs.
   */
  async list(
    options?: V2ExportJobListOptions
  ): Promise<V2ExportJobListResponse>;
  async list(
    page?: number,
    pageSize?: number
  ): Promise<V2ExportJobListResponse>;
  async list(
    optionsOrPage?: V2ExportJobListOptions | number,
    pageSize?: number
  ): Promise<V2ExportJobListResponse> {
    const params = this.buildListParams(optionsOrPage, pageSize);
    return this.client.get<V2ExportJobListResponse>(
      '/service/v2/exports/list',
      params
    );
  }

  /**
   * OperationId-compatible alias for GET /service/v2/exports/list.
   */
  async listExportsV2(
    options?: V2ExportJobListOptions
  ): Promise<V2ExportJobListResponse>;
  async listExportsV2(
    page?: number,
    pageSize?: number
  ): Promise<V2ExportJobListResponse>;
  async listExportsV2(
    optionsOrPage?: V2ExportJobListOptions | number,
    pageSize?: number
  ): Promise<V2ExportJobListResponse> {
    const params = this.buildListParams(optionsOrPage, pageSize);
    return this.client.get<V2ExportJobListResponse>(
      '/service/v2/exports/list',
      params
    );
  }

  /**
   * Download export file
   */
  async download(jobId: string, outputPath?: string): Promise<Buffer | string> {
    const data = await this.client.getRaw(
      `/service/v2/exports/${this.encode(jobId)}/download`
    );

    if (outputPath) {
      fs.writeFileSync(outputPath, data);
      return path.resolve(outputPath);
    }

    return data;
  }

  /** Download bytes with content headers, including the server's filename. */
  async downloadResponse(jobId: string): Promise<DownloadResponse> {
    return this.client.getRawResponse(`/service/v2/exports/${this.encode(jobId)}/download`);
  }

  /**
   * OperationId-compatible alias for GET /service/v2/exports/{job_id}/download.
   */
  async downloadExportV2(
    jobId: string,
    outputPath?: string
  ): Promise<Buffer | string> {
    return this.download(jobId, outputPath);
  }

  /**
   * Wait for export job to complete
   */
  async waitForCompletion(
    jobId: string,
    pollInterval: number = 2000,
    timeout: number = 600000
  ): Promise<ApiResponse<ExportJobData>> {
    return waitForJob((remaining, signal) => this.getStatus(jobId, { timeout: remaining, signal }), pollInterval, timeout);
  }

  /**
   * Create export, wait for completion, and download
   */
  async export(
    exportType: 'docs' | 'victims' | 'breach',
    outputPath: string,
    options: ExportCreateOptions = {},
    timeout: number = 600000
  ): Promise<string> {
    const job = await this.create(exportType, options);
    if (!job.data?.job_id) {
      throw new Error('Failed to create export job');
    }
    const result = await this.waitForCompletion(job.data.job_id, 2000, timeout);
    if (result.data?.status !== 'completed') {
      throw new OathNetError(`Export job ended with status ${result.data?.status}`, undefined, result);
    }
    return this.download(job.data.job_id, outputPath) as Promise<string>;
  }

  private encode(value: string): string {
    return encodeURIComponent(value);
  }

  private buildListParams(
    optionsOrPage?: V2ExportJobListOptions | number,
    pageSize?: number
  ): Record<string, any> {
    if (typeof optionsOrPage === 'number') {
      return {
        page: optionsOrPage,
        ...(pageSize !== undefined ? { page_size: pageSize } : {}),
      };
    }

    const options = optionsOrPage ?? {};
    const params: Record<string, any> = {};
    if (options.page !== undefined) params.page = options.page;
    if (options.pageSize !== undefined || options.page_size !== undefined) {
      params.page_size = options.pageSize ?? options.page_size;
    }
    return params;
  }
}
