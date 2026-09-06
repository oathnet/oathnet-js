// Stealer returns credential records. A log_id links a record to its Victim.
import { createClient, runExample } from './common';

runExample(async () => {
  const client = createClient();
  const result = await client.stealer.search({
    domain: ['example.com'],
    has_log_id: true,
    page_size: 10,
  });
  if (!result.success || !result.data) throw new Error(result.message || 'Search unavailable');
  console.log(`Returned ${result.data.items.length} credentials`);
  const linked = new Set(result.data.items.flatMap(item => item.log_id ? [item.log_id] : []));
  console.log(`Linked Victims: ${linked.size}`);
});
