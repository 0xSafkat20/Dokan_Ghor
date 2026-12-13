# Dokan_Ghor 2.4 release candidate

Start with [Windows setup](START_HERE.md), the [small milestones](docs/milestones.md) and the [editable tracker](docs/milestones.csv). The next release is the 2.5 single-shop pilot.

## Review and customize the interface

The shared [JavaScript entry](apps/web/src/boot.js) selects the CRM at `/` or the public shop at `/store`. Vite and Spring generate the browser document in memory. The CRM entry page is [main.js](apps/web/src/main.js). It uses JavaScript with React JSX. The separate storefront starts in [Store.tsx](apps/web/src/Store.tsx).

Run `node Dokan_Ghor_Studio.js` from the review ZIP and open the printed URL or run `npm run ui` for the local React preview. Use sample information only. The demo blocks transaction writes. The packaged JAR uses real backend routes and needs PostgreSQL.

Choose **Appearance** in the sidebar or the sliders button in the header. Set the display name, storefront title, accent, page background, corner radius, spacing and dashboard sections. Save to retain preferences in this browser. Reset restores defaults, then Save confirms. These display settings do not change receipt identity, account rights, shop records or other devices. Choose a dark accent and a light background for contrast.

For a new client, edit the defaults in [Studio.tsx](apps/web/src/Studio.tsx), shared styling in [studio.css](apps/web/src/studio.css), tool groups in [Navigation.tsx](apps/web/src/Navigation.tsx) and charts in [Dashboard.tsx](apps/web/src/Dashboard.tsx). The server login page is separately styled in LoginPage.java. Review desktop, phone and printing after changes.

To rebuild the standalone JavaScript demo, run `npm run web:build`, then `node apps/web/build-review.mjs review-dist` and `node apps/web/offline-review.mjs review-dist Dokan_Ghor_Studio.js`. Keep review files separate from the production web build.

## Project documentation

For a populated snapshot rehearsal, follow the [Windows recovery test](docs/recovery-check.md). Run `powershell.exe -NoProfile -File tests/snapshot-guards.ps1` for offline recovery safeguards. After installing web dependencies, run `node --test apps/web/navigation.test.mjs` to check menu visibility across all 16 permission combinations. These checks complement the device walkthrough and backend authorization tests.

Start with the [master plan](Dokan_Ghor_PLAN.md) for completed features, system architecture, remaining work, and release criteria. The next milestone is the single-shop pilot.

| Reference | Coverage |
|---|---|
| [Database charts and dictionary](docs/database.md) | Tables, relationships, constraints, indexes and migrations through V15 |
| [API and permissions](docs/api-map.md) | HTTP routes, minimum access and implementation files |
| [Previous plan](docs/archive/plan-v2.4.md) | Historical scope before the master plan |

Open the Markdown files in a Mermaid-compatible viewer to see the diagrams. After a schema change, run `node tests/database/document-schema.mjs` with the database test dependencies installed and review the generated changes.

## Clothing inventory and payroll (V15)

Use a separate SKU for each size and colour combination. In **Receive stock**, enter a unit cost and either a retail price or a fixed profit per piece. Fixed profit is optional on each receipt. On restocking it can reprice the entire SKU using the incoming cost. Confirm the price and replace old labels. Prior sales and website quotes keep their recorded prices.

Under **Edit prices**, select a product and expand **Size, colour and product photo**. Save a JPG, PNG or WebP up to 5 MB. Publishing the SKU also publishes its photo. The earlier Datatools backend is preserved under docs/archive and excluded from builds.

New payroll payments post the positive balance after advances and deductions to expenses on the Dhaka payment date. They do not affect the cash drawer. Record advances separately when paid. Do not enter the final balance again. Historical payments are not backfilled. Linked expenses cannot be voided independently.

## Website orders and inventory (V14)

Back up PostgreSQL before starting the updated server. Build the React client before packaging the API so the JAR includes the new order screen.

1. A request records the listed price without holding stock. Claiming the order reserves specific pieces. Use the reserved unit numbers shown in Online orders when packing.
2. The counter, storefront and supplier returns exclude reserved pieces. Inventory valuation still includes them while they belong to the shop.
3. On delivery, enter the physical unit numbers and the delivery fee in BDT. Verify the combined cash amount before recording payment. Later catalog price changes do not alter the requested price.
4. Cancellation or owner release frees the stock. Reservations have no automatic timeout. Review outstanding orders each day.

During upgrade, existing confirmed orders receive stock in placement order where possible. If a confirmed order shows no units, check physical stock and ask the owner to release it before claiming again.

Open **Attendance & pay** from the dashboard or Account menu. The upgrade adds migration V13 on startup. Back up PostgreSQL before upgrading a working shop. Use one application instance per shop. Keep the existing database and credentials. The ZIP includes the compiled app and sources, with no shop data.

## Owner workflow

1. Create employee logins in Team. Under Reports > Employees open each employee, enter emergency contact and optional Dhaka shift start, and save. Set monthly salary, target and commission for each month separately.
2. Review the calendar, attendance CSV and leave queue. Approval marks every requested calendar day as leave. Dates already recorded cannot be overwritten by an approval. Pending requests appear across months. Decline conflicting requests and have staff resubmit valid dates.
3. Review the monthly pay calculation. Net pay equals base salary plus commission and bonus less advance and deduction. Commission applies to positive net merchandise sales after returns, excluding delivery fees. Record the total advance already paid for that month. Advances do not roll forward. Attendance never deducts money automatically.
4. Once the month has ended in Dhaka, record a completed payment. This freezes amounts and monthly terms. It does not send money or calculate taxes. Review carefully before confirming.

## Employee workflow

Check in once per day and check out from the same page. The shift start minute is inclusive. With no schedule, check-ins are not marked late. Employees can request leave, view their own history and download saved salary statements as text files. Current month amounts are estimates.

## Local setup

The real app runs at http://127.0.0.1:5193/login on the original Windows PC. Use npm run resume from this folder on that PC after reboot. Sign in as admin and change the initial password using Password. Team creates seller logins. Reports > Employees stores staff details. Receive stock, open the cash drawer under Returns & drawer, and sign in as a seller to record the first sale. The public storefront is /store. The UI preview on 5192 remains separate.

## Fresh installation

Use Java 21, Node 22.18+ and PostgreSQL. Create an empty database owned by a dedicated account. Set SPRING_DATASOURCE_URL to a JDBC PostgreSQL URL, SPRING_DATASOURCE_USERNAME and SPRING_DATASOURCE_PASSWORD to that account and ADMIN_PASSWORD to a new secret of 12 to 72 UTF-8 bytes with at least 12 characters. Set these in your local process environment. The initial admin password only applies to an empty user table. Remove it from the environment after setup.

The distribution ZIP includes apps/api/target/dokan_ghor.jar with the React build. Run npm run local. To rebuild from source, install Maven 3.9, run npm ci --prefix apps/web and npm run local:build. The app binds to loopback. Use the production deployment guide and verify backups before entering real customer records. Keep local credentials and database files out of source control.

## Integration checks

Run mvn -f apps/api/pom.xml test with Docker or supply DG_TEST_PORT and DG_TEST_PASSWORD for a disposable loopback PostgreSQL cluster with user postgres and database postgres. Each context uses a fresh schema. Discard the test cluster after testing. For HTTP checks, launch a separate instance on port 5194 against a separate empty database. Set DG_CHECK_PASSWORD to that test admin password and run npm run test:live. This writes synthetic sales. Restart the test instance against the same disposable database and run node tests/live.mjs --verify-restart-only to verify the earlier sale without creating another sale.

# Dokan_Ghor UI review

Run `npm ci --prefix apps/web` once, then `npm run ui` and open http://127.0.0.1:5192/. The preview uses sample records and blocks saving. Open All tools on smaller screens. Search for any page, inspect the seven-day sales chart or use the Store link to filter products and edit a bag. Sample unit codes run from 1001 to 1006. Avoid entering real personal data in this preview.

For real transactions and authentication use the full stack below. The separate npm run dev command still launches the standalone cash demo.

# Dokan_Ghor 2.2 pilot

Run the full application on a backup copy first. Startup applies migrations through V12. In owner reports select an employee and month to enter attendance, salary, commission rate and target. Employee exports include compensation and personal details. Restrict access to those files. Customer and sales reports support custom dates up to 366 days.

Use the full stack below for the new dashboards. The standalone npm previews still use sample data and do not run the authenticated dashboards. On a restored copy, apply V12 via normal startup. Log in as owner, open Team and create two test sellers. Verify personal totals, revoke one user's checkout access, and check that the old session expires. Use Orders → Release assignment before handing a claimed order to another seller.

For an isolated migration and reporting test without Docker, run npm ci --prefix tests/database followed by npm test --prefix tests/database. It uses a disposable embedded database. Still run the Spring integration suite on a Java 21 host with Docker before deployment.

# Dokan_Ghor commerce pilot

Read Dokan_Ghor_PLAN.md for the owner workflow and acceptance checklist. New work is in apps/api and apps/web. The root npm demo and react-preview remain separate sample applications. Neither stores business records.

On a test machine with Docker Desktop (Linux containers), run ./start.ps1 in PowerShell from this directory. For a fresh installation use the generated .env credentials privately. For an existing installation preserve the database volume and credentials and restore a backup to an isolated environment first. V10 changes the database. Keep this pilot local until the checks below pass.

- Staff sign in at http://localhost:8080/login. The owner creates accounts in Team, completes profiles in Reports → Employees and approves products in Inventory → Publish.
- Customers open http://localhost:8080/store. Use a separate private browser window for guest testing.
- Staff use Orders to claim requests. An admin opens the drawer before cash collection. Enter the exact physical unit numbers and confirm payment once. Verify the receipt and the Reports → Sales entry.
- Use Reports to select a Dhaka calendar month and download employees, customers or sales. The profiles show today's contact information. Keep exported files private.
- Build separately with npm ci --prefix apps/web and npm run web:build. Run npm test and mvn -f apps/api/pom.xml verify with Java 21 and Docker. The React development server uses port 5174 and proxies the API to 8080.

# Dokan_Ghor 1.0.0-rc.1

This is a release candidate for synthetic trials. The legacy JavaScript demo is independent and does not include the new admin workflows. These steps supersede the historical trial notes below.

### Upgrade and acceptance

1. Back up and restore-test a copy first. Flyway V8 creates supplier profiles using exact receipt names. V9 adds one shop drawer per Dhaka day and exchange links. Schedule the upgrade between business days. Test on a copy before allowing real transactions.
2. Sign in as admin. Open Returns and enter the opening float before checkout or refunds. Close a previous open day first. Closing records the final count and locks that day permanently. Other employees share the shop drawer. Review recent days for variances.
3. Under Suppliers create or update a profile. Receive two products with the same supplier and invoice. Check Purchases and the supplier balance. A purchase of BDT 500, a payment of BDT 200 and a returned unit costing BDT 100 should leave BDT 200 due. Verify historical payments separately. Use a distinct reference per entry and reuse it after a timeout. Overpayments create credit. Only available units can be sent back. Supplier payments and expenses are external to the drawer.
4. Test simultaneous checkout with two sessions. Exactly one sale should succeed for the same piece. For an exchange, refund one line, sell the replacement under the same customer or both as walk-ins, then link the new receipt in Returns. One new receipt per refunded line. The link does not move cash.
5. In Analytics void an expense with a reason and enter its replacement separately. The original stays in the audit trail and stops affecting the original period. Check Excel XML in Excel and Print / Save PDF in the browser.
6. Run npm test, npm run web:install, npm run web:build and mvn -f apps/api/pom.xml verify with Java 21 and Docker running. Test login, staff permissions, printing, camera scanning, Android installation, and restore totals on the target equipment.

### Optional HTTPS and backup configuration

Use a dedicated host with DNS pointing to it and ports 80 and 443 available. Set SHOP_DOMAIN to the bare hostname and BACKUP_DIR to a private absolute directory outside the repository on separate storage. Use the same credentials as the local stack. After validation run docker compose -f compose.yaml -f compose.production.yaml up -d --build. Access via the HTTPS hostname. Secure cookies require HTTPS. Install from the Android browser menu. The app requires connectivity and its worker does not cache business data.

The backup container takes a custom PostgreSQL dump on startup and every 24 hours while running. Monitor backup logs and available space, keep encrypted off-host copies and manage retention. Run ./scripts/verify-restore.ps1 -Dump 'path-to-file.dump' with a trusted V8 or newer dump. It restores into a disposable network-isolated container. Compare stock and gross sales with the source snapshot. Keep credentials separately. No deployment or backup is activated by editing these files.

## Prior pilot notes

A single-shop inventory prototype for local evaluation with synthetic data. Java 21, Spring Boot, PostgreSQL, Flyway, Spring Security, Spring Data JPA for product reads and JDBC for transactional stock posting and reporting. React and TypeScript run in the same origin as the API. No independent Node server is needed at runtime.

## Local npm preview (temporary data)

The npm preview sources are preview/index.mjs, preview/style.css and preview/app.js. Run npm run build to regenerate Dokan_Ghor-Preview.js. In the extracted project root, run npm run dev with Node.js 22.18+ and open http://127.0.0.1:5180/ in your browser. No npm install or Docker is needed for the sample inventory. Stop with Ctrl+C. If PowerShell blocks npm.ps1 use npm.cmd run dev. Run npm run preview:file to start the generated JavaScript demo on localhost. If the port is occupied, use the URL printed in the terminal. The demo supports search, category and low-stock filtering, a cart, cash payment and a printable sample receipt. Reloading clears demo sales.

For the React development UI start the Docker application below first, then run npm run web:install and npm run web:dev at the project root. Open http://127.0.0.1:5174/login to sign in. Vite forwards authentication and API requests to Spring Boot on port 8080. These commands need package registry access for installation. Run npm test for local checks.

## Windows quick start for the full stack

1. Extract the ZIP into a private folder outside shared or synced storage. Start Docker Desktop with Linux containers. The initial build needs internet for Docker images, npm and Maven.
2. In PowerShell in the extracted project folder run `./start.ps1`. It generates random local credentials in .env on first use. Keep .env private. If the script cannot run, create a local .env manually with SHOP_NAME, DB_PASSWORD, and ADMIN_PASSWORD on separate KEY=value lines. Use two distinct random passwords of 24 ASCII letters and digits or more, up to 72 bytes. Run `docker compose up --build -d`.
3. Check `docker compose logs -f app` for successful startup. Open http://localhost:8080 and use username admin with ADMIN_PASSWORD from .env on first boot. Edit SHOP_NAME in .env as UTF-8 and run `docker compose up -d` to change printed branding. Keep DB_PASSWORD unchanged after first database initialization.
4. Stop with `docker compose down`. Keep the database volume and .env. The volume is persistent storage, not a backup.

## Try the first workflow

| Field | Example input |
|---|---|
| SKU / name / category | BAG-BLU / Blue bag / Bags |
| Retail / unit cost | 850 / 600 |
| Quantity / threshold | 10 / 3 |
| Supplier / invoice | Demo / P-17 |
| Received | Today's Dhaka date |

- As admin, open Receive. Post the sample once. Expected output is 10 available units with different QR tokens, each priced at ৳850.00. The label view preselects the new receipt. Print to PDF on A4 at actual size with browser headers disabled. Test one sheet before bulk printing.
- Use Scan to read a printed QR or type the numeric unit code without #. A QR contains a random unit UUID for the in-app scanner. Price lookup leaves stock unchanged.
- Repeating the same supplier, invoice and SKU returns a conflict. The pilot supports one line per SKU per supplier invoice. Check stock after connection errors before entering another reference. Use the existing product dropdown for replenishment.
- Create a personal account in Team. Sign out and log in with it. Staff can look up prices and request labels if allowed. Purchase cost and receiving are restricted to admin. Check automatic refresh after 15 seconds in a separate browser profile.

## Verification

- Node 22.18+ or 24+ from the project root — `node --test tests/money.test.mjs tests/pricing.test.mjs tests/accounts.test.mjs`.
- Java 21, Maven and a running Docker engine from apps/api — `mvn verify`. Testcontainers starts an isolated PostgreSQL instance. The Docker image build skips test execution.
- From apps/web — `npm install` then `npm run build` for a full type check and production bundle. Generate and review the dependency lockfile on the first connected build.
- From root — `docker compose config --quiet` after setting the environment and `docker compose up --build` for an end-to-end trial.

## Scope and remaining gates

Loopback only. An Android phone cannot access the desktop's localhost. For phone testing, set up a trusted HTTPS origin on a private network with a reverse proxy pointing to the loopback app, forwarding the original host and scheme. Test camera permission in the browser. The responsive web UI is included. PWA installation, offline support and an APK remain planned.

This development build uses one database-backed administrator and named staff accounts, one stock location, whole pieces and a simplified receipt-based ledger. No production credentials or live customer data should be used. Before real use add login throttling, admin MFA, physical print confirmation, shop-scoped records, separate migration credentials, backups and restore drills. Admin cash returns are included in V6. Supplier master records, dues and analytics remain in the roadmap.

The master plan describes the target architecture. This pilot uses npm and Maven in Docker instead of a pnpm workspace and Maven Wrapper. Current checks are listed in STATUS.md.

## Version 0.2 trial

Keep the same Compose project name and volume when upgrading. Back up the pilot database and verify restoration before applying Flyway V2 and V3. Existing units start with no print record. Keep the original .env private. Run docker compose up --build -d in the original project directory with the updated source.

1. Print the BAG-BLU labels from the sample using the app button. Print requests count even if the browser dialog is cancelled.
2. As admin, open Edit price and change ৳850 to ৳920 with a reason. Check the old and new values on reopening Edit price. Quantity must remain 10.
3. Look up an original unit code. Expect ৳920 and a replacement notice. Open View labels, select missing or outdated tags, and print the selected pieces. Check the physical sheets. Manually select the same units again if printing failed.
4. Try submitting a stale price change or label batch from a second browser. Expect a conflict and refresh prompt. Staff with printing permission may request labels but cannot edit prices or read price history.

## Version 0.3 account trial

- For an upgrade keep the same Compose project, data volume and .env. Back up the database before migrating. The old shared staff login is retired. Its historical activity remains recorded as staff. Remove STAFF_PASSWORD from .env. The first startup with an empty shop_users table creates admin from ADMIN_PASSWORD. Later .env edits do not reset a password.
- In Password change the initial admin password, save it privately and sign in again. There is no self-service recovery yet. Use only synthetic data. Passwords require at least 12 characters and a maximum of 72 UTF-8 bytes.
- Under Team create a personal login such as rafi_01, with printing off. Share the initial password privately and have the employee change it. Staff may use inventory and lookup. Printing is the only optional permission in this release.
- In another browser profile sign in as that employee. Enable printing from Team. On the next server request the old session must end. Sign in again to check labels. Repeat with Disable and confirm that login is denied. Use Sign out everywhere to revoke a staff member's sessions without disabling access.
- Check the last 50 account changes under Team. They cover creation, permission edits, password changes and session revocation. No password or hash is returned in these rows. Login tracking, password recovery, mandatory first-login reset and additional administrators remain future work.

## Version 0.4 cash trial

Preview — refresh the running preview page, or use npm run dev once and open the address printed in the terminal. Add two blue backpacks, enter 2000 and confirm. Check the sample receipt for 1700 total and 300 change. Check stock is 8. This page has no real payments or database.

Spring Boot pilot — back up the test database before starting the updated Compose project with the same volume. Flyway V4 adds cash sales and line snapshots and changes the movement primary key. After login, open Sell and scan two distinct available QR tags or enter their unit numbers. Confirm the cash sale, then print the receipt. Each cashier sees their own 30 most recent sales. If the response is interrupted, retry in the same tab without taking cash twice. If the tab closes, check history and unit status before repeating any action. Cart and retry state live in memory.

Only full cash payments for walk-in sales are supported. Maximum 100 units per sale. No live business use until the database migration, concurrent checkout, restoration, permissions, printing, returns and shift reconciliation have been tested.

## Interface trial · 0.5

Run `node Dokan_Ghor-Preview.js` directly for the standalone point of sale. Filter the catalogue, add a product, change quantities, try Exact amount, and open Sales history to reprint a sample receipt. On narrow screens View order jumps to cash entry. Sample sales reset on refresh.

The React app uses real unit numbers or QR tags for sales. Its Checkout screen keeps unit scanning separate from inventory viewing. Test sign-in, stock filters, label printing and cash checkout with a pilot database. Verify layouts at 360, 768, 1024 and 1440 CSS pixels, keyboard navigation, and browser print preview. A4 labels and receipts have separate print rules.

## Customer trial · 0.6

Demo — expand Customer in Current order. Use the fictional test number 01700 000000, choose Find customer and save a sample name. Complete a cash sale. Search again with ০১৭০০০০০০০০ and open History. A new sale defaults to walk-in. Refresh clears all demo records. Never enter real customer information in the preview.

Spring pilot — back up and restore-test the database before Flyway V5. In Customers search by an exact Bangladesh mobile number, create or select a person, and choose Use at checkout. Staff and administrators can create profiles. Only administrators can view the last 30 linked purchases per profile. Search results show a name and the last four digits. Different names can share a phone. Identical name/number pairs cannot be duplicated. Only name and mobile are collected. Receipts show the name without the phone. Previous cash sales stay anonymous. Customer editing, consent, outreach and credit remain pending.

## Daily cash reconciliation

In Returns & drawer, refresh totals after the last checkout. Count the physical cash and compare it with opening cash plus merchandise sales and delivery collected, less cash refunds. The screen shows shortages and overages before permanent closure. If expected cash changes during review, refresh and recount. Salary advances, payroll balances and supplier payments are paid outside this drawer. Record advances separately as expenses when paid.

For a repeatable rehearsal run `node tests/live.mjs --close-day` only against a fresh disposable integration database on port 5194 using the setup above. This mode permanently closes the synthetic day. It checks the following register in BDT.

| Entry | Amount |
| --- | ---: |
| Opening float | 500.25 |
| Counter sale | 850.00 |
| Delivery collected | 50.00 |
| Website sale | 900.00 |
| Merchandise refund | -850.00 |
| Expected drawer | 1,450.25 |

The external salary advance of BDT 120 and payout of BDT 920 do not change this count.

## Returns and drawer trial · 0.7

Run `node Dokan_Ghor-Preview.js` or run npm run dev. Sell two blue backpacks, then open Sales history → Returns. Restock one for a sample refund of ৳850. Stock rises from 8 to 9. The remaining net sale is ৳850. With opening cash ৳100 and counted cash ৳945 the drawer is short ৳5. Return the second as damaged and verify sellable stock stays at 9. The demo resets on refresh.

Before using V6, back up the database and rehearse restoring it. V6 changes the sale item key to permit resale. In the Spring pilot, sign in as admin, select Returns, enter the original receipt number and match the printed unit code. Choose condition, record a reason and confirm. The app records a cash refund only. Check the receipt status before handing over cash, especially after a connection failure. Each receipt line can be refunded once. For a replacement, process a return and a separate new sale. Automatic exchange links are pending.

Daily summaries use Asia/Dhaka dates. Cash counts are shop-wide snapshots for one drawer with no other inflows or withdrawals. Profit equals net merchandise sales minus original unit costs net of reversed costs. Damage write-offs and operating expenses are excluded. The damaged count includes units held from prior days.

## Analytics trial · 0.8

In the standalone preview, sell two blue backpacks and return one through Sales history. Open Analytics and record a sample ৳50 operating expense. Expect ৳850 net sales, ৳250 gross profit and ৳200 after expenses. Use Apply dates after changing the date range or grouping. Sample data resets on reload.

In the full application administrators can use Analytics after the V7 migration. Back up and test restoration before migrating. Reporting includes the start and end dates in Asia/Dhaka, up to 366 days. Weeks begin Monday. A partial first week can be labeled with a Monday before the start date. Only in-range transactions contribute. Refunds reverse the original selling price and cost on the return date. Best sellers use net units sold. Stock valuation uses available units at actual purchase cost now, independently of the date range. Low-stock alerts appear in the app only.

Record only expenses paid outside the drawer. The report deducts them from gross profit without changing cash counts. After-expense totals exclude damage write-offs and taxes. Use the Void button to reverse a saved expense. Verify entries before saving and use fictional data until the end-to-end checks pass.

## Purchase history trial (0.9 in development)

In the full app receive two different SKUs under the same supplier and invoice. Open Purchases as admin, search by invoice and expand the result. Check both receipt dates and the sum of quantity times cost. A second supplier using that invoice number must appear separately. Staff must receive HTTP 403 from GET /api/v1/receipts/purchases. Supplier names are grouped by exact spelling.
New Windows installations use dokan_ghor for DB_NAME and DB_USER. Existing installations without these settings keep their original database defaults. Preserve the Compose project name and database volume when upgrading.
