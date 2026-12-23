import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, addUser } from './helpers.js';

test('leads list does not run extra queries for every lead', async (ctx) => {
  const t = await startTestServer();
  ctx.after(t.close);
  addUser(t.db, { id: 1, role: 'admin', team: 'sales' });
  for (let i = 1; i <= 20; i++) {
    t.db.exec(`INSERT INTO leads (id, name, email, message, owner_id) VALUES (${i}, 'A', 'a@mail.example', 'Hi', 1)`);
  }

  // count the queries made by the list request
  let queries = 0;
  const prepare = t.db.prepare.bind(t.db);
  t.db.prepare = (sql) => {
    queries += 1;
    return prepare(sql);
  };

  const res = await t.request('/api/leads', { userId: 1 });

  assert.equal(res.body.length, 20);
  assert.equal(res.body[0].owner_name, 'User 1');
  assert.equal(res.body[0].notes_count, 0);
  assert.ok(queries <= 3, `too many queries: ${queries}`);
});