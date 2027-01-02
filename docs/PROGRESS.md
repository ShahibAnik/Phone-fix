# Progress

Newest first. Each entry says what changed, where it stands, and how it was checked.

## 2027-01-02 — New icon and logo for the staff system (D040)

Branch `feature/app-icon`. Tab icon, home screen icon, and logo on the login page, menu and opening screen. No database or print change.

- Checked: screenshots at 1280px and 390px (login, menu, opening screen), no script errors, no sideways scroll, full test suites.

## 2026-12-19 — Fix "Estimated ready by 1899-12-30…"; tracking link opens a new tab (D034 update)

Branch `fix/track-ready-time`. Needs `database/track-repair.sql` run again (adds `readyBy` to the lookup); until then the tracking page hides the broken time instead of showing it.

- Tracking page and queue cards build ready-by from the ticket's `readyBy` time; Sheet pull cleans date-looking labels. Printing layout unchanged.
- Self check-in confirmation and "already have a ticket" screens: Track your repair opens in a new tab with the ticket filled in.
- Checked: track page tests (1899 label hidden, readyBy shown, new-tab links on both screens), database test, new workspace queue test, full suites.

## 2026-12-19 — Track your repair page (D034)

Branch `feature/track-page`. Not merged or deployed. Needs `database/track-repair.sql` run first.

- New `/track` page: ticket number plus phone or email shows status steps, ready-by, pickup details and balance due. Self check-in confirmation links to it with the ticket filled in. Printing unchanged.
- Checked: new page test (link fills ticket, validation, request body, fixing/ready/picked-up views, paid in full, refusal, nothing stored, no provider name on screen, preview sends nothing); new database test (phone/email match, only status fields returned, pending check-in, deleted ticket refused, same refusal for every miss, 8-try lock per ticket, anon can call but not read attempts, safe to run twice); full suites; screenshots at 1280 px and 390 px, no horizontal scroll. Day theme only.

## 2026-12-19 — Phone or email at intake and self check-in (D032)

Branch `feature/email-intake`. Not merged or deployed. Needs `database/checkin-email.sql` run first, and `apps-script/Repairs-Code.gs` pasted and redeployed for the Sheet column.

- Email field on New repair, the Edit form and self check-in; phone or email required, both allowed; matching, search, repeat warning, Copy today, CSV and profile include email. Printing unchanged.
- Checked: new workspace test (neither / short phone / bad email refused, email-only saves and prints, recognized by email next time, repeat warning by email, both fields, search, edit form); new self check-in page test; new database test (phone, email, both, lowercase, retry, errors, per-email limit, safe to run twice); Apps Script column AA test; full suites; screenshots at 1280 px and 390 px for New repair and self check-in, no horizontal scroll, no page errors. Day theme only.

## 2026-12-19 — Rate from the Review column, small review box (D031)

Branch `feature/star-rating`. Not merged or deployed. No database change.

- Clickable hover stars in Repair history; Rate opens a small review box; Edit unchanged.
- Fixed during the build: the new box first reused the id `reviewModalOverlay`, which the self check-in review already uses; renamed to `rateBox…`.
- Checked: new workspace test (hover word, one click saves and redraws one row, phone card updates, existing rating can change, review box saves and clears text and stars, viewers can't rate); full suites; screenshots at 1280 px and 390 px, no horizontal scroll, no page errors. Day theme only.

## 2026-12-19 — Copy a past ticket for today (D030)

Branch `feature/copy-ticket`. Not merged or deployed. No database change.

- "Past tickets" with **Copy for today** / **Copy & edit** in the customer banner, the same buttons in the customer profile, and one Copy today button (works as Copy & edit) on every Repair history row and card.
- Checked: new workspace test (copy fills the form without passcode, payments or delivery; Copy for today saves one new ticket for today and prints it; users without repair creation can't see or use the buttons); full suites; screenshots at 1280 px and 390 px, no horizontal scroll, no page errors. Day theme only (night mode is not on main).

## 2026-12-18 — Phone models card: price sorting and date range (D029)

Branch `feature/model-stats` (PR #16). Not merged or deployed. `database/legacy-model-stats.sql` must be run again on the live database.

- Sort selects on "Prices charged" and "Price history"; 📅 From/To range for the whole card.
- Checked: all suites pass (workspace 48/1, the expected deliverables failure); new unit, workspace and database tests for ranges and sorting; screenshots at 1280 px and 390 px, no horizontal scroll, no page errors. Day theme only (night mode is not on main).

## 2026-12-16 — Fix: Old Records always failed to load

Branch `fix/old-records-lookup`. Not merged or deployed.

- Cause: `pf_legacy_lookup` was never created in the live database. The API answered "could not find the function" (HTTP 404) while existing functions answered normally. The site sends `p_phone`, which matches the function.
- `database/legacy-repairs.sql`: returns date, name, phone model, what was fixed and amount paid (plus the visit count), and ends with `notify pgrst, 'reload schema'`. Safe to run again.
- Panel rows show date · name · phone model · what was fixed · $paid.
- Repair history: a search with no results now says "No matches for this search" instead of "No repairs logged yet".
- Asset versions bumped to `20261216a` (old-records.js/.css, workspace.js, legacy modules).

Checks: legacy-repairs-database 2/2 with the real files (4,961 rows, only date/service/paid returned); all other suites pass (workspace 46/47, expected); sample workspace in the browser.

## 2026-12-15 — Old Records lookup (D024), preview only

Branch `feature/old-records-lookup`, from `origin/main` 180a7de (the live production commit). Not merged or deployed.

- New `database/legacy-repairs.sql`: private read-only table and `pf_legacy_lookup`. **Not applied to Supabase yet.** The data load files are kept outside the repository.
- New `site/assets/old-records.js` / `old-records.css`, loaded from `index.html`. No existing site file changed apart from those two tags.
- An earlier Google Sheets / Apps Script version was replaced by Supabase at the owner's request and was never installed.

Checks:
- Node tests: legacy-repairs-database 2/2 (new; the second loads the real files when `LEGACY_LOAD_DIR` is set), plus the existing suites.
- Real data in local PostgreSQL: 4,961 rows load (re-running is safe); 3,519 phone numbers; 4,761 rows visible to the lookup; staff without the history permission, removed staff and signed-out visitors are refused; direct reads, updates and deletes are refused.
- Visual check in the sample workspace at 1280 px and 390 px: history search and intake, no horizontal scroll.

## 2026-11-28 — Fix: workspace.js version not bumped in #10

Branch `fix/workspace-asset-version`. PR #10 changed `workspace.js` (it points at the new legacy module version `20261128b`) but left its own `?v=` at `20261128a`. Browsers that cached the #9 copy keep loading the older repair modules, without partial payments. This bumps `workspace.js` to `20261128b`. No code change.

Checks: live `index.html` lists `workspace.js?v=20261128a` while the file served at that URL already points at modules `20261128b`.

## 2026-11-28 — Partial payments (D023)

Branch `feature/partial-payments` (PR #10). Owner approved the preview on 2026-11-28. Full write-up: `docs/2026-11-28-work-log.md`.

- **Intake:** Due / Partial / Paid with amount and Cash/Card method; live "Paid · Balance" line.
- **Queue and ticket window:** Take payment button; balance pre-filled; fully paid tickets switch to PAID.
- **Label:** DUE box shows "Paid" and "Bal" for partial tickets.
- **Totals, history badges ("Partial · $58.00 due"), CSV export and Sheet Payment column** use the paid amount and balance.
- **Asset versions** bumped to `20261128b` for changed files; new `payments.js`.

Checks:
- Node tests: apps-script 4/4, commerce 6/6, operations-sheet 2/2, operations 4/4, public-checkin 1/1, save-print-database 1/1, sync 7/7, workspace 47/47 (with a locally built `deliverables/index.html`).
- New tests: payment math ($100 + 8% with $50 paid leaves $58), intake deposit through printed DUE box, Take payment refusing too much then completing the ticket, Take payment hidden without payment permission.
- Print check in Chrome print mode at 100 × 150 mm: partial labels fit on both copies, including long device names and notes.
- Visual check at 1280 px and 390 px: intake payment section and Take payment window, no horizontal scroll, no script errors.

## 2026-11-28 — Label stamps, queue reprint, loading animations, storage bar (D022)

Branch `feature/receipt-stamps-loaders` (PR #9), merged by the owner on 2026-11-28. Full write-up: `docs/2026-11-28-work-log.md`.

- **Label:** big PAID stamp or DUE box on both copies; small badge hidden; "TOTAL" instead of "TOTAL DUE".
- **Queue:** 🖨 Print receipt button in each card's actions.
- **Loading:** three shuffled opening screens and four shuffled page loaders (`loaders.js`, `loaders.css`).
- **Inventory:** Analytics box removed; larger search bar.
- **Billing:** searchable Item list on the sale form.
- **Storage bar (owner/developer):** `database/storage-meter.sql`, **not yet applied**.
- **Asset versions** bumped to `20261128a`, including the legacy modules.

Checks:
- Node tests: apps-script 4/4, commerce 6/6, operations-sheet 2/2, operations 4/4, public-checkin 1/1, save-print-database 1/1, sync 7/7, workspace 45/45 (with a locally built `deliverables/index.html`).
- New tests: queue reprint with the PAID/DUE mark and "TOTAL" wording, mark escaping, opening screen closes and loaders never repeat, storage bar visible to owner/developer only, searchable sale item list.
- Print check in Chrome print mode at 100 × 150 mm: paid, due and long-text labels fit with no overlap (the known store-copy overflow with very long notes is unchanged).

## 2026-11-24 — Lean activity log, skip unchanged sync writes (D021)

Branch `fix/lean-audit-and-mirror`. Site change goes live only after a Vercel preview is approved.

- **Database (applied):** `lean-audit-log.sql`. `pf_audit` went from ~69 MB to 32 kB; the database dropped from 101 MB to ~31 MB.
- **Database (pending approval):** `mirror-skip-unchanged.sql` stops identical records from being rewritten.
- **Site:** Activity log and Record history hide the empty "Change details" box. `manager.js` version bumped to `20261124b`.

Checks:
- Node tests: apps-script 4/4, commerce 5/5, operations-sheet 2/2, operations 4/4, public-checkin 1/1, save-print-database 1/1, sync 7/7, workspace 40/41 (the known deliverable test).
- Mirror change checked in PGlite: five sync calls (insert, two identical re-sends, a change, a delete) produced three writes.
- Live database after the audit change: 0 audit rows, 5 triggers on the new function, retention job scheduled.

## 2026-11-24 — Queue cards, sync wording, team privacy (D020)

Branch `feature/queue-sync-team-privacy`. Goes live only after a Vercel preview is approved.

- **Repair queue:** compact cards (queue number, name, model) with a Paid/Due tick; the arrow or a tap opens the full ticket, and open cards stay open on refresh. Self-check-ins keep the full card.
- **Sync status only:** provider names removed from the status bar, Sync window, Settings, Inventory and Credit headings, Team page, record edit/remove messages, toasts and errors. The Sync window has one "Sync now" button.
- **Team privacy:** developer rows and wording are hidden from non-developers; developer actions show as "System administrator" in the Activity log. Role limits are unchanged and are now covered by tests.
- **Asset versions** bumped to `20261124a` so browsers load the new files.

Checks:
- Node tests: apps-script 4/4, commerce 5/5, operations-sheet 2/2, operations 4/4, public-checkin 1/1, save-print-database 1/1, sync 7/7, workspace 40/41.
- The one failure, "single-file deliverable boots all seven original modules", was already failing: it needs `deliverables/index.html`, which is gitignored and not in the repository.
- New tests: provider-name guard, sync status wording, compact queue (open/close, persists across refresh, Paid tick save, permission denial), team privacy (visibility, role limits, Activity log label).
- Visual check in headless Chrome at 1440×900 and 390×844 (sample workspace): no page-level horizontal scroll and no script errors.

## 2026-11-28 — Self check-in: price reset and slow check-ins

Branch `fix/checkin-price-and-speed`. Goes live only after a Vercel preview is approved.

- **Price reset fixed:** when staff approved a self check-in (price + technician), a sheet download that had started a moment earlier could finish afterwards and put the old $0.00 total back on the ticket, so the label and the saved amount came out wrong. Downloads now skip any ticket changed on this device after the download started, or still being sent.
- **Faster check-ins:** the customer check-in page no longer downloads the store's full repair list before submitting (it grew every day). It submits straight to the check-in service, which already limits repeat check-ins per phone. The done screen says staff confirm the queue number at the counter. The old cached list is removed from customer devices.
- Trade-off until a database update is approved: the page no longer warns about a same-day duplicate check-in or shows how many people are ahead.
- **Asset versions:** legacy modules and `workspace.js` bumped to `20261128c`.

Checks:
- Node tests: apps-script 4/4, commerce 6/6, operations-sheet 2/2, operations 4/4, public-checkin 1/1, save-print-database 1/1, sync 7/7, workspace 46/47 (known deliverables failure), new checkin-no-repair-list 2/2.
- Check-in page in headless Chrome at 390 px (preview mode): submits, no script errors, no request to the repair list, old cache cleared.

## 2026-12-18 — Fast Paid / Delivered ticks (D025)

Branch `fix/fast-checkboxes`. Goes live only after a Vercel preview is approved.

- **Ticks are fast again:** a Paid or Delivered tick in Repair history (and the Paid tick on queue cards) no longer redraws every ticket or re-reads all tickets per row. Measured in the test browser: 300 tickets 870 ms → 19 ms; 1,500 tickets several minutes → 28 ms. In Chrome: about 2 ms.
- **Repair history pages:** newest 100 shown, "Show more" adds 100. Search still finds every ticket.
- **Asset versions:** legacy modules and `workspace.js` → `20261218a`, `legacy.css` → `20261218a`.

Checks:
- Node tests: all suites pass; workspace 47/48 (known deliverables failure). New test: a tick redraws only that ticket, both lists save, Show more pages, repeat badge still shown, no-permission tick refused.
- Headless Chrome at 1280 px and 390 px (sample workspace): Show more button centered, no page-level horizontal scroll.

## 2026-12-18 — Phone models card and model details (D026)

Branch `feature/model-stats` (built on `fix/fast-checkboxes`). Goes live only after a Vercel preview is approved.

- Home: "Most repaired devices" becomes **Phone models** with Most / Least fixed, period choice, model search and Show all.
- Clicking a model opens its details: times fixed, average, most common price, range, total, prices charged and full ticket history. Prices are before tax. Owner, manager and developer only.
- **Asset versions:** legacy modules and `workspace.js` → `20261218b`, `legacy.css` → `20261218b`, new `model-stats.js` `20261218a`.

Checks:
- Node tests: all suites pass; workspace 48/49 (known deliverables failure). New: `model-stats.test.cjs` (before-tax price, grouping, most/least, periods, stats and tie rule) and a workspace test (sort, search + Enter, details, close, employee hidden, manager shown).
- Headless Chrome at 1280 px and 390 px (sample workspace): no page-level horizontal scroll, no script errors.

## 2026-12-18 — Old Records in the Phone models card (D027)

Same branch `feature/model-stats` (PR #16).

- Phone models now include Old Records (before Aug 2026): "· N old" in the list, old rows marked **Old** in the price history, and old amounts (as typed) counted in the prices.
- Needs `database/legacy-model-stats.sql` applied (read-only functions, owner/manager/developer only). Until then the card shows current tickets and says old records could not be loaded.
- **Asset versions:** `model-stats.js` → `20261218b`, `legacy.css` → `20261218c`.

Checks:
- New `tests/legacy-model-stats-database.test.cjs` (local PostgreSQL): grouping, amount parsing, cutoff, period, no phone numbers, employee/revoked/anonymous refused, safe to re-run.
- Model stats unit tests 5/5; workspace 48/49 (known deliverables failure); all other suites pass.
- Headless Chrome at 1280 px and 390 px: old rows and badges shown, no horizontal scroll, no script errors. A simulated missing database function falls back to current tickets.

## 2026-12-18 — Clean model names (D028)

Same branch `feature/model-stats` (PR #16).

- Phone models groups shorthand under one clean name ("ip 13 pm", "ip13pm", "13pmx" → iPhone 13 Pro Max), for both current and old records. Several-device entries → Multiple devices; unreadable → Unknown; sales → Sales & accessories.
- `database/legacy-model-stats.sql` updated (history by a list of spellings); needs to be run again.
- **Asset versions:** new `model-names.js` `20261218a`, `model-stats.js` → `20261218c`.

Checks:
- New `tests/model-names.test.cjs` (owner's examples and every rule family), model-stats 6/6, database test with several spellings, workspace 48/49 (known deliverables failure), all other suites pass.
- Headless Chrome at 1280 px and 390 px: merged rows, no horizontal scroll, no script errors.

## 2026-12-27 — Check-in popup (D035)

Branch `feature/checkin-popup`. Goes live only after a Vercel preview is approved. No database or Apps Script change.

- New `checkin-popup.js` and `checkin-popup.css`; repair box reordered; faster inbox check; sync fixes for accepted and declined check-ins.
- **Asset versions:** legacy modules, `workspace.js`, `customization.js`, `permissions.js` → `20261227a`.

Checks:
- All suites pass except three workspace tests that also fail on `main` without this change (missing deliverables file; hidden-suggestion test; copy-ticket test, on and off).
- Headless Chrome at 1280 px and 390 px (sample workspace): no page-level horizontal scroll, no script errors, popup hidden in print.

## 2026-12-27 — Showroom self check-in (D036)

Branch `feature/checkin-showroom`. Goes live only after a Vercel preview is approved. No database or Apps Script change.

- `site/intake/index.html` and `checkin.css` (`20261227a`) rewritten; new `phone3d.js` and `fonts/instrument-sans.woff2`.

Checks: check-in, tracking and email tests pass; new tests for step order, the new problem, and one scene per problem. Headless Chrome at 320, 390 and 1280 px: no horizontal scroll, no script errors; each scene checked frame by frame.

## 2026-12-27 — Showroom tracking page (D037)

Branch `feature/track-showroom`. Goes live only after a Vercel preview is approved. No database or Apps Script change.

- `site/track/index.html` rewritten; tracking styles added to `checkin.css`; tracking scenes added to `phone3d.js`, including the technician at the bench, D038 (both `20261227b` on both pages).

Checks: tracking and check-in tests pass, new test for what the 3D phone receives. Headless Chrome at 320, 390 and 1280 px: no horizontal scroll, no script errors.

## 2026-12-28 — Price breakdown and unofficial receipt (D039)

Branch `feature/track-receipt`. Goes live only after a Vercel preview is approved. Needs `database/track-repair.sql` run again for the separate price lines (read-only on repairs).

Checks: tracking page and database tests pass, with new tests for the price lines and payment status. Headless Chrome at 320 and 390 px: receipt opens and saves, no horizontal scroll, no script errors.
