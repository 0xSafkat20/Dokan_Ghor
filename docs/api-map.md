# Current HTTP surface

[Master plan](../Dokan_Ghor_PLAN.md) · [Request authorization](../apps/api/src/main/java/bd/dokan_ghor/DokanGhor.java) · [Live checks](../tests/live.mjs)

Snapshot of 55 annotated handlers through V15. Access is the route minimum. Ownership, inventory, date and state checks still apply inside handlers. The server also handles form POST /login and POST /logout. Send a session cookie and CSRF token for changes, including public order submission. Use the login page token for sign-in, /api/v1/session for staff and /api/v1/store for shoppers.

The management app opens at / and the public catalogue at /store.html. Prices, delivery charges and salary amounts use integer poisha. Do not retry uncertain payment outcomes with a new identifier. Check the receipt or order state first.

| Method | Path | Minimum access | Implementation |
|---|---|---|---|
| POST | `/api/v1/analytics/expenses/{id}/void` | Admin | [Analytics.java](../apps/api/src/main/java/bd/dokan_ghor/Analytics.java) |
| POST | `/api/v1/analytics/expenses` | Admin | [Analytics.java](../apps/api/src/main/java/bd/dokan_ghor/Analytics.java) |
| GET | `/api/v1/analytics` | Admin | [Analytics.java](../apps/api/src/main/java/bd/dokan_ghor/Analytics.java) |
| GET | `/api/v1/customers/{id}/sales` | Admin | [Customers.java](../apps/api/src/main/java/bd/dokan_ghor/Customers.java) |
| POST | `/api/v1/customers/lookup` | Admin or SELL | [Customers.java](../apps/api/src/main/java/bd/dokan_ghor/Customers.java) |
| POST | `/api/v1/customers` | Admin or SELL | [Customers.java](../apps/api/src/main/java/bd/dokan_ghor/Customers.java) |
| GET | `/api/v1/dashboard` | Signed in | [Dashboard.java](../apps/api/src/main/java/bd/dokan_ghor/Dashboard.java) |
| POST | `/api/v1/orders/{id}` | Admin or order handler | [Store.java](../apps/api/src/main/java/bd/dokan_ghor/Store.java) |
| GET | `/api/v1/orders` | Admin or order handler | [Store.java](../apps/api/src/main/java/bd/dokan_ghor/Store.java) |
| POST | `/api/v1/password` | Signed in | [Accounts.java](../apps/api/src/main/java/bd/dokan_ghor/Accounts.java) |
| PATCH | `/api/v1/prices/{sku}` | Admin | [Pricing.java](../apps/api/src/main/java/bd/dokan_ghor/Pricing.java) |
| GET | `/api/v1/prices/{sku}` | Admin | [Pricing.java](../apps/api/src/main/java/bd/dokan_ghor/Pricing.java) |
| POST | `/api/v1/print-jobs/{sku}` | PRINT | [Pricing.java](../apps/api/src/main/java/bd/dokan_ghor/Pricing.java) |
| GET | `/api/v1/receipts/purchases` | Admin | [Inventory.java](../apps/api/src/main/java/bd/dokan_ghor/Inventory.java) |
| GET | `/api/v1/receipts/suppliers/entries` | Admin | [Suppliers.java](../apps/api/src/main/java/bd/dokan_ghor/Suppliers.java) |
| POST | `/api/v1/receipts/suppliers/entries` | Admin | [Suppliers.java](../apps/api/src/main/java/bd/dokan_ghor/Suppliers.java) |
| GET | `/api/v1/receipts/suppliers` | Admin | [Suppliers.java](../apps/api/src/main/java/bd/dokan_ghor/Suppliers.java) |
| POST | `/api/v1/receipts/suppliers` | Admin | [Suppliers.java](../apps/api/src/main/java/bd/dokan_ghor/Suppliers.java) |
| POST | `/api/v1/receipts` | Admin | [Inventory.java](../apps/api/src/main/java/bd/dokan_ghor/Inventory.java) |
| GET | `/api/v1/receipts` | Admin | [Inventory.java](../apps/api/src/main/java/bd/dokan_ghor/Inventory.java) |
| POST | `/api/v1/returns/close` | Admin | [Drawer.java](../apps/api/src/main/java/bd/dokan_ghor/Drawer.java) |
| POST | `/api/v1/returns/counts` | Admin | [Returns.java](../apps/api/src/main/java/bd/dokan_ghor/Returns.java) |
| POST | `/api/v1/returns/exchange` | Admin | [Drawer.java](../apps/api/src/main/java/bd/dokan_ghor/Drawer.java) |
| POST | `/api/v1/returns/open` | Admin | [Drawer.java](../apps/api/src/main/java/bd/dokan_ghor/Drawer.java) |
| GET | `/api/v1/returns/receipt/{number}` | Admin | [Returns.java](../apps/api/src/main/java/bd/dokan_ghor/Returns.java) |
| GET | `/api/v1/returns/today` | Admin | [Returns.java](../apps/api/src/main/java/bd/dokan_ghor/Returns.java) |
| POST | `/api/v1/returns` | Admin | [Returns.java](../apps/api/src/main/java/bd/dokan_ghor/Returns.java) |
| GET | `/api/v1/sales` | Signed in | [Checkout.java](../apps/api/src/main/java/bd/dokan_ghor/Checkout.java) |
| POST | `/api/v1/sales` | Admin or SELL | [Checkout.java](../apps/api/src/main/java/bd/dokan_ghor/Checkout.java) |
| GET | `/api/v1/session` | Signed in | [DokanGhor.java](../apps/api/src/main/java/bd/dokan_ghor/DokanGhor.java) |
| GET | `/api/v1/stock/photo/{sku}` | Signed in | [ProductDetails.java](../apps/api/src/main/java/bd/dokan_ghor/ProductDetails.java) |
| GET | `/api/v1/stock` | Signed in | [Inventory.java](../apps/api/src/main/java/bd/dokan_ghor/Inventory.java) |
| GET | `/api/v1/store/photo/{sku}` | Public | [ProductDetails.java](../apps/api/src/main/java/bd/dokan_ghor/ProductDetails.java) |
| GET | `/api/v1/store` | Public | [Store.java](../apps/api/src/main/java/bd/dokan_ghor/Store.java) |
| POST | `/api/v1/store` | Public | [Store.java](../apps/api/src/main/java/bd/dokan_ghor/Store.java) |
| PUT | `/api/v1/team/{login}/attendance` | Admin | [StaffRecords.java](../apps/api/src/main/java/bd/dokan_ghor/StaffRecords.java) |
| GET | `/api/v1/team/{login}/photo` | Admin | [StaffRecords.java](../apps/api/src/main/java/bd/dokan_ghor/StaffRecords.java) |
| PUT | `/api/v1/team/{login}/photo` | Admin | [StaffRecords.java](../apps/api/src/main/java/bd/dokan_ghor/StaffRecords.java) |
| PUT | `/api/v1/team/{login}/profile` | Admin | [People.java](../apps/api/src/main/java/bd/dokan_ghor/People.java) |
| PUT | `/api/v1/team/{login}/terms` | Admin | [StaffRecords.java](../apps/api/src/main/java/bd/dokan_ghor/StaffRecords.java) |
| PATCH | `/api/v1/team/{login}` | Admin | [Accounts.java](../apps/api/src/main/java/bd/dokan_ghor/Accounts.java) |
| PUT | `/api/v1/team/contacts/{id}` | Admin | [StaffRecords.java](../apps/api/src/main/java/bd/dokan_ghor/StaffRecords.java) |
| GET | `/api/v1/team/events` | Admin | [Accounts.java](../apps/api/src/main/java/bd/dokan_ghor/Accounts.java) |
| POST | `/api/v1/team/leave/{id}` | Admin | [Workforce.java](../apps/api/src/main/java/bd/dokan_ghor/Workforce.java) |
| POST | `/api/v1/team/listing/{sku}` | Admin | [Store.java](../apps/api/src/main/java/bd/dokan_ghor/Store.java) |
| PUT | `/api/v1/team/payroll/{login}` | Admin | [Workforce.java](../apps/api/src/main/java/bd/dokan_ghor/Workforce.java) |
| PUT | `/api/v1/team/products/{sku}` | Admin | [ProductDetails.java](../apps/api/src/main/java/bd/dokan_ghor/ProductDetails.java) |
| GET | `/api/v1/team/reports/{kind}` | Admin | [People.java](../apps/api/src/main/java/bd/dokan_ghor/People.java) |
| GET | `/api/v1/team` | Admin | [Accounts.java](../apps/api/src/main/java/bd/dokan_ghor/Accounts.java) |
| POST | `/api/v1/team` | Admin | [Accounts.java](../apps/api/src/main/java/bd/dokan_ghor/Accounts.java) |
| GET | `/api/v1/units` | Signed in | [Inventory.java](../apps/api/src/main/java/bd/dokan_ghor/Inventory.java) |
| POST | `/api/v1/workforce/clock/{action}` | Signed in | [Workforce.java](../apps/api/src/main/java/bd/dokan_ghor/Workforce.java) |
| POST | `/api/v1/workforce/leave` | Signed in | [Workforce.java](../apps/api/src/main/java/bd/dokan_ghor/Workforce.java) |
| GET | `/api/v1/workforce` | Signed in | [Workforce.java](../apps/api/src/main/java/bd/dokan_ghor/Workforce.java) |
| GET | `/login` | Public | [LoginPage.java](../apps/api/src/main/java/bd/dokan_ghor/LoginPage.java) |

## Contract work for 2.6

Document request and response models, redacted fields, pagination, idempotency, validation and error codes per operation. Add contract tests for public, disabled, read-only, seller, handler, print and admin access. Fail review on any route missing an access decision. Keep this inventory alongside the future OpenAPI specification.
