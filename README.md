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
