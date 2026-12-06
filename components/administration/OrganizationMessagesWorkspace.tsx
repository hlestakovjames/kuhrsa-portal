"use client";

import { useCallback, useEffect, useState } from "react";
import { getToken } from "@/lib/auth";

type MessageRecord = {
  id: string;
  senderUserId: string;
  body: string;
  readAt: string | null;
  createdAt: string;
  sender?: { id: string; firstName: string | null; lastName: string | null };
};

type ConversationRecord = {
  id: string;
  subject: string;
  status: "OPEN" | "CLOSED";
  lastMessageAt: string;
  member: {
    id: string;
    memberNumber: string;
    category: string;
    user?: { id: string; firstName: string | null; lastName: string | null; email: string } | null;
  };
  latestMessage?: Pick<MessageRecord, "id" | "body" | "senderUserId" | "createdAt" | "readAt"> | null;
  messages?: MessageRecord[];
  _count?: { messages: number };
};

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ?? "http://localhost:3001";

async function apiRequest<T>(path: string, method = "GET", body?: unknown): Promise<T> {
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
    throw new Error(typeof message === "string" ? message : `Request failed (HTTP ${response.status}).`);
  }
  return payload as T;
}

function dateLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString("en-KE", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

export default function OrganizationMessagesWorkspace() {
  const [conversations, setConversations] = useState<ConversationRecord[]>([]);
  const [active, setActive] = useState<ConversationRecord | null>(null);
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setConversations(await apiRequest<ConversationRecord[]>("/messages/conversations"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load member messages.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const openConversation = async (id: string) => {
    setError("");
    try {
      const detail = await apiRequest<ConversationRecord>(`/messages/conversations/${encodeURIComponent(id)}`);
      setActive(detail);
      await apiRequest(`/messages/conversations/${encodeURIComponent(id)}/read`, "PATCH");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to open this conversation.");
    }
  };

  const sendReply = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!active) return;
    setBusy(true);
    setError("");
    try {
      await apiRequest(`/messages/conversations/${encodeURIComponent(active.id)}/messages`, "POST", { body: reply });
      setReply("");
      await openConversation(active.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to send your reply.");
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = async () => {
    if (!active) return;
    setBusy(true);
    setError("");
    try {
      const status = active.status === "OPEN" ? "CLOSED" : "OPEN";
      await apiRequest(`/messages/conversations/${encodeURIComponent(active.id)}/status`, "PATCH", { status });
      await openConversation(active.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to update conversation status.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-black/50">Member conversations are stored within the KUHRSA organization and are visible only to authorized staff.</p>
          <p className="mt-1 text-xs text-black/35">Staff replies trigger the member's in-app notification and email through the central notification service.</p>
        </div>
        <button type="button" onClick={() => void load()} disabled={loading} className="rounded-xl border border-black/10 px-4 py-2.5 text-xs font-bold text-[#0B2633] disabled:opacity-50">{loading ? "Refreshing…" : "Refresh inbox"}</button>
      </div>

      {error && <p role="alert" className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{error}</p>}

      <div className="grid min-h-[600px] gap-4 lg:grid-cols-[0.85fr_1.15fr]">
        <section className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-sm">
          <div className="border-b border-black/[0.05] px-5 py-4">
            <h2 className="text-sm font-black text-[#0B2633]">Member inbox</h2>
            <p className="mt-1 text-xs text-black/40">{conversations.length} conversation{conversations.length === 1 ? "" : "s"}</p>
          </div>
          {loading ? <p className="p-5 text-sm text-black/45">Loading inbox…</p> : conversations.length === 0 ? <p className="p-5 text-sm text-black/45">No member conversations have been received.</p> : (
            <div className="divide-y divide-black/[0.05]">
              {conversations.map((item) => {
                const memberName = [item.member.user?.firstName, item.member.user?.lastName].filter(Boolean).join(" ") || item.member.memberNumber;
                return (
                  <button key={item.id} type="button" onClick={() => void openConversation(item.id)} className={`block w-full p-4 text-left transition hover:bg-[#F8FBFC] ${active?.id === item.id ? "bg-[#168DB8]/5" : ""}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-black text-[#0B2633]">{item.subject}</span>
                      <span className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-black ${item.status === "OPEN" ? "bg-emerald-50 text-emerald-700" : "bg-black/5 text-black/45"}`}>{item.status}</span>
                    </div>
                    <p className="mt-1 text-xs font-bold text-[#168DB8]">{memberName} · {item.member.memberNumber}</p>
                    <p className="mt-2 line-clamp-2 text-xs leading-5 text-black/45">{item.latestMessage?.body ?? "No messages"}</p>
                    <p className="mt-2 text-[10px] text-black/30">{dateLabel(item.lastMessageAt)} · {item._count?.messages ?? 0} messages</p>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section className="flex min-h-[600px] flex-col rounded-2xl border border-black/[0.06] bg-white shadow-sm">
          {!active ? <div className="flex flex-1 items-center justify-center p-8 text-center"><div><p className="text-sm font-black text-[#0B2633]">Select a member conversation</p><p className="mt-2 text-xs text-black/45">Choose a conversation from the inbox to review and respond.</p></div></div> : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.05] px-5 py-4">
                <div>
                  <h2 className="text-sm font-black text-[#0B2633]">{active.subject}</h2>
                  <p className="mt-1 text-xs text-black/40">{[active.member.user?.firstName, active.member.user?.lastName].filter(Boolean).join(" ") || active.member.memberNumber} · {active.member.memberNumber} · {active.member.user?.email ?? "No email on account"}</p>
                </div>
                <button type="button" onClick={() => void changeStatus()} disabled={busy} className="rounded-xl border border-black/10 px-3 py-2 text-[10px] font-black text-[#0B2633] disabled:opacity-50">{active.status === "OPEN" ? "Close conversation" : "Reopen conversation"}</button>
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto p-5">
                {(active.messages ?? []).map((item) => (
                  <article key={item.id} className={`max-w-[90%] rounded-2xl p-4 ${item.senderUserId === active.member.user?.id ? "bg-[#F2F8FA]" : "ml-auto bg-[#168DB8]/10"}`}>
                    <p className="whitespace-pre-wrap text-sm leading-6 text-[#0B2633]">{item.body}</p>
                    <p className="mt-2 text-[10px] text-black/35">{item.sender?.firstName ? `${item.sender.firstName} ${item.sender.lastName ?? ""}` : item.senderUserId === active.member.user?.id ? "Member" : "KUHRSA staff"} · {dateLabel(item.createdAt)}</p>
                  </article>
                ))}
              </div>
              {active.status === "OPEN" ? (
                <form onSubmit={sendReply} className="border-t border-black/[0.05] p-4">
                  <textarea required maxLength={10000} rows={3} value={reply} onChange={(e) => setReply(e.target.value)} className="w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-[#168DB8]" placeholder="Write an official reply…" />
                  <div className="mt-3 flex justify-end"><button disabled={busy} className="rounded-xl bg-[#0B2633] px-5 py-3 text-xs font-black text-white disabled:opacity-50">{busy ? "Sending…" : "Send reply"}</button></div>
                </form>
              ) : <p className="border-t border-black/[0.05] p-4 text-xs text-black/45">This conversation is closed. Reopen it to send another reply.</p>}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
