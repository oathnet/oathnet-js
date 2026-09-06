/** Shared by Jest and example subprocesses. Only loopback HTTP fixtures are allowed. */
for (const transport of [require('http'), require('https')]) {
  const original = transport.request;
  transport.request = function (input, ...args) {
    const host = typeof input === 'string' || input instanceof URL
      ? new URL(input).hostname
      : input.hostname || input.host;
    if (!['127.0.0.1', '::1', '[::1]'].includes(host)) {
      throw new Error('SDK tests blocked an outbound request. Use an explicitly authorized loopback fixture.');
    }
    return original.call(transport, input, ...args);
  };
}
