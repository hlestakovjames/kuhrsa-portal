"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { getToken } from "@/lib/auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\\/+$/, "") ?? "http://localhost:3001";

type NotificationSummary = {
  total: number;
  statuses: { sent: number; failed: number; pending: number; cancelled: number };
  channels: { email: number; sms: number; inApp: number };
};
type NotificationItem = {
  id: string;
  type: string;
  channel: string;
  status: string;
  subject: string | null;
  createdAt: string;
};
type NotificationPage = { data: NotificationItem[] };
type Conversation = { id: string; subject: string; status: string; lastMessageAt: string };
type SupportCase = { id: string; reference: string; subject: string; status: string; priority: string; updatedAt: string };
type Feedback = { id: string; reference: string; subject: string; status: string; createdAt: string };

async function request<T>(path: string): Promise<T> {
  const token = getToken();
  if (!token) throw new Error("Your session has expired. Please sign in again.");
  const response = await fetch(`${API_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message = Array.isArray(payload?.message) ? payload.message.join(", ") : payload?.message;
    throw new Error(typeof message === "string" ? message : `Request failed (HTTP ${response.status}).`);
  }
  return payload as T;
}

function Metric({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-[0_6px_20px_rgba(11,38,51,0.03)]">
      <p className="text-[10px] font-black uppercase tracking-[0.14em] text-black/40">{label}</p>
      <p className="mt-2 text-2xl font-black tracking-tight text-[#0B2633]">{value}</p>
      {hint && <p className="mt-1 text-xs text-black/40">{hint}</p>}
    </div>
  );
}

function dateLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString("en-KE", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

export default function LiveCommunicationDashboard() {
  const [summary, setSummary] = useState<NotificationSummary | null>(null);
  const [recent, setRecent] = useState<NotificationItem[]>([]);
  const [conversations, setConversations] = useState<Conversation[] | null>(null);
  const [cases, setCases] = useState<SupportCase[] | null>(null);
  const [feedback, setFeedback] = useState<Feedback[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState<string[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setErrors([]);
    const tasks = await Promise.allSettled([
      request<NotificationSummary>("/notifications/summary"),
      request<NotificationPage>("/notifications?limit=5&page=1"),
      request<Conversation[]>("/messages/conversations"),
      request<SupportCase[]>("/support/cases"),
      request<Feedback[]>("/feedback"),
    ]);
    const nextErrors: string[] = [];
    if (tasks[0].status === "fulfilled") setSummary(tasks[0].value);
    else nextErrors.push("Notification metrics are unavailable.");
    if (tasks[1].status === "fulfilled") setRecent(tasks[1].value.data ?? []);
    else nextErrors.push("Recent notification activity is unavailable.");
    if (tasks[2].status === "fulfilled") setConversations(tasks[2].value);
    else nextErrors.push("Message metrics are unavailable.");
    if (tasks[3].status === "fulfilled") setCases(tasks[3].value);
    else nextErrors.push("Support metrics are unavailable.");
    if (tasks[4].status === "fulfilled") setFeedback(tasks[4].value);
    else nextErrors.push("Feedback metrics are unavailable.");
    setErrors(nextErrors);
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const openConversations = conversations?.filter((item) => item.status === "OPEN").length;
  const activeCases = cases?.filter((item) => !["RESOLVED", "CLOSED"].includes(item.status)).length;
  const awaitingFeedback = feedback?.filter((item) => ["SUBMITTED", "UNDER_REVIEW"].includes(item.status)).length;

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-white p-6 shadow-[0_8px_30px_rgba(11,38,51,0.04)] ring-1 ring-black/[0.06] sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.17em] text-[#CE26A4]">Communication</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-[#0B2633]">Communication Dashboard</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-black/50">Live organization-level overview of notifications, member conversations, support cases and feedback.</p>
          </div>
          <button type="button" onClick={() => void load()} disabled={loading} className="rounded-xl border border-black/10 px-4 py-2.5 text-xs font-bold text-[#0B2633] disabled:opacity-50">{loading ? "Refreshing…" : "Refresh data"}</button>
        </div>
      </section>

      {errors.length > 0 && <div role="status" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"><p className="font-bold">Some communication data could not be loaded.</p><ul className="mt-2 list-disc pl-5">{errors.map((error) => <li key={error}>{error}</li>)}</ul></div>}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Notifications Sent" value={summary?.statuses.sent ?? (loading ? "Loading…" : "Unavailable")} hint={summary ? `${summary.total} total records` : undefined} />
        <Metric label="Open Conversations" value={openConversations ?? (loading ? "Loading…" : "Unavailable")} />
        <Metric label="Active Support Cases" value={activeCases ?? (loading ? "Loading…" : "Unavailable")} />
        <Metric label="Feedback Awaiting Review" value={awaitingFeedback ?? (loading ? "Loading…" : "Unavailable")} />
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <Metric label="Email Notifications" value={summary?.channels.email ?? (loading ? "Loading…" : "Unavailable")} />
        <Metric label="In-app Notifications" value={summary?.channels.inApp ?? (loading ? "Loading…" : "Unavailable")} />
        <Metric label="Failed Notifications" value={summary?.statuses.failed ?? (loading ? "Loading…" : "Unavailable")} />
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-3xl bg-white p-6 ring-1 ring-black/[0.06]">
          <div className="flex items-center justify-between gap-3">
            <div><h2 className="text-lg font-black text-[#0B2633]">Recent Notifications</h2><p className="mt-1 text-sm text-black/40">Latest persisted notification records</p></div>
            <Link href="/administration/notifications" className="text-sm font-black text-[#CE26A4]">View all →</Link>
          </div>
          {recent.length === 0 ? <p className="mt-5 text-sm text-black/45">{loading ? "Loading recent activity…" : "No notification records are available."}</p> : (
            <div className="mt-5 space-y-3">{recent.map((item) => <div key={item.id} className="rounded-2xl bg-[#F8FBFC] p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate text-sm font-black text-[#0B2633]">{item.subject || item.type.replace(/_/g, " ")}</p><p className="mt-1 text-xs text-black/40">{item.channel.replace(/_/g, " ")} · {dateLabel(item.createdAt)}</p></div><span className="shrink-0 rounded-full bg-black/[0.05] px-2.5 py-1 text-[10px] font-black uppercase text-black/55">{item.status.replace(/_/g, " ")}</span></div></div>)}</div>
          )}
        </div>
        <div className="rounded-3xl bg-white p-6 ring-1 ring-black/[0.06]">
          <h2 className="text-lg font-black text-[#0B2633]">Communication Operations</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {[
              ["Messages", "/administration/communication/messages"],
              ["Support Cases", "/administration/communication/support"],
              ["Member Feedback", "/administration/communication/feedback"],
              ["Notifications", "/administration/notifications"],
            ].map(([label, href]) => <Link key={href} href={href} className="rounded-2xl bg-[#F8FBFC] p-4 text-sm font-bold text-[#0B2633] transition hover:bg-[#FFF7FC]">{label}</Link>)}
          </div>
        </div>
      </section>
      <p className="text-xs text-black/40">Metrics are calculated from organization-scoped records returned by the authenticated APIs. Unavailable data is shown separately; no delivery rates or campaign totals are inferred.</p>
    </div>
  );
}
