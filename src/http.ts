import { WapilotError } from './errors.js';
import type { ApiEnvelope, WapilotClientOptions } from './types.js';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type QueryParams = Record<string, string | number | boolean | undefined | null>;

export type RequestOptions = {
  query?: QueryParams;
  body?: unknown;
  headers?: Record<string, string>;
  accept?: string;
  idempotencyKey?: string;
  /** When true, return raw Response (SSE streams). */
  raw?: boolean;
};

const DEFAULT_BASE = 'https://developer-api.wapilot.io/v1';

export class HttpClient {
  readonly apiKey: string;
  readonly baseUrl: string;
  private readonly fetchFn: typeof fetch;
  private readonly timeoutMs: number;
  private readonly extraHeaders: Record<string, string>;
  private readonly userAgent: string;

  constructor(options: WapilotClientOptions) {
    if (!options.apiKey?.trim()) {
      throw new WapilotError('apiKey is required', 0);
    }
    this.apiKey = options.apiKey.trim();
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE).replace(/\/$/, '');
    this.fetchFn = options.fetch ?? globalThis.fetch;
    if (!this.fetchFn) {
      throw new WapilotError('fetch is not available in this environment', 0);
    }
    this.timeoutMs = options.timeoutMs ?? 60_000;
    this.extraHeaders = options.headers ?? {};
    this.userAgent = options.userAgent
      ? `wapilot-sdk/1.0 ${options.userAgent}`
      : 'wapilot-sdk/1.0';
  }

  buildUrl(path: string, query?: RequestOptions['query']): string {
    const qs = new URLSearchParams();
    if (query) {
      for (const [k, v] of Object.entries(query)) {
        if (v === undefined || v === null || v === '') continue;
        qs.set(k, String(v));
      }
    }
    const p = path.startsWith('/') ? path : `/${path}`;
    const q = qs.toString();
    return `${this.baseUrl}${p}${q ? `?${q}` : ''}`;
  }

  async request<T = unknown>(
    method: HttpMethod,
    path: string,
    options: RequestOptions = {},
  ): Promise<{ status: number; data: T; response: Response }> {
    const url = this.buildUrl(path, options.query);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    const headers: Record<string, string> = {
      Accept: options.accept ?? 'application/json',
      Authorization: `Bearer ${this.apiKey}`,
      'User-Agent': this.userAgent,
      ...this.extraHeaders,
      ...options.headers,
    };

    let body: string | undefined;
    if (options.body !== undefined) {
      headers['Content-Type'] = headers['Content-Type'] ?? 'application/json';
      body = JSON.stringify(options.body);
    }
    if (options.idempotencyKey) {
      headers['Idempotency-Key'] = options.idempotencyKey;
    }

    try {
      const response = await this.fetchFn(url, {
        method,
        headers,
        body,
        signal: controller.signal,
      });

      if (options.raw) {
        return { status: response.status, data: undefined as T, response };
      }

      const text = await response.text();
      let data: T;
      if (!text) {
        data = {} as T;
      } else {
        try {
          data = JSON.parse(text) as T;
        } catch {
          data = { raw: text } as T;
        }
      }

      return { status: response.status, data, response };
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new WapilotError(`Request timed out after ${this.timeoutMs}ms`, 408);
      }
      throw new WapilotError(
        error instanceof Error ? error.message : String(error),
        0,
      );
    } finally {
      clearTimeout(timer);
    }
  }

  async json<T = ApiEnvelope>(
    method: HttpMethod,
    path: string,
    options: RequestOptions = {},
  ): Promise<T> {
    const { status, data } = await this.request<T>(method, path, options);
    if (status < 200 || status >= 300) {
      const msg =
        (data as ApiEnvelope)?.message ||
        (data as { message?: string })?.message ||
        `HTTP ${status}`;
      throw new WapilotError(msg, status, data);
    }
    return data;
  }

  /** Unwrap `data` field from standard envelope when present. */
  unwrap<T>(body: ApiEnvelope<T> | T): T {
    if (body && typeof body === 'object' && 'data' in body && (body as ApiEnvelope).data !== undefined) {
      return (body as ApiEnvelope<T>).data as T;
    }
    return body as T;
  }
}
