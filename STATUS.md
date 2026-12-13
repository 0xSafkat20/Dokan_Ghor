# 2.5 pilot preparation

14 December 2026 — M25-10 populated Windows snapshot passed locally with PostgreSQL 16.4 and Java 21. Both the source and separately restored database contained 73 rows across 27 public tables. All row digests and six sequence states matched. Owner login, a product JPEG, a reserved piece and a balanced drawer were verified through the restored application. See [recovery results](docs/recovery-check.md). A portable dump on another machine remains untested.

14 December 2026 — M25-09 synthetic register passed on isolated PostgreSQL 16.4. Expected and counted cash were both BDT 1,450.25. Verified refund replay, stale close rejection, one-poisha differences, employee restrictions, external advance and payout, and duplicate close rejection. 44 Node and 13 Java checks passed. Physical device testing and a real shop closing remain pending.

14 December 2026 — M25-07 functional checks. 43 Node checks including embedded PostgreSQL and 13 Java tests passed. An isolated PostgreSQL 16.4 database and the packaged application on port 5194 passed tests/live.mjs. Verified admin and employee login, restricted reports, staff session revocation, item entry, duplicate checkout retry, repricing, reserved stock visibility, cancellation, payment, payroll and three CSV exports. The test seller's net stayed at BDT 850 after cancellation and rose to BDT 1,750 after the BDT 900 online sale. After an application restart the previous counter sale was still in the sales report. This does not verify a backup restore.

M25-07 layout check in Chrome with read-only sample data. At 375 and 1440 CSS pixels, all 18 management destinations opened with the expected view and no page-wide horizontal overflow. Login and storefront also fit. The Analytics chart scrolls within its panel. This covers desktop browser viewports only. Physical phone checks, authenticated browser walkthroughs and stock outage recovery remain open. Sidebar filtering now hides empty groups. Background stock refresh failures have a separate warning and retry action. Web build and 41 Node tests passed.

Size selection is available in receiving, product editing, inventory, pricing, labels, lookup and the store. Register each size under its own SKU. Store cards group sized products by exact name, category and colour until M31-01 adds explicit style IDs. Storefront size menus require multiple sizes. Checkout shows the scanned size without a manual selector. Navigation and size tests run with node --test apps/web/navigation.test.mjs.

M25-07 desktop check (Chrome, local read-only preview on port 5192). Stock overview links to inventory by availability. Reserved returned zero matches in this running fixture, Clear filters restored six products and Low stock showed the linen shirt and cotton polo. Populated reservations were subsequently checked through the API.

M25-04 passed a local Windows snapshot rehearsal with PostgreSQL 16 and Java 21. The separate cluster contained V1–V15 and an active administrator before startup. Login, store and JavaScript loaded. Cross-machine logical restore remains open. M25-07 has automated navigation coverage for 18 destinations across 16 permission combinations. Device rendering and workflow checks remain open.

M25-05 and M25-06 passed the embedded database rehearsal. The inventory and analytics screens use free units for reorder alerts. Owned stock includes held units at receipt cost. Populated snapshot verification is recorded above.

The [setup guide](START_HERE.md) covers preview, local installation and recovery. Track progress in the [milestones](docs/milestones.md). The application remains a 2.4 release candidate pending pilot acceptance.

# 2.4.0-rc.1 - 13 December 2026

Attendance, employee leave, payroll adjustments and recorded payments added. 42 Node and embedded database tests and 9 Java tests passed. HTTP tests verified role restrictions, check-in/out, leave approval, payroll adjustments and payment locks. No external payments or public deployment.

# 2.3.0-rc.1 - 13 December 2026

Spring session configuration fixed. Nine Spring tests passed with PostgreSQL 16, alongside 42 Node and embedded database tests. HTTP checks verified login, permission revocation, seller and customer records, stock, labels, pricing, cash and website sales, exports and restart persistence. Separate empty local shop verified. Hardware and production hosting remain unverified.

# UI review - 13 December 2026

The React workspace has 17 views, a separate public store and a server-rendered login. Tested navigation at 390 px, desktop dashboard layout, category filtering, sorting and adding a product. The preview uses sample data. Authentication, write operations, printer and camera workflows still need full-stack and device verification.

# 2.2 pilot - 13 December 2026

React build passed. 37 core tests, 4 preview tests and one embedded PostgreSQL test passed, including V12 migration and report queries. Java and Spring integration checks remain pending. No deployment.

# 2.1 core · 13 December 2026

Dashboard, staff restrictions, order handover and storefront link added. V1–V11 applied to embedded PostgreSQL with synthetic records. Owner and seller SQL totals, Dhaka boundaries and refunds passed. Spring authentication tests added but not run. Full React build, 36 Node tests and 4 React demo tests passed. No live deployment.

# Commerce pilot · 12 December 2026

Plan 2.0 supersedes the historical retail plan. V10 adds staff profiles, explicit publishing, web orders and processing history. React storefront and staff builds passed. 36 root tests and 4 React demo tests passed. The new Spring integration test has not run. Java, Maven and the Docker engine remain unavailable. No production deployment. See the current plan for assumptions and acceptance criteria.

# 1.0.0-rc.1 - 12 December 2026

V8 supplier profiles, payments, returns, outstanding balances and expense reversals. V9 daily drawer locks and exchange links. Added report exports, web installation assets, optional HTTPS and daily dump configuration, and an isolated restore check. See README for acceptance steps. The daily drawer must be opened before sales and refunds.

32 Node tests passed. TypeScript syntax scan, Compose configuration, Maven XML and PowerShell parsing passed. Full React build, Java/PostgreSQL tests, HTTPS, backup restoration, Android and physical print trials remain unverified. No live deployment. Stop at 1.0 release candidate pending acceptance.

# 0.9 in development - Supplier purchase history

Admin Purchases groups existing receipts by exact supplier and invoice. No migration. Spring permission and query tests added but unexecuted. Supplier profiles, payments and audited expense corrections remain pending.

# 0.8.1 - Build verification

- 12 December 2026 - Added PostgreSQL tests for competing cashiers and simultaneous retries. Both check a single stock deduction. Pending Maven and Docker execution.

Aligned Maven and npm versions. Docker now copies a stable JAR filename. GitHub Actions checks Node tests, the React build, Maven verification with PostgreSQL Testcontainers and Docker packaging on pushes and pull requests. Workflow execution and device acceptance remain pending.

# 0.8 · Analytics and operating expenses

Integrated the 0.7 returns branch with the local main commit fff7fe1. Added daily, weekly and monthly net sales, date filters, best sellers, present inventory cost, reorder alerts and an operating expense register. Sales history and demo reports share temporary data.

25 Node tests passed. The Spring tests now include admin reporting, expense retries and denied staff requests. Java and Maven are missing, Docker is offline and the npm registry was unreachable. PostgreSQL migrations, Java compilation, full React build, browser layout and device checks are pending. No production deployment.

Next — validate the pilot on a connected host, then add supplier purchasing records and audited expense corrections.

# 0.7 · Returns and drawer counts

Implemented admin-only receipt lookup, per-unit cash refund records, damaged stock separation, resale of returned units, daily sales and gross profit and single-drawer counts. Updated customer purchase totals and the temporary preview.

19 Node tests passed. Added Spring tests for refund retries, duplicate refunds, resale, permissions, daily totals and drawer differences. Java and Maven are absent and Docker is offline, so database migration and full-stack tests remain pending. Verify on a restored pilot database before use. Dedicated exchange linking and shift locking are still open.

# 0.6 · Customer records and purchase history

Added exact mobile lookup, named customer creation, optional cash-sale links, customer name snapshots and admin-only purchase history. The HTML demo simulates these workflows with temporary data and no authentication.

18 Node tests passed. TypeScript syntax, POM XML, startup script and Compose configuration checked. Spring test coverage added for lookup, purchase linkage and staff access restrictions. Java and Maven remain unavailable, Docker API access denied and Maven repository DNS unavailable. Run database, full type and browser checks before pilot use.

Next — test migration and permissions with synthetic records, then plan returns and drawer reconciliation.

# 0.5 · Responsive frontend

The standalone sample has a desktop catalogue and order summary, mobile order shortcut, illustrated products, quick filters, exact payment and receipt history. The React client has updated navigation, aligned inventory rows, responsive forms, checkout and a matching server-rendered login page.

15 Node tests passed, including simulated preview interactions. TypeScript syntax transpilation passed. The local browser timed out, so visual checks on desktop and mobile remain pending. The full React build, Java and PostgreSQL integration tests also remain pending. Use README for the trial.

# 0.4 · Cash checkout pilot

Phase 1B work started alongside pending 1A verification. The sample preview adds a working cart, stock deduction, cash change, sales counters and a printable demo receipt. The npm launcher tries up to ten additional ports if busy.

The Spring and React source adds unit lookup, duplicate scan prevention, price revision checks, a transactional cash sale with request retries, receipt printing and recent sales per cashier. Added V4 migration and Spring integration test. The two interfaces use separate data.

Local checks — 13 Node tests including simulated preview checkout, TypeScript syntax transpilation, POM XML, Compose and launcher syntax. Java and Maven are absent, Docker denies access and Maven repository DNS is unavailable. The database migration, Spring tests, full React build, multi-counter race, live browser and physical QR printing still need verification. No production deployment.

Next — verify V4 and simultaneous purchase of the last piece, then add customer profiles, returns and cash shift reconciliation.

# 0.3.1 · Local npm preview

Root npm scripts start the sample preview and provide separate Vite commands. The Node server reported listening but localhost requests timed out here. The Windows file fallback opens the preview without networking. Full-stack verification is still pending.

# Milestone 0.3 · 12 December 2026

Phase 1A in development. Added persistent accounts, named staff creation, optional printing, disable and enable controls, self-service password changes, session revocation and account change history. See README before upgrading. The shared staff login is retired.

Passed locally — eight Node tests including login and UTF-8 password checks. Five TypeScript sources passed syntax transpilation. POM XML, startup script syntax and Compose configuration passed.

Pending — no Java or Maven on PATH, Docker API access denied and package registry DNS unavailable. Spring login and PostgreSQL integration tests were written but have not run. Full type checking, browser and printer checks remain open. Do not use live customer data.

Next — verify on a connected Docker host, test account recovery design and begin the checkout slice after the inventory and permission checks pass.

## Earlier milestones

### Milestone 0.2 · 12 December 2026

Phase 1A remains in development. Admin price changes include previous price, new price, actor, timestamp and reason. The V2 migration introduces per-SKU revision checks, a print request log and unit-level label status. Print requests do not prove physical printing. No real stock was imported.

Passed locally — six Node tests (BDT, Dhaka date, price validation and tag revisions), TypeScript syntax transpilation, POM parsing, Compose configuration and startup script parsing.

Pending — the Docker socket denied access, Java and Maven were absent and npm registry DNS failed. PostgreSQL, Spring authorization, stale updates, login, print and camera tests still need a connected environment. No full build or live deployment has been verified.

Next — run Maven verification with Docker, npm build and README trial, then replace the two pilot accounts with named users and session revocation.

## Previous milestone

### Milestone 0.1 · 12 December 2026

Phase 1A is in development. Receive, unique unit generation, A4 QR printing, manual and camera lookup, low stock, role checks and receipt history are implemented in source.

Passed locally — three Node tests, TypeScript syntax transpilation, XML parsing, PowerShell syntax and Compose configuration validation with placeholder settings.

Pending — dependency installation, full TypeScript checks, Java compilation, PostgreSQL migration and integration tests, browser login, actual printer and Android camera trials. Docker engine and Java were unavailable and registry DNS lookups failed in the development environment. Run README verification before accepting this milestone.

Next — complete the end-to-end trial, then add persistent user accounts, print history and controlled price updates before checkout.

The Dokan_Ghor preview lists 14 destinations in previewPages. Edit the groups in Navigation.tsx for the authenticated app. Access controls still apply.
