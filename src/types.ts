/** Standard Developer API JSON envelope. */
export interface ApiEnvelope<T = unknown> {
  success?: boolean;
  status?: number;
  message?: string;
  data?: T;
  errors?: Array<{ error?: string; message?: string }>;
}

export interface ErrorBody {
  error?: string;
  message?: string;
  success?: false;
}

export interface PaginationQuery {
  page?: number;
  per_page?: number;
  search?: string;
  [key: string]: string | number | boolean | undefined;
}

export interface WapilotClientOptions {
  /** Developer API key (`wp_live_…` from Dashboard → Developer → API Token). */
  apiKey: string;
  /** Base URL including `/v1`. Default: `https://developer-api.wapilot.io/v1` */
  baseUrl?: string;
  /** Custom fetch (tests, edge runtimes). */
  fetch?: typeof fetch;
  /** Default request timeout in ms. Default: 60000 */
  timeoutMs?: number;
  /** Extra headers on every request. */
  headers?: Record<string, string>;
  /** User-Agent suffix. */
  userAgent?: string;
}

export interface VerifyResponse {
  success: boolean;
  organization_id: string;
  api_key_id?: string;
  scopes?: string[];
}

export interface Contact {
  id?: string;
  uuid?: string;
  first_name?: string | null;
  last_name?: string | null;
  name?: string | null;
  phone?: string;
  email?: string | null;
  created_at?: string;
  updated_at?: string;
  [key: string]: unknown;
}

export interface ContactCreateInput {
  phone: string;
  first_name?: string;
  last_name?: string;
  name?: string;
  email?: string;
  [key: string]: unknown;
}

export interface ContactUpdateInput {
  phone?: string;
  first_name?: string;
  last_name?: string;
  name?: string;
  email?: string;
  [key: string]: unknown;
}

export interface BulkContactInput {
  first_name: string;
  last_name?: string;
  phone: string;
  email?: string;
}

export interface BulkContactsRequest {
  contacts: BulkContactInput[];
  operation_id?: string;
}

export interface LabelAssignInput {
  contact_uuids: string | string[];
  tag_uuid: string | string[];
}

export interface Label {
  uuid?: string;
  id?: string;
  name?: string;
  color?: string;
  [key: string]: unknown;
}

export interface LabelCreateInput {
  name: string;
  color?: string;
}

export interface Audience {
  uuid?: string;
  id?: string;
  name?: string;
  [key: string]: unknown;
}

export interface AudienceCreateInput {
  name: string;
}

export interface AudienceMembersInput {
  contact_uuids: string[];
}

export interface Template {
  uuid?: string;
  id?: string;
  name?: string;
  category?: 'UTILITY' | 'MARKETING' | 'AUTHENTICATION';
  language?: string;
  status?: string;
  [key: string]: unknown;
}

export interface TemplateCreateInput {
  name: string;
  category: 'UTILITY' | 'MARKETING' | 'AUTHENTICATION';
  language: string;
  body?: { text?: string; example?: string | string[]; add_security_recommendation?: boolean };
  header?: {
    format?: string;
    text?: string;
    example?: unknown;
    media_id?: string | number;
  };
  footer?: { text?: string };
  buttons?: unknown[];
  template_subtype?: string;
  parameter_format?: 'named' | 'positional';
  [key: string]: unknown;
}

export interface SendTextMessageInput {
  to: string;
  type?: 'text';
  text: string;
  name?: string;
  first_name?: string;
  last_name?: string;
}

export interface SendTemplateMessageInput {
  to: string;
  type: 'template';
  template_uuid: string;
  components?: unknown[];
  name?: string;
  first_name?: string;
  last_name?: string;
}

export interface SendMediaMessageInput {
  to: string;
  type: 'media';
  media_type: string;
  media_url: string;
  caption?: string;
  name?: string;
}

export type SendMessageInput =
  | SendTextMessageInput
  | SendTemplateMessageInput
  | SendMediaMessageInput;

export interface Flow {
  uuid?: string;
  id?: string | number;
  name?: string;
  description?: string | null;
  metadata?: unknown;
  [key: string]: unknown;
}

export interface FlowCreateInput {
  name: string;
  description?: string | null;
}

export interface FlowUpdateInput {
  name?: string;
  description?: string | null;
  metadata?: unknown;
  publish?: boolean;
}

export interface WebhookCreateInput {
  url: string;
  events: string[];
  name?: string;
}

export interface TriggerCreateInput {
  name: string;
  trigger: string;
  match_criteria: 'exact match' | 'contains';
  response_type: 'text' | 'image' | 'audio';
  response: string | { media_id: number };
}

export interface CampaignCreateInput {
  [key: string]: unknown;
}

export interface OrderCreateInput {
  [key: string]: unknown;
}

export interface AppointmentBookInput {
  start_time: string;
  contact_uuid?: string;
  name?: string;
  phone?: string;
  email?: string | null;
  answers?: Record<string, string>;
  notify_customer?: boolean;
  timezone?: string | null;
}

export interface AiChatStreamInput {
  message: string;
  session_id?: string;
}

/** Parsed SSE events from `POST /ai/chat/stream`. */
export interface AiChatStreamEvent {
  event: 'meta' | 'delta' | 'done' | 'error' | string;
  data: Record<string, unknown>;
}

export interface AiChatCollectedResult {
  reply: string;
  events: AiChatStreamEvent[];
}

export interface ChatsListQuery extends PaginationQuery {
  pagination?: boolean;
}

export interface FlowsListQuery {
  limit?: number;
  page?: number;
  search?: string;
  [key: string]: string | number | boolean | undefined;
}

export interface GalleryListQuery extends PaginationQuery {
  type?: 'image' | 'video' | 'document' | 'audio';
}

export interface AppointmentSlotsQuery {
  date: string;
  timezone?: string;
  [key: string]: string | number | boolean | undefined;
}

export interface AppointmentBookingsQuery extends PaginationQuery {
  config_uuid?: string;
  contact_uuid?: string;
}
