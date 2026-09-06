// Handle structured HTTP errors. Do not blindly retry creation or notification calls.
import { OathNetError, AuthenticationError, ValidationError, RateLimitError } from '../src';
import { createClient, runExample } from './common';

runExample(async () => {
  const client = createClient();
  try {
    const result = await client.breach.search({ q: 'user@example.com', page_size: 10 });
    if (!result.success || !result.data) throw new Error(result.message || 'Search unavailable');
    console.log(`Returned ${result.data.items.length} records`);
  } catch (error) {
    if (error instanceof AuthenticationError) {
      console.error('Replace or enable the API key before trying again.');
    } else if (error instanceof ValidationError) {
      console.error('Correct the request parameters before trying again.');
    } else if (error instanceof RateLimitError) {
      console.error(`Request was throttled. Retry-After: ${error.retryAfter ?? 'not provided'}`);
    } else if (error instanceof OathNetError) {
      console.error(`HTTP status: ${error.statusCode}`);
    }
    throw error;
  }
});
