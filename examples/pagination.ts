// Keep the same search inputs, including page_size, for every cursor request.
import { createClient, runExample } from './common';

runExample(async () => {
  const client = createClient();
  const criteria = { q: 'user@example.com', fields: ['email', 'dbname'], page_size: 25 };
  let cursor: string | undefined;
  const seen = new Set<string>();
  const maxPages = 3;

  for (let page = 0; page < maxPages; page++) {
    const result = await client.breach.search({ ...criteria, cursor });
    if (!result.success || !result.data) throw new Error(result.message || 'Search unavailable');
    console.log(`Page ${page + 1}: ${result.data.items.length} records`);
    cursor = result.data.next_cursor;
    if (!cursor) break;
    if (seen.has(cursor)) throw new Error('The server repeated a cursor');
    seen.add(cursor);
  }
});
