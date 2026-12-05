# AI-02 Secretariat letter and notice draft portal

The Secretariat portal now connects its Official Letters and Notices sections to the backend draft APIs.

## Connected behavior
- Create and list organization-scoped letter and notice drafts.
- Edit draft content while status is DRAFT or RETURNED.
- Display draft references, intended recipient/audience, content and activity history.
- Move drafts through DRAFT, READY_FOR_REVIEW, RETURNED and ARCHIVED using backend-enforced transitions.
- Display session, API and permission failures without synthetic fallback data.

## Safety boundaries
- READY_FOR_REVIEW is only a workflow hand-off marker.
- No approval, signature, issuance, publication, dispatch or delivery action is implemented.
- Notice audience is descriptive text only; no recipients are resolved or notified.
- Backend companion: https://github.com/hlestakovjames/kuhrsa-backend/pull/14
- Requires AI-01 permission registration/grants for `secretariat.drafts.read` and `secretariat.drafts.manage`.
- Attachments and document rendering remain dependent on AI-03 storage contracts.
