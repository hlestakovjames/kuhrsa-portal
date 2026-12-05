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


## Tally, petitions and constitutional completion
- Administration Results now uses the live IEC tally/petition workspace instead of synthetic result counters.
- Authorized Commissioners record externally sourced per-position tally results with evidence and Commission resolution references. The portal does not cast ballots.
- The workspace displays declared tally, petition records, Commissioner conflict declarations, determination controls, and final-results/oath/assumption transitions.
- Members have a dedicated petition page. It lists only open 48-hour filing windows; the backend independently verifies candidate/voter status and requires grounds plus evidence reference.
- Tally entry uses the approved application and position IDs from the backend candidate register. No member identity is used to infer a vote.
- Permission catalogue registration for elections.petitions.view is included in the backend branch; AI-01 must assign it only to intended read-only oversight roles. Commissioner decision permissions remain distinct.
- CI and runtime validation are still required. No merge, deployment or production migration has occurred.

- After assumption of office, the IEC workspace records the final report reference to the General Assembly and exposes the separate CLOSURE_PENDING to CLOSED transition. This remains Commissioner-only.


## Governance & Leadership handoff
- Governance Dashboard now includes an Election → Governance handoff workspace.
- It lists election cycles only when final results, oath and assumption are recorded, retrieves the recorded tally and identifies unique highest-vote application IDs for backend validation.
- An authorized governance actor selects an existing leadership term and explicitly enters assignment dates in Africa/Nairobi time.
- Submission calls POST /governance/assignments/from-election. The backend validates the official tally, handles the Chairperson/Vice Chairperson joint ticket, and creates traceable PENDING assignments only.
- Tie results disable the portal submission. Governance activation remains a separate permission-controlled action; the portal does not automatically activate office-bearers or grant roles.


## AI-01 integration correction — mock data removed from Elections overview

- Member Elections overview, open nominations, eligibility and My Applications now read the Elections APIs; institutional dates are displayed in `Africa/Nairobi`.
- Member voting, vote-record and results pages no longer display fabricated cycles, ballots, vote records or results. They explain the current physical/electronic voting boundary and the requirement for an approved publication workflow.
- Administration cycle dashboard and cycle list now read persisted election cycles from the backend.
- Administration positions, legacy candidate summary, eligibility configuration, reports and audit summary no longer present synthetic records as live data. Candidate review, voter-roll freeze, voting controls and tally/petitions remain in their dedicated integrated workspaces where implemented.
- Candidate application links preserve the selected cycle; submission is disabled until the backend eligibility result is eligible.

These portal changes do not claim that electronic voting, member ballot history, public result publication, position administration, report exports or audit browsing are complete.


- IEC setup and decision routes are blocked for Super Administrator and ordinary Administrator roles. The protected System Owner is not blocked by this election-specific rule and retains existing platform-owner authority. GA approval remains a separate action for a separately authorized actor.
- The portal no longer offers an internal IEC officer assignment form. The backend currently fails closed because a single actor plus a free-text reference does not verify the Commissioners' collective election. The workflow will return only after its evidence model and applicable voting/quorum rules are approved.


## Project Owner position-classification update

The current confirmed KUHRSA Executive Board catalogue contains seven elective offices and four appointed Legal Representative offices.

- Elective: Chairperson, Vice Chairperson, Secretary General, Finance Director, Public Relations Officer, Legal Affairs Secretary, Membership and Welfare Director.
- Chairperson and Vice Chairperson remain one joint ticket; the member applies once for Chairperson and supplies the Vice Chairperson running mate.
- Appointed: Legal Representative Year 1, Year 2, Year 3, Year 4, and ICT Manager. These must not be returned by the elective-position API or shown as candidate-application options. ICT Manager's appointing authority and procedure remain subject to an approved governance decision.
- Academic and Research Director, Sports, Culture and Talent Director, and Organizing Secretary are removed from the active position catalogue and must not be offered as election vacancies or new assignment choices. Historical records remain preserved.
- The portal obtains live elective positions from the backend. The backend seed and migration now define the authoritative catalogue; the member application form continues to filter Vice Chairperson as the joint running-mate office.
- Appointment authority, procedure, eligibility and term for Legal Representatives remain unspecified. No appointment UI or automated appointment action is introduced by this update.
