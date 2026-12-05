"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import ProtectedDashboard from "@/components/auth/ProtectedDashboard";

const individualPositions = [
  "Secretary General",
  "Treasurer / Finance Director",
  "Publicity Secretary / Public Relations Officer",
  "Legal Affairs Secretary",
  "Academic and Research Director",
  "Membership and Welfare Director",
  "Sports, Culture and Talent Director",
  "Organizing Secretary",
];

const steps = [
  ["1", "Election announcement", "Review the cycle, available elective offices, nomination opening and deadline, voting dates and IEC notices."],
  ["2", "Eligibility check", "Only eligible Student members may apply. Membership and constitutional qualifications are checked by the authorized election process."],
  ["3", "Submit application", "Complete the application for an individual office, or submit the Chairperson/Vice Chairperson joint ticket with the proposed running mate."],
  ["4", "IEC vetting", "The Independent Electoral Commission reviews the submission and may request clarification before recording its decision."],
  ["5", "Candidate confirmation", "Approved applicants appear in the official candidate list. Rejected applicants receive the recorded reason and any applicable review guidance."],
  ["6", "Campaign and voting", "Approved candidates campaign under IEC rules. Eligible Student members cast a secret ballot during the authorized voting window."],
  ["7", "Results and petitions", "Tally, preliminary results, petitions, final results and assumption of office remain distinct stages."],
];

function ApplicationForm() {
  const [position, setPosition] = useState("");
  const [runningMate, setRunningMate] = useState("");
  const [statement, setStatement] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const isJointTicket = position === "Chairperson and Vice Chairperson (Joint Ticket)";
  const canPreview = Boolean(position && statement.trim() && acknowledged && (!isJointTicket || runningMate.trim()));
  const selectedLabel = useMemo(() => position || "No position selected", [position]);

  return (
    <section className="rounded-3xl border border-black/[0.06] bg-white p-6 shadow-[0_8px_30px_rgba(11,38,51,0.04)] sm:p-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"><div><p className="text-xs font-black uppercase tracking-[0.15em] text-[#168DB8]">Application workspace</p><h2 className="mt-2 text-xl font-black text-[#0B2633]">Apply for an elective position</h2><p className="mt-2 text-sm leading-6 text-black/50">This is a frontend preview using demonstration data. It does not submit or register an official application.</p></div><span className="w-fit rounded-full bg-amber-50 px-3 py-1.5 text-[10px] font-black uppercase text-amber-700">Mock workflow</span></div>
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <label className="block"><span className="text-xs font-bold text-black/55">Position / ticket</span><select value={position} onChange={(event) => { setPosition(event.target.value); setShowPreview(false); }} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm text-[#0B2633] outline-none focus:border-[#168DB8]"><option value="">Select an elective office</option><option value="Chairperson and Vice Chairperson (Joint Ticket)">Chairperson + Vice Chairperson — Joint Ticket</option>{individualPositions.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        {isJointTicket ? <label className="block"><span className="text-xs font-bold text-black/55">Proposed Vice Chairperson running mate</span><input value={runningMate} onChange={(event) => { setRunningMate(event.target.value); setShowPreview(false); }} placeholder="Enter running mate's full name" className="mt-2 w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-[#168DB8]" /></label> : <div className="rounded-xl bg-[#F8FBFC] p-4 text-xs leading-5 text-black/50">The other elective offices use individual applications. No deputy offices are available in this approved position list.</div>}
        <label className="block md:col-span-2"><span className="text-xs font-bold text-black/55">Candidate statement / motivation</span><textarea value={statement} onChange={(event) => { setStatement(event.target.value); setShowPreview(false); }} rows={5} placeholder="Briefly explain your interest, experience and priorities..." className="mt-2 w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-[#168DB8]" /></label>
      </div>
      <label className="mt-5 flex items-start gap-3 text-sm leading-6 text-black/60"><input type="checkbox" checked={acknowledged} onChange={(event) => { setAcknowledged(event.target.checked); setShowPreview(false); }} className="mt-1 h-4 w-4 accent-[#168DB8]" /><span>I confirm that the information provided is accurate and understand that submission does not guarantee approval; the IEC conducts candidate vetting.</span></label>
      <button type="button" disabled={!canPreview} onClick={() => setShowPreview(true)} className="mt-6 rounded-xl bg-[#0B2633] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#163C4B] disabled:cursor-not-allowed disabled:opacity-40">Preview application</button>
      {showPreview && <div className="mt-5 rounded-2xl border border-[#168DB8]/20 bg-[#168DB8]/5 p-5"><p className="text-xs font-black uppercase tracking-wider text-[#168DB8]">Local preview only · Not submitted</p><p className="mt-2 text-sm font-black text-[#0B2633]">{selectedLabel}</p>{isJointTicket && <p className="mt-1 text-sm text-black/60">Proposed running mate: {runningMate}</p>}<p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-black/60">{statement}</p><p className="mt-3 text-xs text-black/45">A real submission endpoint, eligibility decision and acknowledgement reference will be connected after the backend workflow is agreed.</p></div>}
    </section>
  );
}

function ApplicationWorkspace() {
  return <div className="mx-auto w-full max-w-[1400px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
    <section className="rounded-3xl bg-[#0B2633] p-7 text-white sm:p-9"><p className="text-xs font-black uppercase tracking-[0.16em] text-[#9DDDF1]">Member portal / Elections</p><h1 className="mt-3 text-3xl font-black tracking-tight">Candidate application</h1><p className="mt-3 max-w-3xl text-sm leading-6 text-white/65">Follow the member application journey for a KUHRSA election. Only eligible Student members may contest elective Executive Board positions.</p></section>
    <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
      <ApplicationForm />
      <section className="rounded-3xl border border-black/[0.06] bg-white p-6"><h2 className="text-lg font-black text-[#0B2633]">Application journey</h2><div className="mt-5 space-y-4">{steps.map(([number,title,detail]) => <div key={number} className="flex gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#168DB8]/10 text-xs font-black text-[#168DB8]">{number}</span><div><h3 className="text-sm font-black text-[#0B2633]">{title}</h3><p className="mt-1 text-xs leading-5 text-black/50">{detail}</p></div></div>)}</div></section>
    </div>
    <section className="grid gap-4 md:grid-cols-3"><div className="rounded-2xl bg-white p-5 ring-1 ring-black/[0.06]"><h3 className="text-sm font-black text-[#0B2633]">My Applications</h3><p className="mt-2 text-xs leading-5 text-black/50">A future application list will show DRAFT, SUBMITTED, UNDER REVIEW, CLARIFICATION REQUIRED, APPROVED, REJECTED or WITHDRAWN.</p></div><div className="rounded-2xl bg-white p-5 ring-1 ring-black/[0.06]"><h3 className="text-sm font-black text-[#0B2633]">IEC review</h3><p className="mt-2 text-xs leading-5 text-black/50">Only the independent IEC may perform candidate vetting and record the official decision.</p></div><div className="rounded-2xl bg-white p-5 ring-1 ring-black/[0.06]"><h3 className="text-sm font-black text-[#0B2633]">After approval</h3><p className="mt-2 text-xs leading-5 text-black/50">Approved candidates appear in the candidate directory and receive campaign and voting timetable information.</p></div></section>
    <Link href="/dashboard/elections" className="inline-flex rounded-xl border border-black/10 px-4 py-3 text-sm font-bold text-[#0B2633] hover:bg-black/[0.03]">Back to Elections</Link>
  </div>;
}

export default function ElectionApplicationPage() {
  return <ProtectedDashboard portal="member" title="Candidate Application" description="Apply for a KUHRSA elective position." memberView="elections-overview"><ApplicationWorkspace /></ProtectedDashboard>;
}
