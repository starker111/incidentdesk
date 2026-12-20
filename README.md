# IncidentDesk

IncidentDesk is a cloud incident management and response platform. The current Phase 1 foundation contains a React/Vite landing page and an Express/Mongoose API with liveness and database-readiness checks. Authentication and incident data APIs are not implemented yet.

## Requirements

- Node.js compatible with Vite 8 and Mongoose 9
- npm
- A reachable MongoDB instance, including MongoDB Atlas if configured

## Setup

Install each package independently:

```powershell
cd server
npm ci
Copy-Item .env.example .env
```

Edit `server/.env` locally. Keep credentials there; do not commit it. The sample file uses a local MongoDB URI and contains no credentials.

In a second terminal:

```powershell
cd client
npm ci
```

## Environment

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `MONGODB_URI` | Yes | — | MongoDB connection URI. Startup fails if it is missing or the database cannot be reached. |
| `PORT` | No | `5000` | API TCP port; must be an integer from 1 to 65535. |
| `FRONTEND_ORIGIN` | No | `http://localhost:5173` | Exact HTTP(S) origin allowed by CORS, without a path. |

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

Backend tests use Node's built-in test runner and Supertest; they do not connect to MongoDB or load `.env`:

```powershell
cd server
npm test
```

## Architecture

```text
client/  React UI, Vite, Tailwind CSS, Oxlint
server/
  src/app.js                   Express middleware and route registration
  src/server.js                Environment validation, MongoDB startup, shutdown
  src/config/                  Environment and Mongoose configuration
  src/middleware/              Shared HTTP error handling
  src/modules/health/          Liveness and readiness endpoints
  test/                         Database-independent HTTP tests
docs/                            Project documentation
```

The frontend and backend are separate npm packages. Express routes/controllers and database configuration stay server-side; React presentation stays client-side. Phase 1 intentionally does not include authentication or incident CRUD.
