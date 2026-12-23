# Incidents

## 1. Notes show up empty after migration (problem 5)

**How I found it:**

1. In the browser, I opened Diya Pillai's lead. The note had an author and date but no text.

2. I used a Node command with `node:sqlite` to read the notes table. `body` still had the text, but `content` was null.

3. I checked the update query in `server/migrations/003_notes_content.sql`.

```bash

node -e "const {DatabaseSync}=require('node:sqlite');console.table(new DatabaseSync('data/lead-desk.db').prepare('select id, body, content from notes limit 5').all())"

```

**Cause:** Migration 003 added the `content` column, so it was null in every old row. But the update had `WHERE content IS NOT NULL`, so it matched no rows and nothing was copied.

**Fix:** I added migration 004, which copies `body` into `content` where `content` is null. I did not edit 003 because it has already run in production.

**Test:** test/notes.test.js adds an old note before 003 runs, then checks that its text is in `content`. It failed before the fix and passes now. I ran it with `npm test`, then applied the fix with `npm run migrate`.

**Other change:** `npm test` failed on Node 22 with `node --test test/`, so I changed the script in package.json to `node --test`.

## 2. Sales manager can see Accounts leads (problem 4)

**How I found it:** I signed in as Ravi Menon (sales manager) and opened the leads list. It showed accounts leads too (400 leads in total). Then I checked `server/lib/access.js` and the lead routes in `server/app.js`.

**Cause:** `leadScope` gave managers the same `1 = 1` filter as admins. Also, the lead detail and add note routes did not check access, so any lead could be opened by its id.

**Fix:** Managers now see only their own team (266 leads for Ravi). The detail and add note routes also use `leadScope`, and return 404 for leads the user cannot access.

**Test:** test/access.test.js checks the list, detail and note routes as a sales manager with an accounts lead. It failed without the fix and passes with it.

## 3. Duplicate leads and thank-you emails (problem 6)

**How I found it:** I set the network to slow in DevTools and tapped Send several times on the enquiry form. The same lead showed up more than once. Then I checked the POST /api/leads route.

**Cause:** The form sends a `submission_id`, but the server never checked it. It also sent the email before saving, so every tap sent an email and saved a new lead.

**Fix:** Migration 005 adds a unique index on `submission_id` (it first clears the id from old duplicates, without deleting any lead). The route now saves first and sends the email only if a new lead was inserted. The database blocks duplicates even with several server copies.

**Limitation:** If the email fails after the lead is saved, a retry will not send it again.

**Test:** test/duplicate.test.js sends the same form twice at the same time and expects one lead and one email.

## 4. Leads list is slow (problem 3)

**How I found it:** I read the GET /api/leads route and saw database queries inside a loop. My test counted 42 queries for 20 leads.

**Cause:** For every lead, the route ran one query for the owner name and one for the notes count. With 400 leads that is about 800 queries, and each takes about 10 ms in production.

**Fix:** The route now gets leads, owner names and notes counts in one query. Migration 006 adds an index on `notes(lead_id)` so counting notes stays fast.

**Test:** test/performance.test.js checks that the list uses 3 queries or fewer and still returns the owner name and notes count.

## 5. Leads today counter drops to zero (problem 2)

**How I found it:** I checked how `/api/stats` gets its number and saw it was a variable in `server/app.js`. The README says the live site runs several copies of the API.

**Cause:** Each server copy kept its own counter in memory. A new or restarted copy started from zero. It works on a laptop because there is only one copy.

**Fix:** The counter is now counted from the leads table, starting at midnight IST.

**Test:** test/counter.test.js creates a lead on one server copy and reads the count from a second one.

## 6. Late-night leads missing from the summary (problem 1)

**How I found it:** I read `server/lib/digest.js` and saw that the start time had no timezone but the end time did. My test with the clock set to UTC missed a 1:30 AM lead.

**Cause:** The code assumed the server runs in IST. AWS Lambda uses UTC by default, even in Mumbai, so the window started at 5:30 AM IST. The README note about this is wrong.

**Fix:** The start time now uses the +05:30 offset, like the end time.

**Test:** test/digest.test.js runs the summary with a UTC clock and checks that a 1:30 AM IST lead is included.

## Other issue I noticed

`POST /api/internal/digest` has no authentication and returns lead names and emails. I have not changed it, because the scheduler setup would need to change too.
