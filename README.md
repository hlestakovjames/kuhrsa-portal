# KUHRSA Member & Administration Portal

The authenticated Next.js portal for the Kisii University Human Resource Students' Association (KUHRSA). It provides the Member and Administration experiences, including role-aware navigation and workflows backed by the KUHRSA API where integration has been implemented.

## Related repositories

- [KUHRSA backend API](https://github.com/hlestakovjames/kuhrsa-backend)
- [KUHRSA public website](https://github.com/hlestakovjames/kuhrsa-frontend)
- [KUHRSA system documentation](https://github.com/hlestakovjames/kuhrsa-documentation)

Before making changes, read the documentation repository's [Collaborator Start Here](https://github.com/hlestakovjames/kuhrsa-documentation/blob/main/COLLABORATOR-START-HERE.md), [system architecture](https://github.com/hlestakovjames/kuhrsa-documentation/blob/main/03-system-architecture/system-architecture.md) and [module register](https://github.com/hlestakovjames/kuhrsa-documentation/blob/main/05-module-specifications/module-register.md).

## Technology

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4

Exact dependency versions and scripts are maintained in `package.json` and the lockfile.

## Setup

```bash
npm install
npm run dev
```

Open the local URL printed by Next.js in the terminal (the default is usually `http://localhost:3000`). The backend must also be running and the portal's API configuration must point to the intended backend environment for authenticated workflows to work.

Do not guess API environment variable names or production values. Inspect the current API client/configuration and approved deployment settings. Never commit secrets or production tokens.

## Available scripts

```bash
# Development server
npm run dev

# Production build
npm run build

# Start the built application
npm run start

# Lint
npm run lint
```

## Application responsibilities

The portal contains authenticated Member, Executive and Administration experiences. Navigation and visible actions may be role-aware, but the backend remains the authoritative enforcement boundary for authentication, permissions and organization isolation.

The portal includes a mixture of API-connected workspaces and views that have historically used fixtures, mock data or placeholders. A route, screen, button or demonstration record does not prove an operational workflow. Check the current [module register](https://github.com/hlestakovjames/kuhrsa-documentation/blob/main/05-module-specifications/module-register.md) and [implementation audit register](https://github.com/hlestakovjames/kuhrsa-documentation/blob/main/12-implementation-roadmap/implementation-audit-register.md), then verify the current source and runtime behavior before changing or describing a feature.

## API integration and security

- Trace each portal action to its API client call, backend controller, DTO, service and authorization guard.
- Treat client-side role checks as presentation/navigation behavior, not a security boundary.
- Handle loading, empty, success, validation and error states explicitly.
- Do not replace live API behavior with mock data.
- Do not expose access tokens, personal information or privileged controls in logs or client-visible error messages.
- Coordinate changes to shared auth, roles and permissions with the backend owner.

The API contract and permission requirements are maintained in the central documentation repository and must be updated when integration changes.

## Engineering rules

- Preserve established portal layouts and role-aware access behavior unless a change is approved.
- Reuse existing API clients and shared components before creating alternatives.
- Do not claim a workflow is complete until its backend integration and acceptance behavior are verified.
- Update this README and affected central documentation in the same PR as relevant changes.
- Use feature branches and reviewable PRs; do not push directly to `main`.

## Deployment

Follow the current project-owner deployment process and controlled operations documentation. Do not deploy or change production configuration without explicit approval.

## Events & Activities workspace

The Events & Activities administration workspace connects to the backend Events API for event and activity lifecycle management, participant registration and cancellation, attendance, venue management, operational tasks and logistics, private event documents, certificates and event reporting.

The publication workflow includes an explicit review checkpoint: an administrator saves a draft, reviews its public-facing title, summary, category, dates, venue, cover and featured placement, then either returns to edit or confirms publication. A draft is not publicly visible until the backend confirms publication. This checkpoint is an authenticated administration preview, not a separate live public preview URL.

The same backend domain supports both `EVENT` and `ACTIVITY` records. The public website keeps them in separate Events and Activities sections. Member QR passes are short-lived; scanning supports camera-based detection where available and manual credential entry as a fallback. Event documents remain private and use authorized, short-lived storage URLs.

Implementation is tracked in the draft [portal PR #16](https://github.com/hlestakovjames/kuhrsa-portal/pull/16), with the companion [backend PR #19](https://github.com/hlestakovjames/kuhrsa-backend/pull/19). Portal CI passed on head `aa707e006ee2cd8c73ab86b103d6d6b923deb757` ([run 47593556069](https://github.com/hlestakovjames/kuhrsa-portal/actions/runs/47593556069)). Project-owner end-to-end testing remains outstanding; these changes are not merged or deployed.


### Event document security status

Event documents use the companion backend's private quarantine-and-scan workflow. The current draft implementation stores quarantine and approved objects in private Cloudflare R2, verifies object size/type, scans with the ClamAV adapter, and exposes only clean objects through authorized short-lived URLs. The scanner adapter is implemented in `kuhrsa-backend/scanner/`, but it has not been deployed or runtime-verified; missing/unavailable/inconclusive scanner results fail closed. Do not enable production document handling until an approved no-cost scanner runtime and clean/infected-file tests are complete. **Storage decision:** Neon Object Storage is the approved target, but the current backend branch remains R2-specific and has not yet been migrated; this README describes the interim code, not the final storage architecture. Document visibility remains separated into INTERNAL, PARTICIPANTS and PUBLIC scopes, with member access requiring an active event registration and public listing limited to explicitly PUBLIC documents for published/completed events.


## Member notifications

The member Communication workspace consumes the authenticated backend notification inbox. It displays each notification's subject, type, plain-text message and timestamp, with unread counts, individual mark-as-read and mark-all-as-read controls. The backend remains authoritative for ownership and organization scoping.

For the implemented member-notification paths, the backend persists the portal notification and separately sends an email counterpart through the central Resend integration when the member has an email address. Email delivery is handled by the backend, not by the browser; a provider failure must not hide or remove the portal notification. This is not a blanket promise that every future portal message is emailed—each domain workflow must use the central notification service and explicitly request the appropriate delivery channels.
