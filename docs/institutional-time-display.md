# Institutional time display in the portal

**Owner:** KUHRSA-AI-01 — Core Platform & System Administration  
**Policy timezone:** `Africa/Nairobi`  
**API contract:** Backend instants are UTC ISO-8601 values; the portal formats them in the institutional timezone.

## Updated platform-owned views

- Administration user management date and date-time labels.
- Administration access assignment and audit timestamps.
- Administration dashboard activity timestamps.
- Executive dashboard appointment and term dates.

These views explicitly pass `timeZone: "Africa/Nairobi"` to their date formatters. They must not depend on the browser's local timezone.

## Rules

1. Persist instants as UTC in the backend.
2. Return ISO-8601 timestamps with an explicit UTC marker or offset.
3. Interpret institutional date/time inputs using the approved `Africa/Nairobi` policy.
4. Render institutional dates in `Africa/Nairobi`, regardless of the viewer's device timezone.
5. Do not silently infer an institutional timezone from the browser or operating system.
6. Validate invalid timestamps before formatting and show a safe unavailable label.

## Verification boundary

This change updates presentation formatting only. It does not change stored timestamps, backend date parsing, election rules, appointment periods or any domain lifecycle. CI and runtime/browser verification are reported separately.
