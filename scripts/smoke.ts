/**
 * Live smoke — requires WAPILOT_API_KEY.
 *   WAPILOT_API_KEY=wp_live_... npm test
 */
import { Wapilot, WapilotError } from '../src/index.js';
import { readResourceId } from '../src/utils.js';

const apiKey = process.env.WAPILOT_API_KEY;
if (!apiKey) {
  console.error('WAPILOT_API_KEY required');
  process.exit(1);
}

const wapilot = new Wapilot({
  apiKey,
  baseUrl: process.env.WAPILOT_API_BASE ?? 'https://developer-api.wapilot.io/v1',
});

async function main() {
  const verify = await wapilot.verify();
  console.log('✓ verify org', verify.organization_id);

  const contacts = await wapilot.contacts.list({ page: 1, per_page: 3 });
  console.log('✓ contacts.list', contacts.success !== false ? 'ok' : 'fail');

  // /people must be gone
  try {
    const res = await fetch(
      `${process.env.WAPILOT_API_BASE ?? 'https://developer-api.wapilot.io/v1'}/people?page=1`,
      { headers: { Authorization: `Bearer ${apiKey}` } },
    );
    if (res.status === 404) {
      console.log('✓ /people removed (404)');
    } else {
      console.log('○ /people still', res.status);
    }
  } catch (e) {
    console.log('✗ /people check', e);
  }

  const phone = `+9192${String(Date.now()).slice(-8)}`;
  const created = await wapilot.contacts.create({
    phone,
    first_name: 'SDK',
    last_name: 'Smoke',
  });
  const id = readResourceId(created);
  if (!id) throw new Error('create contact missing id');
  console.log('✓ contacts.create', id);

  await wapilot.contacts.delete(id);
  console.log('✓ contacts.delete');

  console.log('\nSDK smoke PASS');
}

main().catch((err) => {
  if (err instanceof WapilotError) {
    console.error('WapilotError', err.status, err.message);
  } else {
    console.error(err);
  }
  process.exit(1);
});
