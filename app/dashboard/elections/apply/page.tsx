"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import ProtectedPortal from "@/components/auth/ProtectedPortal";
import { electionsApi } from "@/lib/elections-api";

type Cycle = { id: string; title: string; status: string; nominationsCloseAt: string };
type Position = { id: string; code: string; name: string };
type Application = { id: string; status: string; submittedAt?: string; position?: { name: string }; electionCycle?: { title: string }; reviewReason?: string | null };

const steps = [
  ["1", "Election announcement", "Review the cycle, available elective offices, nomination deadline and IEC notices."],
  ["2", "Eligibility check", "The backend verifies Student category, active membership, active account and verified four-year entitlement."],
  ["3", "Submit application", "Apply for one individual office or submit the Chairperson/Vice Chairperson joint ticket."],
  ["4", "IEC vetting", "Only approved Commissioners can review applications and record vetting decisions."],
  ["5", "Candidate confirmation", "Track the IEC decision and any clarification request in My Applications."],
  ["6", "Campaign and voting", "Campaign and voting are enabled only under the authorized election timetable and ballot method."],
  ["7", "Results and petitions", "Tally, preliminary results, petitions, final results, oath and assumption remain distinct stages."],
];

function ApplicationForm() {
  const searchParams = useSearchParams();
  const requestedCycleId = searchParams.get('cycleId');
  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [eligibility, setEligibility] = useState<{ eligible: boolean; reasonCodes: string[]; policyVersion: string } | null>(null);
  const [cycleId, setCycleId] = useState("");
  const [positionId, setPositionId] = useState("");
  const [runningMateNumber, setRunningMateNumber] = useState("");
  const [statement, setStatement] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function refreshApplications() {
    try { setApplications(await electionsApi.myApplications()); } catch { /* retain loaded history if the API is temporarily unavailable */ }
  }

  useEffect(() => {
    let active = true;
    Promise.all([electionsApi.openCycles(), electionsApi.electivePositions(), electionsApi.myApplications(), electionsApi.memberEligibility()])
      .then(([cycleData, positionData, applicationData, eligibilityData]) => {
        if (!active) return;
        setCycles(cycleData);
        setPositions(positionData);
        setApplications(applicationData);
        setEligibility(eligibilityData);
        const requested = cycleData.find((cycle) => cycle.id === requestedCycleId);
        if (requested || cycleData[0]) setCycleId((requested ?? cycleData[0]).id);
      })
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "Unable to load Elections data."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [requestedCycleId]);

  const selectedPosition = useMemo(() => positions.find((item) => item.id === positionId), [positions, positionId]);
  const isJointTicket = selectedPosition?.code === "CHAIRPERSON";
  const visiblePositions = positions.filter((item) => item.code !== "VICE_CHAIRPERSON");
  const canSubmit = Boolean(cycleId && positionId && statement.trim() && acknowledged && eligibility?.eligible === true && (!isJointTicket || runningMateNumber.trim()) && !saving);

  async function submit() {
    if (!canSubmit) return;
    setSaving(true); setError(""); setSuccess("");
    try {
      let runningMateMemberId: string | undefined;
      if (isJointTicket) {
        const runningMate = await electionsApi.lookupRunningMate(runningMateNumber.trim());
        runningMateMemberId = runningMate.id;
      }
      const application = await electionsApi.submitApplication(cycleId, { positionId, runningMateMemberId, statement: statement.trim() });
      setSuccess(`Application submitted successfully. Reference: ${application.id}`);
      setStatement(""); setRunningMateNumber(""); setAcknowledged(false);
      await refreshApplications();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to submit the application.");
    } finally { setSaving(false); }
  }

  return (
    <section className="rounded-3xl border border-black/[0.06] bg-white p-6 shadow-[0_8px_30px_rgba(11,38,51,0.04)] sm:p-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div><p className="text-xs font-black uppercase tracking-[0.15em] text-[#168DB8]">Connected application workspace</p><h2 className="mt-2 text-xl font-black text-[#0B2633]">Apply for an elective position</h2><p className="mt-2 text-sm leading-6 text-black/50">Applications are submitted to the Elections backend and checked against current membership eligibility.</p></div>
        <span className="w-fit rounded-full bg-[#168DB8]/10 px-3 py-1.5 text-[10px] font-black uppercase text-[#168DB8]">Live API</span>
      </div>

      {eligibility && <div className={`mt-6 rounded-2xl p-4 ${eligibility.eligible ? "bg-emerald-50" : "bg-amber-50"}`}><p className="text-sm font-black text-[#0B2633]">Your current election eligibility: {eligibility.eligible ? "Eligible" : "Not yet eligible"}</p><p className="mt-1 text-xs text-black/55">Policy {eligibility.policyVersion}</p>{!eligibility.eligible && <p className="mt-2 text-xs leading-5 text-amber-800">The system requires membership verification and a current active membership period. Reasons: {eligibility.reasonCodes.join(", ").replace(/_/g, " ").toLowerCase()}.</p>}</div>}
      {loading ? <p className="mt-6 text-sm text-black/50">Loading current election opportunities…</p> : cycles.length === 0 ? <div className="mt-6 rounded-2xl bg-[#F8FBFC] p-5"><p className="text-sm font-black text-[#0B2633]">No open nominations</p><p className="mt-2 text-xs leading-5 text-black/50">There is currently no election cycle accepting applications. Check back when the IEC opens nominations.</p></div> : (
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <label className="block"><span className="text-xs font-bold text-black/55">Election cycle</span><select value={cycleId} onChange={(event) => setCycleId(event.target.value)} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:border-[#168DB8]">{cycles.map((cycle) => <option key={cycle.id} value={cycle.id}>{cycle.title}</option>)}</select></label>
          <label className="block"><span className="text-xs font-bold text-black/55">Position / ticket</span><select value={positionId} onChange={(event) => setPositionId(event.target.value)} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:border-[#168DB8]"><option value="">Select an elective office</option>{visiblePositions.map((item) => <option key={item.id} value={item.id}>{item.code === "CHAIRPERSON" ? "Chairperson + Vice Chairperson — Joint Ticket" : item.name}</option>)}</select></label>
          {isJointTicket && <label className="block md:col-span-2"><span className="text-xs font-bold text-black/55">Proposed Vice Chairperson running mate — KUHRSA member number</span><input value={runningMateNumber} onChange={(event) => setRunningMateNumber(event.target.value)} placeholder="Enter the running mate's KUHRSA member number" className="mt-2 w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-[#168DB8]" /><span className="mt-1 block text-xs text-black/40">The backend verifies the running mate's Student eligibility before accepting the joint ticket.</span></label>}
          <label className="block md:col-span-2"><span className="text-xs font-bold text-black/55">Candidate statement / motivation</span><textarea value={statement} onChange={(event) => setStatement(event.target.value)} rows={5} placeholder="Briefly explain your interest, experience and priorities…" className="mt-2 w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-[#168DB8]" /></label>
        </div>
      )}

      <label className="mt-5 flex items-start gap-3 text-sm leading-6 text-black/60"><input type="checkbox" checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} className="mt-1 h-4 w-4 accent-[#168DB8]" /><span>I confirm that the information provided is accurate and understand that submission does not guarantee approval; the IEC conducts candidate vetting.</span></label>
      <button type="button" disabled={!canSubmit} onClick={submit} className="mt-6 rounded-xl bg-[#0B2633] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#163C4B] disabled:cursor-not-allowed disabled:opacity-40">{saving ? "Submitting…" : "Submit application"}</button>
      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {success && <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">{success}</p>}

      <div className="mt-8 border-t border-black/[0.06] pt-6">
        <h3 className="text-base font-black text-[#0B2633]">My Applications</h3>
        {applications.length === 0 ? <p className="mt-3 text-xs text-black/45">You have no submitted election applications.</p> : <div className="mt-3 space-y-3">{applications.map((application) => <div key={application.id} className="rounded-xl bg-[#F8FBFC] p-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-bold text-[#0B2633]">{application.position?.name ?? "Elective position"}</p><span className="rounded-full bg-white px-3 py-1 text-[10px] font-black uppercase text-[#168DB8]">{application.status.replace(/_/g, " ")}</span></div><p className="mt-1 text-xs text-black/45">{application.electionCycle?.title ?? "Election cycle"} · Ref {application.id}</p>{application.reviewReason && <p className="mt-2 text-xs text-amber-700">{application.reviewReason}</p>}</div>)}</div>}
      </div>
    </section>
  );
}

function ApplicationWorkspace() {
  return <div className="mx-auto w-full max-w-[1400px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
    <section className="rounded-3xl bg-[#0B2633] p-7 text-white sm:p-9"><p className="text-xs font-black uppercase tracking-[0.16em] text-[#9DDDF1]">Member portal / Elections</p><h1 className="mt-3 text-3xl font-black tracking-tight">Candidate application</h1><p className="mt-3 max-w-3xl text-sm leading-6 text-white/65">Submit your application for an elective KUHRSA office. Only eligible Student members may contest elective Executive Board positions.</p></section>
    <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
      <Suspense fallback={<div className="rounded-2xl bg-white p-6 text-sm text-black/50">Loading application form…</div>}><ApplicationForm /></Suspense>
      <section className="rounded-3xl border border-black/[0.06] bg-white p-6"><h2 className="text-lg font-black text-[#0B2633]">Application journey</h2><div className="mt-5 space-y-4">{steps.map(([number,title,detail]) => <div key={number} className="flex gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#168DB8]/10 text-xs font-black text-[#168DB8]">{number}</span><div><h3 className="text-sm font-black text-[#0B2633]">{title}</h3><p className="mt-1 text-xs leading-5 text-black/50">{detail}</p></div></div>)}</div></section>
    </div>
    <Link href="/dashboard/elections" className="inline-flex rounded-xl border border-black/10 px-4 py-3 text-sm font-bold text-[#0B2633] hover:bg-black/[0.03]">Back to Elections</Link>
  </div>;
}

export default function ElectionApplicationPage() {
  return <ProtectedPortal portal="member"><ApplicationWorkspace /></ProtectedPortal>;
}
