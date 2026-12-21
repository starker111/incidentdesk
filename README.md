# IncidentDesk — Incident Management System

IncidentDesk is a web application for recording and coordinating engineering incidents. Teams can give each incident an owner, priority, and clear lifecycle state, then review comments and an activity trail in one shared workspace. It is intended for engineering and operations teams that need a dependable view of response work and accountability.

> **Assessment project:** IncidentDesk demonstrates role-based response workflows, transactional incident history, account security, and operational summaries. The app is designed for local evaluation and is not deployed as a hosted service.

Architecture details are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). The supplied [CodeZero planning and review evidence](docs/CODE0-USAGE.md) is separate from [product screenshots](docs/screenshots/README.md); no running-app screenshots have been supplied yet.

## Problem and approach

When incidents are tracked in scattered messages, ownership can be unclear, acknowledgement and resolution can be delayed, and teams may not know what has already happened. IncidentDesk brings incident details, assignment, status, comments, and recorded actions together so responders can see the current state and review prior activity.

## Features

- Email/password registration and login with Admin, Engineer, and Viewer roles.
- Incident creation, detail views, severity levels P1–P4, and controlled lifecycle changes.
- Admin assignment to active Engineers.
- Incident comments with author attribution and pagination.
- Timestamped activity/audit history for incident and comment changes.
- An operational dashboard with incident totals and status/severity summaries.
- Admin user listing and role management with last-Admin protection.
- Liveness and database-readiness health endpoints.

The current incident list does not implement search, advanced filters, or list pagination. Comment pagination is implemented.

## Application screenshots

No genuine screenshots of the running application were supplied with this project. The available images document CodeZero/editor activity and are kept in [docs/code0-evidence](docs/CODE0-USAGE.md), not presented as product UI. See [docs/screenshots/README.md](docs/screenshots/README.md) for the views that would be useful to capture for a future assessment update.

## Technology

- **Frontend:** React 19, Vite 8, React Router, Tailwind CSS 4, Axios, Vitest, React Testing Library, Oxlint.
- **Backend:** Node.js, Express 5, Mongoose 9, MongoDB, JWT, bcryptjs, dotenv, Helmet, CORS, Supertest, Node's test runner.

## Requirements

- Node.js 20.19+ or 22.12+ (required by Vite 8)
- npm
- MongoDB configured as a replica set for transactional writes; MongoDB Atlas is suitable when configured for transactions

## Setup

Clone the public repository and install the client and server packages independently:

```powershell
git clone https://github.com/starker111/incidentdesk.git
Set-Location incidentdesk

cd server
npm ci
Copy-Item .env.example .env
```

Edit `server/.env` locally. Set `MONGODB_URI`, `FRONTEND_ORIGIN` (normally `http://localhost:5173`), `JWT_SECRET`, and `JWT_EXPIRES_IN`. For a local replica set, a typical non-secret URI is `mongodb://127.0.0.1:27017/incidentdesk?replicaSet=rs0`. Keep credentials in the local `.env`; do not commit it. The sample file contains no usable JWT secret: its placeholder is rejected at startup. Generate a unique secret and put it in `server/.env`, for example:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

For local MongoDB, start a single-node replica set named `rs0` and initialize it once with `mongosh --eval "rs.initiate()"`; a standalone MongoDB process will not support transaction-backed Admin and incident protections.

In a second terminal:

```powershell
cd client
npm ci
```

## Environment

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `MONGODB_URI` | Yes | — | MongoDB connection URI. Startup fails if it is missing or the database cannot be reached. Admin role changes require a replica set so the last-Admin check can run in a transaction. |
| `PORT` | No | `5000` | API TCP port; must be an integer from 1 to 65535. |
| `FRONTEND_ORIGIN` | No | `http://localhost:5173` | Exact HTTP(S) origin allowed by CORS, without a path. |
| `JWT_SECRET` | Yes | — | Unique signing secret of at least 32 bytes. Known example and placeholder strings are rejected without echoing the supplied value in startup errors. |
| `JWT_EXPIRES_IN` | Yes | — | Token lifetime such as `15m`, `1h`, or `1d`. |

## Run locally

Start the API after configuring MongoDB:

```powershell
cd server
npm run dev
```

In another terminal, start Vite:

```powershell
cd client
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`).

### Create the first Admin

Public registration always creates a Viewer. To create the initial Admin, set `ADMIN_BOOTSTRAP_NAME`, `ADMIN_BOOTSTRAP_EMAIL`, and `ADMIN_BOOTSTRAP_PASSWORD` in the local `server/.env`, then run this once:

```powershell
cd server
npm run bootstrap:admin
```

The command fails if an Admin already exists. Remove the three bootstrap variables from `.env` after the command completes. Admins can assign later user roles from the Users page.

## Authentication and access

- `POST /api/auth/register` validates details and creates a Viewer account.
- `POST /api/auth/login` verifies credentials and sets an expiring HttpOnly, SameSite cookie.
- `GET /api/auth/me` returns the authenticated user's safe profile.
- `POST /api/auth/logout` clears the session cookie.
- `GET /api/users` and `PATCH /api/users/:userId/role` require Admin access.

The browser sends the cookie through the credentialed Axios client. Password hashes are excluded from normal user queries and API responses. Inactive users cannot log in, and every authenticated request reloads the user so previously issued tokens stop working after deactivation. A role demotion that would leave no Admin is rejected inside a MongoDB transaction.

## Incident roles and lifecycle

| Role | Create | Read | Update | Assign | Comment |
| --- | --- | --- | --- | --- | --- |
| Admin | Any incident | All incidents and comments | Any incident | Assign or unassign an active Engineer | Any incident |
| Engineer | Any incident | All incidents and comments | Incidents they created or were assigned | No | Incidents they created or were assigned |
| Viewer | No | All incidents and comments | No | No | No |

The server takes creator and actor identities from the verified session. It rejects protected fields such as `createdBy`, `assignedTo` in the general update endpoint, `resolvedAt`, and timestamps when they are supplied in a request body.

Allowed status transitions are strictly forward-only:

```text
Open → Acknowledged → In Progress → Resolved → Closed
```

Skipping a state returns `409 INVALID_STATUS_TRANSITION`. Resolved and Closed incidents cannot be reopened; a further problem should be recorded as a new incident. Closed incidents cannot be edited or reassigned. `resolvedAt` is set when the incident first enters Resolved and remains set when it advances to Closed.

## Incident API

All incident endpoints require the authenticated HttpOnly session cookie. Login through `/api/auth/login` first. Request bodies are JSON.

| Method and path | Access | Purpose |
| --- | --- | --- |
| `POST /api/incidents` | Admin, Engineer | Create an Open incident; the server fills `createdBy`. |
| `GET /api/incidents` | Any signed-in role | List incidents, newest updates first. |
| `GET /api/incidents/summary` | Any signed-in role | Return total, active, resolved, closed, status, and active-severity counts. |
| `GET /api/incidents/:id` | Any signed-in role | Read one incident and its audit timeline. |
| `PATCH /api/incidents/:id` | Admin; owning or assigned Engineer | Update title/description/severity or advance one lifecycle step. |
| `PATCH /api/incidents/:id/assign` | Admin | Set `assignedTo` to an active Engineer ID or `null` to unassign. |
| `GET /api/incidents/:id/comments?page=1&limit=50` | Any signed-in role | Read a page of comments for the incident. |
| `POST /api/incidents/:id/comments` | Admin; owning or assigned Engineer | Add a comment and an activity event in one transaction. |

Create an incident:

```json
{
  "title": "Payment API unavailable",
  "description": "Requests to the primary payment endpoint are failing.",
  "severity": "P2"
}
```

Advance its lifecycle or change severity:

```json
{ "status": "Acknowledged" }
```

```json
{ "severity": "P1" }
```

Assign an Engineer (Admin only):

```json
{ "assignedTo": "665000000000000000000001" }
```

Invalid field values return `400 VALIDATION_ERROR`; invalid lifecycle transitions return `409 INVALID_STATUS_TRANSITION`; closed incidents return `409 INCIDENT_CLOSED`. Assignment rejects missing, inactive, or non-Engineer users with `400 INVALID_ASSIGNEE`.

## Incident and audit schemas

**Incident** stores `title`, `description`, `severity` (`P1`–`P4`), `status`, `createdBy` (User reference), `assignedTo` (nullable User reference), `resolvedAt`, and Mongoose `createdAt`/`updatedAt` timestamps. It has indexes for status, severity, creator, and assignee ordered by most recently updated.

**AuditLog** stores `incident` and `actor` references, an action, `timestamp`, and `before`/`after` values. Actions include `incident.created`, `incident.updated`, `incident.severity_changed`, `incident.status_changed`, and `incident.assigned`. Incident detail responses include these events in timestamp order. There are no audit edit/delete endpoints, and the model rejects update and delete operations.

**Comment** stores an incident and author reference, a trimmed body (1–5000 characters), and creation time. Comments are separately stored and paginated, with an index on incident and creation time. The author is taken from the authenticated session; clients cannot provide identity or incident references in the request body.

Every incident mutation and its audit event(s) use the same MongoDB transaction. Comment creation and its `incident.comment_added` audit event also commit or roll back together. The audit event stores the comment ID rather than duplicating comment text. If an audit insert fails, the associated incident or comment write rolls back; if the associated write fails, no audit event commits. Local MongoDB must run as a replica set for transactions.

## Comments and dashboard

The incident detail view shows comments separately from the activity trail. Admins can comment on any incident; Engineers can comment on incidents they created or were assigned; Viewers can read comments only. Comments are paginated (default 50, maximum 100 per request). The dashboard at `/dashboard` is available to signed-in users and displays API-derived incident totals, lifecycle counts, and active incidents grouped by severity.

## Health endpoints

- `GET /api/health` is liveness: returns HTTP 200 while the API process responds.
- `GET /api/health/ready` is readiness: returns HTTP 200 when MongoDB is connected, otherwise HTTP 503.

The API connects to MongoDB before listening. `SIGINT` and `SIGTERM` close the HTTP listener and disconnect Mongoose.

## Checks

```powershell
cd client
npm run lint
npm run build
```

Backend tests use Node's built-in test runner and Supertest. Authentication tests use isolated test repositories; MongoDB integration tests provision a one-node WiredTiger replica set through `mongodb-memory-server` and exercise real transactions and indexes. They do not use production credentials. The first test run downloads and caches a MongoDB test binary; provisioning failures fail the suite rather than skip tests.

```powershell
cd server
npm test
```

Run just the replica-set-backed tests with `npm run test:integration`.

Frontend tests use Vitest and React Testing Library:

```powershell
cd client
npm test
```

The integration suite covers user-role races, incident/audit transactions, comments and dashboard summaries, including comment/audit rollback and the authenticated create → lifecycle update → comment → Viewer-read workflow. Run `npm run lint` and `npm run build` from `client/` for frontend checks.

Latest verification in this workspace:

- `server/npm test`: 44 passed, 0 failed.
- `server/npm run test:integration`: 18 passed, 0 failed against a temporary one-node replica-set-backed MongoDB test server.
- `client/npm test`: 6 passed, 0 failed.
- `client/npm run lint`: passed with no warnings.
- `client/npm run build`: passed; Vite transformed 102 modules.

These are local automated checks, not browser-level end-to-end tests or evidence from a production deployment.

## Architecture

```text
client/  React UI, Vite, Tailwind CSS, Oxlint
server/
  src/app.js                   Express middleware and route registration
  src/server.js                Environment validation, MongoDB startup, shutdown
  src/config/                  Environment and Mongoose configuration
  src/middleware/              Shared errors, JWT authentication, role authorization
  src/modules/auth/            User authentication, password hashing, JWT session routes
  src/modules/users/           User schema and Admin role-management APIs
  src/modules/incidents/       Incident and append-only audit models, routes, and services
  src/modules/comments/        Incident-scoped comments and transactional activity events
  src/modules/health/          Liveness and readiness endpoints
  scripts/bootstrap-admin.js   One-time first-Admin creation command
  test/                         Auth, HTTP, and replica-set integration tests
docs/                            Project documentation
```

The frontend and backend are separate npm packages. Express routes/controllers and database configuration stay server-side; React presentation stays client-side. The current implementation includes incident creation, reading, updating, assignment, audit history, comments, and basic operational summaries. Incident deletion and advanced search are not implemented.
