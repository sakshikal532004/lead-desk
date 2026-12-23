import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './helpers.js';

test('tapping Send twice creates one lead and one email', async (ctx) => {
  const t = await startTestServer();
  ctx.after(t.close);
  const body = { name: 'A', email: 'a@mail.example', message: 'Hi', submission_id: 'abc' };

  // both requests go at the same time, like a double tap
  await Promise.all([
    t.request('/api/leads', { method: 'POST', body }),
    t.request('/api/leads', { method: 'POST', body }),
  ]);

  assert.equal(t.db.prepare('SELECT COUNT(*) AS n FROM leads').get().n, 1);
  assert.equal(t.db.prepare('SELECT COUNT(*) AS n FROM outbox').get().n, 1);

});