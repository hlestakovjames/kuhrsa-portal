"use client";

import { useCallback, useEffect, useState } from "react";
import { getToken } from "@/lib/auth";

type Status = "OPEN" | "IN_PROGRESS" | "WAITING_ON_MEMBER" | "RESOLVED" | "CLOSED";
type Priority = "LOW" | "NORMAL" | "HIGH" | "URGENT";
type Message = { id: string; senderUserId: string; body: string; createdAt: string; sender?: { firstName: string | null; lastName: string | null } };
type CaseRecord = {
  id: string; reference: string; subject: string; description: string;
  category: string; priority: Priority; status: Status; updatedAt: string;
  member: { memberNumber: string; user?: { id: string; firstName: string | null; lastName: string | null; email: string } | null };
  assignedTo?: { id: string; firstName: string | null; lastName: string | null; email: string } | null;
  conversation: { messages: Message[] };
};
const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ?? "http://localhost:3001";
const statuses: { value: Status; label: string }[] = [
  { value: "OPEN", label: "Open" }, { value: "IN_PROGRESS", label: "In progress" },
  { value: "WAITING_ON_MEMBER", label: "Awaiting member" }, { value: "RESOLVED", label: "Resolved" }, { value: "CLOSED", label: "Closed" },
];
const priorities: { value: Priority; label: string }[] = [
  { value: "LOW", label: "Low" }, { value: "NORMAL", label: "Normal" }, { value: "HIGH", label: "High" }, { value: "URGENT", label: "Urgent" },
];
async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const token = getToken();
  if (!token) throw new Error("Your session has expired. Please sign in again.");
  const response = await fetch(`${API_URL}${path}`, {
    method, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }), cache: "no-store",
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message = Array.isArray(payload?.message) ? payload.message.join(", ") : payload?.message;
    throw new Error(typeof message === "string" ? message : `Support request failed (HTTP ${response.status}).`);
  }
  return payload as T;
}
function dateLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString("en-KE", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
export default function OrganizationSupportWorkspace() {
  const [cases, setCases] = useState<CaseRecord[]>([]);
  const [active, setActive] = useState<CaseRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reply, setReply] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | Status>("ALL");
  const [priorityFilter, setPriorityFilter] = useState<"ALL" | Priority>("ALL");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setCases(await request<CaseRecord[]>("/support/cases")); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load support cases."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const openCase = async (id: string) => {
    setError("");
    try { setActive(await request<CaseRecord>(`/support/cases/${encodeURIComponent(id)}`)); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to open this case."); }
  };
  const update = async (patch: { status?: Status; priority?: Priority }) => {
    if (!active) return;
    setBusy(true); setError("");
    try { await request(`/support/cases/${encodeURIComponent(active.id)}`, "PATCH", patch); await openCase(active.id); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to update this case."); }
    finally { setBusy(false); }
  };
  const updateAssignment = async (action: "assign" | "unassign") => {
    if (!active) return;
    setBusy(true); setError("");
    try {
      const updated = await request<CaseRecord>(
        `/support/cases/${encodeURIComponent(active.id)}/${action === "assign" ? "assign-me" : "unassign"}`,
        "POST",
      );
      setActive(updated);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to update case assignment.");
    } finally {
      setBusy(false);
    }
  };
  const sendReply = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!active) return;
    setBusy(true); setError("");
    try { await request(`/support/cases/${encodeURIComponent(active.id)}/messages`, "POST", { body: reply }); setReply(""); await openCase(active.id); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to send the response."); }
    finally { setBusy(false); }
  };
  const memberName = (item: CaseRecord) => [item.member.user?.firstName, item.member.user?.lastName].filter(Boolean).join(" ") || item.member.memberNumber;
  const filteredCases = cases.filter((item) => {
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || [item.subject, item.reference, item.member.memberNumber, item.member.user?.firstName, item.member.user?.lastName, item.member.user?.email].some((value) => value?.toLowerCase().includes(query));
    return matchesSearch && (statusFilter === "ALL" || item.status === statusFilter) && (priorityFilter === "ALL" || item.priority === priorityFilter);
  });
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm text-black/50">Review and manage member support requests within your organization.</p><p className="mt-1 text-xs text-black/35">Responses are recorded in the case thread and trigger the member's in-app notification.</p></div><button type="button" onClick={() => void load()} disabled={loading} className="rounded-xl border border-black/10 px-4 py-2.5 text-xs font-bold text-[#0B2633] disabled:opacity-50">{loading ? "Refreshing…" : "Refresh cases"}</button></div>
      {error && <p role="alert" className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{error}</p>}
      <div className="grid min-h-[620px] gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-sm"><div className="border-b border-black/[0.05] px-5 py-4"><h2 className="text-sm font-black text-[#0B2633]">Support case queue</h2><p className="mt-1 text-xs text-black/40">{filteredCases.length} shown · {cases.length} total</p></div>
          {loading ? <p className="p-5 text-sm text-black/45">Loading cases…</p> : cases.length === 0 ? <p className="p-5 text-sm text-black/45">No support cases have been submitted.</p> : <><div className="grid gap-2 border-b border-black/[0.05] p-4 sm:grid-cols-3"><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search subject, member or reference" className="rounded-xl border border-black/10 px-3 py-2 text-xs sm:col-span-3" /><select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as "ALL" | Status)} className="rounded-xl border border-black/10 px-3 py-2 text-xs"><option value="ALL">All statuses</option>{statuses.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select><select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value as "ALL" | Priority)} className="rounded-xl border border-black/10 px-3 py-2 text-xs"><option value="ALL">All priorities</option>{priorities.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></div>{filteredCases.length === 0 ? <p className="p-5 text-sm text-black/45">No cases match these filters.</p> : <div className="divide-y divide-black/[0.05]">{filteredCases.map((item) => <button key={item.id} type="button" onClick={() => void openCase(item.id)} className={`block w-full p-4 text-left transition hover:bg-[#F8FBFC] ${active?.id === item.id ? "bg-[#168DB8]/5" : ""}`}><div className="flex items-center justify-between gap-2"><span className="truncate text-sm font-black text-[#0B2633]">{item.subject}</span><span className="rounded-full bg-[#168DB8]/10 px-2 py-1 text-[9px] font-black text-[#168DB8]">{item.status.replaceAll("_", " ")}</span></div><p className="mt-1 text-[10px] font-bold text-[#168DB8]">{item.reference} · {memberName(item)}</p><p className="mt-1 text-[10px] text-black/35">Assigned to: {item.assignedTo ? [item.assignedTo.firstName, item.assignedTo.lastName].filter(Boolean).join(" ") || item.assignedTo.email : "Unassigned"}</p><p className="mt-2 line-clamp-2 text-xs leading-5 text-black/45">{item.conversation.messages[item.conversation.messages.length - 1]?.body ?? item.description}</p><p className="mt-2 text-[10px] text-black/30">{item.category.replaceAll("_", " ")} · {item.priority} · {dateLabel(item.updatedAt)}</p></button>)}</div>}</>}
        </section>
        <section className="flex min-h-[620px] flex-col rounded-2xl border border-black/[0.06] bg-white shadow-sm">
          {!active ? <div className="flex flex-1 items-center justify-center p-8 text-center"><div><p className="text-sm font-black text-[#0B2633]">Select a support case</p><p className="mt-2 text-xs text-black/45">Review the request, communicate with the member and manage its status.</p></div></div> : <>
            <div className="border-b border-black/[0.05] p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-sm font-black text-[#0B2633]">{active.subject}</h2><p className="mt-1 text-xs text-[#168DB8]">{active.reference} · {memberName(active)} · {active.member.memberNumber}</p><p className="mt-1 text-xs text-black/40">{active.member.user?.email ?? "No email on account"} · {active.category.replaceAll("_", " ")}</p>
              <p className="mt-2 text-xs text-black/45">Assigned to: {active.assignedTo ? [active.assignedTo.firstName, active.assignedTo.lastName].filter(Boolean).join(" ") || active.assignedTo.email : "Unassigned"}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => void updateAssignment("assign")} disabled={busy} className="rounded-xl border border-[#168DB8]/25 bg-[#168DB8]/5 px-3 py-2 text-[10px] font-black text-[#0B617F] disabled:opacity-50">Assign to me</button>
                {active.assignedTo && <button type="button" onClick={() => void updateAssignment("unassign")} disabled={busy} className="rounded-xl border border-black/10 px-3 py-2 text-[10px] font-black text-black/55 disabled:opacity-50">Unassign</button>}
              </div></div><span className="rounded-full bg-black/5 px-3 py-1.5 text-[10px] font-black">{active.status.replaceAll("_", " ")}</span></div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-[10px] font-black uppercase tracking-wider text-black/40">Status<select disabled={busy} value={active.status} onChange={(e) => void update({ status: e.target.value as Status })} className="mt-2 w-full rounded-xl border border-black/10 px-3 py-2.5 text-xs font-bold text-[#0B2633]">{statuses.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></label><label className="text-[10px] font-black uppercase tracking-wider text-black/40">Priority<select disabled={busy} value={active.priority} onChange={(e) => void update({ priority: e.target.value as Priority })} className="mt-2 w-full rounded-xl border border-black/10 px-3 py-2.5 text-xs font-bold text-[#0B2633]">{priorities.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}</select></label></div>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-5">{active.conversation.messages.map((item) => <article key={item.id} className={`max-w-[90%] rounded-2xl p-4 ${item.senderUserId === active.member.user?.id ? "bg-[#F2F8FA]" : "ml-auto bg-[#168DB8]/10"}`}><p className="whitespace-pre-wrap text-sm leading-6 text-[#0B2633]">{item.body}</p><p className="mt-2 text-[10px] text-black/35">{item.sender?.firstName ? `${item.sender.firstName} ${item.sender.lastName ?? ""}` : item.senderUserId === active.member.user?.id ? "Member" : "KUHRSA staff"} · {dateLabel(item.createdAt)}</p></article>)}</div>
            {active.status !== "RESOLVED" && active.status !== "CLOSED" ? <form onSubmit={sendReply} className="border-t border-black/[0.05] p-4"><textarea required maxLength={10000} rows={3} value={reply} onChange={(e) => setReply(e.target.value)} className="w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-[#168DB8]" placeholder="Write a response to the member…" /><div className="mt-3 flex justify-end"><button disabled={busy} className="rounded-xl bg-[#0B2633] px-5 py-3 text-xs font-black text-white disabled:opacity-50">{busy ? "Sending…" : "Send response"}</button></div></form> : <p className="border-t border-black/[0.05] p-4 text-xs text-black/45">This case is closed. Change its status to reopen it if further action is required.</p>}
          </>}
        </section>
      </div>
    </div>
  );
}
