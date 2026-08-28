export { Wapilot } from './client.js';
export { WapilotError, assertOk } from './errors.js';
export { HttpClient } from './http.js';
export type { HttpMethod, QueryParams, RequestOptions } from './http.js';
export { readResourceId, unwrapData } from './utils.js';
export type * from './types.js';

import { Wapilot } from './client.js';
import type { WapilotClientOptions } from './types.js';

/** Convenience factory — same as `new Wapilot(options)`. */
export function createWapilotClient(options: WapilotClientOptions): Wapilot {
  return new Wapilot(options);
}
