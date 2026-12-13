# Dokan_Ghor | Bangladesh retail system

**Plan v1.8 · 12 December 2026 · Phase 1B cash pilot · Phase 1A verification pending**
Owner decision record and implementation roadmap. Keep this document with the project. At each change, record date, decision, affected workflows, migrations, tests and next milestone. Mark features complete only after acceptance. Local pilot source is in progress. No production deployment. See STATUS.md for verification gates.

## 1. What the shop needs

The core is inventory plus a point of sale (POS). Customer relationship management (CRM) connects buyers to receipts, returns, dues and permitted follow-up. The key test is whether a cashier can scan an unfamiliar product, quote the correct price and finish a sale while the owner sees the updated stock on another device.

**Requested** — web and Android together, individual QR tags, flexible label selection, purchase and entry history, customer records, two access levels, cash and payment tracking, installments, clearance, offers, coupons, alerts and graphical reporting.

**Proposed starting assumptions** — one shop, one stock location, BDT, Asia/Dhaka business dates, reliable internet for posting, sales by whole piece, no interest on installments. Support Bangla and English text from day one. Confirm weighed goods, expiry, printer size, typical daily volume, connectivity and any need for an APK before finalizing the pilot. If outages are frequent, move offline design forward.

## 2. A complete counter example

1. Admin records supplier invoice P-17 for ten blue bags at ৳600 each. Record actual receipt date separately from entry timestamp. Set retail price ৳850, reorder threshold 3. Posting adds ten units once.
2. Select Bags, retail price ৳800–900, then tick the ten units. Preview and print ten unique tags. Each shows shop name, BAG-BLU, ৳850 and a QR. The cashier can type the short unit code if the label tears.
3. An Android scan opens the current price, variant and availability. A second scan of the same unique unit warns the cashier. A price inquiry alone never changes stock.
4. Sell two distinct bags for ৳1,700. For ৳2,000 tendered, show ৳300 change and record ৳1,700 cash. Eight remain. Gross profit before expenses is ৳500. A walk-in can skip customer entry.
5. Alternative credit scenario in a later release — collect ৳700 against the same ৳1,700 total, link a customer and schedule two ৳500 installments. Eight remain. Collecting the next ৳500 leaves ৳500 due and has no effect on sales or stock.
6. For a full-price cash return of one resellable bag from step 4, reference the receipt and unit, refund ৳850 and restore one unit. Nine are available. A damaged return goes to quarantine instead.

## 3. Build in releases

| Release | Deliverable | Exit test |
|---|---|---|
| 0 • Validate | Sample catalogue, counter mock-up, actual phone camera and printer trial, agreed permissions and opening stock template | Scan printed labels under shop lighting and confirm Bangla print, price visibility and manual fallback |
| 1A • Stock | Login, roles, catalogue, suppliers, opening imports, receipts, unique QR generation, batch printing, price lookup, low stock | Receive 10, reprint one without adding stock, look up the same unit on web and Android |
| 1B • First usable shop release | Cash checkout, customers, receipts, basic admin returns, daily cash close, dashboard, backups, installable Android web app | Run section 2 cash example, reconcile drawer, restore a backup, pass concurrent sale test |
| 2 • Collections | Split tenders, manual wallet records, dues, installment schedule, customer statements, supplier balances, expenses | Partial payment, reversal and overdue reports balance to the ledger |
| 3 • Merchandising | Promotions, coupons, slow stock, clearance, richer charts, consent-based reminders | Validate expiry, last coupon use, returns and margin limits |
| 4 • Only as needed | Packaged Android app, printer bridge, verified payment gateway, offline queue, multiple branches, loyalty or online store | Approve and test each integration separately before rollout |

Pilot with one counter and a small real product set. Compare receipts, physical counts and drawer totals daily before importing the rest. Keep a dated opening count and cutoff to prevent duplicate entry.

## 4. Screens and permissions

Use a compact desktop navigation bar and responsive phone navigation. In the sample catalogue keep the order visible beside products on desktop and show a bottom order shortcut on phones. In the live workflow require a unit scan or code for each piece. Keep a visible shop name, signed-in user, connectivity and last refresh time. Use large touch targets, searchable lists, non-colour status labels and BDT formatting. Provide loading, empty, retry and permission-denied states.

| Screen | Staff | Admin |
|---|---|---|
| Home | Own shift sales, drawer status, low-stock list | All shifts, costs, margins, balances, alerts and exports |
| Stock and labels | Search, scan, view retail and availability, reprint existing tags with reason when permitted | Edit catalogue, costs, price history, stock counts, posting and bulk printing |
| Sell | Cart, approved offers, customer lookup, cash sale, receipt reprint | Also approve overrides, returns, refunds and voids |
| Customers | Add and find by phone, view necessary receipt details, mask unrelated numbers | Edit, merge duplicates, export, manage consent, credit and history |
| Collections | Record authorized collections with receipts in release 2 | Approve terms, corrections and write-offs |
| Settings | Own password, logout, own shift close | Shop setup, staff access, reports, backups and audit review |

Enforce permissions in the API, including fields returned, exports and direct record access. Give each person a separate login. Disable departed users and end their sessions. Preserve their transaction history.

**Counter layout** — scan/search and product results on the left, sticky cart and payable total on the right. On phones use a full-screen scanner and bottom cart summary. Show price changes, quantity, discount, paid, due and change before confirmation. After posting show receipt number, Print, Download and New sale. Hold a cart without reserving stock and recheck on resume.

**Customer card** — name, local phone, optional address, notes, preferred language, consent, purchases, returns, last visit, outstanding amount and payment history. Search local and +880 forms using one normalized phone value. Warn on shared numbers and allow different people. Require identity and contact for credit. Keep marketing opt-in separate from receipts.

## 5. Products, QR tags and purchasing

- Product identifies the model. Variant identifies the sellable combination such as colour and size. SKU is its stable shop code. Unit identifies one physical piece. Batch identifies a particular receipt and cost. Keep all four distinct.
- Default to one unique QR per unit. For cheap interchangeable items allow a shared variant QR and a quantity prompt. Lock tracking mode after movements unless a controlled conversion reconciles counts. For weighed goods design decimal quantities, units of measure and rounding before importing them.
- Tag fields include shop name, short item name, SKU, unique short code where applicable, selling price and QR. Encode only a random stable lookup token. Never encode cost, customer details or a trusted checkout price. A standard camera can open a sign-in-protected lookup URL. No public catalogue by default.
- Filter by category, inclusive retail price range, supplier, batch, entry date, stock status or selected rows. Combine filters, preview quantity and page layout, select all matching or chosen rows, confirm and log reprints. Test A4 sheets and actual thermal dimensions at 100% scale with clear QR margins. Provide PDF label sheets and SVG QR artwork.
- When prices change, keep history, identify outdated labels, queue replacements and flag mismatches at checkout for owner review. Reprint the same token for damage. Revoke and replace a compromised token with an audit trail.
- Record supplier, invoice reference, order/receipt dates, receiver, condition, quantity, cost, freight allocation, warranty, expiry if relevant, notes, photo and invoice attachment. Save draft, inspect, post once. Record shortages separately. A supplier return removes only eligible stock and adjusts the supplier balance.
- Count stock by category or shelf. Freeze a count snapshot, reconcile intervening movements, record reason and admin approval for variance. Separate saleable, reserved if introduced, damaged, expired and returned stock. Block negative stock. Never repair inventory by directly editing the displayed balance.

## 6. Recommended technical design

Use **Java with Spring Boot** for the backend, **TypeScript** for the React client, **SQL** for PostgreSQL and **HTML/CSS** for layouts and printing. Start with one modular application and one database. The browser and Android share one responsive React + Vite progressive web app (PWA) installed from the browser. This first release does not produce a standalone APK. If a packaged Android app or native hardware access becomes necessary, reuse the UI with Capacitor and add Kotlin only for device-specific gaps.

| Layer | Choice and responsibility |
|---|---|
| Client | React Router, TanStack Query for server data, validated forms, translation JSON, CSS print templates, accessible charts with table equivalents |
| API | Spring Boot, Spring MVC, Spring Security, Jakarta Bean Validation, REST under /api/v1, generated OpenAPI contract, server-side pricing and permissions |
| Data | PostgreSQL, Flyway SQL migrations, Spring Data JPA with Hibernate, explicit SQL locks where needed, private attachment storage |
| Scan and print | Browser camera over HTTPS, QR decoder fallback, USB keyboard scanner or manual code, QR encoder, PDF print view with embedded Bangla font |
| Updates | Commit changes centrally, invalidate affected screens, refresh on focus and poll active screens every 15 seconds initially. Add server events if faster updates are needed |
| Operations | Same-origin HTTPS reverse proxy, one app process, scheduled jobs, encrypted off-site backups, health checks and error alerts |

The database decides availability at checkout even when a screen is stale. Cache static assets only initially. During outages show a clear warning and disable posting. Keep a numbered paper fallback and reconcile once after recovery. Later offline sales need device IDs, durable queues, duplicate protection and preallocated stock or explicit conflict review. Never silently accept conflicting offline sales.

### Spring Boot implementation rules

Keep one deployable Java application organized by business feature. Controllers validate requests, services enforce business rules and repositories handle PostgreSQL access. Apply Spring Security to endpoints and method permissions, and scope queries to the authenticated shop. Keep session cookies and CSRF protection for the same-origin web and Android PWA.

Use a public @Transactional service method for each posting operation. Lock stock rows with PESSIMISTIC_WRITE or SELECT FOR UPDATE in a consistent order. Enforce unique request keys in PostgreSQL. Store notification jobs in the same transaction and process committed jobs with a scheduled worker. Keep printing and external payments outside the transaction. Use Java long for poisha, BigDecimal for rate calculations, Instant for events and LocalDate for due dates.

Build an executable JAR in CI and deploy it in a Java runtime container behind HTTPS. Serve the compiled React assets through the reverse proxy. Restrict Actuator diagnostics and expose only minimal health status.

## 7. Relational database blueprint

Use UUID primary keys, shop_id on business records, created_at and updated_at timestamps, actor IDs on actions, and shop-scoped foreign keys. Below, *_id references the named parent. Use integer poisha for money, no floating-point totals, UTC timestamps and local dates for due dates. Use checked positive quantities on lines and signed changes on movements. Archive master data referenced by history.

| Tables | Essential columns and relationships |
|---|---|
| shops, locations | shops(name, address, phone, currency, timezone, receipt_footer), locations(shop_id, name) |
| users, memberships, sessions | users(login, password_hash, active), memberships(user_id, shop_id, role ADMIN or STAFF), sessions(user_id, expiry, revoked_at) |
| categories, products, variants | categories(parent_id, name), products(category_id, name_bn, name_en, type, brand, details, photo_id), variants(product_id, sku, size, colour, unit_of_measure, tracking_mode, retail_poisha, active) |
| price_history, stock_rules | price_history(variant_id, old_price, new_price, effective_at, actor_id), stock_rules(location_id, variant_id, reorder_level, target_qty) |
| suppliers, purchases, purchase_lines | suppliers(name, phone, address), purchases(supplier_id, location_id, invoice_ref, received_at, entered_by, status, notes, total), purchase_lines(purchase_id, variant_id, qty, unit_cost, allocated_freight) |
| batches, units | batches(purchase_line_id, lot_code, expiry, landed_cost), units(batch_id, short_code, serial, condition, status, location_id, warranty_end) |
| tags, print_jobs, print_items | tags(token, variant_id, optional unit_id, revoked_at), print_jobs(template, actor_id, printed_at, reason), print_items(job_id, tag_id, printed_price, copies) |
| stock_movements, stock_balances | movements(location_id, batch_id, optional unit_id, bucket, qty_delta, event_id, reason, occurred_at), balances(location_id, batch_id, bucket, qty, version). Ledger is authoritative, balances rebuildable |
| counts, count_lines | counts(location_id, snapshot_at, approved_by, status), count_lines(count_id, batch_id, expected, counted, variance_reason) |
| customers, consents | customers(name, phone_normalized, address, notes, language, credit_limit, archived_at), consents(customer_id, channel, purpose, granted_at, withdrawn_at) |
| sales, sale_lines, sale_allocations | sales(receipt_no, location_id, shift_id, customer_id nullable, cashier_id, sold_at, status, subtotal, discount, tax, net), sale_lines(sale_id, variant_id, sku_snapshot, name_snapshot, qty, unit_price, discount, tax), allocations(sale_line_id, batch_id, optional unit_id, qty, cost_snapshot) |
| returns, return_lines | returns(sale_id, approved_by, reason, status, total), return_lines(return_id, sale_allocation_id, qty, disposition, refund_value) |
| supplier_returns, supplier_return_lines | header(purchase_id, approved_by, total), lines(supplier_return_id, batch_id, optional unit_id, qty, credit_value) |
| payments, payment_allocations | payments(direction, method, amount, status, external_ref, shift_id, paid_at, actor_id, reversal_of), allocations(payment_id, sale_id or purchase_id or return_id or supplier_return_id, amount). Exactly one target per allocation |
| plans, installments, installment_payments | plans(sale_id, deposit, start_date, status), installments(plan_id, sequence, due_date, amount), installment_payments(installment_id, payment_allocation_id, amount) |
| shifts, cash_entries, expenses | shifts(location_id, cashier_id, opened_at, opening_float, closed_at, counted_cash, variance), cash_entries(shift_id, payment_id or expense_id, signed_amount, reason), expenses(category, amount, method, date, approved_by) |
| promotions, promotion_targets, coupons, redemptions | promotions(kind, value, starts_at, ends_at, min_spend, cap, priority), targets(promotion_id, category_id or variant_id or batch_id), coupons(promotion_id, code, usage_limit, per_customer_limit), redemptions(coupon_id, sale_id, customer_id, discount) |
| events, audit_log, requests, attachments, jobs | events(type, source document FK, actor_id), audit_log(actor_id, action, entity, record_id, redacted_changes, time), requests(shop_id, key, payload_hash, result_id), attachments(storage_key, mime, size, owner), jobs(kind, run_at, attempts, status) |

Use explicit document foreign keys for movement events with exactly one source. Enforce unique shop SKU, receipt number, tag token, short code, coupon code and request key. Enforce one active tag per tracked unit, one balance per location/batch/bucket and one active plan per sale. Index normalized phone, product/category, sale date, movement batch/time, due date and payment reference. Match external references by provider and merchant account. Make customer phone searchable without forcing uniqueness.

**Relationship example** — a supplier has many purchases. Each purchase has multiple lines and each line can create several batches. A sale has many lines. Allocations connect lines to batches or unique units, so a single sale can use stock received at different costs. One payment may settle several invoices and one invoice may receive several payments. Installment links break down those same allocations without adding income again.

## 8. Posting rules and payments

1. Submit the cart with a unique request key. Check login, role, shop, open shift, current prices, customer and promotion eligibility. Reject changed prices for review. A repeated identical request returns the original receipt. Reject key reuse with a changed payload.
2. Within one database transaction lock affected stock and coupon rows in consistent order. Validate quantities, unit availability and redemption limits. For bulk goods use oldest receipts first, or earliest valid expiry for dated goods. Allocate actual costs.
3. Calculate line discounts and any configured tax on the server. Distribute rounding differences deterministically. Save immutable sale snapshots, allocations, stock deductions, coupon use, payment, cash entry and audit event together. Roll back on failure. Print or notify only after commit. A printer failure allows a reprint.
4. Drafts may be edited. Posted transactions require linked reversals or returns with reasons. Keep sale state separate from payment state (unpaid, partial, paid, refunded). Never delete posted history. Exchange through a linked return and new sale.
5. Limit returns to unreturned quantities and original net amounts after discounts. Credit unpaid balances first and refund any excess actually owed. For installment returns adjust remaining schedules with history. Never mark quarantined goods available until inspected.

**Cash** — require tendered amount, show change, store net retained. Expected closing cash = opening float + cash receipts including collections + other cash in − cash refunds − cash expenses − supplier cash payments − withdrawals. Sum signed drawer entries once. Record actual count, variance, reason and approval. Exclude wallet and bank payments.

**Credit** — outstanding = invoice net − approved return credits − confirmed receipts + confirmed refunds, accounting for reversals once. Require admin approval for a new credit sale, customer limit and due dates. Deposit plus scheduled amounts must equal original invoice net. Put rounding remainder in the last installment. Apply collections to oldest unpaid installment first, allow partial and early payments, issue a receipt and show the next due date. Flag overdue unpaid portions after the local due date. Require explicit approval for rescheduling or write-offs. Keep supplier payables separate using purchases less supplier credits and net payments.

**Bangladesh payment options** — start with cash. Later record bKash, Nagad, Rocket, bank or card as separate tenders with reference, amount, verifier and settlement status. Staff confirm receipt in the merchant account before marking manual payments paid. A screenshot alone is insufficient. For automation, confirm merchant eligibility, fees and provider terms before choosing an integration. Create pending attempts, verify provider confirmation server-side, check amount and order, deduplicate notifications, reconcile settlements and fees daily. Never collect customer PINs or OTPs. Reserve stock with expiry for pending online checkout and send late confirmations to reconciliation if stock was released.

**Local configuration** — display ৳, store BDT, use Asia/Dhaka reporting cutoffs, support Bengali digits in input and Unicode search. Configure shop address, receipt sequence, return terms and optional tax fields. Before live invoicing, have a Bangladesh accountant confirm applicable VAT, invoice format, retention and any financing requirements. No tax rate or financing charge is assumed.

## 9. Analytics, clearance and customer follow-up

| View | Calculation or action |
|---|---|
| Today | Net sales after returns by sale/return date, receipts by payment date, cash on hand and open dues shown separately |
| Profit | Net merchandise sales excluding tax less allocated cost of goods sold, reversing returned costs and showing damage losses separately. Restrict to admin |
| Stock | Saleable units less active reservations. Alert when available ≤ reorder level. Suggested order = max(0, target − available − confirmed inbound). Suppress repeats until replenished |
| Trends | Daily sales line, category bars, payment mix, top SKUs by quantity and margin, date filters and drill-down to receipts |
| Aging | Remaining quantity and cost by receipt age, last sold date, items never sold, expiry warnings. Start with adjustable 30/60/90-day bands |
| Collections | Current, 1–30, 31–60, 61–90 and 91+ days overdue by unpaid due date, customer statement and printable collection list |
| Customers | Repeat buyers, last visit and opted-in follow-up list. Keep anonymous sales out of customer counts |

**Clearance flow** — select old batches or individual items, preview stock, current price, proposed discount, margin and expiry date. Admin approves a time-limited offer and prints replacement labels. Apply only to eligible stock. Block expired or damaged goods. End automatically at expiry or sellout and queue normal labels for leftovers.

**Coupon rules** — fixed BDT or percentage, eligible products/categories, minimum eligible spend, cap, date window, total and per-customer limits. Default to one best eligible offer without stacking. Require a customer for customer-limited codes. Prevent negative totals, flag below-cost prices for admin and record the applied discount per line. Restore a coupon on a full void only by defined policy. Test two counters claiming the last use.

## 10. API and project layout

All routes below use /api/v1. Use paginated searches, Java request and response DTOs with TypeScript types generated from OpenAPI, consistent validation errors and request IDs. Return 403 for denied actions and 409 for stale prices, insufficient stock or conflicting submissions. Keep sensitive fields out of logs.

| Area | Representative endpoints |
|---|---|
| Identity | Spring form POST /login and POST /logout outside API prefix, GET /session, POST /password, GET and POST /team, PATCH /team/{login}, GET /team/events |
| Catalogue | GET /variants?q=, POST /products, PATCH /prices/{sku}, GET /prices/{sku}, GET /tags/{token}, POST /print-jobs/{sku} |
| Inventory | POST /purchases, POST /purchases/{id}/post, GET /stock, POST /counts/{id}/approve, POST /supplier-returns |
| Counter | POST /sales/quote, POST /sales, GET /sales/{id}/receipt, POST /returns, POST /shifts/open, POST /shifts/{id}/close |
| CRM and finance | POST /customers/lookup, POST /customers, GET /customers/{id}/sales, GET /customers/{id}/statement, POST /payments, POST /plans, POST /payments/{id}/reverse |
| Growth | POST /promotions, POST /coupons/validate, GET /reports/sales, GET /reports/low-stock, GET /reports/aging, POST /webhooks/{provider} |

### Proposed repository

| Path | Purpose |
|---|---|
| Dokan_Ghor_PLAN.md, docs/decisions/*.md | Master plan and dated decisions |
| package.json, pnpm-workspace.yaml, pnpm-lock.yaml, tsconfig.json | Workspace scripts, shared TypeScript settings and reproducible dependencies |
| apps/web/src/features/* | React .tsx screens for stock, POS, CRM, reports and admin, .ts hooks, .css styles |
| apps/web/public/ | manifest.webmanifest, app icons, fonts, locales/bn.json and en.json |
| apps/web/src/sw.ts | Static cache and controlled update prompt outside active checkout |
| apps/api/pom.xml, mvnw, mvnw.cmd | Maven Wrapper and dependencies for Spring Web, Security, Validation, JPA, PostgreSQL JDBC, Flyway with PostgreSQL support, springdoc and Actuator |
| apps/api/src/main/java/bd/dokan_ghor/ | DokanGhor.java and feature packages for identity, inventory, purchasing, sales, customers, payments, reporting and jobs. Each owns controllers, DTOs, services, entities and repositories |
| apps/api/src/main/resources/ | application.yml and profile configuration. Set Hibernate ddl-auto to validate and disable open-in-view |
| apps/api/src/test/java/ | JUnit, Spring Boot Test, MockMvc and Testcontainers with PostgreSQL for migrations, rollback, role checks and concurrent checkout |
| packages/contracts/, packages/printing/ | API schemas, money helpers, QR and receipt templates |
| apps/api/src/main/resources/db/migration/ | Flyway scripts such as V1__identity.sql and V2__inventory.sql. Add new scripts for changes and keep demo fixtures separate |
| apps/mobile/ | Later capacitor.config.ts and Android project with .kt, .xml and Gradle files |
| tests/, fixtures/ | Unit and integration .test.ts, browser .spec.ts and sample .csv |
| infra/, scripts/ | Dockerfile, compose.yaml, reverse proxy config, backup and restore scripts |
| .env.example, .gitignore, .github/workflows/ci.yml | Placeholder settings, excluded secrets and CI checks |

### Setup sequence for implementation

1. Install Git, JDK 21, PostgreSQL and Docker for integration tests. Use Node.js LTS and pnpm for frontend tooling only. Select a compatible maintained Spring Boot release and commit the Maven Wrapper. Pin versions in the repository. Initialize a private Git project and workspace. Add lint, type check, test and build scripts.
2. Create separate development, test and production databases. Configure SPRING_DATASOURCE_URL (JDBC), SPRING_DATASOURCE_USERNAME, SPRING_DATASOURCE_PASSWORD, APP_ORIGIN, STORAGE_PATH, SHOP_TIMEZONE and backup destination outside version control. Separate application and migration permissions.
3. Define migrations in dependency order — identity and shops, catalogue, purchases and inventory, customers and sales, payments and shifts, returns, then optional modules. Seed demo records only in development. Create the first admin through a one-time setup flow.
4. After scaffolding, run ./mvnw.cmd verify and ./mvnw.cmd spring-boot:run from apps/api on Windows. Use ./mvnw on Linux. Let Flyway migrate on local startup and load synthetic data only in a development profile. In production use a dedicated Flyway migration step before starting the restricted application. From the workspace root run pnpm install, pnpm dev, pnpm test and pnpm build for the client.
5. Import UTF-8 CSV using sku, name_bn, name_en, category, variant, supplier, received_date, quantity, unit_cost_bdt, retail_bdt, reorder_level and tracking_mode. Preview invalid rows, duplicate SKUs and totals. Give each import a unique batch ID. Post opening stock once without creating fictitious supplier debt. Record opening dues separately.
6. Deploy staging under HTTPS. Test camera permissions on the shop phone, install from the browser, sign into both devices and print sample labels. Check actual printer compatibility before purchasing hardware. Browser printing may require a system dialog or printer app.
7. Back up before production migrations. Use additive changes first, validate totals, release compatible clients, then retire old fields later. Keep previous app builds and a tested recovery procedure.

## 11. Operating costs, protection and acceptance

**Cost strategy** — use the existing phone and computer, open-source software, ordinary sheet printing and manual payments first. Budget separately for domain renewal, app/database hosting, off-site backup storage, internet fallback, paper and labels. A single small server minimizes initial services but requires patching and has a single failure point. Choose a managed database if maintenance capacity is limited. Add SMS, gateway fees, dedicated printers and Android distribution only after quoting actual volumes. No vendor pricing assumed.

**Controls** — hash passwords with Argon2id, use secure HTTP-only session cookies, CSRF checks, login throttling, admin MFA, session expiry and revocation. Validate uploads, keep invoices private, limit exports, log approvals and avoid storing unnecessary personal data. Define retention and deletion procedures for customer details separately from transaction history. Restrict backup access and keep recovery keys separate.

**Continuity** — encrypted nightly database and attachment backups off-site, suggested 7 daily and 4 weekly copies, monthly restore into an isolated test database. A nightly backup alone risks up to one day of entries. For live sales target recovery within four hours and at most 15 minutes of lost transactions using continuous database archiving or managed recovery. Test that target before relying on it. Monitor failed backups, disk space, API errors and job failures. Reconcile sales, stock, payments and drawer totals after restoration.

### Pilot checklist

- [ ] Staff cannot obtain costs, export all customers or change prices through direct API requests.
- [ ] Two devices sell the same final unit simultaneously. Exactly one sale posts. A retry after lost connectivity creates no duplicate receipt or payment.
- [ ] A damaged QR can be typed or reprinted. An unknown or revoked code cannot be sold. Old tags trigger price review.
- [ ] Cash, change, partial returns, damaged goods and drawer variance reconcile to the worked example.
- [ ] Bangla names print correctly and local phone searches find the same +880 record.
- [ ] Duplicate imports, expired offers, exhausted coupons, duplicate wallet references and overpayments are handled explicitly in their respective releases.
- [ ] Stock ledger equals balances, unit counts match physical inventory and a restored database reproduces the reports.

## 12. Next decision record

Before coding, confirm the shop name and sample products, whether each physical piece needs a tag, label dimensions and printer model, whether sales must continue without internet, staff authority for receiving goods and whether a separate APK is mandatory. Proposed first implementation is one complete flow from receipt to QR to live price lookup on both devices. Add checkout immediately after that test passes.

**Change log**

- 12 December 2026 - 0.9 supplier ledger and expense reversals (V8), 1.0 release candidate (V9). One locked drawer per Dhaka day. Preserve receipts and record exchanges as links. Payment entries use unique supplier references and do not change drawer totals. Validate upgrades, real device behavior and restore totals before sign-off. See STATUS.md for verification results.

- 12 December 2026 - Added read-only admin purchase history and invoice grouping tests. Existing receipts remain the source. Verify against PostgreSQL before acceptance.

- 12 December 2026 - Added PostgreSQL tests for competing cashiers and simultaneous retries. Both check a single stock deduction. Pending Maven and Docker execution.

- 12 December 2026 - Pilot 0.8.1 aligns builds and adds automated verification. No schema or checkout changes. Confirm CI passes before the two-device trial.

- v1.8 — GET /analytics and POST /analytics/expenses are admin-only. V7 records out-of-drawer expenses and indexes sales dates. Date ranges include both Dhaka dates, up to 366 days. Stock valuation and low-stock alerts show current availability. Expense reversal and external alerts remain pending.
- v1.7 — Admin cash refunds by receipt and physical unit. Restock or hold damaged goods. A returned unit can be sold again without changing the original receipt. Daily net cash, merchandise gross profit and count snapshots cover one shop drawer. Dedicated exchange links, expenses, split payments and shift close are pending.
- v1.6 — Pilot 0.6 adds customer name and normalized Bangladesh mobile, optional links on cash sales and the last 30 purchases for admins. Walk-ins remain anonymous. Duplicate names on the same number require review. No marketing or credit is enabled.
- v1.5 — Interface pass for the cash pilot. Prioritize order total, stock visibility, exact payment, keyboard focus, narrow-screen layouts and separate print styles. Test the standalone sample and the authenticated client separately.
- v1.4 — Cash checkout pilot uses GET and POST /api/v1/sales, cash_sales and sale_items. Tender and change are stored or derived on the sale. General payments, shifts, customer links and returns remain future migrations. Full-stack validation remains open.
- v1.3.1 — Root npm run dev serves the standalone sample on port 5173. Use npm run web:dev for React with the running backend.
- v1.3 — Pilot 0.3 adds Flyway V3 shop_users and account_events. A single seeded admin creates named staff with optional print permission. Changes to access or passwords invalidate old sessions on the next request. The account log tracks changes, not login attempts. Recovery, audit expansion and integration verification remain pending.
- v1.2 — Pilot 0.2 adds price revisions, reasoned admin changes and a print request log. Flyway V2 preserves existing stock. A stale revision blocks a price save or print request. Physical label confirmation and persistent individual accounts remain pending. Test the release against PostgreSQL before sign-off.
- v1.1 adopts Java Spring Boot and PostgreSQL by owner decision. Maven, JPA, Flyway and JUnit are proposed implementation choices. v1.0 captures the initial request and proposed defaults. Future revisions should preserve approved decisions, list open questions and update the release checklist alongside implementation.

