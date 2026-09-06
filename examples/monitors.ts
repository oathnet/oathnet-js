// This example reads monitors. Creation, trigger, and delivery tests have side effects.
import { createClient, runExample } from './common';

runExample(async () => {
  const client = createClient();
  const quota = await client.scanners.getQuota();
  const monitors = await client.scanners.list({ status: 'active' });
  const destinations = await client.scanners.listDestinations();
  console.log(`Active monitors: ${monitors.length}; remaining slots: ${quota.remaining}`);
  console.log(`Verified destinations: ${destinations.length}`);
});
