import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, addUser } from './helpers.js';

test('manager cannot see or change another team\'s leads', async () => {
  const t = await startTestServer();
  addUser(t.db, { id: 1, role: 'manager', team: 'sales' });
  t.db.exec("INSERT INTO leads (id, name, email, message, team) VALUES (1, 'A', 'a@mail.example', 'Hi', 'accounts')");

  const list = await t.request('/api/leads', { userId: 1 });
  assert.equal(list.body.length, 0);

  const detail = await t.request('/api/leads/1', { userId: 1 });
  assert.equal(detail.status, 404);

  const note = await t.request('/api/leads/1/notes', { method: 'POST', userId: 1, body: { text: 'x' } });
  assert.equal(note.status, 404);

  await t.close();
});