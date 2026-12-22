import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb, migrate } from '../server/db.js';
import { addUser } from './helpers.js';

test('old notes keep their text after migrations', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mig-'));
  for (const file of ['001_init.sql', '002_notes.sql']) {
    copyFileSync(join('server/migrations', file), join(dir, file));
  }

  const db = openDb();
  migrate(db, dir);

  addUser(db, { id: 1, role: 'admin', team: 'sales' });
  db.exec("INSERT INTO leads (id, name, email, message) VALUES (1, 'A', 'a@mail.example', 'Hi')");
  db.exec("INSERT INTO notes (lead_id, author_id, body) VALUES (1, 1, 'old note')");

  migrate(db); // runs the remaining migrations

  const note = db.prepare('SELECT content FROM notes').get();
  assert.equal(note.content, 'old note');
});