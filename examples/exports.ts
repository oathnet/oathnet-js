// Create once, save the job ID, and download only a completed export.
import { join } from 'path';
import { tmpdir } from 'os';
import { createClient, runExample } from './common';

runExample(async () => {
  const client = createClient();
  const created = await client.exports.create({
    service: 'breach',
    format: 'jsonl',
    query_config: { q: 'user@example.com' },
    fields: ['email', 'dbname'],
    limit: 100,
  });
  if (!created.success || !created.data?.job_id) throw new Error(created.message || 'Job was not created');
  const jobId = created.data.job_id;
  console.log(`Job ID: ${jobId}`);
  const completed = await client.exports.waitForCompletion(jobId);
  if (completed.data?.status !== 'completed') throw new Error(`Export ended with ${completed.data?.status}`);
  const output = await client.exports.download(jobId, process.env.OATHNET_OUTPUT_PATH || join(tmpdir(), 'oathnet-example-export.jsonl'));
  console.log(`Saved export: ${output}`);
});
