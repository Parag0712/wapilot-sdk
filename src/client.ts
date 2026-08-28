import { WapilotError } from './errors.js';
import { HttpClient } from './http.js';
import type {
  AiChatCollectedResult,
  AiChatStreamEvent,
  AiChatStreamInput,
  ApiEnvelope,
  AppointmentBookInput,
  AppointmentBookingsQuery,
  AppointmentSlotsQuery,
  AudienceCreateInput,
  AudienceMembersInput,
  BulkContactsRequest,
  CampaignCreateInput,
  ChatsListQuery,
  Contact,
  ContactCreateInput,
  ContactUpdateInput,
  Flow,
  FlowCreateInput,
  FlowsListQuery,
  FlowUpdateInput,
  GalleryListQuery,
  LabelAssignInput,
  Label,
  LabelCreateInput,
  OrderCreateInput,
  PaginationQuery,
  SendMessageInput,
  TemplateCreateInput,
  TriggerCreateInput,
  VerifyResponse,
  WebhookCreateInput,
  WapilotClientOptions,
} from './types.js';

function parseSse(text: string): AiChatStreamEvent[] {
  const events: AiChatStreamEvent[] = [];
  let currentEvent = 'message';
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('event:')) {
      currentEvent = trimmed.slice(6).trim();
      continue;
    }
    if (!trimmed.startsWith('data:')) continue;
    const payload = trimmed.slice(5).trim();
    if (!payload || payload === '[DONE]') continue;
    try {
      events.push({ event: currentEvent, data: JSON.parse(payload) as Record<string, unknown> });
    } catch {
      events.push({ event: currentEvent, data: { text: payload } });
    }
  }
  return events;
}

/**
 * Official WAPilot Developer API client.
 *
 * @example
 * ```ts
 * import { Wapilot } from '@wapilot/sdk';
 *
 * const wapilot = new Wapilot({ apiKey: process.env.WAPILOT_API_KEY! });
 * const verify = await wapilot.verify();
 * const contacts = await wapilot.contacts.list({ page: 1, per_page: 10 });
 * ```
 */
export class Wapilot {
  private readonly http: HttpClient;

  /** Contacts — `GET/POST/PUT/DELETE /contacts` (not `/people`). */
  readonly contacts: ContactsApi;
  /** Labels / tags. */
  readonly labels: LabelsApi;
  /** Audiences (+ members). */
  readonly audiences: AudiencesApi;
  /** WhatsApp message templates. */
  readonly templates: TemplatesApi;
  /** Send text / template / media messages. */
  readonly messages: MessagesApi;
  /** Flow Builder flows. */
  readonly flows: FlowsApi;
  /** Broadcast campaigns. */
  readonly campaigns: CampaignsApi;
  /** Outbound webhooks. */
  readonly webhooks: WebhooksApi;
  /** Keyword auto-replies (basic replies). */
  readonly triggers: TriggersApi;
  /** Forms + submissions. */
  readonly forms: FormsApi;
  /** Commerce orders. */
  readonly orders: OrdersApi;
  /** Appointment booking. */
  readonly appointments: AppointmentsApi;
  /** Inbox chats. */
  readonly chats: ChatsApi;
  /** Media gallery. */
  readonly gallery: GalleryApi;
  /** Async operation status. */
  readonly operations: OperationsApi;
  /** AI chat stream. */
  readonly ai: AiApi;

  constructor(options: WapilotClientOptions) {
    this.http = new HttpClient(options);
    this.contacts = new ContactsApi(this.http);
    this.labels = new LabelsApi(this.http);
    this.audiences = new AudiencesApi(this.http);
    this.templates = new TemplatesApi(this.http);
    this.messages = new MessagesApi(this.http);
    this.flows = new FlowsApi(this.http);
    this.campaigns = new CampaignsApi(this.http);
    this.webhooks = new WebhooksApi(this.http);
    this.triggers = new TriggersApi(this.http);
    this.forms = new FormsApi(this.http);
    this.orders = new OrdersApi(this.http);
    this.appointments = new AppointmentsApi(this.http);
    this.chats = new ChatsApi(this.http);
    this.gallery = new GalleryApi(this.http);
    this.operations = new OperationsApi(this.http);
    this.ai = new AiApi(this.http);
  }

  /** Verify API key and read org id + scopes. */
  async verify(): Promise<VerifyResponse> {
    return this.http.json<VerifyResponse>('GET', '/verify');
  }
}

class ContactsApi {
  constructor(private readonly http: HttpClient) {}

  /** `GET /contacts` */
  list(query?: PaginationQuery) {
    return this.http.json<ApiEnvelope<Contact[] | { data: Contact[] }>>('GET', '/contacts', {
      query,
    });
  }

  /** `GET /contacts/:id` */
  get(id: string) {
    return this.http.json<ApiEnvelope<Contact>>('GET', `/contacts/${encodeURIComponent(id)}`);
  }

  /** `POST /contacts` — prefer E.164 phone (`+91…`). */
  create(body: ContactCreateInput) {
    return this.http.json<ApiEnvelope<Contact>>('POST', '/contacts', { body });
  }

  /** `PUT /contacts/:id` */
  update(id: string, body: ContactUpdateInput) {
    return this.http.json<ApiEnvelope<Contact>>('PUT', `/contacts/${encodeURIComponent(id)}`, {
      body,
    });
  }

  /** `DELETE /contacts/:id` */
  delete(id: string) {
    return this.http.json<ApiEnvelope<unknown>>('DELETE', `/contacts/${encodeURIComponent(id)}`);
  }

  /** `POST /contacts/bulk` — up to 1000 contacts; may return `operation_id`. */
  bulk(body: BulkContactsRequest) {
    return this.http.json<ApiEnvelope<{ operation_id?: string }>>('POST', '/contacts/bulk', {
      body,
    });
  }

  /** `GET /contacts/:id/labels` */
  labels(id: string) {
    return this.http.json<ApiEnvelope<Label[]>>('GET', `/contacts/${encodeURIComponent(id)}/labels`);
  }

  /**
   * `POST /contacts/labels/assign`
   * Body: `{ contact_uuids: string[], tag_uuid: string[] }`
   */
  assignLabels(body: LabelAssignInput) {
    return this.http.json<ApiEnvelope<unknown>>('POST', '/contacts/labels/assign', { body });
  }

  /**
   * `POST /contacts/labels/unassign`
   * Body: `{ contact_uuids: string[], tag_uuid: string[] }`
   */
  unassignLabels(body: LabelAssignInput) {
    return this.http.json<ApiEnvelope<unknown>>('POST', '/contacts/labels/unassign', { body });
  }
}

class LabelsApi {
  constructor(private readonly http: HttpClient) {}

  list(query?: PaginationQuery) {
    return this.http.json<ApiEnvelope<unknown>>('GET', '/labels', { query });
  }

  get(id: string) {
    return this.http.json<ApiEnvelope<unknown>>('GET', `/labels/${encodeURIComponent(id)}`);
  }

  create(body: LabelCreateInput) {
    return this.http.json<ApiEnvelope<unknown>>('POST', '/labels', { body });
  }

  update(id: string, body: Partial<LabelCreateInput>) {
    return this.http.json<ApiEnvelope<unknown>>('PUT', `/labels/${encodeURIComponent(id)}`, { body });
  }

  delete(id: string) {
    return this.http.json<ApiEnvelope<unknown>>('DELETE', `/labels/${encodeURIComponent(id)}`);
  }
}

class AudiencesApi {
  constructor(private readonly http: HttpClient) {}

  list(query?: PaginationQuery) {
    return this.http.json<ApiEnvelope<unknown>>('GET', '/audiences', { query });
  }

  get(id: string) {
    return this.http.json<ApiEnvelope<unknown>>('GET', `/audiences/${encodeURIComponent(id)}`);
  }

  create(body: AudienceCreateInput) {
    return this.http.json<ApiEnvelope<unknown>>('POST', '/audiences', { body });
  }

  update(id: string, body: Partial<AudienceCreateInput>) {
    return this.http.json<ApiEnvelope<unknown>>('PUT', `/audiences/${encodeURIComponent(id)}`, {
      body,
    });
  }

  delete(id: string) {
    return this.http.json<ApiEnvelope<unknown>>('DELETE', `/audiences/${encodeURIComponent(id)}`);
  }

  listMembers(id: string, query?: PaginationQuery) {
    return this.http.json<ApiEnvelope<unknown>>(
      'GET',
      `/audiences/${encodeURIComponent(id)}/members`,
      { query },
    );
  }

  addMembers(id: string, body: AudienceMembersInput) {
    return this.http.json<ApiEnvelope<unknown>>(
      'POST',
      `/audiences/${encodeURIComponent(id)}/members`,
      { body },
    );
  }

  removeMembers(id: string, body: AudienceMembersInput) {
    return this.http.json<ApiEnvelope<unknown>>(
      'DELETE',
      `/audiences/${encodeURIComponent(id)}/members`,
      { body },
    );
  }

  /** Legacy alias — prefer `audiences`. */
  listContactGroups(query?: PaginationQuery) {
    return this.http.json<ApiEnvelope<unknown>>('GET', '/contact-groups', { query });
  }
}

class TemplatesApi {
  constructor(private readonly http: HttpClient) {}

  list(query?: PaginationQuery) {
    return this.http.json<ApiEnvelope<unknown>>('GET', '/templates', { query });
  }

  create(body: TemplateCreateInput) {
    return this.http.json<ApiEnvelope<unknown>>('POST', '/templates', { body });
  }

  payload(id: string) {
    return this.http.json<ApiEnvelope<unknown>>(
      'GET',
      `/templates/${encodeURIComponent(id)}/payload`,
    );
  }
}

class MessagesApi {
  constructor(private readonly http: HttpClient) {}

  send(body: SendMessageInput, idempotencyKey?: string) {
    return this.http.json<ApiEnvelope<{ operation_id?: string; message_id?: string }>>(
      'POST',
      '/messages',
      { body, idempotencyKey },
    );
  }

  get(id: string) {
    return this.http.json<ApiEnvelope<unknown>>('GET', `/messages/${encodeURIComponent(id)}`);
  }
}

class FlowsApi {
  constructor(private readonly http: HttpClient) {}

  list(query?: FlowsListQuery) {
    return this.http.json<ApiEnvelope<Flow[] | { data: Flow[] }>>('GET', '/flows', { query });
  }

  get(id: string) {
    return this.http.json<ApiEnvelope<Flow>>('GET', `/flows/${encodeURIComponent(id)}`);
  }

  create(body: FlowCreateInput) {
    return this.http.json<ApiEnvelope<Flow>>('POST', '/flows', { body });
  }

  update(id: string, body: FlowUpdateInput) {
    return this.http.json<ApiEnvelope<Flow>>('PUT', `/flows/${encodeURIComponent(id)}`, { body });
  }

  delete(id: string) {
    return this.http.json<ApiEnvelope<unknown>>('DELETE', `/flows/${encodeURIComponent(id)}`);
  }
}

class CampaignsApi {
  constructor(private readonly http: HttpClient) {}

  list(query?: PaginationQuery) {
    return this.http.json<ApiEnvelope<unknown>>('GET', '/campaigns', { query });
  }

  get(id: string) {
    return this.http.json<ApiEnvelope<unknown>>('GET', `/campaigns/${encodeURIComponent(id)}`);
  }

  create(body: CampaignCreateInput) {
    return this.http.json<ApiEnvelope<unknown>>('POST', '/campaigns', { body });
  }

  cancel(id: string) {
    return this.http.json<ApiEnvelope<unknown>>(
      'POST',
      `/campaigns/${encodeURIComponent(id)}/cancel`,
      { body: {} },
    );
  }
}

class WebhooksApi {
  constructor(private readonly http: HttpClient) {}

  list() {
    return this.http.json<ApiEnvelope<unknown>>('GET', '/webhooks');
  }

  create(body: WebhookCreateInput) {
    return this.http.json<ApiEnvelope<unknown>>('POST', '/webhooks', { body });
  }

  update(id: string, body: Partial<WebhookCreateInput>) {
    return this.http.json<ApiEnvelope<unknown>>('PUT', `/webhooks/${encodeURIComponent(id)}`, {
      body,
    });
  }

  delete(id: string) {
    return this.http.json<ApiEnvelope<unknown>>('DELETE', `/webhooks/${encodeURIComponent(id)}`);
  }

  test(body: { webhook_id: string }) {
    return this.http.json<ApiEnvelope<unknown>>('POST', '/webhooks/test', { body });
  }
}

class TriggersApi {
  constructor(private readonly http: HttpClient) {}

  list(query?: PaginationQuery) {
    return this.http.json<ApiEnvelope<unknown>>('GET', '/triggers', { query });
  }

  create(body: TriggerCreateInput) {
    return this.http.json<ApiEnvelope<unknown>>('POST', '/triggers', { body });
  }

  update(id: string, body: TriggerCreateInput) {
    return this.http.json<ApiEnvelope<unknown>>('PUT', `/triggers/${encodeURIComponent(id)}`, {
      body,
    });
  }

  delete(id: string) {
    return this.http.json<ApiEnvelope<unknown>>('DELETE', `/triggers/${encodeURIComponent(id)}`);
  }
}

class FormsApi {
  constructor(private readonly http: HttpClient) {}

  list(query?: PaginationQuery) {
    return this.http.json<ApiEnvelope<unknown>>('GET', '/forms', { query });
  }

  get(id: string) {
    return this.http.json<ApiEnvelope<unknown>>('GET', `/forms/${encodeURIComponent(id)}`);
  }

  submissions(id: string, query?: PaginationQuery) {
    return this.http.json<ApiEnvelope<unknown>>(
      'GET',
      `/forms/${encodeURIComponent(id)}/submissions`,
      { query },
    );
  }
}

class OrdersApi {
  constructor(private readonly http: HttpClient) {}

  list(query?: PaginationQuery) {
    return this.http.json<ApiEnvelope<unknown>>('GET', '/orders', { query });
  }

  get(id: string) {
    return this.http.json<ApiEnvelope<unknown>>('GET', `/orders/${encodeURIComponent(id)}`);
  }

  create(body: OrderCreateInput) {
    return this.http.json<ApiEnvelope<unknown>>('POST', '/orders', { body });
  }
}

class AppointmentsApi {
  constructor(private readonly http: HttpClient) {}

  listConfigs(query?: { status?: 'active' | 'inactive' }) {
    return this.http.json<ApiEnvelope<unknown>>('GET', '/appointments/configs', { query });
  }

  getConfig(id: string) {
    return this.http.json<ApiEnvelope<unknown>>(
      'GET',
      `/appointments/configs/${encodeURIComponent(id)}`,
    );
  }

  dates(id: string) {
    return this.http.json<ApiEnvelope<unknown>>(
      'GET',
      `/appointments/configs/${encodeURIComponent(id)}/dates`,
    );
  }

  slots(id: string, query: AppointmentSlotsQuery) {
    return this.http.json<ApiEnvelope<unknown>>(
      'GET',
      `/appointments/configs/${encodeURIComponent(id)}/slots`,
      { query },
    );
  }

  book(configId: string, body: AppointmentBookInput) {
    return this.http.json<ApiEnvelope<unknown>>(
      'POST',
      `/appointments/configs/${encodeURIComponent(configId)}/book`,
      { body },
    );
  }

  listBookings(query?: AppointmentBookingsQuery) {
    return this.http.json<ApiEnvelope<unknown>>('GET', '/appointments/bookings', { query });
  }

  getBooking(id: string) {
    return this.http.json<ApiEnvelope<unknown>>(
      'GET',
      `/appointments/bookings/${encodeURIComponent(id)}`,
    );
  }
}

class ChatsApi {
  constructor(private readonly http: HttpClient) {}

  list(query?: ChatsListQuery) {
    return this.http.json<ApiEnvelope<unknown>>('GET', '/chats', {
      query: { pagination: true, ...query },
    });
  }
}

class GalleryApi {
  constructor(private readonly http: HttpClient) {}

  list(query?: GalleryListQuery) {
    return this.http.json<ApiEnvelope<unknown>>('GET', '/gallery', { query });
  }
}

class OperationsApi {
  constructor(private readonly http: HttpClient) {}

  get(id: string) {
    return this.http.json<ApiEnvelope<unknown>>('GET', `/operations/${encodeURIComponent(id)}`);
  }
}

class AiApi {
  constructor(private readonly http: HttpClient) {}

  /**
   * POST /ai/chat/stream — returns parsed SSE events.
   * For live streaming, use `chatStream()` and read `response.body`.
   */
  async chat(body: AiChatStreamInput): Promise<AiChatCollectedResult> {
    const { status, response } = await this.http.request('POST', '/ai/chat/stream', {
      body,
      accept: 'text/event-stream',
      raw: true,
    });
    const text = await response.text();
    if (status < 200 || status >= 300) {
      let parsed: unknown = text;
      try {
        parsed = text ? JSON.parse(text) : null;
      } catch {
        /* keep */
      }
      const msg =
        (parsed as ApiEnvelope)?.message ||
        (parsed as { message?: string })?.message ||
        `HTTP ${status}`;
      throw new WapilotError(msg, status, parsed);
    }
    const events = parseSse(text);
    const reply = events
      .filter((e) => e.event === 'delta' || e.event === 'message')
      .map((e) => String(e.data.text ?? e.data.delta ?? e.data.content ?? ''))
      .join('');
    return { reply, events };
  }

  /** Raw SSE stream — caller consumes `response.body` (Node 18+ / browsers). */
  chatStream(body: AiChatStreamInput) {
    return this.http.request('POST', '/ai/chat/stream', {
      body,
      accept: 'text/event-stream',
      raw: true,
    });
  }
}
