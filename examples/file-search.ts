// Search content only inside the selected victim. Inspect the terminal status.
import { createClient, requireInput, runExample } from './common';

runExample(async () => {
  const client = createClient();
  const logId = requireInput('OATHNET_LOG_ID');
  const job = await client.fileSearch.create('example.com', {
    log_ids: [logId],
    search_mode: 'literal',
    include_matches: true,
    context_lines: 1,
    max_matches: 20,
  });
  if (!job.success || !job.data?.job_id) throw new Error(job.message || 'Job was not created');
  console.log(`Job ID: ${job.data.job_id}`);
  const result = await client.fileSearch.waitForCompletion(job.data.job_id, 2000, 120000);
  if (result.data?.status !== 'completed') throw new Error(`Job ended with ${result.data?.status}`);
  console.log(`Returned ${result.data.matches?.length ?? 0} matches`);
});
