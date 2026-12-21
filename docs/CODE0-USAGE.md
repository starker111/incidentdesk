# CodeZero usage and development evidence

Frigga Cloud Labs requests evidence of development work with the CodeZero VS Code extension. The development record shows CodeZero used for architecture planning and reviews, alongside implementation and verification work performed with Codex. These tools are distinct. This document attributes only the planning, review, or summaries visible in the supplied screenshots and conversation history; it does not claim CodeZero authored all application code.

## Activity 1 — Architecture and phased planning

1. **Objective:** Understand the initial repository and form a manageable implementation plan before building the application.
2. **CodeZero use:** CodeZero inspected the project and summarized it as an empty `client/`, `server/`, and `docs/` skeleton. It proposed a modular MERN architecture and a four-phase plan covering foundation, authentication/access, incident lifecycle/audit, and comments/operational overview.
3. **Independent verification:** The initial workspace contents and the proposed plan were reviewed before implementation proceeded in phases.
4. **Finding:** There were no app manifests, source files, or configured dependencies at the initial inspection.
5. **Response:** The plan kept React/Vite and Express/Mongoose in separate packages and identified the roles and database transaction risks for later phases.
6. **Outcome:** A phased plan gave the work a reviewable order before application development.
7. **Screenshot evidence:** [Architecture and phased plan](code0-evidence/01-architecture-and-phased-plan.png).

## Activity 2 — Foundation and backend security

1. **Objective:** Establish the client/server foundation and identify setup and API security requirements.
2. **CodeZero use:** CodeZero participated in the foundation workflow and later reviewed security controls, including middleware, CORS, health checks, environment validation, and error handling. The supplied terminal screenshot captures a startup attempt reporting that `FRONTEND_ORIGIN` was missing.
3. **Independent verification:** The final app and environment configuration were inspected, and backend tests, frontend lint/build, and Git checks were run directly in this workspace.
4. **Finding:** The screenshot records a real configuration failure at that point in development; it is not proof of a successful startup. Later security review also highlighted Admin concurrency and test-coverage concerns.
5. **Response:** The app uses validated environment configuration, explicit CORS origin, Helmet, centralized JSON errors, health/readiness endpoints, and a placeholder JWT-secret rejection. Real MongoDB concurrency behavior is covered by replica-set integration tests.
6. **Outcome:** The repository has documented setup and explicit security checks. Local checks pass; production infrastructure is not verified here.
7. **Screenshot evidence:** [Foundation environment debugging](code0-evidence/02-foundation-environment-debugging.png) shows the historical failure; [authentication security findings](code0-evidence/03-auth-security-review-findings.png) shows later review context.

## Activity 3 — Authentication and role-based access

1. **Objective:** Provide secure sessions and enforce Admin, Engineer, and Viewer permissions on the server.
2. **CodeZero use:** CodeZero review conversations identified the concurrent last-Admin demotion and bootstrap races, and questioned the sufficiency of Map-backed tests. The later supplied review screenshot reports transaction, unique-claim, and cookie-test remediation.
3. **Independent verification:** Tests exercise password hashing, generic invalid-credential errors, inactive accounts, JWT validation, role authorization, real MongoDB demotion/bootstrap races, duplicate indexes, and production cookie flags.
4. **Findings:** Initial review identified that concurrent Admin changes and bootstrap attempts needed database-level protection. Subsequent security review also identified that known example JWT secrets and inactive users needed explicit rejection.
5. **Response:** A transactional Admin-role guard and unique bootstrap claim protect the initial/Admin cases. Environment validation rejects known placeholders. Login and authentication middleware reload the User and reject inactive accounts.
6. **Outcome:** Registration assigns Viewer, Admin APIs require Admin, and deactivated users cannot use a previously issued session. The automated checks pass, but no independent security review is claimed as current or comprehensive.
7. **Screenshot evidence:** [Authentication security findings](code0-evidence/03-auth-security-review-findings.png) and [authentication security remediation review](code0-evidence/04-auth-security-remediation-review.png). Counts in those screenshots are historical; current counts are in the README.

## Activity 4 — Incident lifecycle and audit trail

1. **Objective:** Track incidents through validated states and make response actions reviewable.
2. **CodeZero use:** Incident lifecycle and audit requirements were included in the reviewed four-phase plan. CodeZero review feedback and the development conversation were used to scrutinize access rules and transaction requirements; source implementation was also performed with Codex.
3. **Independent verification:** The final service, routes, models, and replica-set tests were inspected. Integration tests cover creation/read, role restrictions, lifecycle transitions, assignment validation, audit creation/immutability through the API, and transaction rollback.
4. **Finding:** Incident fields and audit events must commit together; allowing arbitrary status changes or trusting client-supplied identity would break the intended workflow and evidence trail.
5. **Response:** The server validates severity and forward-only lifecycle transitions, derives identity from the session, checks Engineer assignment eligibility, and commits incident mutations and audit events in the same MongoDB transaction.
6. **Outcome:** Incident history is readable from detail views and audit records have no edit/delete API. Mongoose middleware provides application-level immutability, not protection against privileged direct database writes.
7. **Screenshot evidence:** No supplied screenshot isolates the lifecycle implementation or its tests. The [phase summary](code0-evidence/05-comments-dashboard-phase-summary.png) is later project-level evidence, not a direct screenshot of this activity.

## Activity 5 — Comments and operational overview

1. **Objective:** Let permitted responders collaborate on an incident and provide a compact operational view.
2. **CodeZero use:** CodeZero produced a later completion summary covering paginated comments, author attribution, activity events, dashboard summaries, and verification. The screenshots capture this summary and a historical test report.
3. **Independent verification:** Current source and tests were checked. The fresh suite verifies comment permissions/attribution, comment-audit rollback, and a create/update/comment/read workflow; the dashboard endpoint and frontend summary are present.
4. **Finding:** Comment writes must be scoped to the incident and actor, while dashboard totals are derived from separate queries and may not be a single consistent snapshot under concurrent writes.
5. **Response:** The API derives the author from authentication, paginates comments, enforces role and incident access, and writes the corresponding activity event transactionally. The dashboard uses server-provided aggregates.
6. **Outcome:** Comments and the operational summary are implemented. There is no browser-level end-to-end automation, and aggregate cards may briefly disagree during concurrent writes.
7. **Screenshot evidence:** [Comments and dashboard phase summary](code0-evidence/05-comments-dashboard-phase-summary.png) and [historical verification](code0-evidence/06-comments-dashboard-verification.png). Their test counts have been superseded by the current results in the README.

## Evidence boundaries

- [Security review request](code0-evidence/07-security-review-request.png) shows a review request in progress, not a completed independent verdict.
- The supplied Copilot CLI installation screenshot is not CodeZero evidence and is not included.
- The supplied images are editor and conversation captures, not application screenshots. No product UI screenshot is represented as genuine evidence; see [docs/screenshots/README.md](screenshots/README.md).
- Screenshots may show a Windows path or developer display name. Review them before reuse outside this public repository.
- Current test results are listed in the [README](../README.md). Historical counts visible in screenshots are not current results.
