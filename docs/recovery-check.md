# Populated recovery test

On 14 December 2026 the Windows pilot restored a synthetic trading day from a stopped PostgreSQL 16.4 cluster into a new folder on a separate port. The source stayed offline during restore. The application used Java 21. No live shop records were read or changed.

| Check | Source | Restored |
| --- | ---: | ---: |
| Product variants | 2 | 2 |
| Available / reserved / sold pieces | 1 / 1 / 1 | 1 / 1 / 1 |
| Stored product photos | 1 | 1 |
| Customers | 2 | 2 |
| Cash sales | 2 | 2 |
| Gross merchandise sales (BDT) | 1,750 | 1,750 |
| Delivery collected (BDT) | 50 | 50 |
| Refunded (BDT) | 850 | 850 |
| Confirmed orders with held inventory | 1 | 1 |
| Salary advance (BDT) | 120 | 120 |
| Paid salary after adjustments (BDT) | 920 | 920 |
| Closing cash (BDT) | 1,450.25 | 1,450.25 |
| Drawer variance (BDT) | 0 | 0 |

The archive passed SHA-256 verification. The application checked migrations V1–V15 and the active administrator before starting. Login, the storefront and its JavaScript loaded. The restored owner session returned the correct inventory, unit status, order assignment and closed drawer. The product image endpoint returned a nonempty image.

The comparison reads each public table in a repeatable-read transaction, hashes each full row in canonical JSONB form, sorts the hashes and hashes the resulting list. This includes all customer fields, payment records and photo bytes without printing them. The six sequences are checked for their last values and whether they have been called. All 27 table digests and 6 sequence digests matched. The first rehearsal had 73 rows. Its source and restored manifest files both had SHA-256 digest E0837777D85DD60C443728A891A57AF95F1E1238308933A55E573C38DF119995. New runs use random IDs and timestamps, so compare files within each run only.

A second independent run of tests/recovery.ps1 passed all 33 comparisons and the restored application checks. Both disposable clusters stopped successfully. The four snapshot rejection tests also passed.

## Repeat on Windows

Build the current application JAR with its frontend assets. Set JAVA_HOME to a JDK 21 installation and PG_BIN to the PostgreSQL bin directory. Use Node with TypeScript support. Leave loopback ports 5194, 56423 and 56424 free. Run from the repository root in a fresh PowerShell session.

~~~powershell
powershell.exe -NoProfile -File tests/snapshot-guards.ps1
powershell.exe -NoProfile -File tests/recovery.ps1
~~~

The first command checks rejection of missing keys, a running database, a missing archive and a checksum mismatch. The second creates a unique disposable folder under TEMP, runs the trading workflow, stops the database, saves a snapshot and restores it with the pilot scripts. It prints the working folder for inspection. Treat the test archive, keys, logs and rehearsal folder as private. Both clusters should be stopped at the end. The source and restored manifest.txt files must match.

## Remaining acceptance check

This verifies local recovery with the same Windows user and PostgreSQL major version. A snapshot includes Windows-protected keys and is unsuitable as the only off-machine backup. The separate M25-10 portable dump test still needs PostgreSQL client tools and a second host. The test machine had no pg_dump or pg_restore and its Docker daemon was unavailable.
