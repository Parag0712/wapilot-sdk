# WAPilot SDK

Official **TypeScript & JavaScript** client for the [WAPilot Developer API](https://developer-api.wapilot.io/v1/docs).

- Full TypeScript types → IDE autocomplete for every method and input
- Works in **ESM** (`import`) and **CommonJS** (`require`)
- Zero runtime dependencies (uses native `fetch`, Node 18+)
- Mirrors all **67** public routes on `https://developer-api.wapilot.io/v1`

---

## Copy for LLM

**Paste the full API reference into ChatGPT, Claude, or Cursor** so the AI knows every endpoint, scope, and SDK method:

👉 **[docs/LLM-CONTEXT.md](./docs/LLM-CONTEXT.md)** — copy the entire file

Or on GitHub: [github.com/Parag0712/wapilot-sdk/blob/main/docs/LLM-CONTEXT.md](https://github.com/Parag0712/wapilot-sdk/blob/main/docs/LLM-CONTEXT.md)

That file includes: auth, scopes, all 67 routes, request/response shapes, and 7 end-to-end workflow examples.

---

## Install

```bash
npm install @wapilot/sdk
```

Get an API key: **Dashboard → Developer → API Token** (`wp_live_…`) at [app.wapilot.io](https://app.wapilot.io).

---

## Quick start

### TypeScript / ESM

```typescript
import { Wapilot, WapilotError, readResourceId } from '@wapilot/sdk';

const wapilot = new Wapilot({
  apiKey: process.env.WAPILOT_API_KEY!,
});

try {
  const { organization_id, scopes } = await wapilot.verify();
  console.log(organization_id, scopes);

  const created = await wapilot.contacts.create({
    phone: '+918140501868',
    first_name: 'Ada',
  });
  const id = readResourceId(created);

  await wapilot.messages.send({
    to: '+918140501868',
    type: 'text',
    text: 'Hello from WAPilot SDK',
  });
} catch (err) {
  if (err instanceof WapilotError) {
    console.error(err.status, err.message, err.body);
  }
  throw err;
}
```

### JavaScript / CommonJS

```javascript
const { Wapilot, readResourceId } = require('@wapilot/sdk');

async function main() {
  const wapilot = new Wapilot({ apiKey: process.env.WAPILOT_API_KEY });
  const verify = await wapilot.verify();
  console.log(verify.organization_id);

  const list = await wapilot.contacts.list({ page: 1, per_page: 10 });
  console.log(list);
}

main();
```

### Factory helper

```typescript
import { createWapilotClient } from '@wapilot/sdk';

const wapilot = createWapilotClient({ apiKey: 'wp_live_…' });
```

---

## Configuration

```typescript
new Wapilot({
  apiKey: 'wp_live_…',                          // required
  baseUrl: 'https://developer-api.wapilot.io/v1', // optional
  timeoutMs: 60_000,                              // optional
  headers: { 'X-Custom': '1' },                   // optional
  fetch: customFetch,                             // optional (tests / edge)
});
```

| Env var | Description |
|---------|-------------|
| `WAPILOT_API_KEY` | Developer API key |
| `WAPILOT_API_BASE` | Override base URL (for local gateway) |

Every request sends `Authorization: Bearer YOUR_API_KEY`.

---

## End-to-end workflows

### 1. Send a text message and poll status

```typescript
const sent = await wapilot.messages.send(
  { to: '+918140501868', type: 'text', text: 'Hello!', first_name: 'Ada' },
  'my-idempotency-key-001', // optional Idempotency-Key header
);

const opId = (sent as { operation_id?: string }).operation_id;
if (opId) {
  const status = await wapilot.operations.get(opId);
  console.log(status); // accepted → processing → completed | failed
}
```

Most writes return **202 Accepted** — not delivered yet. Poll `operations.get` or use webhooks.

### 2. Create contact → assign label → send template

```typescript
const created = await wapilot.contacts.create({ phone: '+918140501868', first_name: 'Ada' });
const contactId = readResourceId(created)!;

const label = await wapilot.labels.create({ name: 'VIP', color: '#FF5733' });
const labelId = readResourceId(label)!;

await wapilot.contacts.assignLabels({ contact_uuids: [contactId], tag_uuid: [labelId] });

await wapilot.messages.send({
  to: '+918140501868',
  type: 'template',
  template_uuid: 'your-approved-template-uuid',
  components: [{ type: 'body', parameters: [{ type: 'text', text: 'Ada' }] }],
});
```

### 3. Bulk import contacts (async)

```typescript
const bulk = await wapilot.contacts.bulk({
  contacts: [
    { first_name: 'Ada', phone: '+918140501868', email: 'ada@example.com' },
    { first_name: 'Alan', last_name: 'Turing', phone: '+441234567890' },
  ],
});
const opId = bulk.data?.operation_id;
await wapilot.operations.get(opId!);
```

Up to **1000** contacts per request.

### 4. Build an audience and launch a campaign

```typescript
const audience = await wapilot.audiences.create({ name: 'Newsletter' });
const audienceId = readResourceId(audience)!;

await wapilot.audiences.addMembers(audienceId, { contact_uuids: ['contact-uuid-1'] });

await wapilot.campaigns.create({
  name: 'Weekly update',
  template: 'template-uuid',
  contacts: audienceId,       // or "all", contact_ids[], tag_uuids[], retarget_campaign_uuid
  skip_schedule: true,
  body: { parameters: [{ type: 'text', value: 'Ada' }] },
});
```

### 5. Book an appointment

```typescript
const configs = await wapilot.appointments.listConfigs({ status: 'active' });
const configId = readResourceId(configs)!;

const dates = await wapilot.appointments.dates(configId);
const date = (dates.data as string[])?.[0];

const slots = await wapilot.appointments.slots(configId, { date, timezone: 'Asia/Kolkata' });
const startTime = (slots.data as { start_time: string }[])?.[0]?.start_time;

await wapilot.appointments.book(configId, {
  start_time: startTime,
  name: 'Ada',
  phone: '+918140501868',
  notify_customer: true,
});
```

### 6. Register webhooks for real-time events

```typescript
await wapilot.webhooks.create({
  url: 'https://your-server.com/wapilot/hook',
  events: ['message.received', 'message.status.update', 'contact.created'],
});

await wapilot.webhooks.test({ webhook_id: 'webhook-uuid' });
```

### 7. AI assistant (SSE stream)

```typescript
// Collected reply
const { reply, events } = await wapilot.ai.chat({
  message: 'Summarize my recent chats',
  session_id: 'optional-session-id',
});

// Or raw stream (Node 18+ / browsers)
const { response } = await wapilot.ai.chatStream({ message: 'Hello' });
const reader = response.body!.getReader();
```

---

## API reference

All responses use the Developer API envelope:

```json
{ "success": true, "message": "…", "data": { … }, "errors": [] }
```

Non-2xx responses throw `WapilotError` with `.status`, `.message`, `.body`, `.code`.

### Scopes

| Scope | Resources |
|-------|-----------|
| (any key) | `verify()` |
| `contacts:read` / `contacts:write` | contacts, labels, audiences |
| `messages:read` / `messages:write` | messages, chats, operations |
| `templates:read` / `templates:write` | templates, gallery |
| `campaigns:read` / `campaigns:write` | campaigns |
| `webhooks:manage` | webhooks |
| `triggers:read` / `triggers:write` | triggers |
| `forms:read` | forms |
| `orders:read` / `orders:write` | orders |
| `flows:read` / `flows:write` | flows |
| `appointments:read` / `appointments:write` | appointments |
| `ai:stream` | AI chat stream |

---

### Auth

| SDK | HTTP | Scope |
|-----|------|-------|
| `wapilot.verify()` | `GET /verify` | any |

**Response:** `{ success, organization_id, api_key_id, scopes[] }`

---

### Contacts (`/contacts` only — `/people` removed)

| SDK | HTTP | Scope | Request body |
|-----|------|-------|--------------|
| `contacts.list({ page?, per_page?, search? })` | `GET /contacts` | read | — |
| `contacts.get(id)` | `GET /contacts/:id` | read | — |
| `contacts.create(body)` | `POST /contacts` | write | `{ phone, first_name?, last_name?, name?, email? }` |
| `contacts.update(id, body)` | `PUT /contacts/:id` | write | partial contact fields |
| `contacts.delete(id)` | `DELETE /contacts/:id` | write | — |
| `contacts.bulk({ contacts[] })` | `POST /contacts/bulk` | write | up to 1000; **202** + `operation_id` |
| `contacts.labels(id)` | `GET /contacts/:id/labels` | read | — |
| `contacts.assignLabels(body)` | `POST /contacts/labels/assign` | write | `{ contact_uuids[], tag_uuid[] }` |
| `contacts.unassignLabels(body)` | `POST /contacts/labels/unassign` | write | `{ contact_uuids[], tag_uuid[] }` |

Phone numbers must be **E.164** (`+918140501868`).

---

### Labels

| SDK | HTTP | Scope | Request body |
|-----|------|-------|--------------|
| `labels.list(query?)` | `GET /labels` | read | — |
| `labels.get(id)` | `GET /labels/:id` | read | — |
| `labels.create(body)` | `POST /labels` | write | `{ name, color? }` |
| `labels.update(id, body)` | `PUT /labels/:id` | write | partial |
| `labels.delete(id)` | `DELETE /labels/:id` | write | — |

---

### Audiences

| SDK | HTTP | Scope | Request body |
|-----|------|-------|--------------|
| `audiences.list(query?)` | `GET /audiences` | read | — |
| `audiences.get(id)` | `GET /audiences/:id` | read | — |
| `audiences.create({ name })` | `POST /audiences` | write | `{ name }` |
| `audiences.update(id, body)` | `PUT /audiences/:id` | write | `{ name? }` |
| `audiences.delete(id)` | `DELETE /audiences/:id` | write | — |
| `audiences.listMembers(id, query?)` | `GET /audiences/:id/members` | read | — |
| `audiences.addMembers(id, { contact_uuids })` | `POST /audiences/:id/members` | write | `{ contact_uuids: string[] }` |
| `audiences.removeMembers(id, { contact_uuids })` | `DELETE /audiences/:id/members` | write | `{ contact_uuids: string[] }` |
| `audiences.listContactGroups()` | `GET /contact-groups` | read | legacy alias |

---

### Templates

| SDK | HTTP | Scope | Request body |
|-----|------|-------|--------------|
| `templates.list(query?)` | `GET /templates` | read | — |
| `templates.create(body)` | `POST /templates` | write | see below |
| `templates.payload(id)` | `GET /templates/:id/payload` | read | — |

```typescript
await wapilot.templates.create({
  name: 'order_update',           // lowercase, numbers, underscores
  category: 'UTILITY',            // UTILITY | MARKETING | AUTHENTICATION
  language: 'en',
  body: { text: 'Hi {{1}}, order {{2}} ready.', example: ['Ada', 'ORD-99'] },
  header: { format: 'TEXT', text: 'Update' },
  footer: { text: 'Reply STOP to opt out' },
});
```

---

### Messages

| SDK | HTTP | Scope | Notes |
|-----|------|-------|-------|
| `messages.send(body, idempotencyKey?)` | `POST /messages` | write | **202** + `operation_id` |
| `messages.get(id)` | `GET /messages/:id` | read | delivery status |

**Text:**
```typescript
await wapilot.messages.send({ to: '+918140501868', type: 'text', text: 'Hi' });
```

**Template:**
```typescript
await wapilot.messages.send({
  to: '+918140501868',
  type: 'template',
  template_uuid: '…',
  components: [{ type: 'body', parameters: [{ type: 'text', text: 'Ada' }] }],
});
```

**Media:**
```typescript
await wapilot.messages.send({
  to: '+918140501868',
  type: 'media',
  media_type: 'image',
  media_url: 'https://…',
  caption: 'Check this out',
});
```

---

### Operations · Chats · Gallery

| SDK | HTTP | Scope |
|-----|------|-------|
| `operations.get(id)` | `GET /operations/:id` | messages |
| `chats.list({ page, per_page })` | `GET /chats` | `messages:read` |
| `gallery.list({ type?, page?, per_page?, search? })` | `GET /gallery` | `templates:read` |

`gallery.list` — `type`: `image` | `video` | `document` | `audio`

---

### Flows

| SDK | HTTP | Scope | Request body |
|-----|------|-------|--------------|
| `flows.list({ limit?, page?, search? })` | `GET /flows` | read | — |
| `flows.get(id)` | `GET /flows/:id` | read | uuid or numeric id |
| `flows.create({ name, description? })` | `POST /flows` | write | — |
| `flows.update(id, body)` | `PUT /flows/:id` | write | `{ name?, description?, metadata?, publish? }` |
| `flows.delete(id)` | `DELETE /flows/:id` | write | — |

---

### Campaigns

| SDK | HTTP | Scope | Request body |
|-----|------|-------|--------------|
| `campaigns.list(query?)` | `GET /campaigns` | read | — |
| `campaigns.get(id)` | `GET /campaigns/:id` | read | — |
| `campaigns.create(body)` | `POST /campaigns` | write | **202** async |
| `campaigns.cancel(id)` | `POST /campaigns/:id/cancel` | write | `{}` |

**Targeting (pick exactly one):** `contacts` (audience uuid or `"all"`), `contact_ids[]`, `tag_uuids[]`, `retarget_campaign_uuid`.

```typescript
await wapilot.campaigns.create({
  name: 'Promo',
  template: 'template-uuid',
  contacts: 'all',
  skip_schedule: true,
});
```

---

### Webhooks

| SDK | HTTP | Scope | Request body |
|-----|------|-------|--------------|
| `webhooks.list()` | `GET /webhooks` | manage | — |
| `webhooks.create(body)` | `POST /webhooks` | manage | `{ url, events[], name? }` |
| `webhooks.update(id, body)` | `PUT /webhooks/:id` | manage | partial |
| `webhooks.delete(id)` | `DELETE /webhooks/:id` | manage | — |
| `webhooks.test({ webhook_id })` | `POST /webhooks/test` | manage | — |

**Events:** `message.received`, `message.sent`, `message.status.update`, `contact.*`, `label.*`, `audience.*`, `autoreply.*`

---

### Triggers (keyword auto-replies)

| SDK | HTTP | Scope | Request body |
|-----|------|-------|--------------|
| `triggers.list(query?)` | `GET /triggers` | read | — |
| `triggers.create(body)` | `POST /triggers` | write | see below |
| `triggers.update(id, body)` | `PUT /triggers/:id` | write | same |
| `triggers.delete(id)` | `DELETE /triggers/:id` | write | — |

```typescript
await wapilot.triggers.create({
  name: 'Hello',
  trigger: 'hello',
  match_criteria: 'exact match',  // or 'contains'
  response_type: 'text',          // or 'image' | 'audio'
  response: 'Hi! How can we help?',
});
```

---

### Forms

| SDK | HTTP | Scope |
|-----|------|-------|
| `forms.list(query?)` | `GET /forms` | read |
| `forms.get(id)` | `GET /forms/:id` | read |
| `forms.submissions(id, query?)` | `GET /forms/:id/submissions` | read |

---

### Orders

| SDK | HTTP | Scope | Request body |
|-----|------|-------|--------------|
| `orders.list(query?)` | `GET /orders` | read | — |
| `orders.get(id)` | `GET /orders/:id` | read | — |
| `orders.create(body)` | `POST /orders` | write | see below |

```typescript
await wapilot.orders.create({
  customer_phone: '+918140501868',
  external_id: 'shop-order-99',
  catalog_id: 'CAT123',
  items: [{ product_retailer_id: 'SKU-1', quantity: 1, item_price: 19.99, currency: 'USD' }],
});
```

---

### Appointments

| SDK | HTTP | Scope | Request body / query |
|-----|------|-------|----------------------|
| `appointments.listConfigs({ status? })` | `GET /appointments/configs` | read | `active` \| `inactive` |
| `appointments.getConfig(id)` | `GET /appointments/configs/:id` | read | — |
| `appointments.dates(id)` | `GET /appointments/configs/:id/dates` | read | — |
| `appointments.slots(id, { date, timezone? })` | `GET /appointments/configs/:id/slots` | read | `date` YYYY-MM-DD |
| `appointments.book(configId, body)` | `POST /appointments/configs/:id/book` | write | see workflow §5 |
| `appointments.listBookings(query?)` | `GET /appointments/bookings` | read | `config_uuid?, contact_uuid?` |
| `appointments.getBooking(id)` | `GET /appointments/bookings/:id` | read | — |

---

### AI

| SDK | HTTP | Scope | Notes |
|-----|------|-------|-------|
| `ai.chat({ message, session_id? })` | `POST /ai/chat/stream` | `ai:stream` | SSE → `{ reply, events }` |
| `ai.chatStream(body)` | `POST /ai/chat/stream` | `ai:stream` | raw `Response` stream |

SSE events: `meta` → `delta` (append `data.text`) → `done` | `error`

---

## Helpers

```typescript
import { unwrapData, readResourceId, assertOk } from '@wapilot/sdk';

const envelope = await wapilot.contacts.create({ phone: '+918140501868', first_name: 'A' });
const id = readResourceId(envelope); // uuid/id from nested data
const data = unwrapData(envelope);   // envelope.data
assertOk(envelope);                  // throw if not success
```

---

## Errors

```typescript
import { WapilotError } from '@wapilot/sdk';

try {
  await wapilot.contacts.get('bad-id');
} catch (e) {
  if (e instanceof WapilotError) {
    // e.status  e.message  e.body  e.code
  }
}
```

---

## Not in SDK

Widget embed routes use **session tokens**, not API keys:

| HTTP | Purpose |
|------|---------|
| `POST /widget/sessions` | Create embed session |
| `POST /widget/chat/stream` | Widget AI chat |

Use `wapilot.ai.chat()` for server-to-server AI with your API key.

---

## Related

| | |
|--|--|
| **Copy for LLM** | [docs/LLM-CONTEXT.md](./docs/LLM-CONTEXT.md) |
| OpenAPI / Scalar docs | https://developer-api.wapilot.io/v1/docs |
| MCP (Cursor, ChatGPT, Claude) | https://mcp.wapilot.io/mcp · `npx -y wapilot-mcp` |
| Dashboard | https://app.wapilot.io |
| GitHub | https://github.com/Parag0712/wapilot-sdk |

---

## Development

```bash
cd wapilot-sdk
npm install
npm run build
npm run typecheck
WAPILOT_API_KEY=wp_live_… npm test
```

---

## License

MIT © WAPilot
