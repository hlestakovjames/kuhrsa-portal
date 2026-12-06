"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getToken } from "@/lib/auth";

type MessageRecord = {
  id: string;
  conversationId: string;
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
  createdAt: string;
  latestMessage?: Pick<MessageRecord, "id" | "body" | "senderUserId" | "createdAt" | "readAt"> | null;
  messages?: MessageRecord[];
  _count?: { messages: number };
};

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ?? "http://localhost:3001";

async function messageRequest<T>(path: string, method = "GET", body?: unknown): Promise<T> {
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
    throw new Error(typeof message === "string" ? message : `Messages are unavailable (HTTP ${response.status}).`);
  }
  return payload as T;
}

function dateLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString("en-KE", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

export default function MemberMessagesWorkspace() {
  const router = useRouter();
  const [conversations, setConversations] = useState<ConversationRecord[]>([]);
  const [active, setActive] = useState<ConversationRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [compose, setCompose] = useState(false);
  const [subject, setSubject] = useState("");
  const [newBody, setNewBody] = useState("");
  const [reply, setReply] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setConversations(await messageRequest<ConversationRecord[]>("/messages/me/conversations"));
    } catch (e) {
      const message = e instanceof Error ? e.message : "Unable to load your messages.";
      setError(message);
      if (/session|sign in/i.test(message)) router.replace("/login");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => { void load(); }, [load]);

  const openConversation = async (id: string) => {
    setError("");
    try {
      const detail = await messageRequest<ConversationRecord>(`/messages/me/conversations/${encodeURIComponent(id)}`);
      setActive(detail);
      await messageRequest(`/messages/me/conversations/${encodeURIComponent(id)}/read`, "PATCH");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to open this conversation.");
    }
  };

  const createConversation = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const created = await messageRequest<ConversationRecord>("/messages/me/conversations", "POST", { subject, body: newBody });
      setSubject("");
      setNewBody("");
      setCompose(false);
      setActive(created);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to send your message.");
    } finally {
      setBusy(false);
    }
  };

  const sendReply = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!active) return;
    setBusy(true);
    setError("");
    try {
      await messageRequest(`/messages/me/conversations/${encodeURIComponent(active.id)}/messages`, "POST", { body: reply });
      setReply("");
      await openConversation(active.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to send your reply.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-black/50">Private communication between you and the KUHRSA team.</p>
          <p className="mt-1 text-xs text-black/35">Replies from KUHRSA are also delivered through your portal notifications and email where available.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => void load()} disabled={loading} className="rounded-xl border border-black/10 px-4 py-2.5 text-xs font-bold text-[#0B2633] disabled:opacity-50">{loading ? "Refreshing…" : "Refresh"}</button>
          <button type="button" onClick={() => { setCompose((v) => !v); setActive(null); }} className="rounded-xl bg-[#0B2633] px-4 py-2.5 text-xs font-black text-white">{compose ? "Close form" : "New message"}</button>
        </div>
      </div>

      {error && <p role="alert" className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{error}</p>}

      {compose ? (
        <form onSubmit={createConversation} className="space-y-4 rounded-2xl border border-black/[0.06] bg-white p-5 shadow-sm">
          <h2 className="text-lg font-black text-[#0B2633]">Start a conversation</h2>
          <label className="block text-xs font-bold text-black/55">Subject
            <input required minLength={3} maxLength={180} value={subject} onChange={(e) => setSubject(e.target.value)} className="mt-2 w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-[#168DB8]" placeholder="What do you need help with?" />
          </label>
          <label className="block text-xs font-bold text-black/55">Message
            <textarea required maxLength={10000} rows={5} value={newBody} onChange={(e) => setNewBody(e.target.value)} className="mt-2 w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-[#168DB8]" placeholder="Write your message to KUHRSA…" />
          </label>
          <button disabled={busy} className="rounded-xl bg-[#168DB8] px-5 py-3 text-xs font-black text-white disabled:opacity-50">{busy ? "Sending…" : "Send message"}</button>
        </form>
      ) : (
        <div className="grid min-h-[520px] gap-4 lg:grid-cols-[0.85fr_1.15fr]">
          <section className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-sm">
            <div className="border-b border-black/[0.05] px-5 py-4">
              <h2 className="text-sm font-black text-[#0B2633]">Your conversations</h2>
              <p className="mt-1 text-xs text-black/40">{conversations.length} conversation{conversations.length === 1 ? "" : "s"}</p>
            </div>
            {loading ? <p className="p-5 text-sm text-black/45">Loading conversations…</p> : conversations.length === 0 ? <p className="p-5 text-sm text-black/45">You have not started a conversation yet.</p> : (
              <div className="divide-y divide-black/[0.05]">
                {conversations.map((item) => (
                  <button key={item.id} type="button" onClick={() => void openConversation(item.id)} className={`block w-full p-4 text-left transition hover:bg-[#F8FBFC] ${active?.id === item.id ? "bg-[#168DB8]/5" : ""}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-black text-[#0B2633]">{item.subject}</span>
                      <span className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-black ${item.status === "OPEN" ? "bg-emerald-50 text-emerald-700" : "bg-black/5 text-black/45"}`}>{item.status}</span>
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs leading-5 text-black/45">{item.latestMessage?.body ?? "No messages"}</p>
                    <p className="mt-2 text-[10px] text-black/30">{dateLabel(item.lastMessageAt)} · {item._count?.messages ?? 0} messages</p>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="flex min-h-[520px] flex-col rounded-2xl border border-black/[0.06] bg-white shadow-sm">
            {!active ? <div className="flex flex-1 items-center justify-center p-8 text-center"><div><p className="text-sm font-black text-[#0B2633]">Select a conversation</p><p className="mt-2 text-xs text-black/45">Choose a conversation to read the full exchange, or start a new one.</p></div></div> : (
              <>
                <div className="border-b border-black/[0.05] px-5 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-sm font-black text-[#0B2633]">{active.subject}</h2>
                    <span className="text-[10px] font-bold text-black/35">{active.status}</span>
                  </div>
                </div>
                <div className="flex-1 space-y-3 overflow-y-auto p-5">
                  {(active.messages ?? []).map((item) => (
                    <article key={item.id} className={`max-w-[90%] rounded-2xl p-4 ${item.senderUserId === active.messages?.[0]?.senderUserId ? "bg-[#F2F8FA]" : "bg-[#168DB8]/10"}`}>
                      <p className="whitespace-pre-wrap text-sm leading-6 text-[#0B2633]">{item.body}</p>
                      <p className="mt-2 text-[10px] text-black/35">{item.sender?.firstName ? `${item.sender.firstName} ${item.sender.lastName ?? ""}` : "KUHRSA"} · {dateLabel(item.createdAt)}</p>
                    </article>
                  ))}
                </div>
                {active.status === "OPEN" ? (
                  <form onSubmit={sendReply} className="border-t border-black/[0.05] p-4">
                    <textarea required maxLength={10000} rows={3} value={reply} onChange={(e) => setReply(e.target.value)} className="w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-[#168DB8]" placeholder="Write a reply…" />
                    <div className="mt-3 flex justify-end"><button disabled={busy} className="rounded-xl bg-[#168DB8] px-5 py-3 text-xs font-black text-white disabled:opacity-50">{busy ? "Sending…" : "Send reply"}</button></div>
                  </form>
                ) : <p className="border-t border-black/[0.05] p-4 text-xs text-black/45">This conversation is closed. Contact KUHRSA support if you need further assistance.</p>}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
