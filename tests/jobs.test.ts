import { OathNetClient, ExportsService, FileSearchService, OathNetError } from '../src';

describe('job helpers', () => {
  afterEach(() => jest.useRealTimers());

  it.each(['completed', 'canceled', 'failed'])('stops polling at %s', async status => {
    const get = jest.fn().mockResolvedValue({ job_id: 'fixture-job', status });
    const service = new FileSearchService({ get } as unknown as OathNetClient);
    const result = await service.waitForCompletion('fixture-job', 1000, 10000);
    expect(result.data?.status).toBe(status);
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('does not download a canceled export', async () => {
    const post = jest.fn().mockResolvedValue({ job_id: 'fixture-job', status: 'queued' });
    const get = jest.fn().mockResolvedValue({ job_id: 'fixture-job', status: 'canceled', last_error: 'No results' });
    const getRaw = jest.fn();
    const service = new ExportsService({ get, post, getRaw } as unknown as OathNetClient);
    await expect(service.export('breach', '/tmp/unused.csv', { query_config: { q: 'example.com' } })).rejects.toBeInstanceOf(OathNetError);
    expect(getRaw).not.toHaveBeenCalled();
  });

  it('ends at the deadline without sending another poll after a long server delay', async () => {
    jest.useFakeTimers();
    const get = jest.fn().mockResolvedValue({ job_id: 'fixture-job', status: 'running', next_poll_after_ms: 60000 });
    const service = new ExportsService({ get } as unknown as OathNetClient);
    const waiting = service.waitForCompletion('fixture-job', 1000, 5000);
    const assertion = expect(waiting).rejects.toThrow('within 5000ms');
    await jest.advanceTimersByTimeAsync(5000);
    await assertion;
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('rejects a logical error snapshot instead of polling until timeout', async () => {
    const get = jest.fn().mockResolvedValue({ success: false, message: 'Job unavailable' });
    const service = new FileSearchService({ get } as unknown as OathNetClient);
    await expect(service.waitForCompletion('fixture-job')).rejects.toThrow('Unable to read');
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('does not accept completion returned after the deadline', async () => {
    jest.useFakeTimers();
    const get = jest.fn().mockImplementation(async () => {
      jest.setSystemTime(Date.now() + 6000);
      return { job_id: 'fixture-job', status: 'completed' };
    });
    const service = new ExportsService({ get } as unknown as OathNetClient);
    await expect(service.waitForCompletion('fixture-job', 1000, 5000)).rejects.toThrow('within 5000ms');
    expect(get).toHaveBeenCalledWith('/service/v2/exports/fixture-job', undefined, expect.objectContaining({ timeout: 5000, signal: expect.any(AbortSignal) }));
  });
});
