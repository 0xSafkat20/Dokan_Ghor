# Dokan_Ghor 2.4 release candidate

Open **Attendance & pay** from the dashboard or Account menu. The upgrade adds migration V13 on startup. Back up PostgreSQL before upgrading a working shop. Use one application instance per shop. Keep the existing database and credentials. The ZIP includes the compiled app and sources, with no shop data.

## Owner workflow

1. Create employee logins in Team. Under Reports > Employees open each employee, enter emergency contact and optional Dhaka shift start, and save. Set monthly salary, target and commission for each month separately.
2. Review the calendar, attendance CSV and leave queue. Approval marks every requested calendar day as leave. Dates already recorded cannot be overwritten by an approval. Pending requests appear across months. Decline conflicting requests and have staff resubmit valid dates.
3. Review the monthly pay calculation. Net pay equals base salary plus commission and bonus less advance and deduction. Commission applies to positive net merchandise sales after returns, excluding delivery fees. Record the total advance already paid for that month. Advances do not roll forward. Attendance never deducts money automatically.
4. Once the month has ended in Dhaka, record a completed payment. This freezes amounts and monthly terms. It does not send money, calculate taxes or create accounting entries. Review carefully before confirming.

## Employee workflow

Check in once per day and check out from the same page. The shift start minute is inclusive. With no schedule, check-ins are not marked late. Employees can request leave, view their own history and download saved salary statements as text files. Current month amounts are estimates.

## Next milestone

2.5 adds clothing variants, size and colour stock, product photos and advanced inventory controls.

# Dokan_Ghor | E-commerce and employee sales plan

### 2.2 pilot - 13 December 2026

Owners can maintain staff photos, monthly compensation, sales targets and daily attendance including leave. Commission estimates use positive monthly merchandise sales after refunds. Delivery fees contribute to cash collected separately. Customer records include email, address and purchase segments. Sales capture channel and notes. Reports support CSV downloads.

Next, verify permissions with two sellers and an owner, reconcile drawer totals after a refund, and test exports on a restored database. Then build leave requests and approvals, payroll review and delivery tracking.

### 2.1 core update · 13 December 2026

The dashboard uses the signed-in account. Owners see all sellers, open orders, active staff and customer counts. Staff see their own profile, receipts and month-to-date totals. A refund belongs to the original seller on its Dhaka refund date. Recent receipts show the original amounts. Online requests enter sales only after payment.

V11 preserves existing permissions by default. Under Team, the owner can revoke checkout and customer entry together, online orders separately, and label printing separately. Order access requires checkout. Any change invalidates prior sessions. Admins can return a claimed order to the open queue after confirming handover. Account administration, reports, pricing, returns and profile changes remain owner-only. Customer order tracking and dispatch remain future work.

Historical baseline 2.0 · 12 December 2026 · Bangladesh · Single shop, one shared inventory

## What the owner should be able to do

At the end of each month the owner should be able to answer three questions from one dashboard. Who made each sale? Which customers bought or returned items? How much did each employee contribute after refunds? The store should also accept orders directly from customers while staff continue to record counter sales.

The first release is designed for an owner and 6–10 employees. The authenticated React application, Spring Boot API and PostgreSQL database are the system of record. The standalone previews are for sample data only. The prior retail plan is preserved in docs/retail-plan-v1.8.md.

## 1. Roles and routines

| Person | What they can do | What stays restricted |
|---|---|---|
| Owner / admin | Create and disable accounts, edit staff profiles, open and close the drawer, publish products, manage inventory, inspect sales and download reports | No access to readable passwords |
| Employee | Sign in individually, find or create a customer, record cash sales, claim web requests, view personal recent sales | No staff directory, bulk customer list, owner reports, price changes or refunds |
| Guest shopper | Browse published stock, search, add to bag and submit a delivery request | No employee records, internal stock codes, purchase costs or private order list |

### Onboarding and changes

1. In Team, create a unique login with a strong initial password. Give printing rights only where needed. Use a separate account for every seller.
2. In Reports → Employees, expand the person and save full name, Bangladesh phone number, address, email, designation and joining date. The employee ID is permanent. Existing accounts initially show the login until a profile is filled in.
3. Staff sign in at /login. Use Password to replace the initial credential. The owner can revoke sessions or disable a departing employee while preserving receipt history.
4. Future custom fields should have an explicit purpose, access policy and retention period. Do not collect identity scans, banking credentials or unrelated private information by default.

### Counter sales

Open the daily drawer under Returns. The employee looks up a customer by phone or creates one, selects the customer at checkout, scans units, confirms cash and issues a receipt. Walk-ins can remain anonymous. The server takes the cashier identity from the session. A staff member cannot credit a posted sale to someone else by changing a form field.

Staff update their records by posting sales and progressing orders. Posted receipts stay intact. An admin corrects a wrong sale by recording a return and, when appropriate, a replacement sale. A later phase adds a correction-request queue with reasons and approvals.

### Online sales

1. The owner publishes individual products in Inventory. Existing products start hidden. A guest visits /store.html and sees only published items with available stock.
2. The guest enters a name, phone and delivery address and sends a cash-on-delivery request. The storefront displays a reference. No cash or revenue is recorded at this point.
3. One employee claims the request under Orders. Only the assignee and owner can see the full contact details. Confirm the available pieces, address and delivery terms with the customer before dispatch.
4. When cash is received, the assignee enters the individual unit numbers. The backend checks SKU, quantity, current price, availability and drawer state. A successful transaction links the customer, receipt and online order and deducts stock once.
5. Cancel unfulfilled requests with no sales impact. Stock is not reserved. If price or stock has changed, contact the buyer and replace the request. Delivery charges are agreed separately and excluded from merchandise totals.

| Order state | Allowed next step | Sales impact |
|---|---|---|
| New | Claim or admin cancellation | None |
| Confirmed | Assigned employee records payment or cancels, owner may cancel | None until payment |
| Paid | Use the receipt return workflow | Positive sale, later refunds recorded separately |
| Cancelled | New request if the buyer wants to reorder | None |

## 2. Owner reports and CSV files

Choose a calendar month under Reports. The period starts at midnight on the first day in Asia/Dhaka and ends just before midnight starting the following month. Amounts are stored in poisha and exported in BDT. Each download contains the selected report and month. CSV is UTF-8 with a byte order mark for Bangla text. Import phone numbers as text. The exporter quotes fields and protects formula-like values.

| Report | Row definition | Important fields |
|---|---|---|
| Employees | One current profile per staff login, including disabled staff and zero sales | Employee ID, full name, phone, address, email, designation, joining date, status, receipt count, gross, refunds, net |
| Customers | One registered customer created in the month or linked to a sale or refund that month | ID, name, mobile, registration date, creator, orders, gross, refunds, net |
| Sales | One paid receipt or one refunded line in the period | Dhaka timestamp, receipt number, cashier, processor, POS or online, customer, gross, refund, net |

Select View sales under an employee to inspect or export that person's activity. The original cashier receives sales credit. Refunds reduce that cashier's net sales on the refund date, and the processor column identifies who handled the refund. Employee contact details reflect the current profile, not an archived monthly address.

**Reconciliation example.** Rafi sells two shirts at BDT 850 each in December. A customer returns one in January. December shows BDT 1,700 gross and net for Rafi. January shows BDT 850 in refunds and a negative BDT 850 net if he makes no other sale. A pending online request adds zero. Store-wide sales include admin sales and walk-ins, so compare like-for-like before reconciling employee and customer totals.

Customer exports exclude anonymous purchases and unpaid guest requests. Delivery addresses are held with individual orders and are not part of bulk customer exports. Keep exported contact lists private. Passwords, hashes, session identifiers and internal cost data never belong in these reports.

## 3. Technical implementation

- Preserve V1–V9 inventory, QR, pricing, supplier, customer, checkout and drawer records. Apply Flyway V10 first to a restored test copy. It adds employee profiles, publication flags, web orders, lines and order events. It backfills employees without rewriting sales.
- The owner routes live under /api/v1/team. Profile revisions prevent stale saves. POST /api/v1/team/listing/{sku} controls public visibility. Reports use /api/v1/team/reports/{kind}?month=YYYY-MM.
- GET and POST /api/v1/store handle the public catalogue and guest requests. Staff process requests under /api/v1/orders. The paid transition reuses transactional cash checkout. Immutable identifiers connect records across modules.
- Keep the storefront separate from the authenticated workspace. Test direct API access as well as visible menu permissions. Keep database backups and CSV files outside public web directories.
- The working assumptions are one BDT currency, one drawer and cash settlement. Payment providers, inventory reservations and courier fees need separate transaction rules.

## 4. Delivery and acceptance

| Stage | Scope | Acceptance condition |
|---|---|---|
| A · Current source | Named sellers, detailed employee records, owner reports, CSV, publication, shopping bag, COD requests and processing | Pass the trial below with synthetic data and a restored PostgreSQL database |
| B · Before public launch | Product photographs, clothing sizes and colours, stock holds with expiry, delivery zones and fees, dispatch status, reassignment, guest abuse controls, privacy notice, export logging and backups | Two buyers competing for the final unit cannot both receive confirmation. Restore inventory and sales successfully. Review public access and personal data retention. |
| C · Payments and fulfilment | Verified payment gateway, bKash/Nagad where supported, courier tracking, settlement and refunds | Duplicate payment notifications cannot double-credit a sale. Reconcile courier collections and fees. |
| D · Owner customisation | Configurable staff permissions, custom fields, performance targets, commissions, offers, consent-based messages and branch reporting | Owner can change settings with an audit trail and historical totals remain reproducible |

### Trial before using real records

- Register two staff accounts. Save one Bangla name and an address containing commas and quotes. Disable one account and verify the next request is rejected. Confirm both remain in the directory.
- Post separate employee sales, a walk-in and a return across month-end. Check detailed receipts, employee totals and the customer's monthly row. Try accessing all three reports as staff and expect denial.
- Publish one item. Verify unpublished and sold-out items stay private. Place a two-item request, race two employees to claim it, try incorrect unit codes, then collect once and retry. Expect one receipt, one stock deduction and one cashier.
- Test a failed payment with the drawer closed. No partial customer, sale or order transition should commit. Verify the next open day can complete the order.
- Inspect exports in Excel with Bangla, commas, quotes, multiline addresses and formula-leading text. Confirm header-only exports for empty customer months. Test Android, desktop, real QR labels, HTTPS and restore drills.
- Before production, establish whether stock should be held at checkout or after phone confirmation, whether employees can request historical edits, and which delivery zones and fees apply. Document approved changes here.

Status is tracked in STATUS.md. A source implementation is not production approval.
