import type { ApiEnvelope } from './types.js';

/** Extract nested `data` from Developer API envelope; falls through otherwise. */
export function unwrapData<T>(body: ApiEnvelope<T> | T): T {
  if (body && typeof body === 'object' && 'data' in body && (body as ApiEnvelope).data !== undefined) {
    return (body as ApiEnvelope<T>).data as T;
  }
  return body as T;
}

/** Read contact/label/flow uuid or id from create/get responses. */
export function readResourceId(payload: unknown): string | undefined {
  const root = unwrapData(payload as ApiEnvelope);
  if (!root || typeof root !== 'object') return undefined;
  const hit = root as Record<string, unknown>;
  if (typeof hit.uuid === 'string') return hit.uuid;
  if (hit.id != null) return String(hit.id);
  if (hit.data && typeof hit.data === 'object') {
    const inner = hit.data as Record<string, unknown>;
    if (typeof inner.uuid === 'string') return inner.uuid;
    if (inner.id != null) return String(inner.id);
  }
  return undefined;
}
