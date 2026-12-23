import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb, migrate } from '../server/db.js';
import { runDigest } from '../server/lib/digest.js';

process.env.TZ = 'UTC'; // same clock as AWS Lambda

test('summary includes leads that came in late at night', async () => {
  const db = openDb();
  migrate(db);
  // 22 Dec, 1:30 AM IST
  db.exec("INSERT INTO leads (name, email, message, created_at) VALUES ('A', 'a@mail.example', 'Hi', '2026-12-21T20:00:00.000Z')");

  const mailer = { send: async () => {} };
  // 23 Dec, 9:00 AM IST
  const result = await runDigest(db, mailer, new Date('2026-12-23T03:30:00.000Z'));

  assert.equal(result.count, 1);
});
