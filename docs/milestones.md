# Dokan Ghor delivery plan

**Baseline · 2.4.0-rc.1 with V14 and V15**  
**Next decision · Can one shop trade for a day and recover its records?**

Use [setup](../START_HERE.md) for installation, [master plan](../Dokan_Ghor_PLAN.md) for architecture, [database diagrams](database.md) for relationships and [API map](api-map.md) for permissions.

The [editable tracker](milestones.csv) lists 72 tasks. Its dependencies show a conservative delivery order for one team. Research and design can overlap. Owners are suggested roles. P0 blocks the pilot, P1 covers core operations, P2 expands workflows and P3 requires a separate business decision. Skip optional expansion if the shop does not need it.

For each task, assign one person, work on a test copy, record the build, test result and evidence in the CSV, then update this checklist. A local pass still needs confirmation on the target device. Keep personal records and passwords out of evidence. If a release fails, stop writes, preserve the failed copy and recover the previous matching application and database together.

## 2.5 · Pilot and recovery (P0)

| ID | Role | Work | Pass condition | Status |
|---|---|---|---|---|
| M25-01 | QA | **Freeze baseline** — Rebuild both React apps and the JAR | Both entry routes load and zero HTML files remain | Verified locally |
| M25-02 | Backend | **Protect transactions** — Test competing checkouts, order holds and refunds | A piece sells once and retries return the same receipt | Verified locally |
| M25-03 | Operations | **Install Windows pilot** — Start a fresh app with a dedicated database role | V15 applies, login loads and the shop reopens after restart | Verified locally |
| M25-04 | Operations | **Restore a clean backup** — Restore a clean pilot snapshot into an isolated cluster | All migrations and the owner account survive | Verified locally |
| M25-05 | QA | **Upgrade a V13 shop** — Seed two competing orders, returns and paid salary | Allocation respects placement order, balances survive and old payroll stays unposted | Verified locally |
| M25-06 | Backend | **Reconcile stock metrics** — Show free, held and owned counts separately | Two units with one hold show one free, two owned and full cost | Verified locally |
| M25-07 | QA | **Walk through every page** — Record desktop, phone and permission results | All 18 management destinations, login and shop have a pass or tracked defect | In progress |
| M25-08 | Owner | **Prove real devices** — Scan, print, reprice and rescan three pieces | Android camera, thermal receipt and printed labels match physical items | Planned |
| M25-09 | Finance | **Close a day** — Compare counter sale, COD fee, refund, advance and payout | Independent register agrees to the poisha with no unexplained variance | Verified locally (synthetic register) |
| M25-10 | Operations | **Restore a trading day** — Restore a populated dump on another host | Match stock, customer, photos, reservations, payroll and receipts with source totals | [Local snapshot passed](recovery-check.md), cross-host dump pending |
| M25-11 | Maintainer | **Publish a candidate** — Resolve GitHub access and build a clean checkout | Reviewed commit, clean CI, package version and checksum agree | Planned |
| M25-12 | Owner | **Sign off on pilot** — Run parallel records for five trading days | Daily totals match and all critical defects are closed | Planned |

## 2.6 · Backend foundation (P1)

| ID | Role | Work | Pass condition | Status |
|---|---|---|---|---|
| M26-01 | Backend | **Inventory read boundary** — Move stock queries behind a DAO and service | Existing clients return identical public fields | Planned |
| M26-02 | Backend | **Receipt boundary** — Move purchase validation and pricing together | A rejected receipt leaves no stock or price change | Planned |
| M26-03 | Backend | **Reservation boundary** — Extract claim, release and settlement services | Parallel sale and web claim cannot share a piece | Planned |
| M26-04 | Backend | **Refund and pay boundaries** — Extract return and payroll transactions | Retry cannot double-refund or double-post salary | Planned |
| M26-05 | Backend | **API contract** — Document DTOs, errors and paging for all handlers | Contract tests cover status, redaction and invalid input | Planned |
| M26-06 | Backend | **Audit trail** — Record actor, action, time, request ID and object ID | Sensitive actions trace back to a user without exposing secrets | Planned |
| M26-07 | Operations | **Monitoring and jobs** — Add readiness, slow-query metrics and retry limits | Simulated dependency failure alerts and recovers without duplicate effects | Planned |
| M26-08 | QA | **Load and architecture gate** — Exercise ten staff sessions and enforce DAO-only SQL | Proposed p95 search under 500 ms, checkout under two seconds and zero duplicate sales | Planned |

## 2.7 · Access and privacy (P1)

| ID | Role | Work | Pass condition | Status |
|---|---|---|---|---|
| M27-01 | Security | **Define permissions** — Map owner, manager, seller, storekeeper and accountant | Every endpoint has allow and deny tests | Planned |
| M27-02 | Security | **Protect sign-in** — Add throttling, owner MFA and recovery | Recovery invalidates old sessions and is audited | Planned |
| M27-03 | Security | **Control sessions** — List sessions and allow remote revocation | Disabled user loses access on next request | Planned |
| M27-04 | Owner | **Approve exceptions** — Set limits for refunds, discounts and corrections | Above-limit operations need independent authorization | Planned |
| M27-05 | Operations | **Protect records** — Set export retention, secret rotation and encrypted backup policies | Expired export disappears and recovery keys work in a drill | Planned |
| M27-06 | QA | **Public access gate** — Review dependencies and test guest isolation | No unresolved high-impact findings before public exposure | Planned |

## 3.0 · Accounting (P1)

| ID | Role | Work | Pass condition | Status |
|---|---|---|---|---|
| M30-01 | Finance | **Define accounts** — Map cash, bank, inventory, delivery, payroll and liabilities | Accountant approves opening balances and tax assumptions | Planned |
| M30-02 | Backend | **Build journals** — Add accounts, journal lines, source IDs and reversals | Unbalanced and repeated postings fail safely | Planned |
| M30-03 | Backend | **Post sales and refunds** — Link receipts, fees, cost and damage to journal entries | Worked return restores the correct cash and inventory | Planned |
| M30-04 | Finance | **Supplier and customer balances** — Post bills, credit, partial settlements and aging | Subledgers match control accounts | Planned |
| M30-05 | Finance | **Payroll and advances** — Reconcile advance payments with salary expense | An advance and final payment appear exactly once | Planned |
| M30-06 | Finance | **Close a period** — Produce trial balance, P&L, balance sheet and cash flow | Statements reconcile and closed periods reject edits | Planned |

## 3.1 · Clothing and supply (P1)

| ID | Role | Work | Pass condition | Status |
|---|---|---|---|---|
| M31-01 | Inventory | **Group SKUs** — Map colours and sizes to parent styles | Existing QR labels and sale history still resolve | In progress |
| M31-02 | Inventory | **Add product galleries** — Store ordered media with publishing rules | Only published photos appear to shoppers | Planned |
| M31-03 | Inventory | **Purchase orders** — Track part receipts, invoices and landed costs | Allocated cost equals invoice and freight total | Planned |
| M31-04 | Inventory | **Physical counts** — Approve count differences, damage and write-offs | Every adjustment records reason, actor and before/after balance | Planned |
| M31-05 | Inventory | **Bulk operations** — Validate import rows and preview reorder suggestions | Bad imports identify rows and leave stock unchanged | Planned |

## 3.2 · Point of sale (P1)

| ID | Role | Work | Pass condition | Status |
|---|---|---|---|---|
| M32-01 | Finance | **Define tenders** — Separate cash, bank, card and mobile payments | Drawer excludes all noncash amounts | Planned |
| M32-02 | Backend | **Allocate payments** — Support split, partial and credit settlements | Paid plus outstanding equals invoice total | Planned |
| M32-03 | Owner | **Control promotions** — Add coupon rules and discount approvals | Expired codes and excessive discounts are rejected | Planned |
| M32-04 | Frontend | **Improve cashier workflow** — Hold carts and generate PDF and thermal receipts | Two carts resume independently and totals match print | Planned |
| M32-05 | QA | **Reconcile exchanges** — Reverse by tender and close each till | Partial refunds and exchanges balance per register | Planned |
| M32-06 | Owner | **Decide offline policy** — Specify conflict handling before enabling offline writes | Disconnected devices cannot silently oversell stock | Planned |

## 3.3 · Customer relationships (P2)

| ID | Role | Work | Pass condition | Status |
|---|---|---|---|---|
| M33-01 | CRM | **Resolve duplicates** — Review matches and merge with history | All linked receipts and opt-outs survive a merge | Planned |
| M33-02 | CRM | **Record consent** — Track purpose, channel and withdrawal | Opted-out recipients are excluded from queued campaigns | Planned |
| M33-03 | CRM | **Loyalty ledger** — Earn and reverse points on eligible sales | Returns remove the original points exactly once | Planned |
| M33-04 | CRM | **Segments and retention** — Show spend, frequency, preferences and inactivity | Owner can reconcile a sample segment with receipt history | Planned |

## 3.4 · Online commerce (P2)

| ID | Role | Work | Pass condition | Status |
|---|---|---|---|---|
| M34-01 | Frontend | **Build product pages** — Connect gallery, variant selectors and wishlist | Unpublished or unavailable variants cannot be ordered | Planned |
| M34-02 | Owner | **Set delivery terms** — Agree zones, fees, refund and hold deadlines | Buyer sees the total before confirming | Planned |
| M34-03 | Backend | **Expire reservations** — Add timed release and notification workflow | Expiry racing payment produces a single valid final state | Planned |
| M34-04 | Backend | **Payment sandbox** — Handle provider events and reconciliation | Invalid or repeated events cannot create paid sales | Planned |
| M34-05 | Operations | **Courier sandbox** — Map dispatch, tracking, failed delivery and COD remittance | Shipment, return and courier settlement reconcile | Planned |
| M34-06 | QA | **Shopper launch gate** — Test accounts, guest checkout and tracking isolation | Customers see only their own information | Planned |

## 3.5 · Design system (P2)

| ID | Role | Work | Pass condition | Status |
|---|---|---|---|---|
| M35-01 | Design | **Standardize components** — Unify fields, tables, dialogs and empty states | All management screens use shared tokens | Planned |
| M35-02 | Frontend | **Client branding** — Save approved themes per business | Brand changes sync across devices without affecting another shop | Planned |
| M35-03 | Design | **Keyboard and mobile QA** — Check focus, contrast, navigation and zoom | Checkout works keyboard-only and at 360, 768 and 1440 px | Planned |
| M35-04 | Frontend | **Localization** — Add Bengali and English labels and printing | Bengali names survive receipts and CSV round trips | Planned |

## 4.0 · Branches and cloud (P2)

| ID | Role | Work | Pass condition | Status |
|---|---|---|---|---|
| M40-01 | Backend | **Define branch scope** — Assign staff, registers and warehouse rights | Wrong-branch reads, writes and exports fail | Planned |
| M40-02 | Inventory | **Transfer units** — Track dispatch, transit and receipt | Each piece occupies exactly one location | Planned |
| M40-03 | Finance | **Consolidate branches** — Aggregate sales, costs and till close | Branch sums equal company totals | Planned |
| M40-04 | Operations | **Stage cloud hosting** — Verify HTTPS, monitoring, deployment and rollback | Staging passes login, sale, rollback and alert tests | Planned |
| M40-05 | Operations | **Disaster recovery** — Implement off-site recovery with approved targets | Proposed maximum loss 15 minutes and restore within four hours proven in a drill | Planned |

## 4.5 · Business intelligence (P3)

| ID | Role | Work | Pass condition | Status |
|---|---|---|---|---|
| M45-01 | Data | **Validate history** — Check missing periods, stockouts and returns | Training inputs reconcile to approved sales reports | Planned |
| M45-02 | Data | **Forecast demand** — Compare SKU forecasts with a simple baseline | Unseen-period results and uncertainty are published | Planned |
| M45-03 | Owner | **Review recommendations** — Explain slow stock, reorder and anomaly suggestions | Each suggestion links to authorized evidence and requires review | Planned |
| M45-04 | Security | **Report assistant** — Restrict questions to role-scoped metrics | Answers cite matching totals and cannot mutate finances | Planned |

## 5.0 · Commercial SaaS (P3)

| ID | Role | Work | Pass condition | Status |
|---|---|---|---|---|
| M50-01 | Backend | **Isolate businesses** — Scope keys, storage, caches and jobs by tenant | Two test businesses cannot access each other by any route | Planned |
| M50-02 | Product | **Onboard clients** — Provision a trial with starter settings and quotas | Trial data and permissions are isolated | Planned |
| M50-03 | Finance | **Subscription billing** — Test renewal, retries, downgrade and cancellation | Duplicate callbacks never produce duplicate charges | Planned |
| M50-04 | Support | **Manage support access** — Audit time-limited support sessions and exports | Access expires and each support action is traceable | Planned |
| M50-05 | Operations | **Offboard and restore** — Export one tenant and rehearse isolated recovery | Restore or deletion policy does not affect another tenant | Planned |
| M50-06 | Owner | **Commercial release decision** — Review support capacity, terms, pricing and reliability | Owner approves a costed pilot with documented service commitments | Planned |
