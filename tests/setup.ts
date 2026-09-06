/** Deterministic SDK tests may use local HTTP fixtures, never a public API. */
require('./block-outbound.cjs');
jest.setTimeout(10000);
