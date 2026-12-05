"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getMemberServiceStaffQueue,
  updateMemberServiceRequestStatus,
  type StaffMemberServiceRequest,
  type MemberServiceRequestStatus,
} from "@/lib/member-services-api";

const statuses: MemberServiceRequestStatus[] = [
  "RECEIVED", "IN_REVIEW", "IN_PROGRESS", "WAITING_FOR_MEMBER",
  "WAITING_FOR_EXTERNAL_PARTY", "RESOLVED", "REJECTED", "CLOSED",
];

const labels: Record<MemberServiceRequestStatus, string> = {
  SUBMITTED: "Submitted", RECEIVED: "Received", IN_REVIEW: "In review",
  IN_PROGRESS: "In progress", WAITING_FOR_MEMBER: "Awaiting member",
  WAITING_FOR_EXTERNAL_PARTY: "Awaiting external party", RESOLVED: "Resolved",
  REJECTED: "Rejected", WITHDRAWN: "Withdrawn", CLOSED: "Closed",
};

function date(value: string) {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "Date unavailable" :
    new Intl.DateTimeFormat("en-KE", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Nairobi" }).format(parsed);
}

export default function AdministrationMemberServicesWorkspace() {
  const [items, setItems] = useState<StaffMemberServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selected, setSelected] = useState<Record<string, MemberServiceRequestStatus>>({});
  const [responses, setResponses] = useState<Record<string, string>>({});

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getMemberServiceStaffQueue();
      setItems(result);
      setSelected(Object.fromEntries(result.map((item) => [item.id, item.status])));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load the staff request queue.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  async function update(item: StaffMemberServiceRequest) {
    const nextStatus = selected[item.id] ?? item.status;
    const response = responses[item.id]?.trim();
    if (nextStatus === item.status && !response) {
      setError("Choose a different status or enter a member-visible response.");
      return;
    }
    setBusyId(item.id);
    setError("");
    setSuccess("");
    try {
      await updateMemberServiceRequestStatus(item.id, {
        status: nextStatus,
        ...(response ? { memberVisibleResponse: response } : {}),
      });
      setResponses((current) => ({ ...current, [item.id]: "" }));
      setSuccess(`Request ${item.reference} updated.`);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The request could not be updated.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <main className="mx-auto w-full max-w-[1500px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <section className="rounded-3xl bg-white p-6 shadow-[0_8px_30px_rgba(11,38,51,0.04)] ring-1 ring-black/[0.06] sm:p-8">
        <p className="text-xs font-black uppercase tracking-[0.17em] text-[#168DB8]">Member Services · Administration</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-[#0B2633]">Service Request Queue</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-black/50">Review requests submitted by members, update their workflow status and provide responses visible to the requesting member.</p>
      </section>

      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
      {success && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">{success}</p>}

      {loading ? <section className="rounded-2xl bg-white p-8 text-sm text-black/50">Loading service requests…</section> :
        items.length === 0 ? <section className="rounded-2xl bg-white p-8 text-sm text-black/50">No service requests are currently available.</section> :
        <section className="space-y-4">
          {items.map((item) => (
            <article key={item.id} className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-[0_6px_20px_rgba(11,38,51,0.03)]">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.13em] text-[#168DB8]">{item.reference}</p>
                  <h2 className="mt-2 text-base font-black text-[#0B2633]">{item.subject}</h2>
                  <p className="mt-1 text-xs text-black/45">{item.serviceTitle} · {item.member?.memberNumber ?? "Member number unavailable"} · {item.member?.category ?? "Category unavailable"}</p>
                  <p className="mt-1 text-xs text-black/40">Submitted {date(item.submittedAt)}</p>
                </div>
                <span className="rounded-full bg-[#168DB8]/10 px-3 py-1.5 text-[10px] font-black text-[#168DB8]">{labels[item.status]}</span>
              </div>
              <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-black/60">{item.description}</p>
              {item.latestMemberVisibleResponse && <div className="mt-4 rounded-xl bg-[#F8FBFC] p-4"><p className="text-[10px] font-black uppercase tracking-widest text-black/35">Last member-visible response</p><p className="mt-2 text-sm text-black/60">{item.latestMemberVisibleResponse}</p></div>}
              <div className="mt-5 grid gap-3 md:grid-cols-[1fr_2fr_auto]">
                <label className="text-xs font-bold text-black/55">Update status
                  <select value={selected[item.id] ?? item.status} onChange={(event) => setSelected((current) => ({ ...current, [item.id]: event.target.value as MemberServiceRequestStatus }))} className="mt-2 w-full rounded-xl border border-black/10 bg-[#F8FBFC] px-3 py-3 text-sm">
                    {([item.status, ...statuses.filter((status) => status !== item.status)]).map((status) => <option key={status} value={status}>{labels[status]}</option>)}
                  </select>
                </label>
                <label className="text-xs font-bold text-black/55">Member-visible response
                  <textarea value={responses[item.id] ?? ""} onChange={(event) => setResponses((current) => ({ ...current, [item.id]: event.target.value }))} rows={2} maxLength={2000} className="mt-2 w-full rounded-xl border border-black/10 bg-[#F8FBFC] px-3 py-3 text-sm" placeholder="Optional response shown to the member" />
                </label>
                <button type="button" onClick={() => void update(item)} disabled={busyId === item.id} className="self-end rounded-xl bg-[#0B2633] px-5 py-3 text-xs font-black text-white disabled:opacity-50">{busyId === item.id ? "Saving…" : "Save update"}</button>
              </div>
            </article>
          ))}
        </section>}
    </main>
  );
}
