"use client";

import { useEffect, useState } from "react";
import { electionsApi } from "@/lib/elections-api";

export default function IECSetupPreview() {
  const [cycle, setCycle] = useState("2026/27");
  const [invitationReference, setInvitationReference] = useState("");
  const [invitationDate, setInvitationDate] = useState("");
  const [commissioners, setCommissioners] = useState(Array.from({ length: 7 }, () => ""));
  const [commissionerMemberNumbers, setCommissionerMemberNumbers] = useState(Array.from({ length: 7 }, () => ""));
  const [meetingReference, setMeetingReference] = useState("");
  const [approvalDate, setApprovalDate] = useState("");
  const [nominationsOpenAt, setNominationsOpenAt] = useState("");
  const [nominationsCloseAt, setNominationsCloseAt] = useState("");
  const [campaignStartsAt, setCampaignStartsAt] = useState("");
  const [campaignEndsAt, setCampaignEndsAt] = useState("");
  const [votingStartsAt, setVotingStartsAt] = useState("");
  const [votingEndsAt, setVotingEndsAt] = useState("");
  const [universityApprovalReference, setUniversityApprovalReference] = useState("");
  const [universityApprovalAt, setUniversityApprovalAt] = useState("");
  const [approvalConfirmed, setApprovalConfirmed] = useState(false);
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [cycleId, setCycleId] = useState<string | null>(null);
  const [commissionId, setCommissionId] = useState<string | null>(null);
  const [commissionStatus, setCommissionStatus] = useState<string | null>(null);
  const [commissionerRecords, setCommissionerRecords] = useState<Array<{ id: string; fullName: string; memberId?: string | null; office?: string | null }>>([]);
  const [leadershipElectionReference, setLeadershipElectionReference] = useState("");
  const [officeSelections, setOfficeSelections] = useState({ CHAIRPERSON: "", VICE_CHAIRPERSON: "", SECRETARY: "" });
  const [apiMessage, setApiMessage] = useState("");
  const [apiError, setApiError] = useState("");
  const filledCount = commissioners.filter((name) => name.trim().length > 0).length;
  const canPreview = Boolean(cycle.trim() && invitationReference.trim() && invitationDate && filledCount === 7);
  const canSave = Boolean(cycle.trim() && invitationReference.trim() && invitationDate && filledCount === 7 && !saving && (!commissionStatus || commissionStatus === "SETUP"));

  useEffect(() => {
    let active = true;
    electionsApi.listCycles().then((items) => {
      const code = `KUHRSA-${cycle.trim().replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toUpperCase()}`;
      const existing = items.find((item) => item.code === code);
      if (active && existing) {
        setCycleId(existing.id);
        if (existing.commission) {
          setCommissionId(existing.commission.id);
          setCommissionStatus(existing.commission.status);
          setCommissionerRecords(existing.commission.commissioners);
          setInvitationReference(existing.commission.invitationReference ?? "");
          setInvitationDate(existing.commission.invitationDate?.slice(0, 10) ?? "");
          setCommissioners(Array.from({ length: 7 }, (_, index) => existing.commission?.commissioners[index]?.fullName ?? ""));
          setCommissionerMemberNumbers(Array.from({ length: 7 }, (_, index) => existing.commission?.commissioners[index]?.member?.memberNumber ?? ""));
        }
      }
    }).catch(() => { /* setup access may be limited for member-only users */ });
    return () => { active = false; };
  }, []);

  async function recordApproval() {
    if (!commissionId || !meetingReference.trim() || !approvalDate || !approvalConfirmed) return;
    setSaving(true); setApiError(""); setApiMessage("");
    try {
      const approved = await electionsApi.recordGaApproval(commissionId, { resolutionReference: meetingReference.trim(), approvalDate });
      setCommissionStatus(approved.status);
      setCommissionerRecords(approved.commissioners);
      setApiMessage("General Assembly approval evidence recorded. The IEC is now constituted and active.");
    } catch (error) {
      setApiError(error instanceof Error ? error.message : "Unable to record General Assembly approval.");
    } finally { setSaving(false); }
  }



  async function openNominations() {
    if (!cycleId || !nominationsOpenAt || !nominationsCloseAt || !campaignStartsAt || !campaignEndsAt || !votingStartsAt || !votingEndsAt || !universityApprovalReference.trim() || !universityApprovalAt) return;
    setSaving(true); setApiError(""); setApiMessage("");
    try {
      const updated = await electionsApi.openNominations(cycleId, {
        nominationsOpenAt, nominationsCloseAt, campaignStartsAt, campaignEndsAt, votingStartsAt, votingEndsAt,
        universityApprovalReference: universityApprovalReference.trim(),
        universityApprovalAt,
      });
      setApiMessage(`Nominations opened in the system. Current cycle status: ${updated.status}. Member applications are accepted only within the configured time window.`);
    } catch (error) {
      setApiError(error instanceof Error ? error.message : "Unable to open nominations.");
    } finally { setSaving(false); }
  }

  async function recordInternalOffice(office: "CHAIRPERSON" | "VICE_CHAIRPERSON" | "SECRETARY") {
    if (!commissionId || !officeSelections[office] || !leadershipElectionReference.trim()) return;
    setSaving(true); setApiError(""); setApiMessage("");
    try {
      const updated = await electionsApi.electInternalOffice(commissionId, { commissionerId: officeSelections[office], office, electionReference: leadershipElectionReference.trim() });
      setCommissionerRecords((current) => current.map((item) => item.id === updated.id ? { ...item, office: updated.office } : item));
      setApiMessage(`${office.replace(/_/g, " ")} election record saved.`);
    } catch (error) {
      setApiError(error instanceof Error ? error.message : "Unable to save internal IEC leadership.");
    } finally { setSaving(false); }
  }

  async function saveSetup() {
    if (!canSave) return;
    setSaving(true); setApiError(""); setApiMessage("");
    try {
      let activeCycleId = cycleId;
      if (!activeCycleId) {
        const code = `KUHRSA-${cycle.trim().replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toUpperCase()}`;
        const created = await electionsApi.createCycle({ code, title: `KUHRSA Executive Election ${cycle.trim()}` });
        activeCycleId = created.id; setCycleId(created.id);
      }
      let activeCommissionId = commissionId;
      if (!activeCommissionId) {
        const created = await electionsApi.createCommission(activeCycleId, { invitationReference: invitationReference.trim(), invitationDate });
        activeCommissionId = created.id; setCommissionId(created.id);
      }
      const savedCommission = await electionsApi.replaceCommissioners(activeCommissionId, commissioners.map((fullName, index) => ({ fullName: fullName.trim(), memberNumber: commissionerMemberNumbers[index].trim() || undefined })));
      setCommissionerRecords(savedCommission.commissioners);
      const submitted = await electionsApi.submitForGaApproval(activeCommissionId);
      setCommissionStatus(submitted.status);
      setCommissionerRecords(submitted.commissioners);
      setApiMessage(`IEC setup saved. Status: ${submitted.status}. It is awaiting separate General Assembly approval.`);
    } catch (error) {
      setApiError(error instanceof Error ? error.message : "Unable to save IEC setup.");
    } finally { setSaving(false); }
  }

  return (
    <section className="rounded-3xl border border-black/[0.06] bg-white p-6 shadow-[0_8px_30px_rgba(11,38,51,0.04)] sm:p-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div><p className="text-xs font-black uppercase tracking-[0.15em] text-[#CE26A4]">Connected IEC setup</p><h2 className="mt-2 text-xl font-black text-[#0B2633]">IEC setup and approval record</h2><p className="mt-2 text-sm leading-6 text-black/50">Create an organization-scoped IEC setup record, then submit the seven proposed Commissioners for General Assembly approval.</p></div>
        <span className="w-fit rounded-full bg-amber-50 px-3 py-1.5 text-[10px] font-black uppercase text-amber-700">Setup only · Not operational</span>
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <label className="block"><span className="text-xs font-bold text-black/55">Electoral cycle</span><input value={cycle} onChange={(event) => { setCycle(event.target.value); setPreview(false); }} className="mt-2 w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-[#168DB8]" /></label>
        <div className="rounded-xl bg-[#F8FBFC] p-4"><p className="text-xs font-bold text-black/50">Commissioner nominations</p><p className="mt-1 text-2xl font-black text-[#0B2633]">{filledCount} / 7</p><p className="text-xs text-black/45">Exactly seven proposed nominees are required for the preview.</p></div>
      </div>

      <div className="mt-6 rounded-2xl bg-[#F8FBFC] p-5">
        <h3 className="text-sm font-black text-[#0B2633]">Executive Board invitation record</h3>
        <p className="mt-1 text-xs leading-5 text-black/45">The Executive Board initiates the invitation/application process. Creating this workspace does not make its creator the inviting authority.</p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="block"><span className="text-xs font-bold text-black/55">Invitation / notice reference</span><input value={invitationReference} onChange={(event) => { setInvitationReference(event.target.value); setPreview(false); }} placeholder="Executive Board notice reference" className="mt-2 w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:border-[#168DB8]" /></label>
          <label className="block"><span className="text-xs font-bold text-black/55">Invitation date</span><input type="date" value={invitationDate} onChange={(event) => { setInvitationDate(event.target.value); setPreview(false); }} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:border-[#168DB8]" /></label>
        </div>
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-2">
        {commissioners.map((name, index) => <div key={index} className="rounded-xl border border-black/10 bg-white p-3"><label className="block"><span className="text-xs font-bold text-black/55">Proposed Commissioner {index + 1} · Full name</span><input value={name} onChange={(event) => { setCommissioners((current) => current.map((value, i) => i === index ? event.target.value : value)); setPreview(false); }} placeholder="Full name" className="mt-2 w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-[#168DB8]" /></label><label className="mt-3 block"><span className="text-xs font-bold text-black/55">Optional KUHRSA member number</span><input value={commissionerMemberNumbers[index]} onChange={(event) => setCommissionerMemberNumbers((current) => current.map((value, i) => i === index ? event.target.value : value))} placeholder="Link member account if applicable" className="mt-2 w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-[#168DB8]" /></label></div>)}
      </div>

      <div className="mt-7 rounded-2xl bg-[#F8FBFC] p-5">
        <h3 className="text-sm font-black text-[#0B2633]">General Assembly approval evidence</h3>
        <p className="mt-1 text-xs leading-5 text-black/45">The seven proposed Commissioners do not assume office until the General Assembly approval is recorded.</p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="block"><span className="text-xs font-bold text-black/55">GA meeting / resolution reference</span><input value={meetingReference} onChange={(event) => { setMeetingReference(event.target.value); setPreview(false); }} placeholder="GA minutes / resolution number" className="mt-2 w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:border-[#168DB8]" /></label>
          <label className="block"><span className="text-xs font-bold text-black/55">Approval date</span><input type="date" value={approvalDate} onChange={(event) => { setApprovalDate(event.target.value); setPreview(false); }} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:border-[#168DB8]" /></label>
        </div>
        <label className="mt-4 flex items-start gap-3 text-sm leading-6 text-black/60"><input type="checkbox" checked={approvalConfirmed} onChange={(event) => { setApprovalConfirmed(event.target.checked); setPreview(false); }} className="mt-1 h-4 w-4 accent-[#168DB8]" /><span>I am recording that the General Assembly has approved the seven proposed Commissioners. This is preview-only. The actual GA approval must be recorded by a separately authorized actor.</span></label>
      </div>

      <fieldset disabled={commissionStatus !== "ACTIVE" || commissionerRecords.length !== 7} className="mt-7 disabled:opacity-45">
        <legend className="text-sm font-black text-[#0B2633]">Commissioners' internal leadership</legend>
        <p className="mt-1 text-xs leading-5 text-black/45">After General Assembly constitution, approved Commissioners elect their own Chairperson, Vice Chairperson and Secretary. Each office must be held by a different Commissioner. Online office selection is available only after the Commissioner account is linked to a KUHRSA member record; non-member account association requires a separate verified identity workflow.</p>
        <label className="mt-4 block"><span className="text-xs font-bold text-black/55">Commission meeting / internal election resolution reference</span><input value={leadershipElectionReference} onChange={(event) => setLeadershipElectionReference(event.target.value)} placeholder="Commission minutes / resolution reference" className="mt-2 w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm" /></label>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {(["CHAIRPERSON", "VICE_CHAIRPERSON", "SECRETARY"] as const).map((office) => (
            <div key={office} className="rounded-xl border border-black/10 bg-white p-3">
              <label className="block"><span className="text-xs font-bold text-black/55">Commission {office.replace(/_/g, " ")}</span>
                <select value={officeSelections[office]} onChange={(event) => setOfficeSelections((current) => ({ ...current, [office]: event.target.value }))} className="mt-2 w-full rounded-lg border border-black/10 px-3 py-2 text-xs">
                  <option value="">Select approved Commissioner</option>
                  {commissionerRecords.filter((item) => item.status === "APPROVED" && item.memberId && (!item.office || item.office === office)).map((item) => <option key={item.id} value={item.id}>{item.fullName}</option>)}
                </select>
              </label>
              <button type="button" disabled={saving || !officeSelections[office] || !leadershipElectionReference.trim()} onClick={() => recordInternalOffice(office)} className="mt-3 w-full rounded-lg bg-[#0B2633] px-3 py-2 text-xs font-bold text-white disabled:opacity-40">Record Commissioner election</button>
            </div>
          ))}
        </div>
      </fieldset>

      <button type="button" disabled={!canPreview} onClick={() => setPreview(true)} className="mt-6 rounded-xl bg-[#0B2633] px-5 py-3 text-sm font-bold text-white hover:bg-[#163C4B] disabled:cursor-not-allowed disabled:opacity-40">Preview setup record</button>
      <button type="button" disabled={!canSave} onClick={saveSetup} className="ml-3 mt-6 rounded-xl bg-[#168DB8] px-5 py-3 text-sm font-bold text-white hover:bg-[#11799D] disabled:cursor-not-allowed disabled:opacity-40">{saving ? "Saving IEC setup..." : commissionId ? "IEC setup saved" : "Save setup and submit to GA"}</button>
      {apiError && <p role="alert" className="mt-3 text-sm font-semibold text-red-600">{apiError}</p>}
      {apiMessage && <div className="mt-4 rounded-xl border border-[#168DB8]/20 bg-[#168DB8]/5 p-4 text-sm text-[#0B2633]">{apiMessage}<p className="mt-1 text-xs text-black/50">Commission ID: {commissionId}</p></div>}
      {commissionId && <p className="mt-3 text-xs text-black/45">Current IEC status: {commissionStatus ?? "Unknown"}. GA approval must be recorded by a separately authorized General Assembly actor, not by the setup creator or a Super Administrator acting only in that capacity.</p>}
      {commissionId && commissionStatus === "ACTIVE" && <div className="mt-7 rounded-2xl border border-[#168DB8]/20 bg-[#F8FBFC] p-5">
        <h3 className="text-sm font-black text-[#0B2633]">Open nominations</h3>
        <p className="mt-1 text-xs leading-5 text-black/45">This action is restricted to an approved Commissioner and requires University approval plus a complete ordered timetable: nominations, campaign and voting windows.</p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="block"><span className="text-xs font-bold text-black/55">Nominations open</span><input type="datetime-local" value={nominationsOpenAt} onChange={(event) => setNominationsOpenAt(event.target.value)} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm" /></label>
          <label className="block"><span className="text-xs font-bold text-black/55">Nominations close</span><input type="datetime-local" value={nominationsCloseAt} onChange={(event) => setNominationsCloseAt(event.target.value)} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm" /></label>
          <label className="block"><span className="text-xs font-bold text-black/55">Campaign starts</span><input type="datetime-local" value={campaignStartsAt} onChange={(event) => setCampaignStartsAt(event.target.value)} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm" /></label>
          <label className="block"><span className="text-xs font-bold text-black/55">Campaign ends</span><input type="datetime-local" value={campaignEndsAt} onChange={(event) => setCampaignEndsAt(event.target.value)} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm" /></label>
          <label className="block"><span className="text-xs font-bold text-black/55">Voting starts</span><input type="datetime-local" value={votingStartsAt} onChange={(event) => setVotingStartsAt(event.target.value)} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm" /></label>
          <label className="block"><span className="text-xs font-bold text-black/55">Voting ends</span><input type="datetime-local" value={votingEndsAt} onChange={(event) => setVotingEndsAt(event.target.value)} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm" /></label>
          <label className="block"><span className="text-xs font-bold text-black/55">University approval reference</span><input value={universityApprovalReference} onChange={(event) => setUniversityApprovalReference(event.target.value)} placeholder="University approval / letter reference" className="mt-2 w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm" /></label>
          <label className="block"><span className="text-xs font-bold text-black/55">University approval date</span><input type="date" value={universityApprovalAt} onChange={(event) => setUniversityApprovalAt(event.target.value)} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm" /></label>
        </div>
        <button type="button" disabled={saving || !nominationsOpenAt || !nominationsCloseAt || !campaignStartsAt || !campaignEndsAt || !votingStartsAt || !votingEndsAt || !universityApprovalReference.trim() || !universityApprovalAt} onClick={openNominations} className="mt-4 rounded-xl bg-[#0B2633] px-5 py-3 text-sm font-bold text-white disabled:opacity-40">{saving ? "Opening nominations…" : "Open nominations"}</button>
      </div>}
      {commissionId && commissionStatus === "AWAITING_GA_APPROVAL" && <button type="button" disabled={saving || !meetingReference.trim() || !approvalDate || !approvalConfirmed} onClick={recordApproval} className="mt-4 rounded-xl border border-[#168DB8] px-5 py-3 text-sm font-bold text-[#0B2633] disabled:opacity-40">{saving ? "Recording approval…" : "Record General Assembly approval"}</button>}
      {preview && <div className="mt-5 rounded-2xl border border-[#168DB8]/20 bg-[#168DB8]/5 p-5"><p className="text-xs font-black uppercase tracking-wider text-[#168DB8]">Local preview · official status is shown above</p><p className="mt-2 text-sm font-black text-[#0B2633]">Cycle {cycle} · Seven proposed Commissioners</p><p className="mt-1 text-xs text-black/55">Executive Board invitation: {invitationReference} · {invitationDate}</p><p className="mt-1 text-xs text-black/55">GA approval: {meetingReference} · {approvalDate}</p><ol className="mt-3 grid gap-2 sm:grid-cols-2">{commissioners.map((name,index)=><li key={index} className="text-sm text-black/65">{index+1}. {name}</li>)}</ol><p className="mt-3 text-xs text-black/55">Internal leadership: {["CHAIRPERSON", "VICE_CHAIRPERSON", "SECRETARY"].map((office) => commissionerRecords.find((item) => item.office === office)?.fullName ?? "Not yet elected").join(" · ")}</p><p className="mt-3 text-xs font-bold text-amber-700">This local preview is illustrative. Use the saved status and Commissioner actions above for official workflow records.</p></div>}
    </section>
  );
}
