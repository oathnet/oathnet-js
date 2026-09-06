import { OathNetError } from './types';

function isObject(value: unknown): value is Record<string, any> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function normalizeItemsContainer<T>(value: T): T {
  if (!isObject(value) || !Object.prototype.hasOwnProperty.call(value, 'items')) return value;
  if (value.items === null) return { ...value, items: [] };
  if (!Array.isArray(value.items)) throw new OathNetError('Expected an items array or null in the API response');
  return value;
}

/** Go can return null for an empty result list. Source document fields stay unchanged. */
export function normalizeSearchResponse<T>(payload: T): T {
  if (!isObject(payload) || payload.success === false) return payload;
  if ('success' in payload) {
    const data = normalizeItemsContainer(payload.data);
    return data === payload.data ? payload : { ...payload, data };
  }
  return normalizeItemsContainer(payload);
}

/** Normalize only documented investigation result sections, never their records. */
export function normalizeInvestigationResponse<T>(payload: T): T {
  if (!isObject(payload) || payload.success === false || !isObject(payload.data)) return payload;
  const data = { ...payload.data };
  const sections = isObject(data.sections) ? { ...data.sections } : undefined;
  for (const key of ['credentials', 'victims', 'evidence', 'properties', 'files', 'related_credentials']) {
    if (key in data) data[key] = normalizeItemsContainer(data[key]);
    if (sections && key in sections) sections[key] = normalizeItemsContainer(sections[key]);
  }
  if (sections) data.sections = sections;
  return { ...payload, data };
}
