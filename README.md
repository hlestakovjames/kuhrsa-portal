# KUHRSA Portal

The authenticated Next.js portal for the Kisii University Human Resource Students' Association (KUHRSA). It provides the member and administration experiences, including role-aware navigation and workflows backed by the KUHRSA API where integration has been implemented.

## Related repositories

- [KUHRSA backend API](https://github.com/hlestakovjames/kuhrsa-backend)
- [KUHRSA public website](https://github.com/hlestakovjames/kuhrsa-frontend)
- [KUHRSA system documentation](https://github.com/hlestakovjames/kuhrsa-documentation)

Before making changes, read the documentation repository's [Collaborator Start Here](https://github.com/hlestakovjames/kuhrsa-documentation/blob/main/COLLABORATOR-START-HERE.md), [system architecture](https://github.com/hlestakovjames/kuhrsa-documentation/blob/main/03-system-architecture/system-architecture.md) and [module register](https://github.com/hlestakovjames/kuhrsa-documentation/blob/main/05-module-specifications/module-register.md).

## Production domains and API configuration

- Member and administration portal: `https://portal.kuhrsa.nexushubgroup.co.ke`
- Central API: `https://api.kuhrsa.nexushubgroup.co.ke`
- Public website: `https://kuhrsa.nexushubgroup.co.ke`
- Election application (KUHRSA IEC): `https://election.kuhrsa.nexushubgroup.co.ke`

Set `NEXT_PUBLIC_API_URL` to the central API origin in Vercel Production. Keep `http://localhost:3001` for local development. The KUHRSA IEC application is a separate web origin; browser `localStorage` is isolated per origin, so a user may need to sign in separately there. Both applications authenticate against the same central KUHRSA API; this migration does not introduce cross-subdomain single sign-on.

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

## CMS website page drafts

The Administration Content & Publicity workspace uses the authenticated KUHRSA API for website page drafts under `/cms/pages`. The current integration supports:

- Listing organization-scoped page drafts.
- Creating a page draft with a slug, title, introduction, ordered structured sections and SEO metadata.
- Loading a saved page and updating its content; the backend records a new revision for each update.
- Archiving a page through the backend API.

Requests use the existing portal bearer token. The backend enforces `content.pages.view` and `content.pages.manage`; client-side controls are not an authorization boundary. Archived pages cannot be edited.

The page workflow also supports submitting revisions for review, recording review decisions, creating time-limited preview grants, publishing approved revisions and archiving pages. The public website resolves published standard CMS pages while preserving existing specialized routes. This does not automatically import existing static website or blog content; each content domain must be migrated through its own approved workflow. Other Content & Publicity workspaces remain clearly labelled local previews until their APIs are delivered.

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


## CMS page review controls

The Content Management Studio page register connects to the CMS API for page drafts, editing and archiving. The review workflow branch adds actions to generate a time-limited public-site preview, submit a page for review, approve or request changes, and publish an approved revision. The preview link targets the public website's private preview route. These controls depend on the backend review/publishing API and public frontend preview PRs being accepted and deployed together; they are not production-verified by this source change alone.


## CMS media library and page imagery

The Administration Content & Publicity workspace includes a backend-connected Media Library at the existing media route. It uploads JPEG, PNG, WebP and AVIF images (up to 12 MB) to private Neon staging storage, verifies the upload through the API, and supports editing alternative text, captions and source credits. Authorized media managers can publish verified images to the public-read bucket or archive them from the library.

The page editor can select published media for the page hero and for individual structured sections. The public frontend preserves its existing page layout and displays those images in the existing hero and section presentation. Upload and publish media in the Media Library before selecting it in a page draft. Page content still follows the established review and publishing workflow; uploading an image does not publish a page.

The portal uses the existing bearer token and backend permissions `content.media.view` and `content.media.manage`. Storage credentials remain server-side and are never exposed to the browser.


## Revision-bound CMS Live Preview

The website page editor and Articles & Blog workspace expose a private Live Preview action. The portal requests a short-lived grant from the authenticated CMS API and opens the shared public-site `/preview/[token]` route. Page grants use `POST /cms/pages/:id/preview-grants`; article grants use `POST /cms/articles/:id/preview-grants`. The backend enforces the relevant view permission and binds each grant to the latest saved revision.

The editor action is labelled **Preview saved revision** when editing an existing record. Unsaved form changes are not included: save first, then generate a new preview. New records must be saved before a preview can be generated. The preview link is a bearer capability; share it only with intended reviewers. It expires automatically, and preview creation does not save, approve, publish or alter editorial status. Reviewers can generate a preview from the same authorized record workflow; the backend remains the authorization boundary.

The portal displays the revision number and expiry returned by the grant service. Preview rendering and no-store/no-index behavior are implemented by the public website's shared preview route. Production readiness still requires authenticated end-to-end acceptance of page and article flows, including expired/revoked links and responsive public rendering.
