import { normalizeSearchResponse, normalizeInvestigationResponse } from '../responses';
/**
 * Stealer V2 Service
 */

import { OathNetClient } from '../client';
import { normalizeSearchBody, serializeQuery } from '../query';
import {
  ApiResponse,
  StructuredFilterNode,
  SubdomainData,
  V2InvestigationSearchOptions,
  V2InvestigationSearchRequest,
  V2InvestigationSearchResponse,
  V2PhonebookOptions,
  V2PhonebookPageOptions,
  V2PhonebookPageData,
  V2PhonebookPageResponse,
  V2PhonebookInitialPagesResponse,
  V2PhonebookRequest,
  V2PhonebookResponse,
  V2SearchPostBody,
  V2StealerSearchOptions,
  V2StealerSearchRequest,
  V2StealerSearchPostOptions,
  V2StealerData,
} from '../types';

const STEALER_SEARCH_PATH = '/service/v2/stealer/search';
const STEALER_SUBDOMAIN_PATH = '/service/v2/stealer/subdomain';
const STEALER_INVESTIGATION_PATH = '/service/v2/stealer/investigation/search';
const LEGACY_INVESTIGATION_PATH = '/service/v2/investigate/search';
const PHONEBOOK_PATH = '/service/v2/phonebook';

export interface StealerSubdomainOptions {
  q?: string;
  query?: string;
  alive?: boolean;
  isAlive?: boolean;
  is_alive?: boolean;
  searchId?: string;
  search_id?: string;
}

const STEALER_ARRAY_PARAMS: Array<[keyof V2StealerSearchOptions, string]> = [
  ['domains', 'domain'],
  ['domain[]', 'domain'],
  ['subdomains', 'subdomain'],
  ['subdomain[]', 'subdomain'],
  ['usernames', 'username'],
  ['username[]', 'username'],
  ['passwords', 'password'],
  ['password[]', 'password'],
  ['passwordHashes', 'password_hash'],
  ['password_hash[]', 'password_hash'],
  ['paths', 'path'],
  ['path[]', 'path'],
  ['emails', 'email'],
  ['email[]', 'email'],
  ['emailDomains', 'email_domain'],
  ['email_domain[]', 'email_domain'],
  ['ips', 'ip'],
  ['ip[]', 'ip'],
  ['hwids', 'hwid'],
  ['hwid[]', 'hwid'],
  ['discordIds', 'discord_id'],
  ['discord_id[]', 'discord_id'],
  ['sourceTypes', 'source_type'],
  ['source_type[]', 'source_type'],
  ['archiveHashes', 'archive_hash'],
  ['archive_hash[]', 'archive_hash'],
  ['canonicalCredentialIds', 'canonical_credential_id'],
  ['canonical_credential_id[]', 'canonical_credential_id'],
  ['fields', 'fields'],
  ['fields[]', 'fields'],
  ['domain', 'domain'],
  ['subdomain', 'subdomain'],
  ['username', 'username'],
  ['password', 'password'],
  ['password_hash', 'password_hash'],
  ['path', 'path'],
  ['email', 'email'],
  ['email_domain', 'email_domain'],
  ['ip', 'ip'],
  ['hwid', 'hwid'],
  ['discord_id', 'discord_id'],
  ['source_type', 'source_type'],
  ['archive_hash', 'archive_hash'],
  ['canonical_credential_id', 'canonical_credential_id'],
];

const KNOWN_STEALER_SEARCH_OPTION_KEYS = new Set<string>([
  'q',
  'cursor',
  'page',
  'pageSize',
  'page_size',
  'sort',
  'wildcard',
  'logic',
  'logId',
  'log_id',
  'hasLogId',
  'has_log_id',
  'from',
  'to',
  'dateField',
  'date_field',
  'filter',
  'filterId',
  'filter_id',
  'searchId',
  'search_id',
  'view',
  ...STEALER_ARRAY_PARAMS.map(([key]) => key as string),
]);

export interface StealerSearchOptions extends V2StealerSearchOptions {}

export class StealerV2Service {
  constructor(private client: OathNetClient) {}

  /**
   * Search V2 stealer database
   */
  async search(
    query?: string,
    options?: StealerSearchOptions
  ): Promise<ApiResponse<V2StealerData>>;
  async search(
    options?: StealerSearchOptions
  ): Promise<ApiResponse<V2StealerData>>;
  async search(
    queryOrOptions?: string | StealerSearchOptions,
    options: StealerSearchOptions = {}
  ): Promise<ApiResponse<V2StealerData>> {
    const searchOptions = this.normalizeSearchOptions(queryOrOptions, options);
    if (this.shouldUsePostSearch(searchOptions)) {
      return this.searchPost(
        this.buildPostBodyFromSearchOptions(searchOptions),
        searchOptions as V2StealerSearchPostOptions
      );
    }

    return this.searchWithOptions(searchOptions);
  }

  /**
   * OperationId-compatible alias for GET /service/v2/stealer/search.
   */
  async searchStealerV2(
    query?: string,
    options?: StealerSearchOptions
  ): Promise<ApiResponse<V2StealerData>>;
  async searchStealerV2(
    options?: StealerSearchOptions
  ): Promise<ApiResponse<V2StealerData>>;
  async searchStealerV2(
    queryOrOptions?: string | StealerSearchOptions,
    options: StealerSearchOptions = {}
  ): Promise<ApiResponse<V2StealerData>> {
    return this.searchWithOptions(queryOrOptions, options);
  }

  /**
   * Search V2 stealer records with a JSON filter body.
   */
  async searchPost(
    body: V2StealerSearchRequest = {},
    options: V2StealerSearchPostOptions = {}
  ): Promise<ApiResponse<V2StealerData>> {
    const params = this.buildSearchPostParams(options);
    const path = this.buildPathWithQuery(STEALER_SEARCH_PATH, params);
    const data = this.normalizeSearchPostBody(body);

    return normalizeSearchResponse(await this.client.post<ApiResponse<V2StealerData>>(path, data));
  }

  /**
   * OperationId-compatible alias for POST /service/v2/stealer/search.
   */
  async searchStealerV2Post(
    body: V2StealerSearchRequest = {},
    options: V2StealerSearchPostOptions = {}
  ): Promise<ApiResponse<V2StealerData>> {
    return this.searchPost(body, options);
  }

  private async searchWithOptions(
    queryOrOptions?: string | StealerSearchOptions,
    options: StealerSearchOptions = {}
  ): Promise<ApiResponse<V2StealerData>> {
    const searchOptions = this.normalizeSearchOptions(queryOrOptions, options);
    const params = this.buildSearchParams(searchOptions);
    return normalizeSearchResponse(await this.client.get<ApiResponse<V2StealerData>>(
      STEALER_SEARCH_PATH,
      params
    ));
  }

  /**
   * Extract subdomains from stealer data
   */
  async subdomain(
    domain: string,
    queryOrOptions?: string | StealerSubdomainOptions,
    options: StealerSubdomainOptions = {}
  ): Promise<ApiResponse<SubdomainData>> {
    const params: Record<string, any> = { domain };
    const requestOptions =
      typeof queryOrOptions === 'string'
        ? { ...options, q: queryOrOptions }
        : queryOrOptions ?? options;
    const query = requestOptions.q ?? requestOptions.query;
    const isAlive =
      requestOptions.alive ?? requestOptions.isAlive ?? requestOptions.is_alive;
    const searchId = requestOptions.searchId ?? requestOptions.search_id;

    if (query) params.q = query;
    if (isAlive !== undefined) params.alive = isAlive;
    if (requestOptions.is_alive !== undefined) params.is_alive = requestOptions.is_alive;
    if (searchId !== undefined) params.search_id = searchId;

    return this.client.get<ApiResponse<SubdomainData>>(
      STEALER_SUBDOMAIN_PATH,
      params
    );
  }

  /**
   * OperationId-compatible alias for GET /service/v2/stealer/subdomain.
   */
  async extractSubdomainV2(
    domain: string,
    options: StealerSubdomainOptions = {}
  ): Promise<ApiResponse<SubdomainData>> {
    return this.subdomain(domain, options);
  }

  /**
   * Run the canonical GET stealer investigation search.
   */
  async investigate(
    query?: string,
    options?: V2InvestigationSearchOptions
  ): Promise<V2InvestigationSearchResponse>;
  async investigate(
    options?: V2InvestigationSearchOptions
  ): Promise<V2InvestigationSearchResponse>;
  async investigate(
    queryOrOptions?: string | V2InvestigationSearchOptions,
    options: V2InvestigationSearchOptions = {}
  ): Promise<V2InvestigationSearchResponse> {
    const searchOptions = this.normalizeInvestigationOptions(
      queryOrOptions,
      options
    );
    if (
      searchOptions.filters !== undefined ||
      searchOptions.cursors !== undefined
    ) {
      return this.investigatePost(
        this.buildInvestigationBodyFromOptions(searchOptions)
      );
    }

    return this.investigateWithPath(
      STEALER_INVESTIGATION_PATH,
      searchOptions
    );
  }

  /**
   * OperationId-compatible alias for GET /service/v2/stealer/investigation/search.
   */
  async investigateStealerV2(
    query?: string,
    options?: V2InvestigationSearchOptions
  ): Promise<V2InvestigationSearchResponse>;
  async investigateStealerV2(
    options?: V2InvestigationSearchOptions
  ): Promise<V2InvestigationSearchResponse>;
  async investigateStealerV2(
    queryOrOptions?: string | V2InvestigationSearchOptions,
    options: V2InvestigationSearchOptions = {}
  ): Promise<V2InvestigationSearchResponse> {
    return this.investigateWithPath(
      STEALER_INVESTIGATION_PATH,
      queryOrOptions,
      options
    );
  }

  /**
   * Run the canonical POST stealer investigation search.
   */
  async investigatePost(
    request: V2InvestigationSearchRequest = {}
  ): Promise<V2InvestigationSearchResponse> {
    return this.investigatePostWithPath(STEALER_INVESTIGATION_PATH, request);
  }

  /**
   * OperationId-compatible alias for POST /service/v2/stealer/investigation/search.
   */
  async investigateStealerV2Post(
    request: V2InvestigationSearchRequest = {}
  ): Promise<V2InvestigationSearchResponse> {
    return this.investigatePost(request);
  }

  /**
   * Deprecated operationId-compatible alias for GET /service/v2/investigate/search.
   */
  async investigateV2Alias(
    query?: string,
    options?: V2InvestigationSearchOptions
  ): Promise<V2InvestigationSearchResponse>;
  async investigateV2Alias(
    options?: V2InvestigationSearchOptions
  ): Promise<V2InvestigationSearchResponse>;
  async investigateV2Alias(
    queryOrOptions?: string | V2InvestigationSearchOptions,
    options: V2InvestigationSearchOptions = {}
  ): Promise<V2InvestigationSearchResponse> {
    return this.investigateWithPath(
      LEGACY_INVESTIGATION_PATH,
      queryOrOptions,
      options
    );
  }

  /**
   * Deprecated operationId-compatible alias for POST /service/v2/investigate/search.
   */
  async investigateV2AliasPost(
    request: V2InvestigationSearchRequest = {}
  ): Promise<V2InvestigationSearchResponse> {
    return this.investigatePostWithPath(LEGACY_INVESTIGATION_PATH, request);
  }

  /**
   * Get raw Phonebook domain intelligence.
   */
  async phonebook(
    domain: string,
    options?: V2PhonebookOptions
  ): Promise<V2PhonebookResponse>;
  async phonebook(request: V2PhonebookRequest): Promise<V2PhonebookResponse>;
  async phonebook(
    domainOrRequest: string | V2PhonebookRequest,
    options: V2PhonebookOptions = {}
  ): Promise<V2PhonebookResponse> {
    const params = this.buildPhonebookParams(domainOrRequest, options);
    return this.client.get<V2PhonebookResponse>(PHONEBOOK_PATH, params);
  }

  /**
   * OperationId-compatible alias for GET /service/v2/phonebook.
   */
  async getPhonebookV2(
    domain: string,
    options?: V2PhonebookOptions
  ): Promise<V2PhonebookResponse>;
  async getPhonebookV2(
    request: V2PhonebookRequest
  ): Promise<V2PhonebookResponse>;
  async getPhonebookV2(
    domainOrRequest: string | V2PhonebookRequest,
    options: V2PhonebookOptions = {}
  ): Promise<V2PhonebookResponse> {
    if (typeof domainOrRequest === 'string') {
      return this.phonebook(domainOrRequest, options);
    }
    return this.phonebook(domainOrRequest);
  }

  /** Fetch a bounded page. Keep filters and search_id unchanged on continuation. */
  async phonebookPage(kind: 'emails' | 'subdomains', domain: string, options: V2PhonebookPageOptions = {}): Promise<V2PhonebookPageResponse> {
    if (kind !== 'emails' && kind !== 'subdomains') throw new Error('Unknown Phonebook result type');
    const response = await this.client.get<V2PhonebookPageResponse>(`${PHONEBOOK_PATH}/${kind}`, { ...options, domain });
    if (response.success) this.validatePhonebookPage(response.data, kind, options.source ?? 'all');
    return response;
  }

  phonebookEmails(domain: string, options: V2PhonebookPageOptions = {}): Promise<V2PhonebookPageResponse> {
    return this.phonebookPage('emails', domain, options);
  }

  phonebookSubdomains(domain: string, options: V2PhonebookPageOptions = {}): Promise<V2PhonebookPageResponse> {
    return this.phonebookPage('subdomains', domain, options);
  }

  getPhonebookEmailsV2(domain: string, options: V2PhonebookPageOptions = {}): Promise<V2PhonebookPageResponse> {
    return this.phonebookEmails(domain, options);
  }

  getPhonebookSubdomainsV2(domain: string, options: V2PhonebookPageOptions = {}): Promise<V2PhonebookPageResponse> {
    return this.phonebookSubdomains(domain, options);
  }

  async phonebookInitialPages(domain: string, options: Omit<V2PhonebookPageOptions, 'cursor'> = {}): Promise<V2PhonebookInitialPagesResponse> {
    const response = await this.client.get<V2PhonebookInitialPagesResponse>(PHONEBOOK_PATH, { ...options, domain, paged: true });
    if (response.success) {
      this.validatePhonebookPage(response.data?.pages?.emails, 'emails', options.source ?? 'all');
      // The combined endpoint applies source to emails; host evidence always uses all.
      this.validatePhonebookPage(response.data?.pages?.subdomains, 'subdomains', 'all');
    }
    return response;
  }

  private validatePhonebookPage(page: V2PhonebookPageData | undefined, kind: string, source: string): void {
    // Django resolves URL/email/subdomain input to its registered domain using its PSL.
    // The returned canonical domain can legitimately differ from the caller's input.
    const rows = kind === 'emails' ? page?.emails : page?.subdomain_results;
    if (!page || typeof page.domain !== 'string' || page.kind !== kind || page.source !== source ||
        (rows !== undefined && !Array.isArray(rows)) || page.returned_count !== (rows?.length ?? 0) ||
        !Number.isInteger(page.page_size) || page.page_size < 1 || page.page_size > 100 || page.returned_count > page.page_size ||
        (page.next_cursor !== undefined && (typeof page.next_cursor !== 'string' || page.next_cursor.length === 0)) ||
        typeof page.has_more !== 'boolean' || Boolean(page.next_cursor) !== page.has_more ||
        !Number.isInteger(page.visible_limit) || page.visible_limit < -1 || page.limited !== (page.visible_limit >= 0)) {
      throw new Error('Inconsistent Phonebook page response');
    }
  }

  private async investigateWithPath(
    path: string,
    queryOrOptions?: string | V2InvestigationSearchOptions,
    options: V2InvestigationSearchOptions = {}
  ): Promise<V2InvestigationSearchResponse> {
    const searchOptions = this.normalizeInvestigationOptions(
      queryOrOptions,
      options
    );
    const params = this.buildInvestigationParams(searchOptions);
    return normalizeInvestigationResponse(await this.client.get<V2InvestigationSearchResponse>(path, params));
  }

  private async investigatePostWithPath(
    path: string,
    request: V2InvestigationSearchRequest
  ): Promise<V2InvestigationSearchResponse> {
    const data = this.normalizeInvestigationBody(request);
    return normalizeInvestigationResponse(await this.client.post<V2InvestigationSearchResponse>(path, data));
  }

  private normalizeInvestigationOptions(
    queryOrOptions?: string | V2InvestigationSearchOptions,
    options: V2InvestigationSearchOptions = {}
  ): V2InvestigationSearchOptions {
    if (typeof queryOrOptions === 'string') {
      return { ...options, q: queryOrOptions };
    }
    return queryOrOptions ?? options;
  }

  private normalizeSearchOptions(
    queryOrOptions?: string | StealerSearchOptions,
    options: StealerSearchOptions = {}
  ): StealerSearchOptions {
    if (typeof queryOrOptions === 'string') {
      return { ...options, q: queryOrOptions };
    }
    return queryOrOptions ?? options;
  }

  private buildSearchParams(options: StealerSearchOptions): Record<string, any> {
    const params: Record<string, any> = {};

    this.assign(params, 'q', options.q);
    this.assign(params, 'cursor', options.cursor);
    this.assign(params, 'page', options.page);
    this.assign(params, 'page_size', options.pageSize ?? options.page_size);
    this.assign(params, 'sort', options.sort);
    this.assign(params, 'from', options.from);
    this.assign(params, 'to', options.to);
    this.assign(params, 'date_field', options.dateField ?? options.date_field);
    this.assign(params, 'log_id', options.logId ?? options.log_id);
    this.assign(params, 'has_log_id', options.hasLogId ?? options.has_log_id);
    this.assign(params, 'wildcard', options.wildcard);
    this.assign(params, 'logic', options.logic);
    this.assign(params, 'filter', this.serializeFilter(options.filter));
    this.assign(params, 'filter_id', options.filterId ?? options.filter_id);
    this.assign(params, 'search_id', options.searchId ?? options.search_id);
    this.assign(params, 'view', options.view);

    for (const [optionKey, paramKey] of STEALER_ARRAY_PARAMS) {
      this.addArrayParam(params, paramKey, options[optionKey]);
    }

    for (const [key, value] of Object.entries(options)) {
      if (
        value !== undefined &&
        !KNOWN_STEALER_SEARCH_OPTION_KEYS.has(key) &&
        key.endsWith('[]')
      ) {
        this.addArrayParam(params, key.replace(/\[\]$/, ''), value);
      }
    }

    return params;
  }

  private buildSearchPostParams(
    options: V2StealerSearchPostOptions
  ): Record<string, any> {
    const params = this.buildSearchParams(options as StealerSearchOptions);
    delete params.q;
    delete params.filter;
    delete params.filter_id;
    return params;
  }

  private shouldUsePostSearch(options: StealerSearchOptions): boolean {
    return (
      options.filter !== undefined ||
      options.filterId !== undefined ||
      options.filter_id !== undefined
    );
  }

  private buildPostBodyFromSearchOptions(
    options: StealerSearchOptions
  ): V2SearchPostBody {
    const body: V2SearchPostBody = {};
    if (options.q !== undefined) {
      body.q = options.q;
    }
    if (options.filter !== undefined) {
      body.filter = options.filter as any;
    }
    const filterId = options.filterId ?? options.filter_id;
    if (filterId !== undefined) {
      body.filter_id = filterId;
    }
    return body;
  }

  private normalizeSearchPostBody(body: V2SearchPostBody): V2SearchPostBody {
    return normalizeSearchBody(body, STEALER_ARRAY_PARAMS as Array<[string, string]>);
  }

  private buildInvestigationParams(
    options: V2InvestigationSearchOptions
  ): Record<string, any> {
    const params: Record<string, any> = {};
    for (const key of ['credentials_cursor', 'victims_cursor', 'evidence_cursor', 'properties_cursor', 'files_cursor', 'related_credentials_cursor'] as const) {
      this.assign(params, key, options[key]);
    }

    this.assign(params, 'q', options.q);
    this.assign(params, 'scope', options.scope);
    this.assignInclude(params, options.include);
    this.assign(params, 'page', options.page);
    this.assign(params, 'page_size', options.pageSize ?? options.page_size);
    this.assign(params, 'search_id', options.searchId ?? options.search_id);
    this.assign(params, 'filter', this.serializeFilter(options.filter));
    this.assign(params, 'filter_id', options.filterId ?? options.filter_id);
    this.assign(
      params,
      'filter_mode',
      options.filterMode ?? options.filter_mode
    );
    this.assign(params, 'compact', options.compact);
    this.assign(params, 'view', options.view);
    this.assign(params, 'from', options.from);
    this.assign(params, 'to', options.to);
    this.assign(params, 'date_field', options.dateField ?? options.date_field);
    this.assign(params, 'sort', options.sort);
    this.assign(params, 'fields', options.fields);
    this.assign(params, 'wildcard', options.wildcard);
    this.assign(params, 'log_id', options.logId ?? options.log_id);
    this.assign(params, 'has_log_id', options.hasLogId ?? options.has_log_id);
    this.assign(
      params,
      'include_cookie_evidence',
      options.includeCookieEvidence ?? options.include_cookie_evidence
    );
    this.assign(
      params,
      'exclude_cookie_evidence',
      options.excludeCookieEvidence ?? options.exclude_cookie_evidence
    );

    return params;
  }

  private buildInvestigationBodyFromOptions(
    options: V2InvestigationSearchOptions
  ): V2InvestigationSearchRequest {
    const include =
      typeof options.include === 'string'
        ? (options.include
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean) as any)
        : options.include;

    return this.normalizeInvestigationBody({
      ...options,
      q: options.q,
      scope: options.scope,
      include,
      pageSize: options.pageSize,
      page_size: options.page_size,
      searchId: options.searchId,
      search_id: options.search_id,
      filter: options.filter as StructuredFilterNode | undefined,
      filterId: options.filterId,
      filter_id: options.filter_id,
      filterMode: options.filterMode,
      filter_mode: options.filter_mode,
      compact: options.compact,
      view: options.view,
      filters: options.filters,
      cursors: options.cursors,
      includeCookieEvidence: options.includeCookieEvidence,
      include_cookie_evidence: options.include_cookie_evidence,
      excludeCookieEvidence: options.excludeCookieEvidence,
      exclude_cookie_evidence: options.exclude_cookie_evidence,
    });
  }

  private normalizeInvestigationBody(
    request: V2InvestigationSearchRequest
  ): V2InvestigationSearchRequest {
    const normalized: V2InvestigationSearchRequest = {};
    const aliasKeys = new Set([
      'dateField',
      'excludeCookieEvidence',
      'filterId',
      'filterMode',
      'hasLogId',
      'includeCookieEvidence',
      'logId',
      'pageSize',
      'searchId',
    ]);

    for (const [key, value] of Object.entries(request)) {
      if (value !== undefined && !aliasKeys.has(key)) {
        normalized[key] = value;
      }
    }

    this.assignAlias(normalized, 'date_field', request.dateField);
    this.assignAlias(
      normalized,
      'exclude_cookie_evidence',
      request.excludeCookieEvidence
    );
    this.assignAlias(normalized, 'filter_id', request.filterId);
    this.assignAlias(normalized, 'filter_mode', request.filterMode);
    this.assignAlias(normalized, 'has_log_id', request.hasLogId);
    this.assignAlias(
      normalized,
      'include_cookie_evidence',
      request.includeCookieEvidence
    );
    this.assignAlias(normalized, 'log_id', request.logId);
    this.assignAlias(normalized, 'page_size', request.pageSize);
    this.assignAlias(normalized, 'search_id', request.searchId);

    return normalized;
  }

  private buildPhonebookParams(
    domainOrRequest: string | V2PhonebookRequest,
    options: V2PhonebookOptions
  ): Record<string, any> {
    const request =
      typeof domainOrRequest === 'string'
        ? { ...options, domain: domainOrRequest }
        : domainOrRequest;

    if (request.domain === undefined && request.q === undefined) {
      throw new Error('domain is required');
    }

    const params: Record<string, any> = {};
    this.assign(params, 'domain', request.domain);
    this.assign(params, 'q', request.q);
    this.assign(params, 'alive', request.alive);
    this.assign(params, 'is_alive', request.isAlive ?? request.is_alive);
    this.assign(params, 'search_id', request.searchId ?? request.search_id);
    return params;
  }

  private serializeFilter(
    filter?: StructuredFilterNode | string
  ): string | undefined {
    if (filter === undefined) {
      return undefined;
    }
    return typeof filter === 'string' ? filter : JSON.stringify(filter);
  }

  private assignInclude(
    params: Record<string, any>,
    include?: V2InvestigationSearchOptions['include']
  ): void {
    if (include === undefined) {
      return;
    }
    params.include = Array.isArray(include) ? include : include;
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

  private addArrayParam(
    params: Record<string, any>,
    key: string,
    value: unknown
  ): void {
    if (value === undefined) {
      return;
    }

    const values = Array.isArray(value) ? value : [value];
    if (!params[key]) {
      params[key] = [];
    }
    params[key].push(...values);
  }

  private buildPathWithQuery(path: string, params: Record<string, any>): string {
    const query = serializeQuery(params);
    return query ? `${path}?${query}` : path;
  }

  private assignAlias(
    target: V2InvestigationSearchRequest,
    key: keyof V2InvestigationSearchRequest,
    value: unknown
  ): void {
    if (value !== undefined && target[key] === undefined) {
      target[key] = value;
    }
  }
}
