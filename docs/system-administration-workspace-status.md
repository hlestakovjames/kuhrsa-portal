# System Administration Workspace — operational status

**Owner:** KUHRSA-AI-01 — Core Platform & System Administration  
**Repository:** `kuhrsa-portal`  
**Status:** Source-reviewed; CI and runtime verification pending

## Current presentation

The System Administration workspace no longer displays synthetic account records, invented capacity limits, sample configuration values, fabricated audit activity, scheduled maintenance dates or synthetic availability percentages.

### Backend-supported, portal integration pending

- Protected Administrator appointment operations exist in the backend and require the dedicated administrator-management authority.
- Protected Super Administrator appointment operations exist in the backend and require the dedicated super-administrator-management authority.
- This workspace does not yet load or mutate those assignments.
- The protected System Owner remains a separate platform identity, not a Super Administrator account.

### Existing enforcement, no consolidated system console

- Authentication, sessions, portal guards and permission checks are enforced by the backend.
- The screen does not have a live security-posture API.
- Audit records are persisted. The Administration Dashboard exposes recent organization-scoped audit records; this workspace is not a platform-wide audit console.

### Not operational in this workspace

- System configuration and settings registry.
- Database readiness, connection-pool, backup and migration telemetry.
- Maintenance scheduling, maintenance mode and execution history.
- Platform-wide audit querying, filtering and export.

No settings or operational actions are exposed by this change.

## Health endpoint semantics

The Health screen calls the existing backend `GET /health` endpoint and displays only its actual liveness response: service, environment, status and timestamp.

The endpoint reports process liveness only. It does not establish database readiness, migration status, backup success, or health of email/SMS and other dependencies. Do not infer those states from a successful liveness response.

## Verification boundary

This is a presentation and read-only liveness integration change. It adds no backend APIs, database models, migrations, privileged actions, role grants or production controls. CI and browser/runtime verification are tracked separately; a source-level integration does not establish production health.
