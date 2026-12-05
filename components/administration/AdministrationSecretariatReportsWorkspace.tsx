"use client";

import { useCallback, useEffect, useState } from "react";
import { getSecretariatReports, type SecretariatReport } from "@/lib/secretariat-api";

export default function AdministrationSecretariatReportsWorkspace() {
  const [report,setReport]=useState<SecretariatReport|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const refresh=useCallback(async()=>{setLoading(true);setError("");try{setReport(await getSecretariatReports());}catch(e){setError(e instanceof Error?e.message:"Unable to load Secretariat reports.");}finally{setLoading(false);}},[]);
  useEffect(()=>{void refresh();},[refresh]);
  const card="rounded-2xl border border-black/[0.06] bg-white p-5";
  return <main className="mx-auto w-full max-w-[1500px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
    <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/[0.06] sm:p-8">
      <p className="text-xs font-black uppercase tracking-[0.17em] text-[#CE26A4]">Secretariat</p>
      <h1 className="mt-2 text-3xl font-black tracking-tight text-[#0B2633]">Reports</h1>
      <p className="mt-3 text-sm leading-6 text-black/50">Organization-scoped aggregate workflow counts. No correspondence contents or member-sensitive details are exposed here.</p>
    </section>
    {error&&<p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
    {loading?<p className="py-8 text-sm text-black/45">Loading reports…</p>:!report?<p className="py-8 text-sm text-black/45">No report data available.</p>:<>
      <p className="text-xs text-black/40">Generated {new Intl.DateTimeFormat("en-KE",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Nairobi"}).format(new Date(report.generatedAt))}</p>
      <section className="grid gap-4 sm:grid-cols-3">
        <div className={card}><p className="text-xs font-bold text-black/45">Correspondence groups</p><p className="mt-2 text-2xl font-black text-[#0B2633]">{report.correspondence.reduce((n,r)=>n+r.count,0)}</p></div>
        <div className={card}><p className="text-xs font-bold text-black/45">Letter drafts</p><p className="mt-2 text-2xl font-black text-[#0B2633]">{report.letterDrafts.reduce((n,r)=>n+r.count,0)}</p></div>
        <div className={card}><p className="text-xs font-bold text-black/45">Notice drafts</p><p className="mt-2 text-2xl font-black text-[#0B2633]">{report.noticeDrafts.reduce((n,r)=>n+r.count,0)}</p></div>
      </section>
      <section className="grid gap-4 lg:grid-cols-2">
        <div className={card}><h2 className="font-black text-[#0B2633]">Correspondence by direction and status</h2>{report.correspondence.length?report.correspondence.map((r,i)=><div key={i} className="flex justify-between border-b border-black/[0.06] py-3 text-sm"><span>{r.direction.replaceAll("_"," ")} · {r.status.replaceAll("_"," ")}</span><strong>{r.count}</strong></div>):<p className="py-4 text-sm text-black/45">No records.</p>}</div>
        <div className={card}><h2 className="font-black text-[#0B2633]">Draft status summary</h2>{[...report.letterDrafts.map(r=>({kind:"Letter",...r})),...report.noticeDrafts.map(r=>({kind:"Notice",...r}))].length?[...report.letterDrafts.map(r=>({kind:"Letter",...r})),...report.noticeDrafts.map(r=>({kind:"Notice",...r}))].map((r,i)=><div key={i} className="flex justify-between border-b border-black/[0.06] py-3 text-sm"><span>{r.kind} · {r.status.replaceAll("_"," ")}</span><strong>{r.count}</strong></div>):<p className="py-4 text-sm text-black/45">No drafts.</p>}</div>
      </section>
      <section className={card}><h2 className="font-black text-[#0B2633]">Document register</h2><p className="mt-3 text-sm text-black/55">Metadata records: {report.documents.total}</p><p className="mt-1 text-sm text-amber-700">Awaiting storage linkage: {report.documents.pendingStorageLink}</p></section>
    </>}
  </main>;
}
