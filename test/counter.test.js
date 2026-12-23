import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './helpers.js';
import { createApp } from '../server/app.js';

test('leads today is the same on every server copy', async (ctx) => {
  const t = await startTestServer();
  ctx.after(t.close);

  // a second copy of the server, using the same database
  const second = createApp({ db: t.db }).listen(0);
  ctx.after(() => second.close());
  await new Promise((r) => second.once('listening', r));

  await t.request('/api/leads', { method: 'POST', body: { name: 'A', email: 'a@mail.example', message: 'Hi' } });

  const res = await fetch(`http://127.0.0.1:${second.address().port}/api/stats`);
  const stats = await res.json();
  assert.equal(stats.leadsToday, 1);
});