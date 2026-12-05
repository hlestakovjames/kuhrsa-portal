# AI-02 Secretariat portal correspondence integration

The Administration Secretariat dashboard, all-correspondence, incoming and outgoing views now use the authenticated Secretariat API adapter rather than synthetic hard-coded correspondence arrays.

## Connected behavior
- Loads organization-scoped records from `GET /secretariat/correspondence`.
- Registers incoming/outgoing entries through `POST /secretariat/correspondence`.
- Displays record status and activity history.
- Applies only the backend's allowed administrative tracking transitions.
- Displays API/session/permission errors; no mock-data fallback.

## Boundaries
- Backend companion PR: https://github.com/hlestakovjames/kuhrsa-backend/pull/13
- AI-01 must register/grant `secretariat.correspondence.read` and `secretariat.correspondence.manage`.
- No role/permission grants are changed by this portal PR.
- Outgoing register entry does not mean approved, signed, issued or dispatched.
- Official letters, notices, attachments, file storage, dispatch/delivery and retention are not yet integrated.
- The portal does not yet collect a received timestamp; timestamp entry will be added after canonical timezone interpretation is available through AI-01's shared timekeeping contract.

This PR is a draft and requires CI and shared-contract review. No merge or deployment.
