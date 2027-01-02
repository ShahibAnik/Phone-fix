# Decisions

Product and engineering decisions for Phone Fix. Add new entries at the end with the next number. Do not rewrite an accepted decision; add a new one that replaces it.

Earlier decisions (D001–D019) were recorded in handoff notes outside this repository. This log starts at D020.

## D020 — Compact repair queue, sync-status-only wording, team access privacy

**Date:** 2026-11-24
**Status:** Accepted

### Repair queue
- Each queue card shows only the queue number, customer name and phone model, plus a Paid/Due tick.
- An arrow button, or tapping the card, opens the full ticket: status, badges, phone, price, issue, time left, technician, ready-by, ticket number, customer profile link, flags, and the Start / Ready / Priority / Carry buttons.
- Open cards stay open when the board refreshes (open state is kept in memory per browser tab).
- The Paid tick uses the same save (`togglePaid`) and the same "record payment" permission (`payment_record` / legacy `ticket_pay`) as the Repair history tick. People without that permission see the Paid/Due badge only.
- Customer self-check-ins waiting for review still show the full card.

### Sync wording
- No screen names the storage or sync providers. The interface shows only the sync status: "Synced · All changes saved", "N changes waiting", "Syncing…", or "Needs attention".
- The Sync window has a single "Sync now" button.
- Syncing behavior is unchanged; only wording changed. Raw sync error text is no longer shown because it can include provider details.
- An automated test (`tests/workspace.test.cjs`) visits every page and fails if a provider name appears on screen or in interface strings.

### Team access privacy
- Developer accounts are visible only to developers. The Team page filters them out for everyone else, and all developer wording is removed from the screens non-developers see.
- In the Activity log, actions by a developer account show as "System administrator". Developer accounts are recognized by a SHA-256 digest of the email, so no address is included in the website code.
- Owners manage owners, managers and employees. Managers manage employees only, and only the permissions they already hold. Developers can change or remove anyone except another developer. No one can edit a developer account from the app.
- No database change. Server rules in `team_save` already enforce the same limits.

### Rollback
Promote the previous production deployment in Vercel. No data migration is involved.

## D021 — Lean activity log and skip unchanged sync writes

**Date:** 2026-11-24
**Status:** Accepted (audit change applied; mirror change pending approval)

### Why
`pf_audit` reached ~69 MB of the 101 MB database in one month (34,341 rows). Each row stored full before/after copies of the record, ~70% of repair updates changed only `client_version`, and every ticket-counter bump was logged.

### Activity log (`database/lean-audit-log.sql`, applied 2026-11-24)
- The log records who, what, which record and when. It no longer stores before/after copies.
- Saves that change only `updated_at`, `client_version` or `modified_by` are not logged. Counter increments are not logged.
- Removals and access revocations still show as `remove` and `revoke_access`.
- A daily job (04:15 UTC) deletes entries older than 60 days.
- Earlier history was cleared when this was applied.
- The Activity log and Record history hide "Change details" for entries with no stored values.

### Sync writes (`database/mirror-skip-unchanged.sql`, not yet applied)
- `pf_mirror` skips an event when the record's data and deleted flag are already identical, so devices re-sending pulled records no longer rewrite rows.

### Rollback
Re-apply the previous `audit_change` from `database/` history and `permission-aware-mirror.sql`. Cleared history cannot be restored.

## D022 — Paid/Due stamps on the label, queue reprint, shuffled loading animations, storage bar

**Date:** 2026-11-28
**Status:** Accepted (owner approved, merged as #9 on 2026-11-28; storage SQL not yet applied)

### Why
The owner asked for a reprint button on the queue, a Paid/Due mark that staff and customers notice, loading animations in the app's theme, and a simple storage percent for the owner and developer.

### Label (owner-requested print change)
- The small PAID/DUE badge next to the name is hidden on both copies. Each copy shows a big mark instead: a round "PAID · THANK YOU" stamp, or a "DUE" box with the amount in small type.
- Customer copy: the mark is centered in the free space to the right of the totals. Store copy: the mark sits in a 19 mm column beside Phone, Passcode, Fixed By, Notes and Warranty.
- The totals line reads "TOTAL" instead of "TOTAL DUE", because it also printed on paid tickets.
- Device names over 20 characters use a smaller customer-copy stamp so it cannot cover the name.
- Measured in Chrome print mode at 100 × 150 mm: no added length and no overlap. Very long notes plus a long device name already overflowed the store copy by about 2 mm before this change; that is unchanged.

### Loading animations
- Opening screen: one of three stories (broken phone gets fixed, repair line, heartbeat), with the logo and name always visible. It shows while signing in and closes on `pf:ready`, on the PIN gate, or on a sign-in error.
- Page loading: one of four robot animations (magnifying glass, drone, radar, scanner gate) replaces "Loading…" on Billing, Team, Attendance, Activity and the operations pages.
- Never the same animation twice in a row (last pick kept in `localStorage`). CSS only, about 15 kB, and they never add waiting time. Reduced-motion users see a still frame.

### Storage bar
- Sidebar bar showing only a percent, for owner and developer roles. Red at 85% or more.
- Reads `pf_storage_percent()` from `database/storage-meter.sql`: database size against the Free plan's 500 MB. Hidden until that SQL is applied.

### Also in this change
- Inventory: the Analytics box is removed and the search bar is larger.
- Billing sale form: the Item list is searchable (name, model, brand, IMEI, ID). Enter picks the first match.

### Rollback
Promote the previous production deployment in Vercel. The storage function can stay; nothing else reads it.

## D023 — Partial payments (deposit at intake, balance at pickup)

**Date:** 2026-11-28
**Status:** Accepted (owner approved 2026-11-28, PR #10)

### Why
Customers often pay part of the bill at drop-off and the rest at pickup. Tickets could only be fully PAID or fully DUE.

### How it works
- Tickets keep `isPaid` (true once fully paid) and gain a `payments` list: `{ amount, method, at, by }`. Methods are **Cash** and **Card** only (owner's choice).
- Intake: "Payment" is Due / Partial / Paid. Partial asks for the amount paid now and the method, and shows "Paid $X · Balance $Y". An amount equal to or above the total saves as Paid; $0 is refused.
- Queue cards (when not fully paid) and the ticket window have **Take payment**: pre-filled with the balance, refuses more than the balance, and marks the ticket PAID when the balance reaches $0.
- Taking a payment changes only `payments` and `isPaid`, which the existing server rule (`granular-permissions.sql`) already allows for staff with payment permission. No database change.
- Label: a partial ticket's DUE box shows "Paid $X" and "Bal $Y" on both copies. Measured at 100 × 150 mm with no added length.
- Money figures: "Still due" and the Home due total use the balance; "Collected" and customer spend use the amount paid.
- Google Sheet: the existing Payment column shows `PARTIAL – $50.00 of $108.00` (owner approved). No new column and no Apps Script change. Reading the sheet back treats it as not fully paid and never removes the payment list.
- Older tickets without a list keep working: PAID counts as fully paid, DUE as nothing paid.

### Rollback
Promote the previous production deployment in Vercel. Payment lists already saved on tickets are ignored by the older version (it reads only `isPaid`).

## D024 — Old Records lookup (read-only, before Aug 2026)

### Why
The old shop's repair log (4,961 rows, Nov 2023 – Dec 2026) is not in the current Repairs data. Staff need to see a returning customer's earlier visits when they search or type a phone number.

### How it works
- Storage: Supabase table `phonefix_private.legacy_repairs` (owner's choice, instead of Google Sheets). Source was the Google Sheet `penrose_legacy_repairs`. The rows are loaded once with separate files kept outside this repository, because they hold customer names and phone numbers.
- Read-only: row level security is on and nobody, signed in or not, can read, change or delete the table directly. The only way in is `public.pf_legacy_lookup(p_phone)`, which reads one phone number at a time.
- Access: only staff with the customer history permission (`phonefix_private.can('customer_history_view')`). The website checks the same permission before showing the panel.
- Phone matching: digits only; an 11-digit number starting with 1 drops the 1; anything else that is not 10 digits is refused. Rows with no phone (114) never match.
- Cutoff: rows dated **on or after 2026-08-01** are left out (87 rows, owner's choice), so the "before Aug 2026" label stays true and current jobs are not counted twice.
- Duplicates: exact duplicate rows (25) are shown and counted as stored (owner's choice).
- Website: `site/assets/old-records.js` and `old-records.css`. The "Old Records (before Aug 2026)" panel appears below Intake history results when the search box holds only a phone number, and below the phone/name row at intake. It shows the visit count and rows (date · name · phone model · what was fixed · $paid), newest first. The lookup returns only those five fields (owner's request, 2026-12-16). Service text keeps its line breaks. There are no edit, delete or ticket buttons. The sample workspace (`?preview=1`) uses fictional rows.

### Rollback
Promote the previous production deployment in Vercel. The table and function can stay (nothing else uses them), or run `drop function public.pf_legacy_lookup(text); drop table phonefix_private.legacy_repairs;`.

## D025 — Fast Paid / Delivered ticks and a paged Repair history

### Why
Ticking Paid or Delivered got slower as tickets grew. Each tick redrew the whole Repair history, and every row's repeat-repair check re-read and re-parsed every ticket, so the cost grew with the square of the ticket count: about 0.9 s per tick at 300 tickets in the test browser, and minutes at 1,500.

### How it works
- Repeat check (`findRepeat`, used by history rows, queue cards and intake): tickets are grouped by phone + model once, and the groups are reused until a ticket is saved or synced (or the current task ends). Same rule as before: same phone and model within the last 30 days.
- A Paid or Delivered tick saves the ticket, then redraws only that ticket's desktop row and phone card. "Not delivered yet" updates a moment later. Permission checks are unchanged (browser guard in `permissions.js`, server RPCs).
- History rows share one click listener and one change listener per list instead of one per button.
- Repair history shows the newest 100 matches with a "Show more" button (100 at a time). Search still covers every ticket; a new search starts again at 100.
- Model and technician suggestions rebuild 0.4 s after a change instead of during the tick.

### Rollback
Promote the previous production deployment in Vercel. No data or database change.

## D026 — Phone models card and model details (Home)

### Why
The owner wants to see which phone models are fixed most and least, and for any model how often it was fixed, the usual and average price, and every past ticket, to help quote.

### How it works
- `site/assets/model-stats.js` replaces the "Most repaired devices" card with **Phone models**: Most fixed / Least fixed switch, period (last 30 days, last 90 days, this year, all time), and a model search. The top 8 are shown, with "Show all".
- Models are grouped regardless of spaces, punctuation and capitals ("iPhone 13", "iphone13"); the most used spelling is shown.
- Clicking a model (or searching and pressing Enter) opens **model details** below: times fixed, average price, most common price (a tie goes to the price charged most recently), lowest–highest, total charged, every price charged with its count, and the full ticket history (date, ticket, customer, what was fixed from the notes, tech, price, Paid/Due). Clicking a ticket opens it.
- Prices are **before tax** (owner's choice): the ticket's `subtotal`; older tickets without it use the price minus 8% tax unless they were not taxed. Tickets with no price count as fixed but are left out of the price figures.
- Tickets have no repair-type field, so there is no per-repair price breakdown; "what was fixed" comes from the ticket notes.
- Visible only to **owner, manager and developer** roles (owner's choice), on top of the Home page's existing access.
- Old Records (D024) are not included.

### Rollback
Promote the previous production deployment in Vercel. No data or database change.

## D027 — Old Records in the Phone models card

### Why
The owner wants the Phone models card (D026) to include the old shop's repairs (Old Records, D024), marked as old, with price and details wherever the old row has them.

### How it works
- Database (`database/legacy-model-stats.sql`, applied separately with approval): two read-only functions over `phonefix_private.legacy_repairs`, for **owner, manager and developer** only (checked on the server):
  - `pf_legacy_model_stats(p_from)`: per model, the count, the most used spelling and each amount paid with how often and when last. No customer details.
  - `pf_legacy_model_history(p_key, p_from)`: one model's old repairs, newest first, with date, customer name, model, what was fixed and amount paid. No phone numbers.
  - Same Aug 2026 cutoff as Old Records; the same model key as the website (lower case, letters and digits only). On a spelling tie, mixed case wins ("iPhone 11").
- Amounts are used **as typed** (`$`, spaces and commas ignored). The old data doesn't say whether tax was included, so they are not adjusted. Blank or unreadable amounts count as fixed but are left out of prices; the text is still shown in the history.
- Website: counts and prices include old records. The list shows "· N old", the details say how many old records are included, and old rows in the history carry an **Old** badge (no ticket link). The history shows 100 rows at a time.
- If the old records can't be loaded (for example, before the database file is applied), the card says so and shows current tickets only.
- Sample workspace (`?preview=1`) uses fictional old rows.

### Rollback
Promote the previous production deployment in Vercel. The functions can stay, or drop them: `drop function public.pf_legacy_model_stats(date); drop function public.pf_legacy_model_history(text,date); drop function phonefix_private.can_view_model_stats(); drop function phonefix_private.legacy_model_key(text); drop function phonefix_private.legacy_paid_amount(text);`

## D028 — Clean model names in the Phone models card

### Why
Models are typed in shorthand ("ip 13 pm", "ip13pm", "13pmx", "sam a14", "rvl 7"), so one model was split across many rows. The owner asked for one name per model, and to be asked about anything unclear.

### How it works
- `site/assets/model-names.js` turns each typed model into a clean name ("iPhone 13 Pro Max", "Galaxy A14", "REVVL 7", "Moto G Play 2023", "iPad (9th gen)", "PlayStation 5", "HP laptop"…). It was built and checked against every model spelling in old and current records (about 900 spellings → about 280 models).
- Owner's choices (2026-12-18):
  - A bare number or letters ("11", "xr", "se", "14 pm") is an iPhone.
  - "m" after an iPhone number means **mini** ("ip 13m" → iPhone 13 mini). "pm", "pmx", "mx" and "mp" mean Pro Max.
  - An entry naming two or more devices ("ip 11 and ip 12pm", "ip11 ip13 ipxr") goes to one **Multiple devices** row, so its price doesn't skew any model.
  - Consoles, laptops and watches keep proper names; nothing is hidden. Unreadable entries ("12:00 PM", "dont know", single letters) go to **Unknown**; perfume, jewelry, cases and phone sales go to **Sales & accessories**.
- Other rules: 6, 6s, 7 and 8 have no Pro, so "ip7p" is 7 Plus. "iPhone 8/SE" counts as iPhone 8. Bare "n20" counts as Galaxy Note 20. "zf4" counts as Galaxy Z Fold. Moto model codes ("xt2215") are ignored. Brand-only entries show as "(model not noted)".
- Saved tickets and old records are never changed; only the card's grouping and labels.
- Database: `pf_legacy_model_history` now takes every raw spelling key grouped under the model (`p_keys text[]`, at most 500). `database/legacy-model-stats.sql` drops the earlier one-key version and is safe to run again.

### Rollback
Promote the previous production deployment in Vercel.

## D029 — Price sorting and any date range in the Phone models card

Owner request (2026-12-18): sort prices low→high / high→low, and a calendar to view any dates, not only 30/90 days or all time.

- "Prices charged" sorts by most used (default), high to low, or low to high. "Price history" sorts newest first (default), oldest first, price high to low, or low to high. Tickets without a price stay at the bottom when sorting by price.
- The 📅 button (or "Pick dates…") opens From/To date pickers. Both days are included; either end can be left blank. From after To is refused with a message. Clear goes back to all time.
- The range filters the model list, the details and the price history, for current tickets and Old Records alike. Old Records functions take `p_to` as well as `p_from`; `database/legacy-model-stats.sql` drops the earlier signatures and is safe to re-run.

## D030 — Copy a past ticket for today

Owner request (2026-12-18): a returning customer should not need their name, phone, device and price typed again. Owner chose: Copy for today saves and prints right away.

- Where: the green "Customer recognized" banner on New repair lists the customer's 5 latest tickets; every ticket in the customer profile has the same two buttons. Repair history rows and cards have one **Copy today** button in the free spot next to Delete, which works as Copy & edit (owner's sketch, 2026-12-19). The Action column is wider (Status, Customer, Tech and Review give 1% each).
- **Copy for today** fills the intake form from the old ticket and submits it through the normal intake: new ticket ID, today's date, queue position, ready-by time, sync and printing are unchanged.
- **Copy & edit** fills the same form and stops, with a note naming the source ticket, so staff can change anything before saving.
- Copied: customer ID, name, phone, device, price before tax, tax setting, technician, notes, warranty days.
- Never copied: device passcode, payments (starts as Due), delivery, rating and review, parts used, priority and ready-by override. The old ticket is not changed.
- The 30-day repeat-repair warning still shows. Both buttons need `repair_create` (hidden and blocked otherwise).

## D031 — Rate from the Review column, written review in a small box

Owner request (2026-12-19, with a sketch). Owner chose: clicking stars may change an existing rating; the Rate button opens a small review box.

- Repair history (desktop rows and phone cards) shows 5 stars for every ticket instead of "Not rated". Hover lights the stars up to the pointer, like Google reviews, with a word under them (Poor … Excellent). One click saves the rating; only that row redraws and the change syncs like other ticket edits. Tap works on phones; arrow keys and Enter work from the keyboard.
- **Rate** opens a small "Customer review" box (stars, written review up to 500 characters, Clear rating, Save) instead of the full edit form. **Edit** still opens the full form.
- Rating needs `repair_edit` (same as Rate and Edit before). Others see read-only stars, or "Not rated".
- The Review column is 1% wider (Device gives 1%) so the stars fit on one line.

## D032 — Phone or email at intake and self check-in

Owner request (2026-12-19). Owner chose: tickets and labels keep printing only the phone number; the Google Sheet gets an Email column.

- New repair, the ticket Edit form and self check-in take a phone number, an email, or both. At least one is required. A phone must be 10 digits; an email must look like name@site.com. Emails are stored lowercase.
- Customers are matched by phone or email. Profiles keep `primaryEmail` (shown in View Dossier). An email added later is recorded in the profile's change log.
- Email is searchable (top search, Repair history), used by the 30-day repeat warning, carried by Copy today, included in CSV export and intake draft recovery, and shown where the phone is missing (lists, queue cards).
- Printing is unchanged: the receipt and label print the phone only.
- Self check-in: `database/checkin-email.sql` lets the server accept phone, email or both, stores email lowercase, and limits check-ins to 5 a day per phone and per email. Phone-only check-ins work exactly as before. The migration must be run before this site change goes live, or email-only check-ins are refused.
- Google Sheet: `apps-script/Repairs-Code.gs` writes the email to column AA (header "Email") and keeps it when a later update has none. It must be pasted into the Repairs script and deployed as a new version.
- No emails are sent. Old Records and customer flags stay keyed by phone.

## D034 — Customers track their repair at /track

Customers asked "is it ready?" by phone. Email needs a sending account and domain the store doesn't have, so customers check status themselves.

- Page `site/track/` (reachable at `/track`). The customer enters the ticket number and the phone number or email on that ticket. A link with `?t=<ticket>` fills in the ticket number.
- Shows: ticket, device, a 4-step progress bar (Checked in → Fixing → Ready → Picked up), estimated ready-by while in the shop, store address and phone when ready, and the total with balance due or "Paid in full" (owner: yes). Total is with tax, the amount the customer pays.
- Never shows the passcode, notes, technician, name or contact details. The contact typed in is never stored in the browser.
- Server lookup `public.pf_track_repair` (`database/track-repair.sql`), callable without signing in. A ticket number alone returns nothing; wrong contact, unknown ticket and deleted ticket all get the same message. 8 failed tries per ticket per hour, then a wait; 300 lookups a minute across the store. Pending self check-ins not yet imported show as Checked in.
- Self check-in confirmation gets a "Track your repair status" box linking to `/track/?t=<ticket>`.
- Printed tickets and labels are unchanged (owner: leave printing as it is).
- Update: the Sheet can turn a ready-by label like "6:00 PM" into a date (`1899-12-30T22:56:00.000Z`). Ready-by is now built from the ticket's exact `readyBy` time (tracking page and queue cards); a date-looking label is never shown. The tracking links on the check-in confirmation and "already have a ticket" screens open in a new tab with the ticket number filled in, so the customer keeps their ticket number on screen.

## D035 — Check-in popup with Accept and Decline on every page

Owner request (2026-12-27): confirming a self check-in took too much work and was only visible on the queue.

- A waiting self check-in pops up on every page with the customer's details. It never takes keyboard focus. **Minimize** shrinks it to an "N check-ins waiting" button; a new customer pops it up again. Priority first, then oldest. All waiting check-ins are listed, 5 per page with page buttons at the bottom, each with its own Accept and Decline (owner, 2026-12-27).
- **Accept** opens the repair box: customer note, what we are fixing (filled from what the customer picked), price, who is fixing (technician suggestions), then **Save & print**. All three are required. The queue's Review & price opens the same box.
- **Decline** asks first, then deletes the waiting ticket and any copies waiting on other devices. No message goes to the customer.
- Accept needs `repair_status`; Decline needs `repair_delete` and is hidden otherwise.
- The queue's check-in cards and the customer form are unchanged (owner chose to keep passcode and problem required).
- The inbox is checked every 10 seconds (was 30). Another device that did not receive it first shows it on its next 30-second sync.
- Sync: an accepted check-in always replaces a waiting copy, even within the same minute. A waiting check-in missing from two downloads in a row is removed; no other ticket is ever removed this way.
- Try it with sample data: `?preview=1&checkin=7`.

## D036 — Showroom design for customer self check-in, with a 3D phone

Owner request (2026-12-27): the page looked AI-made and boring. Owner chose "Showroom" from five previews.

- Steps in the owner's order: how to reach you; model and passcode; what's wrong. Browser Back works between steps.
- A 3D phone stays on screen in every step. It shows the first name and model as they are typed, can be dragged to spin, and shows the ticket number at the end. It is never given the passcode.
- New problem: **Back glass broken**. Notes sent to staff keep the same format.
- Each problem plays its own scene once (1.5 to 1.8 seconds): hammer breaks the screen; phone drops and the back glass shatters; charge drains away; the charger sparks and pops out; the flash fires and the camera is crossed out; the speaker buzzes and mutes; a water drop splashes; the power button switches it off; error windows pile up; a magnifying glass looks it over. Unticking repairs it. Next spins the phone.
- With reduced motion set on the device, the result shows without the scene. If 3D is not available, the form works without the phone.
- Same questions, required fields and data as before, plus the new problem. The unused "You already have a ticket" screen was removed.
- Font: Instrument Sans (OFL), served from `site/assets/fonts/`. 3D: three.js (MIT), bundled, about 145 KB compressed.

## D037 — Track your repair matches the Showroom design

Owner request (2026-12-27), after D036.

- Same studio look and 3D phone as check-in. The phone acts out each stage: a ticket tag lands on it (checked in / in line), a screwdriver works on its bottom screws (fixing), it spins to a check mark with confetti (ready), and it drops into a shop bag (picked up).
- The phone is never shown broken here, because the repair may not be a screen.
- Same lookup, information, messages and limits as D034. The 3D phone gets the stage, device and last part of the ticket number, never the phone number or email.
- `?preview=1` shows stage buttons with sample data and sends nothing.

## D038 — A technician repairs the phone in the "Fixing" stage

Owner request (2026-12-27): show the whole repair, with a technician sitting and doing the work, in 3D. Replaces the screwdriver scene of D037.

- A 17-second loop: takes out two screws, lifts the screen off with a suction cup, removes the old part, fits the new one, puts the screen and screws back, turns the phone on. The view moves closer for the detail work.
- It is an illustration, not live status. It has no step captions, so customers do not read it as the exact stage of their own repair.
- Built only when a repair is in the Fixing stage. With reduced motion set on the device, a still picture of the work is shown.
- Source: `design-src/workshop.js`, bundled into `phone3d.js`.

## D039 — Price breakdown and unofficial receipt on the tracking page

Owner request (2026-12-28), so customers are not confused about the price.

- "What you pay" lists fixing price, priority fee (only when it was charged), tax, total, already paid, and left to pay or paid in full. Without a saved fee split it shows "Repair price"; if the saved lines do not add up to the total, only the total is shown. Nothing is guessed.
- **Save receipt** makes a picture on the customer's own device: share sheet on phones, download on computers. Nothing is uploaded or stored.
- Every copy says **Unofficial receipt** and "Not proof of payment", even when paid. Owner's reason: an employee can mark a payment by mistake in the app. It shows Unpaid, Partly paid or Paid, and when it was saved.
- The receipt has the ticket number, device, price and store details. It never has the name, phone, email, passcode, notes or technician.
- `database/track-repair.sql` now also returns paid, subtotal, tax, fixing price and priority fee. The page also works with the older version (total and balance only). Apply only after approval.
- Owner request, same day: the phone model is large on the page and on the receipt, and the receipt carries the ticket number as a Code 128 barcode, the same type as the store labels, so staff can scan it.

## D040 — Phone Fix icon and logo in the staff system

Owner picked design 44, "Big wrench" (2027-01-02): a phone with a big white P and a silver wrench.

- Browser tab icon and phone home screen icon for the staff system only. Check-in and tracking pages are unchanged.
- Logo on the login page, the top of the menu and the opening screen: the icon is the P, followed by "hone Fix". Screen readers hear "Phone Fix".
- Printed tickets and labels keep their own logo.
- Files: `site/assets/brand/`. The name is not written inside the tab icon because it cannot be read at that size.
- The owner asked to publish without a separate preview step for this change.

### Rollback

Promote the previous production deployment in Vercel.
