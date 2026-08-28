# WAPilot Developer API — LLM context (copy entire file)

> Paste this into ChatGPT, Claude, Cursor, or any AI assistant when building integrations with WAPilot.
> Package: `@wapilot/sdk` · Base URL: `https://developer-api.wapilot.io/v1`

---

## Authentication

```http
Authorization: Bearer wp_live_YOUR_API_KEY
Content-Type: application/json
```

Create keys: **Dashboard → Developer → API Token** at https://app.wapilot.io

```typescript
import { Wapilot } from '@wapilot/sdk';
const wapilot = new Wapilot({ apiKey: process.env.WAPILOT_API_KEY! });
```

---

## Response envelope

Most endpoints return JSON:

```json
{ "success": true, "message": "…", "data": { … }, "errors": [] }
```

Errors: `{ "success": false, "error": "…", "message": "…" }` — SDK throws `WapilotError`.

---

## Async writes (202)

`POST /messages`, `POST /contacts/bulk`, `POST /campaigns` return **202 Accepted** with `operation_id`.
Poll `GET /operations/:id` or `GET /messages/:id`, or use webhooks.

Optional header: `Idempotency-Key: your-unique-key` on message sends.

---

## Scopes

| Scope | Resources |
|-------|-----------|
| (none) | `GET /verify` |
| `contacts:read` / `contacts:write` | contacts, labels, audiences, contact-groups |
| `messages:read` / `messages:write` | messages, chats, operations |
| `templates:read` / `templates:write` | templates, gallery |
| `campaigns:read` / `campaigns:write` | campaigns |
| `webhooks:manage` | webhooks |
| `triggers:read` / `triggers:write` | triggers (keyword auto-replies) |
| `forms:read` | forms |
| `orders:read` / `orders:write` | orders |
| `flows:read` / `flows:write` | flows |
| `appointments:read` / `appointments:write` | appointments |
| `ai:stream` | `POST /ai/chat/stream` |

---

## Complete API map (67 routes)

### 1. Verify — `wapilot.verify()`

| | |
|--|--|
| **HTTP** | `GET /verify` |
| **Scope** | any valid key |
| **Response** | `{ success, organization_id, api_key_id, scopes[] }` |

---

### 2. Contacts — `wapilot.contacts.*`

> Use `/contacts` only. `/people` is removed (404).

| SDK method | HTTP | Scope | Body / query |
|------------|------|-------|--------------|
| `list({ page?, per_page?, search? })` | `GET /contacts` | read | query pagination |
| `get(id)` | `GET /contacts/:id` | read | uuid |
| `create(body)` | `POST /contacts` | write | `{ phone, first_name?, last_name?, name?, email? }` — phone E.164 `+918140501868` |
| `update(id, body)` | `PUT /contacts/:id` | write | same fields, all optional |
| `delete(id)` | `DELETE /contacts/:id` | write | — |
| `bulk({ contacts[] })` | `POST /contacts/bulk` | write | up to 1000; returns 202 + `operation_id` |
| `labels(id)` | `GET /contacts/:id/labels` | read | — |
| `assignLabels(body)` | `POST /contacts/labels/assign` | write | `{ contact_uuids[], tag_uuid[] }` |
| `unassignLabels(body)` | `POST /contacts/labels/unassign` | write | `{ contact_uuids[], tag_uuid[] }` |

```typescript
const c = await wapilot.contacts.create({ phone: '+918140501868', first_name: 'Ada' });
const id = c.data?.uuid ?? c.data?.id;
await wapilot.contacts.bulk({ contacts: [{ first_name: 'A', phone: '+918140501868' }] });
```

---

### 3. Labels — `wapilot.labels.*`

| SDK method | HTTP | Scope | Body |
|------------|------|-------|------|
| `list({ page?, per_page? })` | `GET /labels` | read | — |
| `get(id)` | `GET /labels/:id` | read | — |
| `create({ name, color? })` | `POST /labels` | write | `{ name: string, color?: string }` |
| `update(id, body)` | `PUT /labels/:id` | write | partial |
| `delete(id)` | `DELETE /labels/:id` | write | — |

---

### 4. Audiences — `wapilot.audiences.*`

| SDK method | HTTP | Scope | Body |
|------------|------|-------|------|
| `list(query?)` | `GET /audiences` | read | pagination |
| `get(id)` | `GET /audiences/:id` | read | — |
| `create({ name })` | `POST /audiences` | write | `{ name }` |
| `update(id, body)` | `PUT /audiences/:id` | write | `{ name? }` |
| `delete(id)` | `DELETE /audiences/:id` | write | — |
| `listMembers(id, query?)` | `GET /audiences/:id/members` | read | pagination |
| `addMembers(id, { contact_uuids })` | `POST /audiences/:id/members` | write | `{ contact_uuids: string[] }` |
| `removeMembers(id, { contact_uuids })` | `DELETE /audiences/:id/members` | write | `{ contact_uuids: string[] }` |
| `listContactGroups()` | `GET /contact-groups` | read | legacy alias |

---

### 5. Templates — `wapilot.templates.*`

| SDK method | HTTP | Scope | Body |
|------------|------|-------|------|
| `list(query?)` | `GET /templates` | read | pagination |
| `create(body)` | `POST /templates` | write | see below |
| `payload(id)` | `GET /templates/:id/payload` | read | send payload for approved template |

**Create template body:**

```json
{
  "name": "order_update",
  "category": "UTILITY",
  "language": "en",
  "body": { "text": "Hi {{1}}, your order {{2}} is ready.", "example": ["Ada", "ORD-99"] },
  "header": { "format": "TEXT", "text": "Order update" },
  "footer": { "text": "Reply STOP to opt out" },
  "parameter_format": "positional"
}
```

- `name`: lowercase letters, numbers, underscores only
- `category`: `UTILITY` | `MARKETING` | `AUTHENTICATION`
- UTILITY/MARKETING require `body.text`; AUTHENTICATION may omit body text

---

### 6. Messages — `wapilot.messages.*`

| SDK method | HTTP | Scope | Notes |
|------------|------|-------|-------|
| `send(body, idempotencyKey?)` | `POST /messages` | write | 202 + `operation_id` |
| `get(id)` | `GET /messages/:id` | read | delivery status |

**Text:**

```json
{ "to": "+918140501868", "type": "text", "text": "Hello!", "first_name": "Ada" }
```

**Template:**

```json
{
  "to": "+918140501868",
  "type": "template",
  "template_uuid": "uuid-here",
  "components": [{ "type": "body", "parameters": [{ "type": "text", "text": "Ada" }] }]
}
```

**Media:**

```json
{ "to": "+918140501868", "type": "media", "media_type": "image", "media_url": "https://…", "caption": "Hi" }
```

Phone must be E.164 (`+` + country code). Outside 24h session window, only approved templates work.

---

### 7. Operations — `wapilot.operations.get(id)`

| | |
|--|--|
| **HTTP** | `GET /operations/:id` |
| **Scope** | messages (implicit via key) |
| **Response** | `{ status: "accepted"|"processing"|"completed"|"failed", operation_id, message_id?, error? }` |

---

### 8. Chats — `wapilot.chats.list(query?)`

| | |
|--|--|
| **HTTP** | `GET /chats?page=1&per_page=10&pagination=true` |
| **Scope** | `messages:read` |
| **Returns** | Inbox conversation threads |

---

### 9. Gallery — `wapilot.gallery.list(query?)`

| | |
|--|--|
| **HTTP** | `GET /gallery?page=1&per_page=20&type=image` |
| **Scope** | `templates:read` |
| **Query** | `type`: image \| video \| document \| audio; `search?` |

---

### 10. Flows — `wapilot.flows.*`

| SDK method | HTTP | Scope | Body |
|------------|------|-------|------|
| `list({ limit?, page?, search? })` | `GET /flows` | read | — |
| `get(id)` | `GET /flows/:id` | read | uuid or numeric id |
| `create({ name, description? })` | `POST /flows` | write | — |
| `update(id, body)` | `PUT /flows/:id` | write | `{ name?, description?, metadata?, publish?: boolean }` |
| `delete(id)` | `DELETE /flows/:id` | write | — |

`metadata` holds Flow Builder graph (nodes/edges). Set `publish: true` to go live.

---

### 11. Campaigns — `wapilot.campaigns.*`

| SDK method | HTTP | Scope | Body |
|------------|------|-------|------|
| `list(query?)` | `GET /campaigns` | read | pagination |
| `get(id)` | `GET /campaigns/:id` | read | — |
| `create(body)` | `POST /campaigns` | write | 202 async |
| `cancel(id)` | `POST /campaigns/:id/cancel` | write | `{}` |

**Create campaign — exactly one targeting mode:**

```json
{
  "name": "August promo",
  "template": "template-uuid",
  "contacts": "audience-uuid",
  "skip_schedule": true,
  "body": { "parameters": [{ "type": "text", "value": "Ada" }] }
}
```

Targeting options (pick one):
- `"contacts": "audience-uuid"` or `"contacts": "all"`
- `"contact_ids": ["uuid1", "uuid2"]`
- `"tag_uuids": ["label-uuid"]`
- `"retarget_campaign_uuid": "previous-campaign-uuid"`

Schedule: `skip_schedule: true` for immediate, or `"time": "2026-08-01T09:00:00Z"`.

---

### 12. Webhooks — `wapilot.webhooks.*`

| SDK method | HTTP | Scope | Body |
|------------|------|-------|------|
| `list()` | `GET /webhooks` | manage | — |
| `create(body)` | `POST /webhooks` | manage | `{ url, events[], name? }` |
| `update(id, body)` | `PUT /webhooks/:id` | manage | partial |
| `delete(id)` | `DELETE /webhooks/:id` | manage | — |
| `test({ webhook_id })` | `POST /webhooks/test` | manage | — |

**Events:** `message.received`, `message.sent`, `message.status.update`, `contact.created|updated|deleted`, `label.created|updated|deleted`, `audience.created|updated|deleted`, `autoreply.created|updated|deleted`

---

### 13. Triggers — `wapilot.triggers.*`

Keyword auto-replies (basic replies).

| SDK method | HTTP | Scope | Body |
|------------|------|-------|------|
| `list(query?)` | `GET /triggers` | read | — |
| `create(body)` | `POST /triggers` | write | see below |
| `update(id, body)` | `PUT /triggers/:id` | write | same |
| `delete(id)` | `DELETE /triggers/:id` | write | — |

```json
{
  "name": "Hello reply",
  "trigger": "hello",
  "match_criteria": "exact match",
  "response_type": "text",
  "response": "Hi! How can we help?"
}
```

`match_criteria`: `"exact match"` | `"contains"`. `response_type`: `"text"` | `"image"` | `"audio"`.

---

### 14. Forms — `wapilot.forms.*`

| SDK method | HTTP | Scope |
|------------|------|-------|
| `list(query?)` | `GET /forms` | read |
| `get(id)` | `GET /forms/:id` | read |
| `submissions(id, query?)` | `GET /forms/:id/submissions` | read |

---

### 15. Orders — `wapilot.orders.*`

| SDK method | HTTP | Scope | Body |
|------------|------|-------|------|
| `list(query?)` | `GET /orders` | read | pagination |
| `get(id)` | `GET /orders/:id` | read | — |
| `create(body)` | `POST /orders` | write | see below |

```json
{
  "customer_phone": "+918140501868",
  "external_id": "shop-order-99",
  "catalog_id": "CAT123",
  "items": [{ "product_retailer_id": "SKU-1", "quantity": 1, "item_price": 19.99, "currency": "USD" }]
}
```

`source` is always `api`. Use `external_id` for idempotent creates.

---

### 16. Appointments — `wapilot.appointments.*`

| SDK method | HTTP | Scope | Body / query |
|------------|------|-------|--------------|
| `listConfigs({ status? })` | `GET /appointments/configs` | read | `status`: active \| inactive |
| `getConfig(id)` | `GET /appointments/configs/:id` | read | — |
| `dates(id)` | `GET /appointments/configs/:id/dates` | read | available dates |
| `slots(id, { date, timezone? })` | `GET /appointments/configs/:id/slots` | read | `date` required YYYY-MM-DD |
| `book(configId, body)` | `POST /appointments/configs/:id/book` | write | see below |
| `listBookings(query?)` | `GET /appointments/bookings` | read | `config_uuid?, contact_uuid?, page?, per_page?` |
| `getBooking(id)` | `GET /appointments/bookings/:id` | read | — |

**Book:**

```json
{
  "start_time": "2026-08-15T10:00:00+05:30",
  "contact_uuid": "uuid",
  "name": "Ada",
  "phone": "+918140501868",
  "email": "ada@example.com",
  "answers": { "question_id": "answer" },
  "notify_customer": true,
  "timezone": "Asia/Kolkata"
}
```

Provide `contact_uuid` OR both `name` + `phone`.

---

### 17. AI — `wapilot.ai.*`

| SDK method | HTTP | Scope | Notes |
|------------|------|-------|-------|
| `chat({ message, session_id? })` | `POST /ai/chat/stream` | `ai:stream` | collects SSE → `{ reply, events }` |
| `chatStream(body)` | `POST /ai/chat/stream` | `ai:stream` | raw `Response` with SSE body |

**SSE events:** `meta` → `delta` (append `data.text`) → `done` | `error`

```typescript
const { reply } = await wapilot.ai.chat({ message: 'Summarize my inbox', session_id: 'optional' });
```

---

## End-to-end workflows

### A. Send a WhatsApp text message

```typescript
const wapilot = new Wapilot({ apiKey: 'wp_live_…' });
await wapilot.verify();

const sent = await wapilot.messages.send({
  to: '+918140501868',
  type: 'text',
  text: 'Hello from WAPilot!',
  first_name: 'Ada',
}, 'unique-idempotency-key-123');

const opId = sent.operation_id ?? sent.data?.operation_id;
if (opId) {
  const status = await wapilot.operations.get(opId);
  console.log(status);
}
```

### B. Create contact → label → send template

```typescript
const created = await wapilot.contacts.create({ phone: '+918140501868', first_name: 'Ada' });
const contactId = created.data?.uuid ?? created.data?.id;

const label = await wapilot.labels.create({ name: 'VIP', color: '#FF5733' });
const labelId = label.data?.uuid ?? label.data?.id;

await wapilot.contacts.assignLabels({ contact_uuids: [contactId], tag_uuid: [labelId] });

const templates = await wapilot.templates.list({ page: 1, per_page: 5 });
const templateUuid = templates.data?.[0]?.uuid;

await wapilot.messages.send({
  to: '+918140501868',
  type: 'template',
  template_uuid: templateUuid,
  components: [{ type: 'body', parameters: [{ type: 'text', text: 'Ada' }] }],
});
```

### C. Bulk import contacts (async)

```typescript
const bulk = await wapilot.contacts.bulk({
  contacts: [
    { first_name: 'Ada', phone: '+918140501868' },
    { first_name: 'Alan', phone: '+441234567890' },
  ],
});
const opId = bulk.data?.operation_id;
// poll until completed
let op = await wapilot.operations.get(opId!);
```

### D. Launch a broadcast campaign

```typescript
await wapilot.campaigns.create({
  name: 'Weekly update',
  template: 'your-template-uuid',
  contacts: 'all',
  skip_schedule: true,
  body: { parameters: [{ type: 'text', value: 'Customer' }] },
});
```

### E. Book an appointment

```typescript
const configs = await wapilot.appointments.listConfigs({ status: 'active' });
const configId = configs.data?.[0]?.uuid;

const dates = await wapilot.appointments.dates(configId);
const date = dates.data?.[0];

const slots = await wapilot.appointments.slots(configId, { date, timezone: 'Asia/Kolkata' });
const startTime = slots.data?.[0]?.start_time;

await wapilot.appointments.book(configId, {
  start_time: startTime,
  name: 'Ada',
  phone: '+918140501868',
  notify_customer: true,
});
```

### F. Webhook-driven message status

```typescript
await wapilot.webhooks.create({
  url: 'https://your-server.com/wapilot/hook',
  events: ['message.received', 'message.status.update', 'contact.created'],
});
// Your server receives POST payloads when events fire
await wapilot.webhooks.test({ webhook_id: 'webhook-uuid' });
```

### G. Create and publish a flow

```typescript
const flow = await wapilot.flows.create({ name: 'Welcome flow', description: 'New contacts' });
const flowId = flow.data?.uuid ?? flow.data?.id;

await wapilot.flows.update(flowId, {
  metadata: { nodes: [/* … */], edges: [/* … */] },
  publish: true,
});
```

---

## SDK helpers

```typescript
import { Wapilot, WapilotError, unwrapData, readResourceId, assertOk, createWapilotClient } from '@wapilot/sdk';
```

| Helper | Purpose |
|--------|---------|
| `readResourceId(envelope)` | Extract uuid/id from create response |
| `unwrapData(envelope)` | Return `.data` |
| `assertOk(envelope)` | Throw if not success |
| `WapilotError` | `.status`, `.message`, `.body`, `.code` |

---

## Not in SDK (widget embed — session auth, not API key)

| HTTP | Purpose |
|------|---------|
| `POST /widget/sessions` | Create embed session token |
| `POST /widget/chat/stream` | AI chat for website widget |

Use Developer API `POST /ai/chat/stream` for server-to-server AI.

---

## Links

- OpenAPI docs: https://developer-api.wapilot.io/v1/docs
- MCP server: https://mcp.wapilot.io/mcp · `npx -y wapilot-mcp`
- GitHub: https://github.com/Parag0712/wapilot-sdk
- npm: `@wapilot/sdk`
