// Browse numbered pages within the backend's accessible result window.
import { createClient, runExample } from './common';

runExample(async () => {
  const client = createClient();
  const criteria = { q: 'user@example.com', fields: ['email', 'dbname'], page_size: 25 };
  // This example stops after three requests; this is a caller budget, not a plan page limit.
  for (let page = 1; page <= 3; page++) {
    const result = await client.breach.search({ ...criteria, page });
    if (!result.success || !result.data) throw new Error(result.message || 'Search unavailable');
    const meta = result.data.meta;
    console.log(`Page ${meta?.page ?? page} of ${meta?.total_pages ?? 'unknown'}: ${result.data.items.length} records`);
    if (!meta?.has_more) break;
  }
});
