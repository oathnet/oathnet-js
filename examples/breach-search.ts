// POST supports the complete search request in JSON.
import { createClient, runExample } from './common';

runExample(async () => {
  const client = createClient();
  const result = await client.breach.searchPost({
    filter: {
      and: [
        { field: 'email_domain', operator: 'eq', value: 'example.com' },
        { field: 'country', operator: 'eq', value: 'US' },
      ],
    },
    fields: ['email', 'dbname'],
    page_size: 10,
  });
  if (!result.success || !result.data) throw new Error(result.message || 'Search unavailable');
  console.log(`Returned ${result.data.items.length} records`);
  const sources = await client.breach.autocompleteDBNames({ q: 'example', limit: 5, include_info: true });
  console.log(`Suggested sources: ${sources.items.length}`);
});
