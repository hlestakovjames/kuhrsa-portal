"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { getToken } from "@/lib/auth";

type FeedbackCategory = "GENERAL" | "MEMBERSHIP" | "EVENTS" | "FINANCE" | "COMMUNICATION" | "TECHNICAL" | "OTHER";
type FeedbackRecord = {
  id: string;
  reference: string;
  subject: string;
  message: string;
  category: FeedbackCategory;
  status: "SUBMITTED" | "UNDER_REVIEW" | "RESPONDED" | "RESOLVED" | "CLOSED";
  staffResponse: string | null;
  respondedAt: string | null;
  createdAt: string;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ?? "http://localhost:3001";
const categories: { value: FeedbackCategory; label: string }[] = [
  { value: "GENERAL", label: "General" },
  { value: "MEMBERSHIP", label: "Membership" },
  { value: "EVENTS", label: "Events & activities" },
  { value: "FINANCE", label: "Finance & payments" },
  { value: "COMMUNICATION", label: "Communication" },
  { value: "TECHNICAL", label: "Technical" },
  { value: "OTHER", label: "Other" },
];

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

function statusStyle(status: FeedbackRecord["status"]) {
  if (status === "RESOLVED" || status === "CLOSED") return "bg-black/[0.05] text-black/55";
  if (status === "RESPONDED") return "bg-emerald-50 text-emerald-700";
  return "bg-[#168DB8]/10 text-[#168DB8]";
}

export default function MemberFeedbackWorkspace() {
  const [records, setRecords] = useState<FeedbackRecord[]>([]);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState<FeedbackCategory>("GENERAL");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setRecords(await request<FeedbackRecord[]>("/feedback/me"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load your feedback.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await request<FeedbackRecord>("/feedback/me", "POST", { subject, message, category });
      setSubject("");
      setMessage("");
      setCategory("GENERAL");
      setSuccess("Your feedback has been submitted.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to submit feedback.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-black/[0.06] bg-white p-6 shadow-[0_8px_30px_rgba(11,38,51,0.04)] sm:p-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-black text-[#0B2633]">Share your feedback</h2>
            <p className="mt-1 text-sm text-black/45">Your submission is visible to authorized KUHRSA communication staff.</p>
          </div>
          <span className="text-xs font-bold text-black/40">Private to KUHRSA</span>
        </div>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-xs font-bold text-black/55">Subject
            <input required minLength={3} maxLength={180} value={subject} onChange={(e) => setSubject(e.target.value)} className="mt-2 w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-[#168DB8]" placeholder="What would you like us to know?" />
          </label>
          <label className="block text-xs font-bold text-black/55">Category
            <select value={category} onChange={(e) => setCategory(e.target.value as FeedbackCategory)} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:border-[#168DB8]">
              {categories.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
          <label className="block text-xs font-bold text-black/55">Feedback
            <textarea required minLength={10} maxLength={10000} rows={5} value={message} onChange={(e) => setMessage(e.target.value)} className="mt-2 w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-[#168DB8]" placeholder="Describe your experience or suggestion…" />
          </label>
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {success && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{success}</p>}
          <div className="flex justify-end">
            <button type="submit" disabled={busy} className="rounded-xl bg-[#168DB8] px-5 py-3 text-xs font-black text-white disabled:opacity-50">{busy ? "Submitting…" : "Submit feedback"}</button>
          </div>
        </form>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-black text-[#0B2633]">Your submissions</h2>
          <button type="button" onClick={() => void load()} disabled={loading} className="text-xs font-black text-[#168DB8] disabled:opacity-50">Refresh</button>
        </div>
        {loading ? <p className="rounded-2xl bg-white p-5 text-sm text-black/45">Loading your feedback…</p> : records.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-black/10 bg-white p-6 text-sm text-black/45">You have not submitted feedback yet.</p>
        ) : records.map((item) => (
          <article key={item.id} className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-[0_8px_30px_rgba(11,38,51,0.04)]">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-sm font-black text-[#0B2633]">{item.subject}</p>
                <p className="mt-1 text-xs text-black/40">{item.reference} · {item.category.replaceAll("_", " ")} · {dateLabel(item.createdAt)}</p>
              </div>
              <span className={`inline-flex w-fit rounded-full px-3 py-1.5 text-[10px] font-black uppercase ${statusStyle(item.status)}`}>{item.status.replaceAll("_", " ")}</span>
            </div>
            <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-black/65">{item.message}</p>
            {item.staffResponse && <div className="mt-4 rounded-xl bg-[#F8FBFC] p-4"><p className="text-[10px] font-black uppercase tracking-wider text-[#168DB8]">KUHRSA response</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#0B2633]">{item.staffResponse}</p>{item.respondedAt && <p className="mt-2 text-[11px] text-black/35">{dateLabel(item.respondedAt)}</p>}</div>}
          </article>
        ))}
      </section>
    </div>
  );
}
