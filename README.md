# CBMS - Curtain Business Management System

A curtain management system designed for curtain shops to manage sales, production processes, inventory, and revenue.

## Main Stacks

* **Web Frontend:** Angular
* **Mobile Frontend:** Angular + Ionic + Capacitor
* **Backend:** Spring Boot + Java 21

## Web and database rollout

Deploy the web build and API behind the same HTTPS origin. Set
`cbms.session.secure-cookie=true` and point `app.invitation.frontend-url` to that
origin's `/set-password` page.

Flyway migrations V8–V10 add the standard staff permissions, persist new
invitations and stock corrections, and preserve order references. Existing
staff role assignments are retained. Confirm the database has a working owner
account and resolve any duplicate supplier names before rollout. Existing
in-memory invitation links must be reissued after the backend restarts.

The customer lookup page uses `POST /api/v1/public/orders/lookup/page` for
`content` and `hasNext`. The original list lookup remains available.
Authenticated writes use the CSRF header returned by `GET /api/v1/auth/csrf`
together with the session cookie.

## Staff lists and Android compatibility

Deploy the backend before the web build and the Android APK. Both clients use
the same staff pages from `@cbms/ui`. No schema migration is needed for these
list endpoints. Old clients retain the original array endpoints and do not
benefit from server pagination until updated.

Under `/api/v1`, the following GET endpoints accept zero-based `page` and
`size` (default 15, range 1–100). The response data contains `content`,
`number`, `totalElements` and `totalPages`. Each page has a stable ID tie-breaker.

| Endpoint | Scope and filters |
| --- | --- |
| `/orders/assignments/page` | One row per assignment, optional `userId`, managers only |
| `/orders/assignments/employees` | Names from order history for managers without directory access |
| `/orders/work` | One row per order assigned to the current worker in an authorized role |
| `/orders/stock-options`, `/orders/billable` | Search by order ID or customer name using `query`. Exclude closed orders for stock and return only completed, uninvoiced orders for billing |
| `/invoices/page` | Search by invoice ID, order ID, customer name or phone |
| `/customers/page`, `/customers/options` | Search by ID, name or phone. Options omit addresses |
| `/users/page`, `/users/assignable/page` | Employee directory or active assignment candidates. Candidates omit phone numbers |
| `/materials/page`, `/suppliers/page` | Search with `query`. The `used` flag includes reversed stock movements |
| `/stock-movements/history/page` | Filter by `type`, `supplierId`, `materialId`, `from` and `to`. The UI requests 20 rows |
| `/stock-movements/sources` | Supplier IDs and names seen in stock history, without contact data |

Run `bash mvnw test` in `cbms-backend` against a disposable PostgreSQL database.
The SRS workflow tests include query budgets and permission checks. Run
`npm test -- --watch=false` and `npm run build` in both client directories.
See the Android README for APK packaging and device tests.
