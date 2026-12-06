"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getToken } from "@/lib/auth";

type SupportCategory = "MEMBERSHIP" | "PAYMENTS" | "ACCOUNT_ACCESS" | "TECHNICAL" | "EVENTS" | "OTHER";
type SupportStatus = "OPEN" | "IN_PROGRESS" | "WAITING_ON_MEMBER" | "RESOLVED" | "CLOSED";
type SupportMessage = {
  id: string; senderUserId: string; body: string; createdAt: string;
  sender?: { id: string; firstName: string | null; lastName: string | null };
};
type SupportCase = {
  id: string; reference: string; subject: string; description: string;
  category: SupportCategory; priority: string; status: SupportStatus;
  createdAt: string; updatedAt: string;
  conversation: { messages: SupportMessage[]; _count?: { messages: number } };
};

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ?? "http://localhost:3001";
const categories: { value: SupportCategory; label: string }[] = [
  { value: "MEMBERSHIP", label: "Membership" },
  { value: "PAYMENTS", label: "Payments" },
  { value: "ACCOUNT_ACCESS", label: "Account access" },
  { value: "TECHNICAL", label: "Technical issue" },
  { value: "EVENTS", label: "Events and activities" },
  { value: "OTHER", label: "Other" },
];
const statusLabel: Record<SupportStatus, string> = {
  OPEN: "Open", IN_PROGRESS: "In progress", WAITING_ON_MEMBER: "Awaiting your response",
  RESOLVED: "Resolved", CLOSED: "Closed",
};

async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const token = getToken();
  if (!token) throw new Error("Your session has expired. Please sign in again.");
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message = Array.isArray(payload?.message) ? payload.message.join(", ") : payload?.message;
    throw new Error(typeof message === "string" ? message : `Support is unavailable (HTTP ${response.status}).`);
  }
  return payload as T;
}
function dateLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString("en-KE", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}
function statusStyle(status: SupportStatus) {
  if (status === "RESOLVED" || status === "CLOSED") return "bg-emerald-50 text-emerald-700";
  if (status === "WAITING_ON_MEMBER") return "bg-amber-50 text-amber-700";
  return "bg-[#168DB8]/10 text-[#168DB8]";
}

export default function MemberSupportWorkspace() {
  const router = useRouter();
  const [cases, setCases] = useState<SupportCase[]>([]);
  const [active, setActive] = useState<SupportCase | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [compose, setCompose] = useState(false);
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<SupportCategory>("OTHER");
  const [reply, setReply] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setCases(await request<SupportCase[]>("/support/me/cases")); }
    catch (e) {
      const message = e instanceof Error ? e.message : "Unable to load your support requests.";
      setError(message);
      if (/session|sign in/i.test(message)) router.replace("/login");
    } finally { setLoading(false); }
  }, [router]);
  useEffect(() => { void load(); }, [load]);

  const openCase = async (id: string) => {
    setError("");
    try { setActive(await request<SupportCase>(`/support/me/cases/${encodeURIComponent(id)}`)); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to open this request."); }
  };
  const createCase = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const created = await request<SupportCase>("/support/me/cases", "POST", { subject, description, category });
      setSubject(""); setDescription(""); setCategory("OTHER"); setCompose(false); setActive(created); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to submit your request."); }
    finally { setBusy(false); }
  };
  const sendReply = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!active) return;
    setBusy(true); setError("");
    try {
      await request(`/support/me/cases/${encodeURIComponent(active.id)}/messages`, "POST", { body: reply });
      setReply(""); await openCase(active.id); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to send your reply."); }
    finally { setBusy(false); }
  };

  return (
    <div className="mt-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-black/50">Submit a request and follow its progress with the KUHRSA team.</p>
          <p className="mt-1 text-xs text-black/35">Each request has a reference number and a private conversation thread.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => void load()} disabled={loading} className="rounded-xl border border-black/10 px-4 py-2.5 text-xs font-bold text-[#0B2633] disabled:opacity-50">{loading ? "Refreshing…" : "Refresh"}</button>
          <button type="button" onClick={() => { setCompose((v) => !v); setActive(null); }} className="rounded-xl bg-[#0B2633] px-4 py-2.5 text-xs font-black text-white">{compose ? "Close form" : "New support request"}</button>
        </div>
      </div>
      {error && <p role="alert" className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{error}</p>}
      {compose ? (
        <form onSubmit={createCase} className="space-y-4 rounded-2xl border border-black/[0.06] bg-white p-5 shadow-sm">
          <h2 className="text-lg font-black text-[#0B2633]">Submit a support request</h2>
          <label className="block text-xs font-bold text-black/55">Category
            <select value={category} onChange={(e) => setCategory(e.target.value as SupportCategory)} className="mt-2 w-full rounded-xl border border-black/10 px-4 py-3 text-sm">
              {categories.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
          <label className="block text-xs font-bold text-black/55">Subject
            <input required minLength={3} maxLength={180} value={subject} onChange={(e) => setSubject(e.target.value)} className="mt-2 w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-[#168DB8]" placeholder="Briefly describe what you need help with" />
          </label>
          <label className="block text-xs font-bold text-black/55">Description
            <textarea required minLength={10} maxLength={10000} rows={5} value={description} onChange={(e) => setDescription(e.target.value)} className="mt-2 w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-[#168DB8]" placeholder="Include the details needed to help resolve your request…" />
          </label>
          <button disabled={busy} className="rounded-xl bg-[#168DB8] px-5 py-3 text-xs font-black text-white disabled:opacity-50">{busy ? "Submitting…" : "Submit request"}</button>
        </form>
      ) : (
        <div className="grid min-h-[540px] gap-4 lg:grid-cols-[0.85fr_1.15fr]">
          <section className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-sm">
            <div className="border-b border-black/[0.05] px-5 py-4"><h2 className="text-sm font-black text-[#0B2633]">Your support requests</h2><p className="mt-1 text-xs text-black/40">{cases.length} request{cases.length === 1 ? "" : "s"}</p></div>
            {loading ? <p className="p-5 text-sm text-black/45">Loading requests…</p> : cases.length === 0 ? <p className="p-5 text-sm text-black/45">You have not submitted a support request yet.</p> : (
              <div className="divide-y divide-black/[0.05]">{cases.map((item) => (
                <button key={item.id} type="button" onClick={() => void openCase(item.id)} className={`block w-full p-4 text-left transition hover:bg-[#F8FBFC] ${active?.id === item.id ? "bg-[#168DB8]/5" : ""}`}>
                  <div className="flex items-center justify-between gap-2"><span className="truncate text-sm font-black text-[#0B2633]">{item.subject}</span><span className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-black ${statusStyle(item.status)}`}>{statusLabel[item.status]}</span></div>
                  <p className="mt-1 text-[10px] font-bold text-[#168DB8]">{item.reference} · {categories.find((x) => x.value === item.category)?.label ?? item.category}</p>
                  <p className="mt-2 line-clamp-2 text-xs leading-5 text-black/45">{item.conversation.messages[0]?.body ?? item.description}</p>
                  <p className="mt-2 text-[10px] text-black/30">Updated {dateLabel(item.updatedAt)}</p>
                </button>
              ))}</div>
            )}
          </section>
          <section className="flex min-h-[540px] flex-col rounded-2xl border border-black/[0.06] bg-white shadow-sm">
            {!active ? <div className="flex flex-1 items-center justify-center p-8 text-center"><div><p className="text-sm font-black text-[#0B2633]">Select a support request</p><p className="mt-2 text-xs text-black/45">Choose a request to view its history and respond to the KUHRSA team.</p></div></div> : (
              <>
                <div className="border-b border-black/[0.05] px-5 py-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-sm font-black text-[#0B2633]">{active.subject}</h2><p className="mt-1 text-xs text-[#168DB8]">{active.reference} · {categories.find((x) => x.value === active.category)?.label}</p></div><span className={`rounded-full px-3 py-1.5 text-[10px] font-black ${statusStyle(active.status)}`}>{statusLabel[active.status]}</span></div></div>
                <div className="flex-1 space-y-3 overflow-y-auto p-5">{active.conversation.messages.map((item) => <article key={item.id} className={`max-w-[90%] rounded-2xl p-4 ${item.senderUserId === active.conversation.messages[0]?.senderUserId ? "bg-[#F2F8FA]" : "ml-auto bg-[#168DB8]/10"}`}><p className="whitespace-pre-wrap text-sm leading-6 text-[#0B2633]">{item.body}</p><p className="mt-2 text-[10px] text-black/35">{item.sender?.firstName ? `${item.sender.firstName} ${item.sender.lastName ?? ""}` : "KUHRSA team"} · {dateLabel(item.createdAt)}</p></article>)}</div>
                {active.status !== "RESOLVED" && active.status !== "CLOSED" ? <form onSubmit={sendReply} className="border-t border-black/[0.05] p-4"><textarea required maxLength={10000} rows={3} value={reply} onChange={(e) => setReply(e.target.value)} className="w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-[#168DB8]" placeholder="Add information or reply to the KUHRSA team…" /><div className="mt-3 flex justify-end"><button disabled={busy} className="rounded-xl bg-[#168DB8] px-5 py-3 text-xs font-black text-white disabled:opacity-50">{busy ? "Sending…" : "Send reply"}</button></div></form> : <p className="border-t border-black/[0.05] p-4 text-xs text-black/45">This request is {statusLabel[active.status].toLowerCase()}. Submit a new request if you need further assistance.</p>}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
