"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { getToken } from "@/lib/auth";

type Channel = "EMAIL" | "SMS" | "IN_APP" | null;
type RecordItem = {
  id: string;
  type: string;
  channel: string;
  status: string;
  subject?: string | null;
  templateKey?: string | null;
  createdAt: string;
  sentAt?: string | null;
  failedAt?: string | null;
  errorMessage?: string | null;
  attempts: number;
};
type PageResult = {
  data: RecordItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
};
type Summary = {
  total: number;
  statuses: { sent: number; failed: number; pending: number; cancelled: number };
  channels: { email: number; sms: number; inApp: number };
};
const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ?? "http://localhost:3001";

async function request<T>(path: string): Promise<T> {
  const token = getToken();
  if (!token) throw new Error("Your session has expired. Please sign in again.");
  const response = await fetch(`${API_URL}${path}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message = Array.isArray(payload?.message) ? payload.message.join(", ") : payload?.message;
    throw new Error(typeof message === "string" ? message : `Communication records are unavailable (HTTP ${response.status}).`);
  }
  return payload as T;
}
function dateLabel(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-KE", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
function Metric({ label, value }: { label: string; value: number | string }) {
  return <div className="rounded-2xl border border-black/[0.06] bg-white p-4"><p className="text-[10px] font-black uppercase tracking-[0.14em] text-black/40">{label}</p><p className="mt-2 text-2xl font-black text-[#0B2633]">{value}</p></div>;
}

export default function CommunicationActivityWorkspace({ channel, title, description }: { channel: Channel; title: string; description: string }) {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [records, setRecords] = useState<RecordItem[]>([]);
  const [pagination, setPagination] = useState<PageResult["pagination"] | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(page), limit: "25" });
      if (channel) params.set("channel", channel);
      if (status !== "ALL") params.set("status", status);
      if (search) params.set("search", search);
      const [nextSummary, nextPage] = await Promise.all([
        request<Summary>("/notifications/summary"),
        request<PageResult>(`/notifications?${params.toString()}`),
      ]);
      setSummary(nextSummary);
      setRecords(nextPage.data ?? []);
      setPagination(nextPage.pagination ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load communication activity.");
    } finally {
      setLoading(false);
    }
  }, [channel, page, search, status]);

  useEffect(() => { void load(); }, [load]);
  const applySearch = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); setPage(1); setSearch(searchInput.trim()); };
  const setStatusFilter = (value: string) => { setStatus(value); setPage(1); };
  const channelTotal = !summary ? null : channel === "EMAIL" ? summary.channels.email : channel === "SMS" ? summary.channels.sms : channel === "IN_APP" ? summary.channels.inApp : summary.total;

  return (
    <div className="space-y-5">
      <section className="rounded-3xl bg-white p-6 ring-1 ring-black/[0.06] sm:p-7">
        <h2 className="text-xl font-black text-[#0B2633]">{title}</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-black/50">{description}</p>
      </section>
      {error && <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">{error}</p>}
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label={channel ? `${channel.replace("_", "-")} Records` : "All Records"} value={channelTotal ?? (loading ? "Loading…" : "Unavailable")} />
        <Metric label="Org. Sent" value={summary ? summary.statuses.sent : loading ? "Loading…" : "Unavailable"} />
        <Metric label="Org. Failed" value={summary ? summary.statuses.failed : loading ? "Loading…" : "Unavailable"} />
        <Metric label="Org. Pending" value={summary ? summary.statuses.pending : loading ? "Loading…" : "Unavailable"} />
      </section>
      <section className="overflow-hidden rounded-3xl border border-black/[0.06] bg-white">
        <div className="border-b border-black/[0.06] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-sm font-black text-[#0B2633]">Persisted activity</h3><p className="mt-1 text-xs text-black/40">Records from the central notification service</p></div><span className="text-xs font-bold text-black/45">{pagination ? `${pagination.total} matching records` : "—"}</span></div>
          <form onSubmit={applySearch} className="mt-4 grid gap-2 sm:grid-cols-[1fr_180px_auto]">
            <input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search subject, template or type" className="rounded-xl border border-black/10 px-3 py-2.5 text-xs outline-none focus:border-[#168DB8]" />
            <select value={status} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-xl border border-black/10 px-3 py-2.5 text-xs"><option value="ALL">All statuses</option><option value="SENT">Sent</option><option value="FAILED">Failed</option><option value="PENDING">Pending</option><option value="CANCELLED">Cancelled</option></select>
            <button type="submit" className="rounded-xl bg-[#168DB8] px-4 py-2.5 text-xs font-black text-white">Search</button>
          </form>
        </div>
        {loading ? <p className="p-6 text-sm text-black/45">Loading records…</p> : records.length === 0 ? <p className="p-6 text-sm text-black/45">No records match these filters.</p> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-[#F7FAFB] text-[10px] uppercase tracking-wider text-black/40"><tr><th className="px-5 py-3">Communication</th><th className="px-5 py-3">Channel</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Attempts</th><th className="px-5 py-3">Created</th><th className="px-5 py-3">Outcome</th></tr></thead><tbody className="divide-y divide-black/[0.05]">{records.map((item) => <tr key={item.id}><td className="px-5 py-4"><p className="font-bold text-[#0B2633]">{item.subject || item.type.replace(/_/g, " ")}</p><p className="mt-1 text-[10px] text-black/40">{item.templateKey || item.type}</p></td><td className="px-5 py-4 text-xs">{item.channel.replace(/_/g, " ")}</td><td className="px-5 py-4"><span className="rounded-full bg-black/[0.05] px-2.5 py-1 text-[10px] font-black uppercase">{item.status}</span></td><td className="px-5 py-4 text-xs tabular-nums">{item.attempts}</td><td className="px-5 py-4 text-xs text-black/55">{dateLabel(item.createdAt)}</td><td className="px-5 py-4 text-xs text-black/55">{item.status === "FAILED" ? item.errorMessage || dateLabel(item.failedAt) : dateLabel(item.sentAt)}</td></tr>)}</tbody></table></div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] p-4"><p className="text-xs text-black/45">{pagination ? `Page ${pagination.page} of ${Math.max(1, pagination.totalPages)}` : " "}</p><div className="flex gap-2"><button type="button" disabled={loading || page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-lg border border-black/10 px-3 py-2 text-xs font-bold disabled:opacity-40">Previous</button><button type="button" disabled={loading || !pagination || page >= pagination.totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-black/10 px-3 py-2 text-xs font-bold disabled:opacity-40">Next</button></div></div>
      </section>
      <p className="text-xs text-black/40">Figures reflect stored notification records, not inferred campaign totals or delivery-rate estimates. Recipient contact details are not displayed.</p>
    </div>
  );
}
