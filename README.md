# KUHRSA Member & Administration Portal

The authenticated Next.js portal for the Kisii University Human Resource Students' Association (KUHRSA). It provides the Member and Administration experiences, including role-aware navigation and workflows backed by the KUHRSA API where integration has been implemented.

## Related repositories

- [KUHRSA backend API](https://github.com/hlestakovjames/kuhrsa-backend)
- [KUHRSA public website](https://github.com/hlestakovjames/kuhrsa-frontend)
- [KUHRSA system documentation](https://github.com/hlestakovjames/kuhrsa-documentation)

Before making changes, read the documentation repository's [Collaborator Start Here](https://github.com/hlestakovjames/kuhrsa-documentation/blob/main/COLLABORATOR-START-HERE.md), [system architecture](https://github.com/hlestakovjames/kuhrsa-documentation/blob/main/03-system-architecture/system-architecture.md) and [module register](https://github.com/hlestakovjames/kuhrsa-documentation/blob/main/05-module-specifications/module-register.md).

## Production domains and API configuration

- Member and administration portal: `https://portal.kuhrsa.nexushubgroup.co.ke`
- Central API: `https://api.kuhrsa.nexushubgroup.co.ke`
- Public website: `https://kuhrsa.nexushubgroup.co.ke`
- Election Portal: `https://election.kuhrsa.nexushubgroup.co.ke`

Set `NEXT_PUBLIC_API_URL` to the central API origin in Vercel Production. Keep `http://localhost:3001` for local development. The Election Portal is a separate web origin; browser `localStorage` is isolated per origin, so a user may need to sign in separately there. Both applications authenticate against the same central KUHRSA API; this migration does not introduce cross-subdomain single sign-on.

Keep legacy Vercel URLs operational until domain, login, registration, activation-email and election workflows are tested on the new addresses.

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


## Member Communication & Notifications

The member portal's Communication workspace displays the authenticated member's in-app notifications, message content, timestamps and unread state. Members can mark an individual notification or all notifications as read. Notification content is loaded from the central backend Notifications API; the portal does not integrate directly with email providers.

The login page recognizes the existing `/login?mode=activate` deep link and opens the established membership activation interface. Normal `/login` navigation remains unchanged.


### Member messages

The member Messages view now uses the backend conversation API instead of the former synthetic message list. Members can start a conversation, read its history and reply while it remains open. The Administration Communication > Messages workspace uses the organization-scoped staff inbox to review conversations, reply and close/reopen threads. Staff replies flow through the central notification service for the member's in-app and email notification. These features require the backend messaging migration to be applied before deployment; source changes alone do not make the production feature active.


### Support cases

The member Communication > Support view now uses the backend case API rather than mock support records. Members can create categorized requests, receive a unique case reference, view the conversation history and reply while the case remains active. Administration Communication > Support Cases provides the organization-scoped queue, case history, status and priority controls, and staff replies.

Staff replies use the central notification service to create the member's in-app notification and email counterpart. The backend migration `20261206160000_add_support_cases` must be applied before deploying the new support API/UI. Source changes do not imply production availability; no production migration or deployment is performed by this feature branch.


### Member feedback

The member Communication > Feedback view now supports authenticated submissions and a persisted history of the member's own feedback. Members can see the submission reference, category, lifecycle status and any official staff response. Administration Communication > Member Feedback provides the organization-scoped review queue, status updates and official responses. Staff responses are persisted first and then handed to the central notification service; notification failure does not erase the response.

The backend migration `20261206180000_add_member_feedback` must be applied before deploying the new feedback API/UI. This feature branch does not apply database migrations or deploy production.


## Elections portal frontend expansion

The Elections area reuses the existing authenticated portal, election-cycle API client, IEC setup workspace, separate General Assembly approval workspace, voter-roll controls, candidate review, and results/petitions workspaces. The IEC administration page includes an interactive lifecycle guide that distinguishes:

1. Draft election preparation by an authorised Administrator or Super Administrator.
2. Technical IEC setup and submission of seven proposed Commissioners.
3. Separate General Assembly approval by authorised GA decision-makers.
4. Official election authorisation, including the applicable organisational authority and university-approved timetable.
5. Publication of election information independently of ballot opening.
6. Controlled voting activation, subject to security and approval gates.
7. Closure, petitions, finalisation, oath/assumption and archival.

The lifecycle guide is explanatory frontend content; it does not create backend authorisation records, grant permissions or transition election states. The current portal still requires a consolidated official election-authorisation workflow and a member-facing electronic ballot interface. Remote electronic voting and remotely supervised assistance are intended design directions, not active voting functionality. Electronic voting must remain disabled until ballot secrecy, identity/ballot separation, exactly-once voting, replay/concurrency protection, auditability and independent security verification are complete.

Existing backend API behavior is preserved. Do not replace API-backed election records with fixtures or treat a visible control as proof of an operational backend workflow.


### Member voting access preview

The Member Elections > Voting view now presents the two intended remote access experiences: independent remote voting and optional remotely supervised assistance from the member's own location. It loads the member's current eligibility through the existing Elections API client, while clearly stating that no ballot is open and no vote is collected or stored by this interface. Both access methods remain unavailable until the backend ballot service, remote-assistance safeguards and independent security acceptance are complete.


### Dedicated member Election Portal navigation

The member sidebar now labels the Elections navigation group **Election Portal** and places **Open Election Portal** first. It opens the existing authenticated `/dashboard/elections` entry route, from which members can access election information, eligibility, candidate information, voting status and results. This is an in-app entry point today; no separate public domain or second sign-in has been configured.

The intended future architecture is a dedicated election subdomain under the KUHRSA domain, reached through this same member navigation. The subdomain should use KUHRSA's central identity provider/shared authentication (single sign-on), preserve the member's authorised session, and keep election services and ballot data within a separate security boundary. The eventual hostname and cookie/SSO configuration must be approved and configured before the navigation is changed to an external origin. Do not invent a live hostname or place tokens in query strings.

### Administrator election preparation workspace

- New route: `/administration/elections/preparation`.
- New navigation item: **Election Preparation** in the Administration Elections section.
- The workspace captures a proposed cycle title/code, provisional nominations/campaign/voting timetable, organisational decision reference/date and University timetable approval reference/date.
- It performs local readiness/sequence checks and displays a local preview only.
- It does not create or persist an official election cycle, approve an IEC, authorise an election, publish information, or open voting. These remain backend-dependent transitions.
- The Administration Elections dashboard links to both preparation and the IEC technical setup workspace.

### Administrator election information publication preview

- New route: `/administration/elections/publication`, linked from the Administration Elections dashboard.
- The workspace drafts the member-facing headline, summary, full notice, official timetable, nomination guidance, candidate-information guidance, help contact and proposed visibility date.
- It checks that all required preview fields are present and renders a member-view preview.
- The workspace is local-only: it does not save or publish a notice, verify supporting approvals, create an election record, open nominations or activate a ballot.
- Official publication must be a distinct backend-authorised lifecycle transition. Publication must never implicitly activate voting.
