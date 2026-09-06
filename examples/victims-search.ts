// Set OATHNET_LOG_ID to a log_id from a Stealer or Victims result.
import { createClient, requireInput, runExample } from './common';

runExample(async () => {
  const client = createClient();
  const logId = requireInput('OATHNET_LOG_ID');
  const manifest = await client.victims.getManifest(logId);
  console.log(`Manifest root: ${manifest.victim_tree.name}`);
  const properties = await client.victims.getProperties(logId, {
    property_type: ['email'],
    exclude_cookie_evidence: true,
    page_size: 10,
  });
  console.log(`Returned ${properties.items?.length ?? 0} properties`);
  // getFile(logId, fileId) returns Buffer. Use an ID from the manifest.
  // downloadArchive(logId, outputPath) saves the original archive bytes.
});
