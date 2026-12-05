# Administration Access Workspace — operational status

**Owner:** KUHRSA-AI-01 — Core Platform & System Administration  
**Repository:** `kuhrsa-portal`  
**Status:** Source-reviewed; runtime verification pending

## Live, backend-connected areas

- User directory and user management use the existing backend APIs.
- Role catalogue, custom role metadata, role assignments and role details use the existing backend APIs.
- Permission catalogue and custom-role permission grants use the existing backend APIs.
- Governance position assignments are displayed from the governance API; governance lifecycle and appointment decisions remain owned by KUHRSA-AI-02.
- Audit log view uses the existing backend audit API.

Backend authorization remains authoritative. Client-side navigation or presentation state is not a security boundary. System roles and protected permissions remain read-only through ordinary role/permission management.

## Not yet operational

### Access Rules

The backend enforces portal guards and permission checks. The Access Rules screen does not expose a persisted, editable rule registry. The former sample rule list has been removed so it cannot be mistaken for live configuration.

### Delegated Access

A persisted delegation workflow is not implemented. Scope definition, authorizing actor, recipient, start/end time, approval, revocation, effective-access calculation and audit requirements must be specified before this becomes operational.

### Access Reviews

A persisted access-review workflow is not implemented. Review cycles, reviewer assignment, assignment snapshots, decisions, exceptions/escalation, remediation and audit requirements must be specified before this becomes operational. Former sample review counts and user records have been removed.

## Verification boundary

This change only corrects portal presentation so it no longer reports fabricated records or counts. It does not add APIs, database models, migrations or new access authority. The existing live user/role/permission/audit screens are unchanged. Build/CI and runtime portal verification must be reported separately.
