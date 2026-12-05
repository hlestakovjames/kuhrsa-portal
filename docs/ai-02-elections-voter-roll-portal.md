# AI-02 Elections voter-roll portal integration

## Portal surface
- The IEC setup workspace captures the complete election timetable: nomination open/close, campaign start/end and voting start/end, alongside University approval evidence. The backend validates the windows are sequential and interprets unzoned values in Africa/Nairobi time.
- Administration Elections > Voter Register now renders the live `IECVoterRollWorkspace` instead of synthetic member rows.
- The workspace loads election cycles and selects only cycles with an active IEC.
- An approved Commissioner enters the institutional cutoff and the Commission resolution/minutes reference, then submits the one-time freeze action.
- The portal displays the persisted snapshot's cutoff, approval reference, eligible/ineligible aggregate counts, policy version and SHA-256 integrity hash.
- The portal never receives the eligible-member ID list and does not display individual voter identities.

## Campaign and voting control
- Administration Elections > Voting now uses `IECVotingControlWorkspace` instead of synthetic buttons and counts.
- After the voter roll is frozen, an approved Commissioner records the IEC ballot-method resolution and separate University approval reference/date.
- The backend enforces campaign and voting windows, voter-roll availability, candidate-vetting completion and Commissioner authority before changing stages.
- PHYSICAL mode only tracks the approved external secret-ballot voting period; this portal does not cast or store votes.
- ELECTRONIC method approval can be recorded, but electronic voting cannot be opened until anonymous ballot storage, identity-choice separation and exactly-once vote handling are implemented and reviewed.

## Backend contract
- `GET /elections/cycles` supplies cycles and active IEC status.
- `GET /elections/cycles/:id/voter-roll` supplies the approved snapshot summary.
- `POST /elections/cycles/:id/voter-roll/freeze` freezes the voter roll from server-side membership facts.
- `POST /elections/cycles/:id/ballot-method` records IEC and University method approvals.
- `POST /elections/cycles/:id/start-campaign`, `/open-voting` and `/close-voting` enforce the approved timetable and stage transitions.
- Matching backend implementation: `hlestakovjames/kuhrsa-backend#17`, branch `ai-02/elections-backend-workflow`.

## Safety
- The backend, not the browser, evaluates every Student against the canonical membership eligibility policy at the supplied cutoff.
- Freeze requires an active, approved IEC Commissioner, a closed nomination window, completed candidate vetting, a configured voting window, an approved University election period, a Commission resolution reference and a cutoff between nominations close and voting start.
- A unique election-cycle relation makes the snapshot one-time and immutable.
- The portal receives aggregate data and a hash only; eligible-member references remain server-side for a future authorized ballot-issuance workflow.
- No voting, ballot issuance, result tally or publication is enabled by this screen.
- No migration is applied and no deployment or merge is performed.
