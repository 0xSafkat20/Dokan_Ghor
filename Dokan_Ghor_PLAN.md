# Dokan_Ghor | Retail software master plan

## Execution order

Follow [Windows setup](START_HERE.md), then work through the [milestones and acceptance tests](docs/milestones.md). Record dependencies, assignments and results in the [CSV tracker](docs/milestones.csv). Version 2.5 requires a successful restore before live trading.

**13 December 2026 · Working tree · 2.4.0-rc.1 plus V14 and V15 · Single-shop pilot**

**Release decision: hold production rollout.** The local application can receive individual garments, reserve them online, sell them at the counter, track refunds and record payroll. The next release should prove that staff can complete those tasks on shop devices and that the owner can restore the business after a failure. Multi-branch operations and subscription sales come later.

[Database charts and dictionary](docs/database.md) · [API and permissions](docs/api-map.md) · [Setup and operations](README.md) · [Previous plan](docs/archive/plan-v2.4.md) · [Retail history](docs/retail-plan-v1.8.md)

## 1. Product and boundaries

Serve one Bangladesh clothing shop with an owner, 6–10 employees, one shared cash drawer and a cash-on-delivery website. Each physical garment has its own identity. The owner should be able to trace a piece from supplier invoice through sale, return and resale, and explain who received cash and how the margin was calculated.

| Decision | Baseline |
|---|---|
| Source of truth | PostgreSQL behind the authenticated Spring application. Standalone previews contain samples. |
| Money and time | Integer poisha, BDT display, Asia/Dhaka business days. Keep instants and business dates distinct. |
| Versioning | The package still says 2.4.0-rc.1. V14 and V15 are database revisions. Release numbers below are targets. |
| Verification | Local runs passed 39 core, 4 preview, 1 embedded database and 10 Spring tests. React and Maven builds, live HTTP checks and restart persistence passed. |
| Limits of evidence | Browser interaction timed out. Physical printer, mobile camera, Docker deployment, cross-machine restore, load capacity and production hosting remain unverified. Dependencies came from a matching local lockfile. |
| Delivery | GitHub write was rejected. The earlier integration bundle predates this document. Check the upstream commit and CI before calling anything released. |

**Status vocabulary.** Implemented means code exists. Verified means a named check passed. Pending means a decision, implementation or acceptance test is outstanding. No percentage is inferred from the number of pages or tests.

## 2. Done and remaining by business area

| Area | Implemented in this checkout | Outstanding work |
|---|---|---|
| Access | Owner and individual staff accounts, session checks, sales, order and printing permissions, account events | Recovery, owner MFA, richer roles, login controls, sensitive action review |
| Supply | Supplier profiles, invoice grouping, receipt history, payments, supplier returns and balances | Purchase orders, partial receipt matching, landed cost and disputes |
| Clothing | One SKU per size and colour, one JPEG photo per SKU, publication switch, search | Parent styles, selectable matrix, galleries and bulk import |
| Pricing | Manual price revisions and optional fixed profit on receipt | Saved policy, approval thresholds, discounts and margin warnings |
| Inventory | Unit tokens, numeric codes, QR labels, print history, reorder threshold, movements, reservation exclusions | Physical counts, damage outside returns, stock adjustment approval and warehouse transfers |
| Counter | Cash checkout, anonymous or linked customer, cashier attribution, change, receipt, replay and concurrent-sale checks | Split/partial tender, credit, thermal receipts and offline conflict handling |
| Returns | Item refunds, available or damaged disposition, exchange link, counts, daily open and close | Approval queue, partial delivery refunds, per-till settlement |
| Store | Published catalogue, basket, requests, assigned orders, release, cancellation, unit holds and delivery fee at settlement | Hold deadlines, pre-dispatch fee agreement, shipment tracking, gateway reconciliation |
| CRM | Phone lookup, customer profiles, history, monthly CSV and sales attribution | Consent, deduplication review, loyalty, segments and messaging |
| Workforce | Profiles, photos, attendance, lateness, leave, salary terms, commissions, advances, deductions, statements and locked payments | Overtime policy, corrections, shift calendar, PDF payslips and advance ledger |
| Finance | Merchandise margin, supplier entries, daily drawer, expense voids, payroll expense link | Balanced journals, bank reconciliation, receivables, payables, opening balances and period close |
| Reports | Dashboard, employee, customer and sales exports, date-range analytics and stock valuation | Metric definitions in UI, export history, reconciled financial statements |
| Operations | Flyway, builds, CI configuration, Compose, proxy, dump and restore scripts | Clean-host rehearsal, alerts, off-site copies, restore evidence, rollout and support ownership |

## 3. Architecture and repository

```mermaid
flowchart TD
  staff["Owner and staff"] --> ui["React management app"]
  guest["Shopper"] --> web["React storefront"]
  ui --> auth["Spring Security and CSRF"]
  web --> auth
  auth --> api["Spring MVC handlers"]
  api --> logic["Business rules and transactions"]
  logic --> db[("PostgreSQL")]
  migrations["Flyway V1 to V15"] --> db
  db --> dump["Scheduled dumps when configured"]
```

| Location | Responsibility |
|---|---|
| [Management entry](apps/web/src/main.js) and [navigation](apps/web/src/Navigation.tsx) | Staff shell, checkout, inventory, page access and refresh |
| [Storefront](apps/web/src/Store.tsx), [queue](apps/web/src/OnlineOrders.tsx), [clothing](apps/web/src/Clothing.tsx) | Shopper requests, dispatch and product editing |
| [Backend](apps/api/src/main/java/bd/dokan_ghor) | Security, controllers, SQL, transactions and records. Several controllers still call JDBC directly. |
| [Migrations](apps/api/src/main/resources/db/migration) | Append-only schema history. Never change a migration already applied to a shop. |
| [Tests](tests), [Spring tests](apps/api/src/test/java/bd/dokan_ghor), [CI](.github/workflows/verify.yml) | Business rules, database upgrade, HTTP workflows, packaging and CI |
| [Compose](compose.yaml), [production overlay](compose.production.yaml), [scripts](scripts) | Local and hosted operation, startup and recovery |
| [Historical backend](docs/archive/datatools) | Reference only. Keep it outside Maven source roots. |

### Target backend structure

Keep one deployable application. Organize packages by business function. Within each package, controllers parse requests, services own authorization-sensitive decisions and transaction boundaries, and repositories or DAOs alone execute SQL. Use DTOs to whitelist response fields. Move one use case at a time behind its existing HTTP contract.

```mermaid
flowchart TD
  dto["Validated request"] --> controller["Controller"]
  controller --> service["Application service"]
  service --> policy["Domain policy"]
  service --> repo["Repository or DAO"]
  repo --> db[("PostgreSQL")]
  service --> audit["Audit and outbox repository"]
  audit --> db
  db --> worker["Worker for external effects"]
```

Start with reading stock, then receiving, then reservations and settlement together. Next extract refunds, payroll and owner reports. Keep HTTP paths stable. Do not introduce a cache, queue service or another database until measurements justify it. Never use cached availability to approve a sale.

## 4. Business relationships

The following charts show business cardinality. The [physical schema](docs/database.md) lists all 26 tables, 196 columns, 47 foreign keys, constraints and indexes. Its five charts show actual SQL references.

```mermaid
erDiagram
  suppliers ||--o{ receipts : supplies
  variants ||--o{ receipts : restocked
  receipts ||--o{ units : identifies
  units ||--o{ movements : tracks
  units ||--o{ sale_items : appears_in
  cash_sales ||--o{ sale_items : contains
  customers o|--o{ cash_sales : buys
  shop_users ||--o{ cash_sales : records
```

```mermaid
erDiagram
  web_orders ||--o{ web_lines : requests
  variants ||--o{ web_lines : quoted
  web_orders ||--o{ web_events : records
  shop_users o|--o{ web_orders : handles
  web_orders o|--o{ units : reserves
  web_orders o|--o| cash_sales : settles
```

```mermaid
erDiagram
  shop_users ||--o| employees : identifies
  employees ||--o{ attendance : clocks
  employees ||--o{ leave_requests : requests
  employees ||--o{ staff_months : earns
  staff_months o|--o| operating_expenses : posts
  operating_expenses ||--o| expense_voids : reverses
```

**Interpretation.** A SKU groups interchangeable pieces. A receipt captures one purchase line and its unit cost. A unit can appear in several historical sales after returns, with one active sale at a time. A reservation sets units.reserved_for while the physical status remains AVAILABLE. The website keeps buyer details on the request and links to a customer through the settled sale. The drawer reconciles sales by Dhaka date without a direct sale-to-drawer foreign key.

## 5. Roles and daily operation

| Actor | Allowed work | Boundary |
|---|---|---|
| Guest | Browse published products and submit a request | No stock tokens, employee profiles or internal order list |
| Signed-in staff | View selling prices and stock, recent personal sales, own attendance and pay | No owner-wide analytics or buying costs |
| SELL | Create sales and look up or register customers | No stock receiving, price edits or owner refunds |
| Order handler | Claim requests, see assigned contact details, cancel or settle assigned orders | Staff need both selling and order permissions. Owner manages release. |
| PRINT | Record label jobs | Separate permission even when other capabilities are granted |
| Admin | Team, suppliers, receiving, publishing, payroll, reports, drawer and corrections | Preserve attribution. Require assignment before settling website orders. |

1. **Onboard.** Create one login per employee. Review sales, order and print flags explicitly. Set profile, emergency contact, shift start, salary, target and commission. Disable departed staff and retain history.
2. **Open.** Count opening cash. Review old reservations and unassigned requests. Confirm device connectivity and check that the last backup succeeded.
3. **Receive.** Match supplier and invoice. Assign one SKU per size/colour. An optional fixed profit changes the price for all pieces of the SKU after confirmation. Print labels, check one scan and publish deliberately.
4. **Sell.** Identify a customer or continue as a walk-in. Scan unique units, check the total, take cash and issue the receipt. On uncertain response, check history before retrying with the same identifier.
5. **Return.** Find the original sale and piece, record reason and disposition, then link a replacement sale when applicable. Retain the original receipt.
6. **Close.** Count cash, investigate variance, review unresolved holds and archive daily totals. Do not treat expenses outside the drawer as cash withdrawals.
7. **Month end.** Export sales, employees and customers. Reconcile refunds to the original seller and the processing employee. Review leave, terms, advances and net pay. Record actual payment only after month end. Restrict exported personal data to authorized recipients.

### Website order lifecycle

```mermaid
stateDiagram-v2
  [*] --> NEW
  NEW --> CONFIRMED : Claim and reserve all units
  NEW --> CANCELLED : Owner cancels
  CONFIRMED --> NEW : Owner releases stock
  CONFIRMED --> CANCELLED : Cancel and release
  CONFIRMED --> PAID : Verify units and collect cash
  PAID --> [*]
  CANCELLED --> [*]
```

A request alone does not hold stock. A failed claim must leave no partial hold. The handler packs the displayed units, confirms delivery charges and records cash against the original quote. Failed settlement must preserve the hold. V14 attempts to allocate earlier confirmations in placement order. Review any unallocated order before releasing and reclaiming it. Until expiry exists, the owner reviews holds daily.

## 6. Financial rules and example

| Measure | Definition |
|---|---|
| Fixed-profit price | Incoming unit cost + chosen profit. An older batch with a different cost earns a different margin. |
| Merchandise net | Sold line prices less merchandise returns in the reporting period. Delivery is separate. |
| Gross profit | Merchandise net less sale-time costs, reversing original cost on returns. Track damage losses separately. |
| After expenses | Gross profit less non-voided operating expenses. This is a management measure, not statutory net income. |
| Drawer variance | Counted cash − opening cash − cash merchandise sales − delivery collected + merchandise refunds |
| Commission | Round positive seller merchandise net × basis points ÷ 10,000 to poisha |
| Net payout | Base salary + commission + bonus − deductions − advances. Negative payout is rejected. |

**Worked reconciliation.** Receive two trousers costing ৳550 each. Set ৳400 profit, making retail ৳950. A confirmed order holds one piece. There are two pieces owned and one free to sell. Collect ৳950 plus ৳60 delivery. With a ৳1,000 opening float and no other events, expected cash is ৳2,010. Merchandise profit is ৳400. Returning that piece for ৳950 leaves ৳1,060 cash if delivery stays collected. A damaged return cannot become sellable automatically.

**Payroll control.** A ৳15,000 salary plus ৳3,000 commission and ৳1,000 bonus, less ৳2,000 advanced and ৳500 deducted, leaves ৳16,500. V15 records that positive balance once as an expense on the Dhaka payment day. Record the advance separately when paid. The linked expense cannot be independently voided. Older payments are not backfilled. A payment record does not initiate a transfer or change the drawer.

## 7. Delivery roadmap

Versions below are proposed checkpoints, not delivery dates. P0 blocks a real pilot. P1 protects money, data or stock. P2 expands a proven workflow. P3 needs a business case. Each phase requires the earlier controls it depends on.

| Phase | Priority and dependency | Deliverable | Evidence required to close |
|---|---|---|---|
| 2.5 · Pilot baseline | P0 · current checkout | Publish reviewed source, synchronize versions and setup, test V13 upgrade and V15 clean install, verify browser and equipment | Same tagged source builds on a second machine. Owner completes one full shop day and restores a backup. |
| 2.6 · Backend | P1 · baseline | Service boundaries, repository-only SQL, error format, OpenAPI, query budgets, audit, health checks and jobs | No SQL in migrated controllers, contract and concurrency tests pass, dashboard reports slow queries and failed jobs. |
| 2.7 · Access | P1 · authorization tests | Owner MFA, recovery, session/device control, rate limits, granular roles, approval log, retention rules | Revocation and recovery tested. Each route has allowed and denied tests. Review security before public exposure. |
| 3.0 · Finance | P1 · audited transactions | Accounts, balanced journals, supplier/customer balances, cash, bank, capital, tax configuration, P&L, balance sheet, cash flow and period locks | Replaying a sale posts once. Debits equal credits. Accountant approves opening balances, reversal rules and a sample month. |
| 3.1 · Inventory | P1 · stock and costing contracts | Styles and SKU matrix, galleries, purchase orders, landed costs, counts, damage, adjustments, barcode and bulk import | Count variance requires approval. Received quantity, costs and all locations reconcile after return and transfer. |
| 3.2 · POS | P1 · ledger and inventory | Multiple tenders, partial payments, credit, coupons, held carts, linked exchanges, PDF and thermal receipts, cashier reconciliation | Split sale and partial refund reconcile by tender. Repeated payment callbacks have one effect. Offline sales require a separate conflict policy. |
| 3.3 · CRM | P2 · identity and consent | Duplicate review, customer value, segments, loyalty, communication preferences and export controls | Merges preserve receipts, returns reverse points, opt-out prevents campaigns. |
| 3.4 · Commerce | P2 · payments and permissions | Product pages, filters, variant selection, wishlist, agreed delivery fee, hold expiry, tracking, courier and payment adapters | Sandbox order, timeout, cancellation, replay, refund and courier reconciliation pass. No live provider until merchant approval. |
| 3.5 · Experience | P2 · improve continuously | Responsive design system, English/Bangla, accessible forms, keyboard checkout, dark theme, search and notifications | Owner and seller complete core tasks at 360, 768 and 1440 px. Validate focus, contrast, Bangla print and error recovery. |
| 4.0 · Branches and hosting | P2 · ledger and recovery | Branch scope, warehouses, transfers, per-till close, managed backup, central logs and monitored deployment | Two branches reconcile a transfer. Wrong-branch access fails. Restore and failover drill meets agreed targets. |
| 4.5 · Intelligence | P3 · trustworthy history | Reorder and demand estimates, slow stock, anomaly review, permission-aware report questions | Compare with simple historical baseline on unseen periods. Show uncertainty and source totals. No automatic financial changes. |
| 5.0 · SaaS | P3 · isolation review | Tenant onboarding, subscriptions, billing, quotas, branded storefronts, export, support and offboarding | Two test businesses cannot read, write, export or restore one another’s records. Billing retries and cancellation preserve access rules. |

### Immediate backlog in execution order

| ID | Owner | Task and acceptance |
|---|---|---|
| P01 | Maintainer | Resolve repository write access, reconcile upstream, review the complete diff and run CI. Exclude credentials, customer records, build directories and local bundles. Record commit, artifact hash and migration version. |
| P02 | Database lead | Create synthetic V13 records with two competing confirmations, paid payroll and a return. Upgrade to V15. Verify allocation order, no partial holds, preserved balances and no historical salary repost. |
| P03 | QA and owner | Run the browser matrix below. Retest a real Android camera, QR label printer and receipt printer. Record device, paper size, observed outcome and defect reference. |
| P04 | Operations | Restore a dump on an isolated host, compare control totals, attach timestamps, verify sign-in and disable test messaging. |
| P05 | Owner and finance | Reconcile the worked example, supplier credit, commission and salary. Decide stale-order deadlines, delivery refund policy and who approves adjustments. |
| P06 | Backend | Define stock availability once. The current analytics query includes held pieces in quantity while counter stock excludes them. Expose owned, held and free separately. Test low-stock alerts and valuation. |
| P07 | Backend | Extract stock reads behind a DAO, introduce typed responses and pagination, and add permission tests. Retain current clients until the new contract is verified. |
| P08 | Backend and QA | Move receiving and payment into services with shared transaction boundaries. Test simultaneous claims, releases, supplier returns, drawer close, retry and price changes. |
| P09 | Operations and security | Add structured audit events, request identifiers, health checks and dependency review. Redact customer details, credentials, tokens, photo bytes and salary data from diagnostics. |
| P10 | Owner | Run a limited parallel pilot against the existing records. Expand only after every day reconciles and critical defects are closed. |

## 8. Proposed database evolution

**Design only.** The following names do not describe additional installed migrations. Assign migration numbers after checking the branch. Add nullable fields or new tables, backfill and verify, then enforce constraints and retire old paths in a later release.

| Domain | Proposed relationships | Invariant |
|---|---|---|
| Products | styles → product_variants → media, mapping existing variants.sku to a stable ID | One SKU per sellable combination within a business. Keep old QR tokens and receipt history. |
| Inventory | locations → balances, transfer headers → transfer lines → unit events | One current location per unit. Movement history explains every adjustment. |
| Purchasing | suppliers → purchase_orders → purchase_lines → receipt allocations | A line can be received in parts. Landed cost allocation totals match the invoice. |
| Payments | cash_sales → payment_allocations ← payments → refunds | Sum allocated equals settled balance. Unique provider event ID prevents duplicate credit. |
| Finance | journals → journal_lines → ledger_accounts, journals → source events | Every posted journal balances in poisha. Reverse by new entry. Never overwrite posted history. |
| People | employees → shifts, advance transactions, payroll reversals | Paid history remains reproducible. Adjustments require actor, reason and linked original. |
| Customer | customers → consents, loyalty_events, merge_history | Reversals reference the original earning. Consent is purpose and channel specific. |
| Security | users → membership → roles → permissions, audit_events and job_outbox | Scope every command and export. Unique operation IDs and bounded retries for jobs. |
| Tenancy | businesses → branches → locations and registers, businesses → subscriptions | Include business identity in unique keys and cross-table references. Test isolation before onboarding a second business. |

```mermaid
erDiagram
  businesses ||--o{ branches : owns
  branches ||--o{ registers : runs
  registers ||--o{ sales : records
  sales ||--o{ payment_allocations : receives
  payments ||--o{ payment_allocations : funds
  payments ||--o{ refunds : reverses
```

```mermaid
erDiagram
  source_events ||--o| journals : triggers
  journals ||--|{ journal_lines : contains
  ledger_accounts ||--o{ journal_lines : classifies
  fiscal_periods ||--o{ journals : groups
```

Proposed journals for review with an accountant. On a cash sale, debit cash and credit merchandise revenue, then debit cost of goods sold and credit inventory. Separate delivery income or courier liability according to the shop agreement. A refund reverses the original merchandise amount and recognizes resalable stock or damage. Reconcile opening inventory, supplier credit and payroll advances before enabling the ledger. Do not double-post legacy expenses.

## 9. Verification and release controls

### Acceptance matrix

| Scenario | Pass condition | Evidence today |
|---|---|---|
| Fresh schema and build | Apply all migrations and serve the compiled management app and storefront assets | Local build, schema and packaged asset checks passed |
| Earlier shop upgrade | Allocated pieces, legacy orders, salary locks and all totals survive upgrade | Synthetic migration coverage. Full V13 fixture rehearsal pending |
| Login and access | Disabled session stops working. Staff cannot read cost, payroll of others or owner exports | Selected Spring and HTTP cases passed. Full matrix pending |
| Receive and price | Fixed-profit example, stale revision rejection and photo visibility before/after publishing | Backend cases passed. Browser upload and print pending |
| Counter race | Competing cashiers sell only once. Same request returns original receipt | Spring concurrency cases passed |
| Web order | Claim, reserve, prevent POS sale, release, reclaim, change price, reject wrong units, settle with fee | Integration path passed. Simultaneous web-claim stress and interruption still pending |
| Returns and close | Refund once, prevent damaged resale, link exchange and explain variance | End-to-end owner sign-off pending |
| Payroll | Reject stale write, lock terms and create one protected expense for positive payout | Live checks passed. Zero payout and boundary cases need explicit coverage |
| Reporting | Dhaka month boundary, refunds, zero-sale employees, CSV formula protection, Bengali text | Selected automated checks passed. Reconcile spreadsheets with owner |
| Continuity | Restart preserves sales. Restore independent backup and repeat lookup | Restart and local snapshot rehearsal passed. Cross-machine restore pending |

### Build and deployment

1. Start from reviewed source with Java 21, Maven 3.9, Node 22.18+ and PostgreSQL. Use a disposable environment for tests. See [setup](README.md) for configuration.
2. Run the checks below. Maven integration tests need a usable Testcontainers Docker engine or the explicit isolated PostgreSQL test configuration. Never point tests at a live shop.
3. Exercise [live checks](tests/live.mjs) against a disposable server on port 5194 with a test-only DG_CHECK_PASSWORD. Run the default suite, restart, then repeat with DG_VERIFY_RESTART=1. API-only mode cannot certify the homepage.
4. Build the container and test the Compose overlay, HTTPS, secure cookies, database reachability, health alerts and backup location on staging. Keep the public database port closed.
5. Before an upgrade, stop writes, record a recovery point and verify a restorable copy. Apply migrations once. Compare stock, holds, drawer, refunds, supplier balances and payroll. Resume writes only after sign-off.

```sh
npm ci --prefix apps/web
npm ci --prefix tests/database
npm test
node --test react-preview/shop.test.js
npm test --prefix tests/database
npm run web:build
mvn -B -f apps/api/pom.xml verify
node tests/database/document-schema.mjs
```

### Recovery and incident handling

The production overlay schedules daily dumps when deployed. Archive readability alone does not prove restoration. Assign an owner, encrypt and copy backups off-site, protect keys separately and test [the restore script](scripts/verify-restore.ps1) in isolation. Compare sales counts, totals, statuses, reservations, movement history, payroll expenses and photos with the source snapshot. Record recovery duration and last recoverable transaction.

**Proposed service targets for approval.** For the pilot, test ten simultaneous employee sessions. Aim for 95% of stock searches under 500 ms and checkout responses under two seconds at representative volume. Require zero duplicate receipts, unauthorized records or unexplained stock differences. Before relying on the system alone, target at most 15 minutes of data loss and four hours to restore. Daily dumps alone cannot satisfy that target. Add continuous PostgreSQL log archival or equivalent managed recovery and prove it in a drill.

If settlement is uncertain, pause retries and look up the transaction. For inconsistent totals or cross-user exposure, stop affected writes, restrict access, preserve evidence and nominate an incident lead. Roll back application code only when the schema remains compatible. Otherwise restore to a separate instance, reconcile intervening sales and obtain owner approval before switching. Never blindly restore over new transactions.

## 10. Ownership and change control

| Cadence | Accountable role | Record |
|---|---|---|
| Each shift | Cashier and owner | Opening float, cash count, variance, returns and unresolved orders |
| Daily | Owner and operations | Reconciliation, failed jobs, backup freshness and exception review |
| Monthly | Owner and finance | Payroll, returns attribution, supplier balances, tax review and report archive |
| Every release | Maintainer and QA | Version, migration range, test report, known limits, rollback decision and release notes |
| Before public use and periodically | Security and operations | Access review, restore evidence, export retention and incident exercise |

**Pending business decisions.** The owner must choose reservation expiry and contact policy, refund treatment for delivery, stock adjustment approval limits, backup budget, hosting region and personal-data retention. Finance must confirm tax treatment and ledger rules. No courier, payment provider, sales forecast or subscription price is assumed approved.

**Maintaining this plan.** Update the status table and acceptance evidence with each release. Regenerate the database reference after migrations, review the [HTTP map](docs/api-map.md) when routes change and link validated releases from [STATUS.md](STATUS.md). Preserve the distinction between a local test, an owner-approved pilot and a deployed service.
