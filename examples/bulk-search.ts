// Bulk search accepts several terms and produces a downloadable job.
import { createClient, runExample } from './common';

runExample(async () => {
  const client = createClient();
  const created = await client.bulkSearch.create({
    service: 'breach', terms: ['user@example.com', 'analyst@example.org'],
    format: 'jsonl', fields: ['email', 'dbname'], limit: 100,
  });
  if (!created.success || !created.data?.job_id) throw new Error(created.message || 'Job was not created');
  const jobId = created.data.job_id;
  console.log(`Job ID: ${jobId}`);
  const status = await client.bulkSearch.get(jobId);
  console.log(`Current status: ${status.status}`);
  // Poll get(jobId) according to next_poll_after_ms; download(jobId) only after completed.
});
