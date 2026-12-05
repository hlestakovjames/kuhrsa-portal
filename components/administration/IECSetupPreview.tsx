"use client";

import { useState } from "react";

export default function IECSetupPreview() {
  const [cycle, setCycle] = useState("2026/27");
  const [commissioners, setCommissioners] = useState(Array.from({ length: 7 }, () => ""));
  const [meetingReference, setMeetingReference] = useState("");
  const [approvalDate, setApprovalDate] = useState("");
  const [approvalConfirmed, setApprovalConfirmed] = useState(false);
  const [chairperson, setChairperson] = useState("");
  const [viceChairperson, setViceChairperson] = useState("");
  const [secretary, setSecretary] = useState("");
  const [preview, setPreview] = useState(false);
  const filledCount = commissioners.filter((name) => name.trim().length > 0).length;
  const canPreview = Boolean(cycle.trim() && filledCount === 7 && approvalConfirmed && meetingReference.trim() && approvalDate);

  return (
    <section className="rounded-3xl border border-black/[0.06] bg-white p-6 shadow-[0_8px_30px_rgba(11,38,51,0.04)] sm:p-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div><p className="text-xs font-black uppercase tracking-[0.15em] text-[#CE26A4]">Interactive mock form</p><h2 className="mt-2 text-xl font-black text-[#0B2633]">IEC setup and approval record</h2><p className="mt-2 text-sm leading-6 text-black/50">Prepare a local preview of the seven proposed Commissioners and General Assembly approval evidence.</p></div>
        <span className="w-fit rounded-full bg-amber-50 px-3 py-1.5 text-[10px] font-black uppercase text-amber-700">Not saved · Not activated</span>
      </div>
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <label className="block"><span className="text-xs font-bold text-black/55">Electoral cycle</span><input value={cycle} onChange={(event) => { setCycle(event.target.value); setPreview(false); }} className="mt-2 w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-[#168DB8]" /></label>
        <div className="rounded-xl bg-[#F8FBFC] p-4"><p className="text-xs font-bold text-black/50">Commissioner nominations</p><p className="mt-1 text-2xl font-black text-[#0B2633]">{filledCount} / 7</p><p className="text-xs text-black/45">Exactly seven proposed nominees are required for the preview.</p></div>
      </div>
      <div className="mt-6 grid gap-3 md:grid-cols-2">
        {commissioners.map((name, index) => <label key={index} className="block"><span className="text-xs font-bold text-black/55">Proposed Commissioner {index + 1}</span><input value={name} onChange={(event) => { setCommissioners((current) => current.map((value, i) => i === index ? event.target.value : value)); setPreview(false); }} placeholder="Full name" className="mt-2 w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-[#168DB8]" /></label>)}
      </div>
      <div className="mt-7 rounded-2xl bg-[#F8FBFC] p-5">
        <h3 className="text-sm font-black text-[#0B2633]">General Assembly approval evidence</h3>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="block"><span className="text-xs font-bold text-black/55">GA meeting / resolution reference</span><input value={meetingReference} onChange={(event) => { setMeetingReference(event.target.value); setPreview(false); }} placeholder="e.g. GA minutes / resolution number" className="mt-2 w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:border-[#168DB8]" /></label>
          <label className="block"><span className="text-xs font-bold text-black/55">Approval date</span><input type="date" value={approvalDate} onChange={(event) => { setApprovalDate(event.target.value); setPreview(false); }} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:border-[#168DB8]" /></label>
        </div>
        <label className="mt-4 flex items-start gap-3 text-sm leading-6 text-black/60"><input type="checkbox" checked={approvalConfirmed} onChange={(event) => { setApprovalConfirmed(event.target.checked); setPreview(false); }} className="mt-1 h-4 w-4 accent-[#168DB8]" /><span>I am recording that the General Assembly has approved the seven proposed Commissioners. This checkbox is a local demonstration only and is not legal or system approval.</span></label>
      </div>
      <div className="mt-7">
        <h3 className="text-sm font-black text-[#0B2633]">Commissioners' internal leadership (after constitution)</h3>
        <p className="mt-1 text-xs leading-5 text-black/45">These officers are elected by the Commissioners themselves; they are not separate Executive Board elective offices.</p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {[[chairperson,setChairperson,"Commission Chairperson"],[viceChairperson,setViceChairperson,"Commission Vice Chairperson"],[secretary,setSecretary,"Commission Secretary"]].map(([value,setter,label]) => <label key={label as string} className="block"><span className="text-xs font-bold text-black/55">{label as string}</span><input value={value as string} onChange={(event) => { (setter as (value:string)=>void)(event.target.value); setPreview(false); }} placeholder="Full name" className="mt-2 w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-[#168DB8]" /></label>)}
        </div>
      </div>
      <button type="button" disabled={!canPreview} onClick={() => setPreview(true)} className="mt-6 rounded-xl bg-[#0B2633] px-5 py-3 text-sm font-bold text-white hover:bg-[#163C4B] disabled:cursor-not-allowed disabled:opacity-40">Preview setup record</button>
      {preview && <div className="mt-5 rounded-2xl border border-[#168DB8]/20 bg-[#168DB8]/5 p-5"><p className="text-xs font-black uppercase tracking-wider text-[#168DB8]">Local preview only · IEC remains non-operational</p><p className="mt-2 text-sm font-black text-[#0B2633]">Cycle {cycle} · Seven proposed Commissioners</p><p className="mt-1 text-xs text-black/55">GA approval reference: {meetingReference} · {approvalDate}</p><ol className="mt-3 grid gap-2 sm:grid-cols-2">{commissioners.map((name,index)=><li key={index} className="text-sm text-black/65">{index+1}. {name}</li>)}</ol><p className="mt-3 text-xs text-black/55">Internal leadership preview: {chairperson || "—"} / {viceChairperson || "—"} / {secretary || "—"}</p><p className="mt-3 text-xs font-bold text-amber-700">This preview does not save nominations, verify approval, create the Commission, grant IEC permissions or activate any election operation.</p></div>}
    </section>
  );
}
