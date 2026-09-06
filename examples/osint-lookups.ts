// Select a single module. HTTP success can still contain a non-found outcome.
import { createClient, requireInput, runExample } from './common';

runExample(async () => {
  const client = createClient();
  const result = await client.osint.enrichPost({
    input: requireInput('OATHNET_USERNAME'),
    type: 'username',
    modules: ['twitch'],
    include_failures: true,
    timeout: '30s',
  });
  if (!result.data) throw new Error(result.message || 'Enrichment unavailable');
  for (const module of result.data.results ?? []) console.log(module.module, module.status);
  console.log(`Found: ${result.data.found ?? 0}; errors: ${result.data.errors ?? 0}`);
});
