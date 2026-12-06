"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { getToken } from "@/lib/auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\\/+$/, "") ?? "http://localhost:3001";

type Summary = {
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

type NotificationPage = {
  data: NotificationItem[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
};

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
    throw new Error(typeof message === "string" ? message : `Communication data is unavailable (HTTP ${response.status}).`);
  }
  return payload as T;
}

function Metric({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-2xl border border-black/[0.06] bg-white p-4">
      <p className="text-[10px] font-black uppercase tracking-[0.14em] text-black/40">{label}</p>
      <p className="mt-2 text-2xl font-black text-[#0B2633]">{value}</p>
    </div>
  );
}

export default function OrganizationCommunicationSummary({
  audience,
}: {
  audience: "administration" | "executive";
}) {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [recent, setRecent] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [summaryResult, page] = await Promise.all([
        request<Summary>("/notifications/summary"),
        request<NotificationPage>("/notifications?limit=5&page=1"),
      ]);
      setSummary(summaryResult);
      setRecent(page.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load communication activity.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const destination = audience === "administration"
    ? "/administration/notifications"
    : "/executive/communication/notifications";

  return (
    <section className="mt-7 rounded-3xl border border-black/[0.06] bg-[#F8FBFC] p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.14em] text-[#168DB8]">Communication</p>
          <h2 className="mt-1 text-xl font-black text-[#0B2633]">Live notification activity</h2>
          <p className="mt-1 text-sm text-black/50">Organization-level delivery information available to your role.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => void load()} disabled={loading} className="rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-bold text-[#0B2633] disabled:opacity-50">
            {loading ? "Refreshing…" : "Refresh"}
          </button>
          <Link href={destination} className="rounded-xl bg-[#168DB8] px-3 py-2 text-xs font-bold text-white">Open notifications</Link>
        </div>
      </div>

      {error && <p role="alert" className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{error}</p>}

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label="Total Notifications" value={summary ? summary.total : loading ? "Loading…" : "Unavailable"} />
        <Metric label="Sent" value={summary ? summary.statuses.sent : loading ? "Loading…" : "Unavailable"} />
        <Metric label="Failed" value={summary ? summary.statuses.failed : loading ? "Loading…" : "Unavailable"} />
        <Metric label="Pending" value={summary ? summary.statuses.pending : loading ? "Loading…" : "Unavailable"} />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Metric label="Email" value={summary ? summary.channels.email : loading ? "Loading…" : "Unavailable"} />
        <Metric label="SMS" value={summary ? summary.channels.sms : loading ? "Loading…" : "Unavailable"} />
        <Metric label="In-app" value={summary ? summary.channels.inApp : loading ? "Loading…" : "Unavailable"} />
      </div>

      <div className="mt-6">
        <h3 className="text-sm font-black text-[#0B2633]">Recent notification activity</h3>
        {loading && recent.length === 0 ? (
          <p className="mt-3 text-sm text-black/45">Loading recent activity…</p>
        ) : recent.length === 0 ? (
          <p className="mt-3 text-sm text-black/45">No notification records are available.</p>
        ) : (
          <ul className="mt-3 divide-y divide-black/[0.06] rounded-2xl border border-black/[0.06] bg-white">
            {recent.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#0B2633]">{item.subject || item.type.replace(/_/g, " ")}</p>
                  <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-black/40">{item.channel.replace(/_/g, " ")} · {new Date(item.createdAt).toLocaleString("en-KE")}</p>
                </div>
                <span className="rounded-full bg-[#168DB8]/10 px-3 py-1 text-[10px] font-black uppercase text-[#168DB8]">{item.status.replace(/_/g, " ")}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="mt-3 text-xs text-black/40">Data is restricted by the backend to your authenticated organization and notification-view permission. SMS figures reflect stored records; SMS delivery remains outside the current implementation scope.</p>
    </section>
  );
}
