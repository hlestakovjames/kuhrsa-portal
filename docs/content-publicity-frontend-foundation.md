# Content & Publicity frontend foundation

## Purpose

This frontend-first increment expands the authenticated KUHRSA Administration Portal's Content & Publicity workspace. It establishes the intended editorial and publishing experience before backend implementation. It does not claim that records are persisted, approved, distributed or published.

## Scope

- One editorial workspace for content intended for the public KUHRSA website, authenticated Member Portal, or both.
- Content register with destination, audience, status and search filters.
- Frontend preview and draft-entry interaction clearly marked as temporary and in-memory, including reorder/remove controls for section and collection lists.
- Administration views for all content, portal content, shared publishing, homepage management, website pages, news, announcements, articles/blog, event/activity publicity, media, galleries, banners, social content, publishing, calendar, workflow, templates, analytics and content-level website settings.
- Dedicated preview editors for homepage section ordering, existing website page outlines and repeatable page sections, media asset references with alt text/credits/usage rights, gallery collections with approved media references, banners with placement/audience/destination/call-to-action/schedule metadata, social campaign drafts with channel/hashtag/asset planning, and event/activity publicity linked to existing operational record IDs.
- Preserve the existing public website route structure and presentation components. This portal change does not redesign or replace public website pages.
- The existing public route inventory has been reviewed across About, Academic, Activities, Announcements, Blog, Contact, Departments, Events, Gallery, Membership, News, Programs and Resources. Their existing nested routes, archives, taxonomies, search pages, profiles and dynamic detail routes must continue using the current public frontend templates; the page register groups these route families instead of creating duplicate route implementations.
- Member-facing announcement previews display priority, pinned state, expiry metadata and acknowledgement requirements; acknowledgement and action-link behavior remain local preview interactions until API integration.
- Existing member-facing content routes remain consumption surfaces pending the later API integration stage.

## Destination model

A single content record can target:
- Public website
- Member Portal
- Both destinations

Audience selection is represented separately from destination selection. Restricted audiences (members, active members, executive team and administrators) cannot be assigned to the public website in the editor; changing to a restricted audience clears the public destination. Backend authorization and audience enforcement must still be authoritative; the frontend controls are presentation only.

Announcement and notice records also carry priority, optional expiry, pinned/featured presentation, acknowledgement requirement and optional action label/URL. These are editorial/display attributes only. Expiry enforcement and acknowledgement persistence require backend support. No email, SMS or WhatsApp delivery is initiated by these controls.

## Ownership boundaries

- Events & Activities owns event/activity records, registrations, attendance, venues, logistics and operational lifecycle. Content & Publicity references those records and manages their publicity.
- Resources & Documents owns official document records and access rules. Content & Publicity may reference approved public resources.
- Communication & Notifications owns email, SMS, WhatsApp and notification delivery. Content publishing may later request distribution through approved APIs; it must not implement direct delivery.
- Core Platform & System Administration owns authentication, roles, permissions, audit foundations and security-sensitive application configuration.
- Website content settings are not infrastructure, secrets, domain, authentication or application feature settings.

## Article and blog requirements for backend contract

The future article model and editor must preserve the established public blog detail structures, including title, slug, subtitle, introduction, contributor/author, publication date, reading time, category, topic/tags, series, featured/editor-pick flags, cover image, structured body sections, inline media, captions, quotes, lists, embeds, related stories, SEO and social metadata. Existing article records must be migrated or mapped without flattening the body into one plain-text field.

## Frontend preview boundary

The records currently shown in the workspace are illustrative frontend fixtures. New draft entries and previews are local component state only. No action in this increment calls the backend or sends communications. The visible preview warning must remain until real API integration replaces fixtures and temporary state.

## Follow-up stages

1. Complete and review the portal frontend and route coverage.
2. Agree API/data contracts and implement backend persistence, permissions, editorial workflow, media references, public read projections and audit history.
3. Connect portal administration and member-facing portal content to the API.
4. Connect existing public website pages and individual publication routes to public content APIs without changing their established presentation.
5. Verify cross-destination publication, authorization, previews, scheduling, mobile behavior, caching and operational fallbacks.
