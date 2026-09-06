import { ApiResponse, OathNetError } from './types';

export interface JobSnapshot {
  job_id?: string;
  status?: string;
  next_poll_after_ms?: number;
  last_error?: string;
}

/** Keep the SDK's existing job envelope while validating the server snapshot. */
export function wrapJobResponse<T extends JobSnapshot>(
  payload: unknown,
  requireStatus = false
): ApiResponse<T> {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new OathNetError('Expected a job response');
  }
  const value = payload as Record<string, any>;
  if (value.success === false) return value as ApiResponse<T>;
  const snapshot = 'success' in value ? value.data : value;
  if (('success' in value && value.success !== true) ||
      !snapshot || typeof snapshot.job_id !== 'string' || !snapshot.job_id ||
      (requireStatus && typeof snapshot.status !== 'string')) {
    throw new OathNetError('Expected a job_id and job status in the API response');
  }
  return 'success' in value ? value as ApiResponse<T> : { success: true, data: snapshot as T };
}

/** Stop at a terminal snapshot and respect server polling hints and a finite deadline. */
export async function waitForJob<T extends JobSnapshot>(
  getStatus: (remainingMs: number, signal: AbortSignal) => Promise<ApiResponse<T>>,
  pollInterval: number,
  timeout: number
): Promise<ApiResponse<T>> {
  if (!Number.isFinite(pollInterval) || pollInterval <= 0 || !Number.isFinite(timeout) || timeout <= 0) {
    throw new RangeError('Polling interval and timeout must be positive finite milliseconds');
  }
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const controller = new AbortController();
    const remainingForRequest = deadline - Date.now();
    const abortTimer = setTimeout(() => controller.abort(), remainingForRequest);
    let response: ApiResponse<T>;
    try {
      response = await getStatus(remainingForRequest, controller.signal);
    } catch (error) {
      if (controller.signal.aborted) break;
      throw error;
    } finally {
      clearTimeout(abortTimer);
    }
    if (Date.now() >= deadline) break;
    if (!response.success || !response.data || typeof response.data.status !== 'string') {
      throw new OathNetError('Unable to read the job status', undefined, response);
    }
    if (['completed', 'canceled', 'failed'].includes(response.data.status)) return response;
    if (!['queued', 'pending', 'running'].includes(response.data.status)) {
      throw new OathNetError(`Unknown job status: ${response.data.status}`, undefined, response);
    }
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    const suggested = response.data.next_poll_after_ms;
    const delay = typeof suggested === 'number' && Number.isFinite(suggested) && suggested > 0
      ? suggested : pollInterval;
    await new Promise<void>(done => setTimeout(done, Math.min(delay, remaining)));
  }
  throw new OathNetError(`Job did not complete within ${timeout}ms`);
}
