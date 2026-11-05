/**
 * OathNet SDK Types
 */

// Base response metadata
export interface ResponseMeta {
  result_access?: {
    availability?: 'authentication_required' | 'lookup_limit_reached' | 'plan_limit_reached' | 'more_available' | 'complete';
    count_relation?: 'eq' | 'gte';
    revealed_count?: number;
    locked_preview_count?: number;
    page_reveal_allowance?: number;
  };
  user?: {
    plan?: string;
    plan_type?: string;
    is_plan_active?: boolean;
  };
  lookups?: {
    used_today?: number;
    left_today?: number;
    daily_limit?: number;
    is_unlimited?: boolean;
  };
  service?: {
    name?: string;
    id?: string;
    category?: string;
    is_premium?: boolean;
    is_available?: boolean;
    session_quota?: number;
  };
  performance?: {
    duration_ms?: number;
    timestamp?: string;
  };
}

// Base API Response
export interface ApiResponse<T> {
  success: boolean;
  message?: string | null;
  data?: T;
  errors?: Record<string, unknown>;
  _meta?: ResponseMeta;
}

// ============================================
// STRUCTURED FILTERS AND SCANNER RESPONSES
// ============================================

export type JsonScalar = string | number | boolean;
export type JsonScalarOrArray = JsonScalar | JsonScalar[];

export type FilterOperator =
  | 'eq'
  | 'neq'
  | 'in'
  | 'not_in'
  | 'contains'
  | 'starts_with'
  | 'ends_with'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'exists'
  | 'wildcard';

export type StructuredFilterValue = JsonScalar | JsonScalar[];

export type StructuredFilterNode =
  | {
      field: string;
      operator: FilterOperator;
      value?: StructuredFilterValue;
    }
  | {
      and: StructuredFilterNode[];
    }
  | {
      or: StructuredFilterNode[];
    };

export type FilterContextId = string;

export interface SearchQueryConfig {
  [key: string]:
    | JsonScalarOrArray
    | StructuredFilterNode
    | Record<string, JsonScalarOrArray>
    | undefined;
  q?: string;
  filter?: StructuredFilterNode;
  filter_id?: string;
  wildcard?: boolean;
  logic?: 'and' | 'or';
  from?: string;
  to?: string;
  date_field?: 'indexed_at' | 'pwned_at';
  sort?: string;
}

export interface ScannerQueryConfig extends SearchQueryConfig {
  extra_params?: Record<string, JsonScalarOrArray>;
}

export type ScannerType = 'stealer' | 'breach';
export type ScannerStatus = 'active' | 'paused' | 'disabled';
export type ScannerNotificationType = 'email' | 'webhook' | 'discord';
export type ScannerRunStatus =
  | 'pending'
  | 'running'
  | 'completed'
  | 'failed'
  | 'notification_failed';
export type ScannerWebhookSecurityMode =
  | 'api_key'
  | 'signed_json'
  | 'signed_encrypted';

export interface Scanner {
  uid: string;
  user: string;
  name: string;
  scanner_type: ScannerType;
  scanner_type_display: string;
  status: ScannerStatus;
  status_display: string;
  query_config: ScannerQueryConfig;
  notification_type: ScannerNotificationType;
  notification_type_display: string;
  destination_uid?: string | null;
  generated_webhook_secret?: string;
  webhook_url: string | null;
  webhook_security_mode?: ScannerWebhookSecurityMode;
  webhook_secret_last_rotated_at?: string | null;
  notify_on_zero_results: boolean;
  created_at: string;
  updated_at: string;
  last_run_at: string | null;
  last_found_at: string | null;
  next_run_at: string | null;
  total_results_found: number;
  total_runs: number;
  consecutive_failures: number;
}

export interface ScannerQuota {
  max_scanners: number;
  current_count: number;
  remaining: number;
  can_create: boolean;
}

export interface ScannerCreateRequest {
  name: string;
  scanner_type?: ScannerType;
  /** Supply a reusable search definition before running the monitor. */
  query_config?: ScannerQueryConfig;
  notification_type?: ScannerNotificationType;
  destination_uid?: string | null;
  webhook_url?: string | null;
  webhook_secret?: string;
  webhook_security_mode?: Exclude<ScannerWebhookSecurityMode, 'api_key'>;
  notify_on_zero_results?: boolean;
}

export interface ScannerUpdateRequest {
  name?: string;
  scanner_type?: ScannerType;
  query_config?: ScannerQueryConfig;
  notification_type?: ScannerNotificationType;
  destination_uid?: string | null;
  webhook_url?: string | null;
  webhook_secret?: string;
  webhook_security_mode?: ScannerWebhookSecurityMode;
  notify_on_zero_results?: boolean;
}

export interface ScannerDraftTestRequest {
  name?: string;
  scanner_type: ScannerType;
  query_config: ScannerQueryConfig;
  notification_type?: ScannerNotificationType;
  destination_uid?: string | null;
  webhook_url?: string | null;
  webhook_secret?: string;
  webhook_security_mode?: Exclude<ScannerWebhookSecurityMode, 'api_key'>;
  notify_on_zero_results?: boolean;
}

export interface ScannerTestPreview {
  event_name?: string;
  search_url?: string;
  security_mode?: ScannerWebhookSecurityMode | string;
  verification_method?: string;
  authorization_scheme?: string;
  encryption_enabled?: boolean;
  header_names?: string[];
  body_kind?: string;
  body_example?: Record<string, any>;
}

export interface ScannerTestResponse {
  success: boolean;
  notification_type?: string;
  target?: string;
  status_code?: number;
  message?: string;
  preview?: ScannerTestPreview;
  generated_webhook_secret?: string;
}

export interface ScannerTriggerResponse {
  message?: string;
  scanner_uid?: string;
}

export type ScannerDestination = {
  uid: string;
  name: string;
  target_hint: string;
  verified: boolean;
  verified_at: string;
  created_at: string;
  updated_at: string;
} & (
  | { notification_type: 'email'; recipient_email: string; webhook_security_mode: null }
  | {
      notification_type: 'webhook' | 'discord';
      recipient_email?: never;
      webhook_security_mode: 'signed_json' | 'signed_encrypted';
    }
);

/** Creation sends a real verification notification before saving the destination. */
export type ScannerDestinationCreateRequest = {
  name: string;
} & (
  | {
      notification_type: 'email';
      recipient_email: string;
      webhook_url?: never;
      webhook_secret?: never;
      webhook_security_mode?: never;
    }
  | ({
      webhook_url: string;
      webhook_security_mode?: 'signed_json' | 'signed_encrypted';
      recipient_email?: never;
    } & (
      | { notification_type: 'webhook'; webhook_secret: string }
      | { notification_type: 'discord'; webhook_secret?: never }
    ))
);

export interface EnrichmentRequest {
  input: string;
  type?: 'userid' | 'username';
  /** Select only the modules you need; omission runs the enabled modules for this type. */
  modules?: string | string[];
  include_failures?: boolean;
  includeFailures?: boolean;
  only_found?: boolean | null;
  onlyFound?: boolean | null;
  /** Server execution duration, for example "30s". Range: 1s through 120s. */
  timeout?: string;
  search_id?: string;
  searchId?: string;
}

export interface EnrichmentModuleResult {
  module: string;
  domain: string;
  input: string;
  status: 'found' | 'not_found' | 'unknown' | 'rate_limited' | 'error' | 'illegal';
  url?: string;
  metadata?: Record<string, string>;
  error?: { type: string; message: string; code?: number };
  latency_ms: number;
  timestamp: string;
}

export interface EnrichmentData {
  type?: 'summary';
  input?: string;
  module_type?: 'userid' | 'username';
  requested_modules?: string[];
  allowed_modules?: string[];
  disabled_modules?: string[];
  skipped?: boolean;
  total?: number;
  found?: number;
  not_found?: number;
  unknown?: number;
  errors?: number;
  rate_limited?: number;
  illegal?: number;
  duration_ms?: number;
  results?: EnrichmentModuleResult[];
  timestamp?: string;
}

export type EnrichmentResponse = ApiResponse<EnrichmentData>;

export interface ScannerRun {
  uid: string;
  status: ScannerRunStatus;
  status_display: string;
  started_at: string | null;
  completed_at: string | null;
  duration_seconds: number | null;
  search_from: string;
  search_to: string;
  results_count: number;
  results_sample: unknown[] | null;
  request_params_used?: Record<string, unknown> | null;
  execution_meta?: Record<string, unknown> | null;
  notification_sent: boolean;
  notification_sent_at: string | null;
  notification_error: string | null;
  error_message: string | null;
}

export interface ScannerNotificationAttempt {
  uid: string;
  attempt_number: number;
  attempted_at: string;
  success: boolean;
  response_status_code: number | null;
  error_message: string | null;
  response_excerpt?: string | null;
  delivery_id: string;
  security_mode: string;
  target: string;
}

export interface ScannerRunDetail extends ScannerRun {
  search_url: string;
  previous_results_count: number | null;
  results_delta: number | null;
  notification_logs: ScannerNotificationAttempt[];
}

export interface ScannerWebhookSecurityData {
  scanner_uid: string;
  notification_type: ScannerNotificationType | string;
  webhook_security_mode: ScannerWebhookSecurityMode | string;
  verification_method: string;
  encryption_enabled: boolean;
  secret_configured: boolean;
  secret_preview: string | null;
  key_id: string | null;
  last_rotated_at: string | null;
  headers: string[];
}

export type ScannerWebhookSecurityResponse =
  ApiResponse<ScannerWebhookSecurityData>;

export interface ScannerWebhookRotateData {
  scanner_uid: string;
  webhook_security_mode: ScannerWebhookSecurityMode | string;
  secret: string;
  secret_preview: string | null;
  key_id: string | null;
  last_rotated_at: string | null;
}

export type ScannerWebhookRotateResponse =
  ApiResponse<ScannerWebhookRotateData>;

// ============================================
// SEARCH RESPONSES
// ============================================

export type SearchSessionType =
  | 'email'
  | 'username'
  | 'ip'
  | 'domain'
  | 'discord_id'
  | 'steam_id'
  | 'xbox_id'
  | 'roblox_id'
  | 'stealer';

export interface SearchSession {
  id: string;
  query: string;
  search_type?: SearchSessionType | string;
  status?: 'active' | 'expired' | string;
  created_at?: string;
  expires_at?: string | null;
  duration_minutes?: number | null;
}

export interface SearchSessionUser {
  plan?: string;
  plan_type?: string;
  is_plan_active?: boolean;
  daily_lookups?: {
    used: number;
    remaining: number;
    limit: number;
    is_unlimited: boolean;
  };
}

export interface SearchSessionService {
  name?: string;
  service_id?: string;
  category?: string;
  is_available?: boolean;
  is_premium?: boolean;
  session_quota?: number;
  today_usage?: number;
  recommended_quota?: number;
}

export interface SearchSessionSummary {
  total_services?: number;
  available_services?: number;
  session_expires_in_minutes?: number | null;
}

export interface SearchSessionData {
  session: SearchSession;
  user?: SearchSessionUser;
  services?: Record<string, SearchSessionService>;
  summary?: SearchSessionSummary;
}

export interface BreachResult {
  id?: string;
  dbname?: V2BreachFieldValue;
  email?: V2BreachFieldValue;
  username?: V2BreachFieldValue;
  password?: V2BreachFieldValue;
  password_hash?: V2BreachFieldValue;
  full_name?: V2BreachFieldValue;
  first_name?: V2BreachFieldValue;
  last_name?: V2BreachFieldValue;
  phone_number?: V2BreachFieldValue;
  address_street?: V2BreachFieldValue;
  city?: V2BreachFieldValue;
  state?: V2BreachFieldValue;
  zip_code?: V2BreachFieldValue;
  country?: V2BreachFieldValue;
  date_birth?: V2BreachFieldValue;
  ip?: V2BreachFieldValue;
  [key: string]: V2BreachFieldValue | undefined;
}

export interface BreachSearchData {
  meta?: V2SearchMeta;
  results: BreachResult[];
  results_found: number;
  results_shown: number;
  cursor?: string;
  _meta?: ResponseMeta;
}

export interface StealerResult {
  LOG?: string;
  domain?: string[];
  email?: string[];
  username?: string[];
  password?: string[];
  url?: string[];
  ip?: string;
  country?: string;
  [key: string]: any;
}

export interface StealerSearchData {
  meta?: V2SearchMeta;
  results: StealerResult[];
  results_found: number;
  results_shown: number;
  cursor?: string;
  _meta?: ResponseMeta;
}

// ============================================
// V2 STEALER RESPONSES
// ============================================

export interface V2StealerResult {
  id?: string;
  log_id?: string;
  url?: string;
  domain?: string[];
  subdomain?: string[];
  email_domains?: string[];
  path?: string[];
  username?: string;
  password?: string;
  email?: string[];
  log?: string;
  pwned_at?: string;
  indexed_at?: string;
  [key: string]: any;
}

export interface V2SearchMeta {
  page?: number;
  page_size?: number;
  total_results?: number;
  result_limit?: number;
  total?: number;
  total_relation?: 'eq' | 'gte';
  count?: number;
  took_ms?: number;
  has_more?: boolean;
  partial?: boolean;
  total_pages?: number;
  max_score?: number;
  filter_id?: FilterContextId;
}

export interface V2SearchPostBody {
  page?: number;
  [key: string]: unknown;
  q?: string;
  cursor?: string;
  page_size?: number;
  fields?: string[];
  search_id?: string;
  filter?: StructuredFilterNode;
  filter_id?: FilterContextId;
  filterId?: FilterContextId;
}

export interface V2SearchPostOptions {
  page?: number;
  [key: string]: unknown;
  cursor?: string;
  pageSize?: number;
  page_size?: number;
  sort?: string;
  from?: string;
  to?: string;
  dateField?: 'indexed_at' | 'pwned_at';
  date_field?: 'indexed_at' | 'pwned_at';
  fields?: string[];
  'fields[]'?: string[];
  searchId?: string;
  search_id?: string;
  view?: 'enriched';
}

export interface V2StealerSearchOptions extends V2SearchPostOptions {
  q?: string;
  logId?: string;
  log_id?: string;
  hasLogId?: boolean;
  has_log_id?: boolean;
  wildcard?: boolean;
  logic?: 'and' | 'or';
  filter?: StructuredFilterNode | string;
  filterId?: FilterContextId;
  filter_id?: FilterContextId;
  domains?: string[];
  'domain[]'?: string[];
  subdomains?: string[];
  'subdomain[]'?: string[];
  usernames?: string[];
  'username[]'?: string[];
  passwords?: string[];
  'password[]'?: string[];
  passwordHashes?: string[];
  'password_hash[]'?: string[];
  paths?: string[];
  'path[]'?: string[];
  emails?: string[];
  'email[]'?: string[];
  emailDomains?: string[];
  'email_domain[]'?: string[];
  ips?: string[];
  'ip[]'?: string[];
  hwids?: string[];
  'hwid[]'?: string[];
  discordIds?: string[];
  'discord_id[]'?: string[];
  sourceTypes?: string[];
  'source_type[]'?: string[];
  archiveHashes?: string[];
  'archive_hash[]'?: string[];
  canonicalCredentialIds?: string[];
  'canonical_credential_id[]'?: string[];
  domain?: string | string[];
  subdomain?: string | string[];
  username?: string | string[];
  password?: string | string[];
  password_hash?: string | string[];
  path?: string | string[];
  email?: string | string[];
  email_domain?: string | string[];
  ip?: string | string[];
  hwid?: string | string[];
  discord_id?: string | string[];
  source_type?: string | string[];
  archive_hash?: string | string[];
  canonical_credential_id?: string | string[];
}

export type V2StealerSearchPostOptions = V2SearchPostOptions;

/** Complete JSON request accepted by POST Stealer search. */
export interface V2StealerSearchRequest extends V2StealerSearchOptions {
  filter?: StructuredFilterNode;
}

export interface V2StealerData {
  items: V2StealerResult[];
  meta?: V2SearchMeta;
  next_cursor?: string;
  victims?: V2VictimResult[];
  victims_meta?: V2SearchMeta;
  victims_next_cursor?: string;
  credential_stats?: {
    direct_total?: number;
    direct_loaded?: number;
    linked_total?: number;
    linked_loaded?: number;
    total?: number;
    loaded?: number;
  };
  _meta?: ResponseMeta;
}

export interface SubdomainData {
  subdomains: ExtractSubdomainEntry[];
  count: number;
  domain: string;
  alive_results?: Record<string, unknown>;
  source?: string;
  _meta?: ResponseMeta;
}

export interface V2PhonebookSubdomainInsight {
  domain?: string;
  count?: number;
  latest_pwned_at?: string;
  latest_indexed_at?: string;
  redacted?: boolean;
  [key: string]: any;
}

export interface V2PhonebookEmailInsight {
  email?: string;
  count?: number;
  stealer_count?: number;
  breach_result_count?: number;
  breach_count?: number;
  latest_pwned_at?: string;
  latest_indexed_at?: string;
  redacted?: boolean;
  [key: string]: any;
}

export interface V2PhonebookData {
  domain?: string;
  subdomains?: string[];
  subdomain_results?: V2PhonebookSubdomainInsight[];
  emails?: V2PhonebookEmailInsight[];
  count?: number;
  email_count?: number;
  policy_redacted?: boolean;
  upgrade_required?: boolean;
  redaction_marker?: string;
  message?: string;
  visible_subdomain_limit?: number | null;
  visible_email_limit?: number | null;
  redacted_subdomain_count?: number;
  redacted_email_count?: number;
  [key: string]: any;
}

export type V2PhonebookResponse = ApiResponse<V2PhonebookData> & {
  _meta?: ResponseMeta;
};

export interface V2PhonebookOptions {
  domain?: string;
  q?: string;
  alive?: boolean;
  isAlive?: boolean;
  is_alive?: boolean;
  searchId?: string;
  search_id?: string;
}

export type V2PhonebookRequest =
  | (V2PhonebookOptions & { domain: string })
  | (V2PhonebookOptions & { q: string });

export type V2InvestigationScope =
  | 'all'
  | 'both'
  | 'credentials'
  | 'victims'
  | 'evidence'
  | 'properties'
  | 'files'
  | 'related_credentials';

export type V2InvestigationIncludeSection =
  | 'credentials'
  | 'victims'
  | 'evidence'
  | 'files'
  | 'related_credentials';

export type V2InvestigationFilterMode = 'fanout' | 'intersect';
export type V2InvestigationView = 'enriched';

export interface V2InvestigationSearchOptions {
  page?: number;
  q?: string;
  scope?: V2InvestigationScope;
  include?: V2InvestigationIncludeSection[] | string;
  pageSize?: number;
  page_size?: number;
  searchId?: string;
  search_id?: string;
  filter?: StructuredFilterNode | string;
  filterId?: string;
  filter_id?: string;
  filterMode?: V2InvestigationFilterMode;
  filter_mode?: V2InvestigationFilterMode;
  compact?: boolean;
  view?: V2InvestigationView;
  includeCookieEvidence?: boolean;
  include_cookie_evidence?: boolean;
  excludeCookieEvidence?: boolean;
  exclude_cookie_evidence?: boolean;
  filters?: V2InvestigationSectionFilters;
  cursors?: V2InvestigationSectionCursors;
  credentials_cursor?: string;
  victims_cursor?: string;
  evidence_cursor?: string;
  properties_cursor?: string;
  files_cursor?: string;
  related_credentials_cursor?: string;
  from?: string;
  to?: string;
  dateField?: 'indexed_at' | 'pwned_at';
  date_field?: 'indexed_at' | 'pwned_at';
  sort?: string;
  fields?: string[];
  wildcard?: boolean;
  logId?: string;
  log_id?: string;
  hasLogId?: boolean;
  has_log_id?: boolean;
}

export type V2InvestigationSectionFilters = Partial<
  Record<
    'credentials' | 'victims' | 'evidence' | 'files',
    Record<string, JsonScalarOrArray | undefined>
  >
>;

export type V2InvestigationSectionCursors = Partial<
  Record<
    | 'credentials'
    | 'victims'
    | 'evidence'
    | 'properties'
    | 'files'
    | 'related_credentials',
    string | null
  >
>;

export interface V2InvestigationSearchRequest {
  page?: number;
  [key: string]: unknown;
  q?: string;
  scope?: V2InvestigationScope;
  include?: V2InvestigationIncludeSection[];
  filter_mode?: V2InvestigationFilterMode;
  filterMode?: V2InvestigationFilterMode;
  compact?: boolean;
  page_size?: number;
  pageSize?: number;
  view?: V2InvestigationView;
  search_id?: string;
  searchId?: string;
  wildcard?: boolean;
  from?: string;
  to?: string;
  date_field?: 'indexed_at' | 'pwned_at';
  dateField?: 'indexed_at' | 'pwned_at';
  log_id?: string;
  logId?: string;
  has_log_id?: boolean;
  hasLogId?: boolean;
  sort?: string;
  fields?: string[];
  filter?: StructuredFilterNode;
  filter_id?: string;
  filterId?: string;
  filters?: V2InvestigationSectionFilters;
  cursors?: V2InvestigationSectionCursors;
  include_cookie_evidence?: boolean;
  includeCookieEvidence?: boolean;
  exclude_cookie_evidence?: boolean;
  excludeCookieEvidence?: boolean;
}

export interface V2FileMetadataResult {
  log_id?: string;
  file_id?: string;
  name?: string;
  folder?: string;
  path?: string;
  ext?: string;
  kind?: string;
  size_bytes?: number;
  [key: string]: any;
}

export interface V2FileMetadataSearchData {
  items?: V2FileMetadataResult[];
  meta?: V2SearchMeta;
  next_cursor?: string;
  policy_redacted?: boolean;
  upgrade_required?: boolean;
  redaction_marker?: string;
  [key: string]: any;
}

export type V2FileMetadataSearchResponse =
  ApiResponse<V2FileMetadataSearchData> & {
    _meta?: ResponseMeta;
  };

export interface V2VictimPropertyResult {
  log_id?: string;
  property_id?: string;
  property_type?: string;
  service?: string;
  identity_kind?: string;
  account_id?: string;
  username?: string;
  display_name?: string;
  value?: string;
  domain?: string;
  active?: boolean;
  source_type?: string;
  source_path?: string;
  source_file_id?: string;
  confidence?: number;
  confidence_label?: string;
  confidence_score?: number;
  indexed_at?: string;
  [key: string]: any;
}

export interface V2VictimPropertiesSearchData {
  items?: V2VictimPropertyResult[];
  meta?: V2SearchMeta;
  next_cursor?: string;
  policy_redacted?: boolean;
  upgrade_required?: boolean;
  redaction_marker?: string;
  [key: string]: any;
}

export type V2VictimPropertiesSearchResponse =
  ApiResponse<V2VictimPropertiesSearchData> & {
    _meta?: ResponseMeta;
  };

export interface V2InvestigationSections {
  credentials?: V2StealerData;
  victims?: V2VictimsData;
  evidence?: V2VictimPropertiesSearchData;
  files?: V2FileMetadataSearchData;
  related_credentials?: V2StealerData;
}

export interface V2InvestigationLinkEndpoint {
  section?: string;
  id?: string;
  log_id?: string;
}

export interface V2InvestigationLink {
  relation_type?: string;
  display_label?: string;
  log_id?: string;
  source?: V2InvestigationLinkEndpoint;
  target?: V2InvestigationLinkEndpoint;
  matched_field?: string;
  matched_value_label?: string;
  credential_id?: string;
  property_id?: string;
  file_id?: string;
  confidence?: number;
  reason?: string;
  [key: string]: any;
}

export interface V2InvestigationRelation {
  type?: string;
  log_id?: string;
  credential_id?: string;
  property_id?: string;
  file_id?: string;
  reason?: string;
  evidence?: string;
  [key: string]: any;
}

export interface V2InvestigationSectionError {
  section?: string;
  error?: string;
  code?: string;
  reason?: string;
  [key: string]: any;
}

export interface V2InvestigationIntersection {
  mode?: string;
  applied?: boolean;
  constraints?: Record<string, number>;
  candidate_cap?: number;
  truncated?: boolean;
}

export interface V2InvestigationSearchData {
  query?: string;
  scope?: string;
  sections?: V2InvestigationSections;
  credentials?: V2StealerData;
  victims?: V2VictimsData;
  evidence?: V2VictimPropertiesSearchData;
  properties?: V2VictimPropertiesSearchData;
  files?: V2FileMetadataSearchData;
  related_credentials?: V2StealerData;
  links?: V2InvestigationLink[];
  relations?: V2InvestigationRelation[];
  section_errors?: Record<string, V2InvestigationSectionError>;
  intersection?: V2InvestigationIntersection;
  policy_redacted?: boolean;
  upgrade_required?: boolean;
  redaction_marker?: string;
  [key: string]: any;
}

export type V2InvestigationSearchResponse =
  ApiResponse<V2InvestigationSearchData>;

// ============================================
// V2 BREACH RESPONSES
// ============================================

/** A source field keeps its original JSON shape, including arrays and null. */
export type V2BreachFieldValue = string | number | boolean | null
  | V2BreachFieldValue[] | { [key: string]: V2BreachFieldValue };

export interface V2BreachResult {
  id?: string;
  email?: V2BreachFieldValue;
  email_domain?: V2BreachFieldValue;
  username?: V2BreachFieldValue;
  password?: V2BreachFieldValue;
  password_hash?: V2BreachFieldValue;
  salt?: V2BreachFieldValue;
  full_name?: V2BreachFieldValue;
  first_name?: V2BreachFieldValue;
  last_name?: V2BreachFieldValue;
  middle_name?: V2BreachFieldValue;
  display_name?: V2BreachFieldValue;
  phone_number?: V2BreachFieldValue;
  phone_national?: V2BreachFieldValue;
  address_street?: V2BreachFieldValue;
  city?: V2BreachFieldValue;
  state?: V2BreachFieldValue;
  postal_code?: V2BreachFieldValue;
  country?: V2BreachFieldValue;
  date_birth?: V2BreachFieldValue;
  age?: V2BreachFieldValue;
  created_at?: V2BreachFieldValue;
  last_login?: V2BreachFieldValue;
  indexed_at?: V2BreachFieldValue;
  ip?: V2BreachFieldValue;
  discordid?: string;
  discord_id?: string;
  instagram?: V2BreachFieldValue;
  linkedin?: V2BreachFieldValue;
  iban?: V2BreachFieldValue;
  ssn?: V2BreachFieldValue;
  dbname?: V2BreachFieldValue;
  gender?: V2BreachFieldValue;
  language?: V2BreachFieldValue;
  bio?: V2BreachFieldValue;
  location?: V2BreachFieldValue;
  extra?: V2BreachFieldValue;
  pwned_at?: V2BreachFieldValue;
  redacted?: boolean;
  upgrade_required?: boolean;
  [key: string]: V2BreachFieldValue | undefined;
}

export interface V2LeakMetadata {
  Title?: string;
  Domain?: string;
  BreachDate?: string;
  PwnCount?: number;
  Description?: string;
}

export interface V2BreachData {
  items: V2BreachResult[];
  meta?: V2SearchMeta;
  dbname_info?: Record<string, V2LeakMetadata>;
  next_cursor?: string;
  _meta?: ResponseMeta | Record<string, unknown>;
}

export interface V2BreachSearchOptions {
  page?: number;
  [key: string]: unknown;
  q?: string;
  cursor?: string;
  pageSize?: number;
  page_size?: number;
  sort?: string;
  from?: string;
  to?: string;
  dateField?: 'indexed_at' | 'pwned_at';
  date_field?: 'indexed_at' | 'pwned_at';
  wildcard?: boolean;
  logic?: 'and' | 'or';
  filter?: StructuredFilterNode | string;
  filterId?: string;
  filter_id?: string;
  searchId?: string;
  search_id?: string;
  fields?: string[];
  'fields[]'?: string[];
  emails?: string[];
  'email[]'?: string[];
  emailDomains?: string[];
  'email_domain[]'?: string[];
  domains?: string[];
  'domain[]'?: string[];
  usernames?: string[];
  'username[]'?: string[];
  passwords?: string[];
  'password[]'?: string[];
  passwordHashes?: string[];
  'password_hash[]'?: string[];
  ips?: string[];
  'ip[]'?: string[];
  phones?: string[];
  'phone[]'?: string[];
  firstNames?: string[];
  'first_name[]'?: string[];
  lastNames?: string[];
  'last_name[]'?: string[];
  fullNames?: string[];
  'full_name[]'?: string[];
  cities?: string[];
  'city[]'?: string[];
  countries?: string[];
  'country[]'?: string[];
  states?: string[];
  'state[]'?: string[];
  postalCodes?: string[];
  'postal_code[]'?: string[];
  dbnames?: string[];
  'dbname[]'?: string[];
  discordIds?: string[];
  'discord_id[]'?: string[];
  ibans?: string[];
  'iban[]'?: string[];
  ssns?: string[];
  'ssn[]'?: string[];
  date_birth_from?: string;
  date_birth_to?: string;
  names?: string[];
  'name[]'?: string[];
  genders?: string[];
  'gender[]'?: string[];
  addresses?: string[];
  'address[]'?: string[];
  discords?: string[];
  'discord[]'?: string[];
  socials?: string[];
  'social[]'?: string[];
  financials?: string[];
  'financial[]'?: string[];
  gamings?: string[];
  'gaming[]'?: string[];
  email?: string | string[];
  email_domain?: string | string[];
  domain?: string | string[];
  username?: string | string[];
  password?: string | string[];
  password_hash?: string | string[];
  ip?: string | string[];
  phone?: string | string[];
  first_name?: string | string[];
  last_name?: string | string[];
  full_name?: string | string[];
  city?: string | string[];
  country?: string | string[];
  state?: string | string[];
  postal_code?: string | string[];
  dbname?: string | string[];
  discord_id?: string | string[];
  iban?: string | string[];
  ssn?: string | string[];
  name?: string | string[];
  gender?: string | string[];
  address?: string | string[];
  discord?: string | string[];
  social?: string | string[];
  financial?: string | string[];
  gaming?: string | string[];
}

export type V2BreachSearchPostOptions = Omit<
  V2BreachSearchOptions,
  'filter' | 'filterId' | 'filter_id'
>;

export interface V2BreachSearchPostBody extends V2BreachSearchOptions {
  filter?: StructuredFilterNode;
  filterId?: string;
  filter_id?: string;
}

export interface V2AutocompleteValueItem {
  field?: string;
  value?: string;
  count?: number;
}

export interface V2AutocompleteValueResponse {
  items: V2AutocompleteValueItem[];
  took_ms?: number;
}

export interface V2AutocompleteDBNameItem {
  name?: string;
  count?: number;
  fields?: string[];
  info?: V2LeakMetadata;
}

export interface V2AutocompleteDBNamesResponse {
  items: V2AutocompleteDBNameItem[];
  took_ms?: number;
}

export interface V2AutocompleteFieldItem {
  dbname?: string;
  count?: number;
}

export interface V2AutocompleteFieldsResponse {
  field?: string;
  items: V2AutocompleteFieldItem[];
  total?: number;
  took_ms?: number;
}

export interface V2BreachAutocompleteValuesOptions {
  field?: string;
  q?: string;
  limit?: number;
  /** @deprecated Metadata is available from autocompleteDBNames({ includeInfo: true }). */
  includeInfo?: boolean;
  /** @deprecated Metadata is available from autocompleteDBNames({ include_info: true }). */
  include_info?: boolean;
}

export interface V2BreachAutocompleteDBNamesOptions {
  q?: string;
  limit?: number;
  includeInfo?: boolean;
  include_info?: boolean;
}

export interface V2BreachAutocompleteFieldsOptions {
  limit?: number;
}

export type V2AIFilterIndex =
  | 'breach'
  | 'docs'
  | 'victims'
  | 'investigation'
  | 'stealer_investigation';

export interface V2AIFilterRequest {
  query: string;
  index?: V2AIFilterIndex;
  filter_id?: FilterContextId;
}

export interface V2AIResponse {
  filter_id?: FilterContextId;
  filter?: StructuredFilterNode;
}

export interface V2AIHistoryItem {
  query?: string;
  filter?: StructuredFilterNode;
}

export interface V2AIContextResponse {
  id?: FilterContextId;
  index_type?: string;
  query?: string;
  filter?: StructuredFilterNode;
  sample_data?: Record<string, unknown>;
  field_values?: Record<string, string[]>;
  total_hits?: number;
  history?: V2AIHistoryItem[];
  source?: string;
  parent_id?: FilterContextId | null;
  created_at?: string;
  expires_at?: string;
}

// ============================================
// V2 VICTIMS RESPONSES
// ============================================

export interface V2VictimResult {
  log_id?: string;
  device_users?: string[];
  hwids?: string[];
  device_ips?: string[];
  device_emails?: string[];
  discord_ids?: string[];
  total_docs?: number;
  pwned_at?: string;
  indexed_at?: string;
  [key: string]: any;
}

export interface V2VictimsData {
  items: V2VictimResult[];
  meta?: V2SearchMeta;
  next_cursor?: string;
  _meta?: ResponseMeta;
}

export interface V2VictimsSearchOptions extends V2SearchPostOptions {
  q?: string;
  wildcard?: boolean;
  logId?: string;
  log_id?: string;
  filter?: StructuredFilterNode | string;
  filterId?: FilterContextId;
  filter_id?: FilterContextId;
  totalDocsMin?: number;
  total_docs_min?: number;
  totalDocsMax?: number;
  total_docs_max?: number;
  serviceCountMin?: number;
  service_count_min?: number;
  serviceCountMax?: number;
  service_count_max?: number;
  emails?: string[];
  'email[]'?: string[];
  emailDomains?: string[];
  'email_domain[]'?: string[];
  ips?: string[];
  'ip[]'?: string[];
  hwids?: string[];
  'hwid[]'?: string[];
  discordIds?: string[];
  'discord_id[]'?: string[];
  usernames?: string[];
  'username[]'?: string[];
  countries?: string[];
  'country[]'?: string[];
  cities?: string[];
  'city[]'?: string[];
  operatingSystems?: string[];
  oses?: string[];
  'os[]'?: string[];
  services?: string[];
  'service[]'?: string[];
  steamIds?: string[];
  'steam_id[]'?: string[];
  steamNames?: string[];
  'steam_name[]'?: string[];
  phones?: string[];
  'phone[]'?: string[];
  domains?: string[];
  'domain[]'?: string[];
  subdomains?: string[];
  'subdomain[]'?: string[];
  identityStates?: string[];
  'identity_state[]'?: string[];
  victimIps?: string[];
  'victim_ip[]'?: string[];
  antivirus?: string[];
  'antivirus[]'?: string[];
  infectionPaths?: string[];
  'infection_path[]'?: string[];
  email?: string | string[];
  email_domain?: string | string[];
  ip?: string | string[];
  hwid?: string | string[];
  discord_id?: string | string[];
  username?: string | string[];
  country?: string | string[];
  city?: string | string[];
  os?: string | string[];
  service?: string | string[];
  steam_id?: string | string[];
  steam_name?: string | string[];
  phone?: string | string[];
  domain?: string | string[];
  subdomain?: string | string[];
  identity_state?: string | string[];
  victim_ip?: string | string[];
  infection_path?: string | string[];
}

export type V2VictimsSearchPostOptions = V2SearchPostOptions;

/** Complete JSON request accepted by POST Victims search. */
export interface V2VictimsSearchRequest extends V2VictimsSearchOptions {
  filter?: StructuredFilterNode;
}

export interface VictimManifestNode {
  id: string;
  name: string;
  type: 'file' | 'directory';
  size_bytes?: number;
  children?: VictimManifestNode[];
}

export interface VictimManifestData {
  log_id: string;
  log_name?: string;
  victim_tree: VictimManifestNode;
  _meta?: ResponseMeta;
}

export interface V2FileMetadataSearchRequest {
  [key: string]: unknown;
  q?: string;
  log_id?: string;
  logId?: string;
  name?: string;
  folder?: string;
  kind?: string;
  ext?: string;
  size_min?: number;
  sizeMin?: number;
  size_max?: number;
  sizeMax?: number;
  page_size?: number;
  pageSize?: number;
  cursor?: string;
  search_id?: string;
  searchId?: string;
}

export interface V2VictimPropertiesSearchRequest {
  [key: string]: unknown;
  q?: string;
  log_id?: string;
  logId?: string;
  property_type?: string | string[];
  propertyType?: string | string[];
  service?: string;
  identity_kind?: string;
  identityKind?: string;
  account_id?: string;
  accountId?: string;
  username?: string;
  display_name?: string;
  displayName?: string;
  value?: string;
  domain?: string;
  active?: boolean;
  source_type?: string;
  sourceType?: string;
  source_path?: string;
  sourcePath?: string;
  source_file_id?: string;
  sourceFileId?: string;
  confidence?: string | string[];
  confidence_min?: number;
  confidenceMin?: number;
  include_cookie_evidence?: boolean;
  includeCookieEvidence?: boolean;
  exclude_cookie_evidence?: boolean;
  excludeCookieEvidence?: boolean;
  page_size?: number;
  pageSize?: number;
  cursor?: string;
  sort?: string;
  search_id?: string;
  searchId?: string;
}

export type V2VictimPropertiesOptions = Omit<
  V2VictimPropertiesSearchRequest,
  'log_id' | 'logId'
>;

export interface V2VictimSummaryResponse {
  log_id?: string;
  generated_at?: string;
  stale?: boolean;
  victim?: Record<string, unknown>;
  assessment?: Record<string, unknown>;
  access?: Record<string, unknown>;
  targets?: Record<string, unknown>;
  files?: Record<string, unknown>;
  cookies?: Record<string, unknown>;
  cookie_investigation?: Record<string, unknown>;
  history?: Record<string, unknown>;
  cards?: Record<string, unknown>;
  domains?: Record<string, unknown>;
  artifacts?: Record<string, unknown>;
  warnings?: string[];
  policy_redacted?: boolean;
  upgrade_required?: boolean;
  redaction_marker?: string;
  [key: string]: unknown;
}

export interface V2VictimCookiesOptions {
  [key: string]: unknown;
  domain?: string;
  status?: 'all' | 'active' | 'expired' | 'session';
  q?: string;
  include_items?: boolean;
  includeItems?: boolean;
  page_size?: number;
  pageSize?: number;
  cursor?: string;
  search_id?: string;
  searchId?: string;
}

export interface V2VictimCookieInventoryItem {
  domain?: string;
  cookie_domain?: string;
  name?: string;
  path?: string;
  expires_at?: string;
  expires_unix?: number;
  status?: 'active' | 'expired' | 'session';
  session?: boolean;
  secure?: boolean;
  http_only?: boolean;
  source_file_id?: string;
  source_path?: string;
  line_number?: number;
  [key: string]: unknown;
}

export interface V2VictimCookieInventoryDomainStat {
  domain?: string;
  count?: number;
  active?: number;
  expired?: number;
  session?: number;
  secure?: number;
  http_only?: number;
  source_files?: number;
  [key: string]: unknown;
}

export interface V2VictimCookieInventoryResponse {
  log_id?: string;
  items?: V2VictimCookieInventoryItem[];
  domains?: V2VictimCookieInventoryDomainStat[];
  meta?: V2SearchMeta;
  next_cursor?: string;
  files_scanned?: number;
  files_matched?: number;
  truncated?: boolean;
  values_redacted?: boolean;
  warnings?: string[];
  policy_redacted?: boolean;
  upgrade_required?: boolean;
  redaction_marker?: string;
  [key: string]: unknown;
}

export interface V2VictimCookieDomainOptions {
  file_id?: string;
  fileId?: string;
  search_id?: string;
  searchId?: string;
}

export interface V2VictimCookieDomainInspectResponse {
  log_id?: string;
  domain?: string;
  items?: Record<string, unknown>[];
  copy_text?: string;
  [key: string]: unknown;
}

// ============================================
// V2 FILE SEARCH RESPONSES
// ============================================

export interface FileSearchSnippet {
  line?: string;
  pre?: string[];
  post?: string[];
  truncated?: boolean;
}

export interface FileSearchMatch {
  log_id: string;
  file_id: string;
  file_name: string;
  relative_path: string;
  size_bytes?: number;
  line_number?: number;
  column_range?: {
    start: number;
    end: number;
  };
  match_text?: string;
  snippet?: FileSearchSnippet;
}

export interface FileSearchProgress {
  logs_total?: number;
  logs_completed?: number;
  files_total?: number;
  files_scanned?: number;
  percent?: number;
  updated_at?: string;
}

export interface FileSearchSummary {
  files_total?: number;
  files_scanned?: number;
  files_matched?: number;
  matches?: number;
  duration_ms?: number;
  bytes_scanned?: number;
  budget_exceeded?: boolean;
  truncated?: boolean;
  timeouts?: number;
}

export interface FileSearchLimits {
  byte_budget_bytes?: number;
  job_ttl_seconds?: number;
  max_context_lines?: number;
  max_expression_length?: number;
  max_file_size_bytes?: number;
  max_log_ids?: number;
  max_matches?: number;
}

export interface FileSearchJobData {
  job_id?: string;
  status?: string;  // queued, running, completed, canceled
  created_at?: string;
  started_at?: string;
  completed_at?: string;
  expires_at?: string;
  next_poll_after_ms?: number;
  progress?: FileSearchProgress;
  summary?: FileSearchSummary;
  limits?: FileSearchLimits;
  matches?: FileSearchMatch[];
  _meta?: ResponseMeta;
}

// ============================================
// V2 EXPORT RESPONSES
// ============================================

export interface ExportProgress {
  records_done?: number;
  records_total?: number;
  bytes_done?: number;
  percent?: number;
  updated_at?: string;
}

export interface ExportResult {
  format?: string;
  file_name?: string;
  file_path?: string;
  file_size?: number;
  records?: number;
  ready_at?: string;
  expires_at?: string;
  download_url?: string;
}

export interface ExportRequestSummary {
  type?: string;
  service?: string;
  format?: string;
  limit?: number;
  fields?: string[];
  request_count?: number;
}

export interface ExportJobData {
  id?: string;
  job_id?: string;
  status?: string;  // queued, running, completed, canceled
  progress?: ExportProgress;
  result?: ExportResult;
  created_at?: string;
  started_at?: string;
  completed_at?: string;
  expires_at?: string;
  last_error?: string;
  request?: ExportRequestSummary;
  next_poll_after_ms?: number;
  metadata?: Record<string, unknown>;
  _meta?: ResponseMeta;
}

export interface V2ExportJobListOptions {
  page?: number;
  pageSize?: number;
  page_size?: number;
}

export interface V2ExportJobListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: ExportJobData[];
}

// ============================================
// V2 BULK SEARCH RESPONSES
// ============================================

export type BulkSearchServiceType = 'stealer' | 'docs' | 'victims' | 'breach';
export type BulkSearchFormat = 'csv' | 'json' | 'jsonl' | 'txt' | 'html';

export interface BulkSearchCreateRequest {
  [key: string]: unknown;
  terms?: string[];
  service: BulkSearchServiceType;
  format?: BulkSearchFormat;
  dbnames?: string[];
  query_config?: SearchQueryConfig;
  limit?: number;
  fields?: string[];
}

export interface BulkSearchListOptions {
  page?: number;
  pageSize?: number;
  page_size?: number;
}

export interface BulkSearchJobData extends ExportJobData {
  user?: string;
  updated_at?: string;
  search_service?: string | null;
  output_format?: BulkSearchFormat | string | null;
  results_expired?: boolean;
  query?: string | null;
  results_count?: number | null;
  lookups_deducted?: number | null;
}

export interface BulkSearchListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: BulkSearchJobData[];
}

// ============================================
// OSINT RESPONSES
// ============================================

export interface IPInfoData {
  status?: string;
  query?: string;
  continent?: string;
  continentCode?: string;
  country?: string;
  countryCode?: string;
  region?: string;
  regionName?: string;
  city?: string;
  district?: string;
  zip?: string;
  lat?: number;
  lon?: number;
  timezone?: string;
  offset?: number;
  currency?: string;
  isp?: string;
  org?: string;
  asname?: string;
  mobile?: boolean;
  proxy?: boolean;
  hosting?: boolean;
  reverse?: string;
  _meta?: ResponseMeta;
  [key: string]: any;
}

export interface SteamRawData {
  steamid?: string;
  communityvisibilitystate?: number;
  profilestate?: number;
  personaname?: string;
  profileurl?: string;
  avatar?: string;
  avatarmedium?: string;
  avatarfull?: string;
  avatarhash?: string;
  personastate?: number;
  primaryclanid?: string;
  timecreated?: number;
  personastateflags?: number;
}

export interface SteamProfileData {
  username?: string;
  id?: string;
  avatar?: string;
  meta?: {
    username?: string;
    id?: string;
    avatar?: string;
    raw_data?: SteamRawData;
    source?: string;
  };
  _meta?: ResponseMeta;
  [key: string]: any;
}

export interface XboxGameHistory {
  title?: string;
  coverImage?: string;
  lastPlayed?: string;
  platforms?: string[];
  scoreDetails?: {
    achieved?: number;
    total?: number;
    achievementsUnlocked?: number;
  };
  completionPercentage?: number;
}

export interface XboxProfileData {
  username?: string;
  id?: string;
  avatar?: string;
  meta?: {
    id?: string;
    meta?: {
      gamerscore?: string;
      accounttier?: string;
      xboxonerep?: string;
      preferredcolor?: string;
      realname?: string;
      bio?: string;
      tenurelevel?: string;
      location?: string;
    };
    username?: string;
    avatar?: string;
    cached_at?: number;
    scraper_data?: {
      background_picture_url?: string;
      gamerscore?: number;
      games_played?: number;
      game_history?: XboxGameHistory[];
    };
  };
  _meta?: ResponseMeta;
  [key: string]: any;
}

export interface DiscordUserData {
  id?: string;
  username?: string;
  global_name?: string;
  avatar_url?: string;
  banner_url?: string | null;
  creation_date?: string;
  badges?: string[];
  _meta?: ResponseMeta;
  [key: string]: any;
}

export interface DiscordUsernameHistoryEntry {
  name: string[];
  time: string[];
}

export interface DiscordUsernameHistoryData {
  success?: boolean;
  message?: string;
  history: DiscordUsernameHistoryEntry[];
  lookups_left?: number | null;
  _meta?: ResponseMeta;
}

export interface DiscordToRobloxData {
  discord_id?: string;
  roblox_id?: string | null;
  name?: string;
  displayName?: string;
  created?: string;
  description?: string;
  avatar?: string;
  badges?: string[];
  groupCount?: number;
  cached?: boolean;
  disabled?: boolean;
  skipped?: boolean;
  results_found?: number;
  _meta?: ResponseMeta;
}

export interface RobloxUserData {
  username?: string;
  'Current Username'?: string;
  'Old Usernames'?: string;
  'Display Name'?: string;
  user_id?: string;
  'User ID'?: string;
  Discord?: string;
  'Join Date'?: string;
  'Avatar URL'?: string;
  _meta?: ResponseMeta;
  [key: string]: any;
}

export interface HoleheData {
  domains: string[];
  partial?: boolean;
  provider_summary?: {
    status: 'complete' | 'partial' | 'failed';
    total: number;
    completed: number;
    failed: number;
  };
  provider_statuses?: Array<{
    provider: string;
    status:
      | 'found'
      | 'not_found'
      | 'timeout'
      | 'overall_timeout'
      | 'rate_limited'
      | 'no_verdict'
      | 'invalid_response'
      | 'error';
    duration_ms?: number;
  }>;
  provider_timing?: {
    sample_size: number;
    average_ms: number | null;
    p50_ms: number | null;
    p95_ms: number | null;
    p99_ms: number | null;
    max_ms: number | null;
    sweep_ms: number;
    module_timeout_ms: number;
    overall_timeout_ms: number;
  };
  warning?: string;
  _meta?: ResponseMeta;
}

export interface GHuntData {
  status?: string;
  data?: {
    profile?: {
      Name?: string;
      'Profile Picture'?: string;
      'Gaia ID'?: string;
      'Last Update'?: string;
      [key: string]: unknown;
    };
    maps_reviews?: string;
    photos_url?: string;
    [key: string]: unknown;
  };
  _meta?: ResponseMeta;

  // Legacy fields kept for older SDK consumers.
  email?: string;
  found?: boolean;
  profile?: {
    name?: string;
    profile_picture?: string;
    cover_picture?: string;
    last_edit?: string;
    maps_id?: string;
    calendar_id?: string;
    [key: string]: unknown;
  };
  [key: string]: any;
}

export type ExtractSubdomainEntry =
  | string
  | {
      subdomain?: string;
      domain?: string;
      alive?: boolean;
      is_alive?: boolean;
      [key: string]: unknown;
    };

export interface ExtractSubdomainData {
  domain?: string;
  subdomains: ExtractSubdomainEntry[];
  count: number;
  _meta?: ResponseMeta;
}

export interface MinecraftHistoryEntry {
  name: string;
  changed_at?: string;
}

export interface MinecraftHistoryData {
  uuid?: string;
  username: string;
  history: MinecraftHistoryEntry[];
  cached?: boolean;
  disabled?: boolean;
  skipped?: boolean;
  results_found?: number;
  _meta?: ResponseMeta;
}

// ============================================
// V2 HEALTH & ANALYTICS
// ============================================

export interface V2HealthData {
  status: 'ok' | 'degraded' | 'down';
  checked_at_utc: string;
  dependencies: {
    redis: { status: string };
    s3: { status: string };
  };
}

export interface V2AnalyticsDayStats {
  date: string;
  docs: number;
  victims: number;
  emails?: number;
  ips?: number;
  discord_ids?: number;
  hwids?: number;
}

export interface V2AnalyticsData {
  totals: V2AnalyticsDayStats;
  past_hour: V2AnalyticsDayStats;
  last_7_days: V2AnalyticsDayStats[];
  updated_at: string;
}

// ============================================
// ERROR TYPES
// ============================================

export class OathNetError extends Error {
  /** Original Retry-After header, either a delay in seconds or an HTTP date. */
  public retryAfter?: string;
  /** Transport error code when no HTTP response was received. */
  public code?: string;
  constructor(
    message: string,
    public statusCode?: number,
    public responseData?: any
  ) {
    super(message);
    this.name = 'OathNetError';
  }
}

export class AuthenticationError extends OathNetError {
  constructor(message: string = 'Invalid API key', responseData?: any) {
    super(message, 401, responseData);
    this.name = 'AuthenticationError';
  }
}

export class ValidationError extends OathNetError {
  constructor(message: string, responseData?: any) {
    super(message, 400, responseData);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends OathNetError {
  constructor(message: string = 'Resource not found', responseData?: any) {
    super(message, 404, responseData);
    this.name = 'NotFoundError';
  }
}

export class QuotaExceededError extends OathNetError {
  constructor(message: string = 'Quota exceeded', responseData?: any) {
    super(message, 429, responseData);
    this.name = 'QuotaExceededError';
  }
}

export class RateLimitError extends OathNetError {
  constructor(message: string = 'Rate limit exceeded', responseData?: any) {
    super(message, 429, responseData);
    this.name = 'RateLimitError';
  }
}

/** Filters are applied to records before Phonebook aggregation. */
export interface V2PhonebookPageOptions {
  source?: 'all' | 'stealer' | 'breach';
  pwned_from?: string;
  pwned_to?: string;
  indexed_from?: string;
  indexed_to?: string;
  page_size?: number;
  cursor?: string;
  search_id?: string;
}
export interface V2PhonebookPageData {
  domain: string;
  kind: 'emails' | 'subdomains';
  source: 'all' | 'stealer' | 'breach';
  emails?: V2PhonebookEmailInsight[];
  subdomain_results?: V2PhonebookSubdomainInsight[];
  returned_count: number;
  page_size: number;
  has_more: boolean;
  next_cursor?: string;
  visible_limit: number;
  limited: boolean;
}
export type V2PhonebookPageResponse = ApiResponse<V2PhonebookPageData>;
export type V2PhonebookInitialPagesResponse = ApiResponse<V2PhonebookData & {
  pages: Record<'emails' | 'subdomains', V2PhonebookPageData>;
}>;
