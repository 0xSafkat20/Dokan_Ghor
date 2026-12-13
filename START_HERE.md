# Dokan Ghor · Windows setup

Extract the entire ZIP to a short writable path such as C:\Shop. Open Dokan_Ghor. Run the launchers as your normal Windows user. The archive includes source, a standalone demo and a compiled Spring Boot application. Install runtimes separately. No shop records, database server, credentials or dependency caches are bundled.

## 1. Review the design

Install Node.js 22.18 or newer. Double-click **1-Preview.cmd**. Open [Dashboard](http://127.0.0.1:5197/) or [Store](http://127.0.0.1:5197/store). Use Appearance to try branding, spacing, colors and dashboard sections. Preferences stay in this browser. Transactions are disabled. Press Ctrl+C to exit.

## 2. Run an isolated test shop

Install JDK 21 and PostgreSQL 17 including command-line tools. In a new terminal check `java -version`. The launcher uses JAVA_HOME or PATH and locates PostgreSQL through PG_BIN, PATH or Program Files. Set PG_BIN to the installation's bin directory if needed. Keep the same PostgreSQL major version for existing data.

1. Double-click **2-Start-Shop.cmd**. Allow several minutes for initial setup. It creates an isolated cluster on 127.0.0.1 port 55432 and a database called dokan_pilot owned by dokan_app.
2. Choose a unique admin password of at least 12 characters and at most 72 UTF-8 bytes. Store it securely. An existing ADMIN_PASSWORD environment variable supplies this first password automatically.
3. Keep the window open. Sign in as **admin** at [Login](http://127.0.0.1:5193/login). Open [Store](http://127.0.0.1:5193/store) in another browser. These links only work on this computer while running.
4. Use fictional records. Receive a garment, reserve it online, confirm the cashier cannot sell it twice, then complete or cancel the order. Compare inventory, receipt and daily totals. Restart to check persistence.

Files live in `%LOCALAPPDATA%\DokanGhor\Pilot`. Windows protects database passwords for the current Windows account. Keep both .dpapi files. Never delete this folder to troubleshoot. If a port is busy, close the conflicting application or run the script from PowerShell with matching custom ports on all actions.

```powershell
.\scripts\windows-shop.ps1 -Action Start -PgPort 55433 -WebPort 5194
```

## 3. Backup and shutdown

### Local Windows recovery rehearsal

This option works without pg_dump. Use the same Windows account, machine and PostgreSQL major version. It copies the entire isolated cluster, including Windows-protected credentials. The ZIP itself contains readable shop records. Restrict access to the backup folder and restored copies.

1. Close the shop with Ctrl+C and run **4-Stop-Database.cmd**. Keep the database stopped throughout the snapshot.
2. Run **5-Save-Snapshot.cmd**. Keep the ZIP and matching .sha256 file together under Pilot\\backups.
3. Run **6-Rehearse-Recovery.cmd** to check the newest snapshot. Only use trusted local snapshots. A checksum detects accidental damage but cannot establish who made an archive.
4. The rehearsal restores to a new rehearsal folder, starts the copy on ports 55433 and 5194, checks V1–V15 and an active owner, loads login, store and JavaScript, then stops the copy. It leaves the original untouched. Protect the restored directory shown in the console. Each rehearsal needs space for a complete copy.
5. For manual inspection, run the following from the project root with the printed directory. Use the original login and compare stock, receipts and payroll. Press Ctrl+C before the second command. Use **2-Start-Shop.cmd** to reopen the original.

```powershell
.\scripts\windows-shop.ps1 -Action Start -HomeDir "C:\path\to\rehearsal-folder" -PgPort 55433 -WebPort 5194
.\scripts\windows-shop.ps1 -Action Stop -HomeDir "C:\path\to\rehearsal-folder" -PgPort 55433 -WebPort 5194
```

### Portable PostgreSQL dump

Run **3-Backup-Shop.cmd** after trading. It requires psql, pg_dump and pg_restore. Check the printed path under Pilot\backups. A readable archive catalogue alone does not prove recovery. Store a protected copy off the computer. Treat dumps as sensitive. Press Ctrl+C in the application terminal, then run **4-Stop-Database.cmd**. Use the same Start launcher to reopen.

For a recovery rehearsal use a separate empty PostgreSQL test instance with a dedicated restore user who can create databases. Replace the example port, username and file path. Never target the working database. Stop on any error.

```powershell
createdb -h 127.0.0.1 -p 55434 -U restore_user shop_rehearsal
pg_restore -h 127.0.0.1 -p 55434 -U restore_user --exit-on-error --single-transaction --no-owner --no-acl -d shop_rehearsal "C:\Backups\shop.dump"
psql -h 127.0.0.1 -p 55434 -U restore_user -d shop_rehearsal -c "SELECT max(version::int) FROM flyway_schema_history WHERE success AND version IS NOT NULL; SELECT count(*) FROM shop_users;"
```

Expect version 15 for this build. Compare user count with the source. Run the matching JAR separately with SPRING_DATASOURCE_URL pointing to shop_rehearsal, SPRING_DATASOURCE_USERNAME and SPRING_DATASOURCE_PASSWORD set to the restore credentials, SERVER_ADDRESS set to 127.0.0.1 and SERVER_PORT set to 5195. Verify login and compare closing cash, receipts, refunds and stock before approving recovery. The Start launcher always uses dokan_pilot.

## 4. Develop and release

For source changes install Node.js, Maven and JDK 21. Run from the project root.

```powershell
npm.cmd run web:install
npm.cmd test
npm.cmd run web:build
mvn -f apps/api/pom.xml clean verify
```

The CRM starts in apps/web/src/main.js. The storefront starts in apps/web/src/Store.tsx. Browser documents are generated at runtime. See [README](README.md) for Docker, development and rebuilding the standalone demo. The prebuilt JAR is included in the release ZIP only.

Follow the [task checklist](docs/milestones.md) and [editable tracker](docs/milestones.csv). Keep this release local until recovery, permissions, device tests and owner sign-off are recorded.
