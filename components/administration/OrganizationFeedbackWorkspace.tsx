"use client";

import { useCallback, useEffect, useState } from "react";
import { getToken } from "@/lib/auth";

type FeedbackRecord = {
  id: string;
  reference: string;
  subject: string;
  message: string;
  category: string;
  status: "SUBMITTED" | "UNDER_REVIEW" | "RESPONDED" | "RESOLVED" | "CLOSED";
  staffResponse: string | null;
  respondedAt: string | null;
  createdAt: string;
  member: {
    memberNumber: string;
    user: { firstName: string | null; lastName: string | null; email: string } | null;
  };
};

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ?? "http://localhost:3001";
const statuses: FeedbackRecord["status"][] = ["SUBMITTED", "UNDER_REVIEW", "RESPONDED", "RESOLVED", "CLOSED"];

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
    throw new Error(typeof message === "string" ? message : `Feedback request failed (HTTP ${response.status}).`);
  }
  return payload as T;
}

function dateLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString("en-KE", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

export default function OrganizationFeedbackWorkspace() {
  const [records, setRecords] = useState<FeedbackRecord[]>([]);
  const [active, setActive] = useState<FeedbackRecord | null>(null);
  const [status, setStatus] = useState<FeedbackRecord["status"]>("UNDER_REVIEW");
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | FeedbackRecord["status"]>("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await request<FeedbackRecord[]>("/feedback");
      setRecords(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load feedback submissions.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const categories = Array.from(new Set(records.map((item) => item.category))).sort();
  const filteredRecords = records.filter((item) => {
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || [item.subject, item.reference, item.message, item.member.memberNumber, item.member.user?.firstName, item.member.user?.lastName, item.member.user?.email].some((value) => value?.toLowerCase().includes(query));
    return matchesSearch && (statusFilter === "ALL" || item.status === statusFilter) && (categoryFilter === "ALL" || item.category === categoryFilter);
  });

  const selectRecord = async (record: FeedbackRecord) => {
    setActive(record);
    setStatus(record.status);
    setResponse(record.staffResponse ?? "");
    setSuccess("");
    setError("");
    try {
      const detail = await request<FeedbackRecord>(`/feedback/${encodeURIComponent(record.id)}`);
      setActive(detail);
      setStatus(detail.status);
      setResponse(detail.staffResponse ?? "");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to open this feedback submission.");
    }
  };

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!active) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const updated = await request<FeedbackRecord>(`/feedback/${encodeURIComponent(active.id)}`, "PATCH", {
        status,
        ...(response.trim() && response.trim() !== (active.staffResponse ?? "").trim() ? { response: response.trim() } : {}),
      });
      setActive({ ...active, ...updated });
      setSuccess("Feedback record updated.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to update feedback.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-black/45">Review member submissions and provide an official response.</p>
        <button type="button" onClick={() => void load()} disabled={loading} className="rounded-xl border border-black/10 px-4 py-2 text-xs font-black text-[#0B2633] disabled:opacity-50">Refresh</button>
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {success && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{success}</p>}
      {loading ? <p className="rounded-2xl bg-white p-5 text-sm text-black/45">Loading feedback…</p> : records.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-black/10 bg-white p-6 text-sm text-black/45">No member feedback has been submitted.</p>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
          <section className="space-y-3">
            <div className="grid gap-2 rounded-2xl border border-black/[0.06] bg-white p-3"><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search subject, member or reference" className="rounded-xl border border-black/10 px-3 py-2 text-xs" /><div className="grid grid-cols-2 gap-2"><select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as "ALL" | FeedbackRecord["status"])} className="rounded-xl border border-black/10 px-3 py-2 text-xs"><option value="ALL">All statuses</option>{statuses.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select><select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2 text-xs"><option value="ALL">All categories</option>{categories.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select></div><p className="text-[10px] text-black/40">{filteredRecords.length} shown · {records.length} total</p></div>
            {filteredRecords.length === 0 ? <p className="rounded-2xl border border-dashed border-black/10 p-5 text-sm text-black/45">No feedback records match these filters.</p> : filteredRecords.map((item) => {
              const name = [item.member.user?.firstName, item.member.user?.lastName].filter(Boolean).join(" ") || item.member.memberNumber;
              return <button type="button" key={item.id} onClick={() => void selectRecord(item)} className={`w-full rounded-2xl border p-4 text-left transition ${active?.id === item.id ? "border-[#168DB8] bg-[#168DB8]/5" : "border-black/[0.06] bg-white hover:border-[#168DB8]/40"}`}>
                <div className="flex items-start justify-between gap-3"><p className="text-sm font-black text-[#0B2633]">{item.subject}</p><span className="text-[10px] font-black uppercase text-[#168DB8]">{item.status.replaceAll("_", " ")}</span></div>
                <p className="mt-1 text-xs text-black/45">{item.reference} · {name}</p>
                <p className="mt-2 line-clamp-2 text-xs leading-5 text-black/50">{item.message}</p>
                <p className="mt-2 text-[10px] text-black/35">{dateLabel(item.createdAt)}</p>
              </button>;
            })}
          </section>
          <section className="rounded-2xl border border-black/[0.06] bg-white p-5 sm:p-6">
            {active ? <>
              <div className="border-b border-black/[0.06] pb-4">
                <p className="text-[10px] font-black uppercase tracking-wider text-[#168DB8]">{active.reference} · {active.category.replaceAll("_", " ")}</p>
                <h2 className="mt-2 text-lg font-black text-[#0B2633]">{active.subject}</h2>
                <p className="mt-1 text-xs text-black/40">{[active.member.user?.firstName, active.member.user?.lastName].filter(Boolean).join(" ") || active.member.memberNumber} · {active.member.user?.email ?? "No email recorded"}</p>
              </div>
              <p className="whitespace-pre-wrap py-5 text-sm leading-6 text-black/65">{active.message}</p>
              <form onSubmit={save} className="space-y-4 border-t border-black/[0.06] pt-5">
                <label className="block text-xs font-bold text-black/55">Status
                  <select value={status} onChange={(e) => setStatus(e.target.value as FeedbackRecord["status"])} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm">
                    {statuses.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}
                  </select>
                </label>
                <label className="block text-xs font-bold text-black/55">Official response
                  <textarea rows={5} maxLength={10000} value={response} onChange={(e) => setResponse(e.target.value)} className="mt-2 w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-[#168DB8]" placeholder="Write a response visible to the member…" />
                </label>
                <div className="flex justify-end"><button type="submit" disabled={busy} className="rounded-xl bg-[#0B2633] px-5 py-3 text-xs font-black text-white disabled:opacity-50">{busy ? "Saving…" : "Save update"}</button></div>
              </form>
            </> : <p className="py-12 text-center text-sm text-black/40">Select a feedback submission to review it.</p>}
          </section>
        </div>
      )}
    </div>
  );
}
