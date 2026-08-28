import type { ApiEnvelope, ErrorBody } from './types.js';

/** Thrown when the Developer API returns a non-success HTTP status. */
export class WapilotError extends Error {
  readonly status: number;
  readonly body: unknown;
  readonly code?: string;

  constructor(message: string, status: number, body?: unknown) {
    super(message);
    this.name = 'WapilotError';
    this.status = status;
    this.body = body;
    const err = body as ErrorBody | ApiEnvelope | undefined;
    if (err && typeof err === 'object') {
      const inner = 'error' in err ? err : (err as ApiEnvelope).errors?.[0];
      if (inner && typeof inner === 'object' && 'error' in inner) {
        this.code = String((inner as ErrorBody).error);
      } else if ('error' in err) {
        this.code = String((err as ErrorBody).error);
      }
    }
  }
}

export function assertOk<T>(status: number, body: T, fallbackMessage = 'Request failed'): T {
  if (status >= 200 && status < 300) return body;
  const msg =
    (body as ApiEnvelope)?.message ||
    (body as ErrorBody)?.message ||
    fallbackMessage;
  throw new WapilotError(msg, status, body);
}
