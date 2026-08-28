# WAPilot SDK

Official **TypeScript & JavaScript** client for the [WAPilot Developer API](https://developer-api.wapilot.io/v1/docs).

- Full TypeScript types → IDE autocomplete for every method and input
- Works in **ESM** (`import`) and **CommonJS** (`require`)
- Zero runtime dependencies (uses native `fetch`, Node 18+)
- Mirrors production routes on `https://developer-api.wapilot.io/v1`

## Install

```bash
npm install @wapilot/sdk
```

Get an API key: **Dashboard → Developer → API Token** (`wp_live_…`).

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
    phone: '+919876543210',
    first_name: 'Ada',
  });
  const id = readResourceId(created);

  await wapilot.messages.send({
    to: '+919876543210',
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

## API reference

All responses use the Developer API envelope:

```ts
{ success?: boolean; message?: string; data?: T; errors?: […] }
```

Non-2xx responses throw `WapilotError` with `.status`, `.message`, `.body`, `.code`.

### Auth

| Method | HTTP |
|--------|------|
| `wapilot.verify()` | `GET /verify` |

### Contacts (`/contacts` only — `/people` removed)

| Method | HTTP |
|--------|------|
| `contacts.list(query?)` | `GET /contacts` |
| `contacts.get(id)` | `GET /contacts/:id` |
| `contacts.create(body)` | `POST /contacts` |
| `contacts.update(id, body)` | `PUT /contacts/:id` |
| `contacts.delete(id)` | `DELETE /contacts/:id` |
| `contacts.bulk(body)` | `POST /contacts/bulk` |
| `contacts.labels(id)` | `GET /contacts/:id/labels` |
| `contacts.assignLabels(body)` | `POST /contacts/labels/assign` |
| `contacts.unassignLabels(body)` | `POST /contacts/labels/unassign` |

```typescript
await wapilot.contacts.assignLabels({
  contact_uuids: ['contact-uuid'],
  tag_uuid: ['label-uuid'],
});
```

### Labels

| Method | HTTP |
|--------|------|
| `labels.list` / `get` / `create` / `update` / `delete` | `/labels` |

### Audiences

| Method | HTTP |
|--------|------|
| `audiences.list` / `get` / `create` / `update` / `delete` | `/audiences` |
| `audiences.listMembers(id)` | `GET /audiences/:id/members` |
| `audiences.addMembers(id, { contact_uuids })` | `POST …/members` |
| `audiences.removeMembers(id, { contact_uuids })` | `DELETE …/members` |
| `audiences.listContactGroups()` | `GET /contact-groups` (legacy) |

### Templates

| Method | HTTP |
|--------|------|
| `templates.list(query?)` | `GET /templates` |
| `templates.create(body)` | `POST /templates` |
| `templates.payload(id)` | `GET /templates/:id/payload` |

### Messages

| Method | HTTP |
|--------|------|
| `messages.send(body, idempotencyKey?)` | `POST /messages` |
| `messages.get(id)` | `GET /messages/:id` |

```typescript
await wapilot.messages.send({ to: '+91…', type: 'text', text: 'Hi' });
await wapilot.messages.send({
  to: '+91…',
  type: 'template',
  template_uuid: '…',
  components: [],
});
await wapilot.messages.send({
  to: '+91…',
  type: 'media',
  media_type: 'image',
  media_url: 'https://…',
});
```

Most writes return **202** with an `operation_id` — poll `operations.get(id)` or wait for webhooks.

### Flows

| Method | HTTP |
|--------|------|
| `flows.list` / `get` / `create` / `update` / `delete` | `/flows` |

`get` / `update` / `delete` accept **UUID or numeric id**.

### Campaigns · Webhooks · Triggers · Forms · Orders

| Resource | Methods |
|----------|---------|
| `campaigns` | list, get, create, cancel |
| `webhooks` | list, create, update, delete, test |
| `triggers` | list, create, update, delete |
| `forms` | list, get, submissions |
| `orders` | list, get, create |

### Appointments

| Method | HTTP |
|--------|------|
| `appointments.listConfigs()` | `GET /appointments/configs` |
| `appointments.getConfig(id)` | `GET /appointments/configs/:id` |
| `appointments.dates(id)` | `GET …/dates` |
| `appointments.slots(id, { date })` | `GET …/slots` |
| `appointments.book(configId, body)` | `POST …/book` |
| `appointments.listBookings()` / `getBooking(id)` | `/appointments/bookings` |

### Chats · Gallery · Operations · AI

| Method | Notes |
|--------|-------|
| `chats.list({ page, per_page })` | Inbox threads |
| `gallery.list({ type: 'image' })` | Media for templates |
| `operations.get(id)` | Async job status |
| `ai.chat({ message })` | Collects SSE into `{ reply, events }` |
| `ai.chatStream({ message })` | Raw `Response` for streaming |

## Helpers

```typescript
import { unwrapData, readResourceId, assertOk } from '@wapilot/sdk';

const envelope = await wapilot.contacts.create({ phone: '+91…', first_name: 'A' });
const id = readResourceId(envelope); // uuid/id from nested data
const data = unwrapData(envelope);   // envelope.data
```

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

## Related

| | |
|--|--|
| OpenAPI / Scalar docs | https://developer-api.wapilot.io/v1/docs |
| MCP (Cursor, ChatGPT, Claude) | https://mcp.wapilot.io/mcp · `npx -y wapilot-mcp` |
| Dashboard | https://app.wapilot.io |

## Development

```bash
cd wapilot-sdk
npm install
npm run build
npm run typecheck
WAPILOT_API_KEY=wp_live_… npm test
```

## License

MIT © WAPilot
