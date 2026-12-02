# Customer order API

Backend endpoints for account-free lookup by the customer's existing Vietnamese
phone number (`0` followed by nine digits). Phone numbers are sent in JSON bodies,
not query strings. Successful responses include `Cache-Control: no-store`.
The Angular customer lookup screen is not implemented in this change.

## Endpoints

All POST endpoints below accept `{"phone":"0912345678"}` and return the existing
`{"data": ..., "message": ...}` envelope.

| Method | Path | Result |
| --- | --- | --- |
| POST | `/api/v1/public/orders/lookup?page=0&size=20` | List of matching orders, newest first; no matches returns `[]` |
| POST | `/api/v1/public/orders/{orderId}/lookup` | Order matching both ID and phone |
| POST | `/api/v1/public/orders/{orderId}/invoice-request` | Submit or return the existing invoice request |
| POST | `/api/v1/public/orders/{orderId}/invoice-request/lookup` | Read request/issuance status for a matching order |
| GET | `/api/v1/invoice-requests?page=0&size=20` | Staff queue, oldest first; `data` contains Spring Page content and pagination metadata |

Page numbering starts at zero; size defaults to 20 and must be 1–100. A malformed
phone or invalid pagination returns 400. A detail/request lookup whose order ID
and phone do not match returns 404 with `Order does not exist`, including when
the order ID itself is absent.

```sh
curl -X POST 'http://localhost:8080/api/v1/public/orders/lookup?page=0&size=20' \
  -H 'Content-Type: application/json' \
  -d '{"phone":"0912345678"}'

curl -X POST 'http://localhost:8080/api/v1/public/orders/ORDER_UUID/invoice-request' \
  -H 'Content-Type: application/json' \
  -d '{"phone":"0912345678"}'
```

## Public order data and prices

An order contains `id`, `status`, `createdAt`, `curtains` (ID, width, height),
`priceStatus` and `price`. It excludes customer profiles, addresses, employee
assignments and material records.

When an invoice exists, `priceStatus` is `ISSUED` and `price` contains its stored
`id`, `subtotal`, `taxRate`, `discount`, `total`, `issuedAt`. These values are
copied, not recalculated. The existing tax rate is a fraction (for example 0.1
means 10%); the discount is a percentage. Without an invoice, `priceStatus` is
`UNAVAILABLE`, `price` is null and `priceStatusLabel` is `Chưa được tính`.
When issued, `priceStatusLabel` is `Đã tính`. The current schema has no separate quote/sales
price; lookup does not invent a price or substitute a zero amount.

## Invoice request lifecycle

New requests are accepted only for `COMPLETED` orders; other states return 400.
Submission returns 200 and an object with `id`, `orderId`, `requestedAt`,
`status`, `invoiceId`. A row lock serializes submissions for an order and the
unique order constraint provides a database backstop against duplicate requests.
Submitting again preserves the existing request and timestamp.

- `NOT_REQUESTED`: no request or invoice; returned by the status endpoint.
- `PENDING`: a request exists and no invoice exists yet.
- `ISSUED`: an invoice exists. If it was created before any request, `id` and
  `requestedAt` are null and submission creates no request.

The staff queue includes pending and issued requests. Both invoice creation
endpoints require a `COMPLETED` order and an existing customer invoice request.
They lock the order while checking eligibility and duplicate invoices. Invoice
updates also require a completed order; legacy invoices can be updated without
a request. Request submission never creates or
updates an invoice, and status is derived from the associated invoice rather
than a stored status column. No notifications, PDF generation or tax authority
integration are included.

## Database rollout

The user approved V7 (`invoice_requests`) with only `id`, unique `order_id` and
`requested_at`, and an order foreign key. Existing data is unchanged. This task
creates the migration file but does not apply it or start the application.
Apply through the normal Flyway deployment workflow before using request APIs.
Check the target environment before starting the app: startup may run Flyway.

Rollback requires removing/disabling the request feature before dropping its
new table; dropping the table loses request history. Keep Flyway history
consistent with the project's deployment process; do not remove an applied
migration from a running environment.

## Access limitations and verification

Knowing a phone number is not proof of ownership. This matches the specified
phone-only flow, but does not provide OTP verification or prevent enumeration.
The existing `SecurityConfig` permits all internal endpoints, including the
staff queue and invoice editing. Before Internet deployment, enforce internal
authentication/authorization and agree on ownership verification and rate
limiting for public lookup. The new DTOs do not secure the old internal APIs.
Avoid logging request bodies containing phone numbers at the proxy/application.

Focused tests use Mockito and standalone MockMvc and never connect to a database:

```sh
cd cbms-backend
./mvnw -Dtest=CustomerPortalServiceImplementTest,CustomerPortalControllerTest,InvoiceRequestServiceTest,InvoiceRequestControllerTest test
```

Migration execution, real PostgreSQL locking/constraint behavior and browser
integration require separate environment verification. Do not run context-loading
tests against an unapproved database because startup may apply migrations.

## Order and inventory rules (CBMS-SRS)

The backend enforces these status changes through
`PATCH /api/v1/orders/{id}/status` with `{"status":"SEWING"}` (or the next status):

`ORDERED -> SEWING -> SEWN -> INSTALLING -> COMPLETED`

Cancellation (`{"status":"CANCELED"}`) is accepted only from `ORDERED`.
Repeating cancellation returns success without returning stock again. Other
self-transitions, skipped steps, backward changes and reopening terminal orders
return 400. The creator assignment and at least one curtain are created with
each order. Role-based access remains disabled (`permitAll`) for manual testing.

Cancellation locks the order, groups its existing OUT quantities by material,
restores inventory and appends an IN movement per material linked to that order,
all in one transaction. Original OUT movements remain as history. Material locks
are acquired in UUID order. Stock-out and deletion of order-linked movements
also lock the order first; stock changes lock each material. Completed/canceled
orders cannot receive stock-outs or have their movement history deleted.
A normal stock-in may omit `supplierId`, consistent with the class diagram's
optional supplier relation. Stock-out requires `orderId` and sufficient stock;
insufficient stock returns 400 with no inventory change.

### Manual acceptance checks

Use an environment whose existing migrations have already been approved/applied:

1. Create a customer, active installation address and working creator; create an
   order with at least one curtain. Expect `ORDERED` and one `CREATOR` assignment.
2. Lookup by phone: expect `priceStatus=UNAVAILABLE`, `price=null`,
   `priceStatusLabel="Chưa được tính"`.
3. Stock in 10 units (`POST /api/v1/stock-movements/in`), then stock out 3 to the
   order (`POST /api/v1/stock-movements/out`). Expect 7 units remaining.
4. Cancel that order. Expect 10 units, the original OUT record, a compensating
   IN record and `CANCELED`. Repeat cancellation: stock must remain 10. Reopening
   or deleting either order-linked movement must fail.
5. On a separate order, try skipping to `COMPLETED`: expect 400. Follow each
   allowed status in order. Invoice requests before completion must fail.
6. Once completed, `POST /api/v1/invoices` with its `orderId` before a request
   must fail. Submit the public invoice request; check `PENDING` in the queue.
7. Create the invoice (with optional percentage discount, or use `/custom-price`).
   Expect one invoice, request status `ISSUED`, and public lookup returning its
   stored price with label `Đã tính`. Duplicate issuance must fail.
8. Try exporting more stock than available and exporting to canceled/completed
   orders: expect failure without changing inventory.

### Automated checks

Run the database-free unit and standalone controller suite:

```sh
cd cbms-backend
./mvnw '-Dtest=*Test,!CurtainBusinessEntitiesTest' test
```

The pattern excludes the database-backed entity test and does not select the
plural `CbmsBackendApplicationTests` context test. These tests do not verify
real PostgreSQL row locking or transaction rollback. No schema/migration files
were changed for these workflow rules, and no migration was applied.
