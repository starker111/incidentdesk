# IncidentDesk Architecture

IncidentDesk is a single-tenant MERN application split into independent `client/` and `server/` npm packages. The React client calls a JSON API; Express owns authentication, authorization, validation, domain rules, and persistence.

## Request flow

```mermaid
flowchart LR
  Browser[React + Vite client] -->|Axios JSON and HttpOnly session cookie| API[Express API]
  API --> Auth[JWT authentication and role authorization]
  Auth --> Modules[Feature routes, controllers, services]
  Modules --> Models[Mongoose models]
  Models --> DB[(MongoDB replica set)]
  Modules -->|mutation and audit event in one transaction| DB
```

The client stores no bearer token in JavaScript. The browser sends the session cookie to the configured frontend origin; API responses contain safe user and domain data. On authenticated requests the server verifies the JWT, reloads the account, rejects inactive accounts, and then applies role and ownership rules.

## Main server modules

| Location | Responsibility |
| --- | --- |
| `server/src/app.js` | Express middleware, API route mounting, and centralized errors. |
| `server/src/server.js` | Environment validation, MongoDB connection, listener startup, and graceful shutdown. |
| `server/src/config/` | Validated environment values and database connection setup. |
| `server/src/middleware/` | Authentication, authorization, and shared request/error handling. |
| `server/src/modules/auth/` | Registration, login, logout, current-user API, User model, and JWT cookie. |
| `server/src/modules/users/` | Admin-only user listing and role changes, with last-Admin protection. |
| `server/src/modules/incidents/` | Incident APIs, lifecycle rules, assignment checks, and audit events. |
| `server/src/modules/comments/` | Incident-scoped comments and transactional comment activity. |
| `server/src/modules/health/` | Process liveness and MongoDB readiness endpoints. |
| `server/scripts/bootstrap-admin.js` | One-time creation of the initial Admin account. |

## Data relationships

```mermaid
erDiagram
  USER ||--o{ INCIDENT : creates
  USER o|--o{ INCIDENT : assigned_to
  INCIDENT ||--o{ AUDIT_LOG : records
  USER ||--o{ AUDIT_LOG : acts
  INCIDENT ||--o{ COMMENT : has
  USER ||--o{ COMMENT : authors
  USER ||--o| ADMIN_ROLE_GUARD : claims
  USER ||--o| BOOTSTRAP_ADMIN_CLAIM : claims
```

`Incident.createdBy`, `Incident.assignedTo`, `AuditLog.actor`, and `Comment.author` reference `User`. An incident may have no assignee. `AuditLog` records incident and user actions with a timestamp and before/after values; `Comment` records user-authored discussion separately. The guard and bootstrap claim collections support concurrency-safe Admin protection.

## Transaction boundaries

Incident creation, edits, lifecycle changes, and assignment changes write the incident and corresponding audit event in the same MongoDB transaction. Comment creation and its audit event share a transaction as well. Admin role changes transact with the shared role guard so concurrent demotions cannot remove the last Admin. Bootstrap creation claims a unique database record in the same transaction as the first Admin insert. These features require MongoDB transaction support, such as a replica set; a standalone local server is insufficient.

Audit records are protected from updates/deletes through Mongoose model middleware and the application exposes no audit mutation endpoints. This is application-level protection; a privileged database writer can still bypass it.

## Client structure

`client/src/api/` provides the configured Axios client. `client/src/auth/` owns session state and protected-route behavior. `client/src/features/` contains focused auth, incident, comment, dashboard, and user-management views and API modules. `client/src/components/` contains shared layout and navigation; `client/src/pages/` contains top-level landing and authentication pages. The client enforces navigation and presentation rules for usability, while the server remains the authorization boundary.

See the [root README](../README.md) for setup, API examples, lifecycle rules, test commands, and current verification results.
