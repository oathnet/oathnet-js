import { OathNetClient } from '../../src';
import { StealerV2Service } from '../../src/services/stealer';

const page = (kind: 'emails' | 'subdomains') => ({
  domain: 'example.com', kind, source: 'all', returned_count: 1, page_size: 50,
  has_more: true, next_cursor: 'opaque/+==', visible_limit: -1, limited: false,
  ...(kind === 'emails' ? { emails: [{ email: 'a@example.com', count: 3 }] } : { subdomain_results: [{ domain: 'api.example.com', count: 3 }] }),
});

describe('Phonebook pages', () => {
  it.each(['emails', 'subdomains'] as const)('preserves %s filters and continuation', async (kind) => {
    const get = jest.fn().mockResolvedValue({ success: true, data: page(kind) });
    const service = new StealerV2Service({ get } as unknown as OathNetClient);
    const options = { source: 'all' as const, pwned_from: '2025-01-01', indexed_to: '2026-01-31', cursor: 'opaque/+==', search_id: 'session' };
    const response = await service.phonebookPage(kind, 'example.com', options);
    expect(response.data?.next_cursor).toBe('opaque/+==');
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith(`/service/v2/phonebook/${kind}`, { domain: 'example.com', ...options });
  });
  it.each([{ returned_count: 2 }, { has_more: false }, { source: 'stealer' }, { page_size: 101 }, { kind: 'subdomains' }, { next_cursor: 1 }, { next_cursor: null, has_more: false }, { next_cursor: '', has_more: false }])('rejects malformed success %j', async (changes) => {
    const get = jest.fn().mockResolvedValue({ success: true, data: { ...page('emails'), ...changes } });
    await expect(new StealerV2Service({ get } as unknown as OathNetClient).phonebookEmails('example.com')).rejects.toThrow();
  });
  it('accepts a terminal page with the cursor omitted', async () => {
    const { next_cursor: _cursor, ...terminal } = page('emails');
    const get = jest.fn().mockResolvedValue({ success: true, data: { ...terminal, has_more: false } });
    const response = await new StealerV2Service({ get } as unknown as OathNetClient).phonebookEmails('example.com');
    expect(response.data?.has_more).toBe(false);
    expect(response.data).not.toHaveProperty('next_cursor');
  });
  it.each(['all', 'stealer', 'breach'] as const)('gets both first lists in one call with %s email source', async (source) => {
    const get = jest.fn().mockResolvedValue({ success: true, data: { pages: { emails: { ...page('emails'), source }, subdomains: page('subdomains') } } });
    await new StealerV2Service({ get } as unknown as OathNetClient).phonebookInitialPages('example.com', { source });
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith('/service/v2/phonebook', { domain: 'example.com', paged: true, source });
  });
});
