/** Encode repeated array values with the public API's plain query keys. */
export function serializeQuery(params: Record<string, unknown>): string {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    const key = name.endsWith('[]') ? name.slice(0, -2) : name;
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item !== undefined && item !== null) {
        query.append(key, typeof item === 'object' ? JSON.stringify(item) : String(item));
      }
    }
  }
  return query.toString();
}

/** Normalize SDK aliases without dropping complete JSON search inputs. */
export function normalizeSearchBody(
  body: Record<string, unknown>,
  arrayAliases: Array<[string, string]>
): Record<string, unknown> {
  const aliases: Record<string, string> = {
    pageSize: 'page_size', searchId: 'search_id', dateField: 'date_field',
    filterId: 'filter_id', logId: 'log_id', hasLogId: 'has_log_id',
    totalDocsMin: 'total_docs_min', totalDocsMax: 'total_docs_max',
    serviceCountMin: 'service_count_min', serviceCountMax: 'service_count_max',
  };
  const arrays = new Map(arrayAliases);
  const result: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(body)) {
    if (value === undefined) continue;
    const key = arrays.get(name) || aliases[name] || name.replace(/\[\]$/, '');
    if (arrays.has(name)) {
      result[key] = [...((result[key] as unknown[]) || []), ...(Array.isArray(value) ? value : [value])];
    } else if (key === 'filter' && typeof value === 'string') {
      result[key] = JSON.parse(value);
    } else if (!(key in result) || name === key) {
      result[key] = value;
    }
  }
  return result;
}
