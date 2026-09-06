// Run: npm run example:basic
import { createClient, runExample } from './common';

runExample(async () => {
  const client = createClient();
  const result = await client.breach.search({
    q: 'user@example.com',
    fields: ['email', 'dbname'],
    page_size: 10,
  });
  if (!result.success || !result.data) throw new Error(result.message || 'Search unavailable');
  console.log(`Returned ${result.data.items.length} records`);
  console.log(`Another page: ${Boolean(result.data.next_cursor)}`);
});
