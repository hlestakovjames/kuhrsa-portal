"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { getToken, logout } from "@/lib/auth";

type EventOption = { id: string; title: string; date: string; status: string };

type Registration = {
  id: string;
  memberId: string;
  registeredAt: string;
  member: {
    id: string;
    memberNumber: string;
    user?: { firstName?: string | null; lastName?: string | null } | null;
  };
  attendance?: { id: string; checkedInAt: string; method: string } | null;
};

type EventDetail = {
  id: string;
  title: string;
  kind: "EVENT" | "ACTIVITY";
  status: string;
  startsAt: string;
  registrations: Registration[];
};

type Props = {
  events: EventOption[];
  title: string;
  description: string;
};

export default function ParticipantsAttendancePanel({ events, title, description }: Props) {
  const [selectedId, setSelectedId] = useState("");
  const [detail, setDetail] = useState<EventDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [savingMemberId, setSavingMemberId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [memberNumber, setMemberNumber] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ?? "http://localhost:3001";

  const request = useCallback(async (path: string, method = "GET", body?: unknown) => {
    const token = getToken();
    if (!token) {
      logout();
      throw new Error("Your session has expired. Please sign in again.");
    }
    const response = await fetch(`${apiUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      cache: "no-store",
    });
    const data = await response.json().catch(() => null);
    if (response.status === 401) {
      logout();
      throw new Error("Your session has expired. Please sign in again.");
    }
    if (!response.ok) {
      const message = Array.isArray(data?.message) ? data.message.join(", ") : data?.message;
      throw new Error(message || "The participant data could not be loaded.");
    }
    return data;
  }, [apiUrl]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    request(`/events/${selectedId}`)
      .then((data) => { if (active) setDetail(data as EventDetail); })
      .catch((cause) => { if (active) { setDetail(null); setError(cause instanceof Error ? cause.message : "Unable to load participants."); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [selectedId, refreshVersion, request]);

  const registrations = detail?.registrations ?? [];
  const attendedCount = registrations.filter((item) => Boolean(item.attendance)).length;
  const visibleRegistrations = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return registrations;
    return registrations.filter((item) => {
      const name = [item.member.user?.firstName, item.member.user?.lastName].filter(Boolean).join(" ");
      return name.toLowerCase().includes(term) || item.member.memberNumber.toLowerCase().includes(term);
    });
  }, [registrations, search]);

  async function checkIn(memberId: string) {
    if (!detail) return;
    setSavingMemberId(memberId);
    setError(null);
    setSuccess(null);
    try {
      await request(`/events/${detail.id}/check-in`, "POST", { memberId });
      setSuccess("Attendance recorded successfully.");
      setRefreshVersion((version) => version + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to record attendance.");
    } finally {
      setSavingMemberId(null);
    }
  }


  async function addParticipant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!detail || !memberNumber.trim()) return;
    setSavingMemberId(memberNumber.trim());
    setError(null); setSuccess(null);
    try {
      await request(`/events/${detail.id}/participants`, "POST", { memberNumber: memberNumber.trim() });
      setMemberNumber("");
      setSuccess("Participant registered successfully.");
      setRefreshVersion((version) => version + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to register participant.");
    } finally { setSavingMemberId(null); }
  }

  async function removeParticipant(memberId: string) {
    if (!detail || !window.confirm("Cancel this participant's registration?")) return;
    setSavingMemberId(memberId); setError(null); setSuccess(null);
    try {
      await request(`/events/${detail.id}/participants/${memberId}/cancel`, "POST");
      setSuccess("Participant registration cancelled.");
      setRefreshVersion((version) => version + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to cancel participant registration.");
    } finally { setSavingMemberId(null); }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-white p-6 ring-1 ring-black/[0.06] sm:p-8">
        <p className="text-xs font-black uppercase tracking-[0.17em] text-[#CE26A4]">Events & Activities</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-[#0B2633]">{title}</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-black/50">{description}</p>
        <div className="mt-6 grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <label className="space-y-2 text-xs font-bold text-black/60">
            Select an event or activity
            <select value={selectedId} onChange={(event) => { setSelectedId(event.target.value); setSuccess(null); }} className="w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm text-[#0B2633]">
              <option value="">Choose an event or activity</option>
              {events.map((item) => <option key={item.id} value={item.id}>{item.title} · {item.date}</option>)}
            </select>
          </label>
          <label className="space-y-2 text-xs font-bold text-black/60">
            Search participants
            <input value={search} onChange={(event) => setSearch(event.target.value)} disabled={!detail} placeholder="Name or member number" className="w-full rounded-xl border border-black/10 px-3 py-3 text-sm text-[#0B2633] disabled:bg-black/[0.03]" />
          </label>
        </div>
      </section>

      {error ? <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div> : null}
      {success ? <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">{success}</div> : null}

      {!selectedId ? (
        <div className="rounded-3xl bg-white p-8 text-sm text-black/50 ring-1 ring-black/[0.06]">Select an event or activity to view its registered participants and attendance.</div>
      ) : loading ? (
        <div className="rounded-3xl bg-white p-8 text-sm text-black/50 ring-1 ring-black/[0.06]">Loading participant records…</div>
      ) : detail ? (
        <>
          <section className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-black/[0.06] bg-white p-5"><p className="text-[10px] font-black uppercase tracking-[0.14em] text-black/35">Registered</p><p className="mt-2 text-2xl font-black text-[#0B2633]">{registrations.length}</p></div>
            <div className="rounded-2xl border border-black/[0.06] bg-white p-5"><p className="text-[10px] font-black uppercase tracking-[0.14em] text-black/35">Checked in</p><p className="mt-2 text-2xl font-black text-[#0B2633]">{attendedCount}</p></div>
            <div className="rounded-2xl border border-black/[0.06] bg-white p-5"><p className="text-[10px] font-black uppercase tracking-[0.14em] text-black/35">Not yet checked in</p><p className="mt-2 text-2xl font-black text-[#0B2633]">{registrations.length - attendedCount}</p></div>
          </section>
          <section className="rounded-3xl bg-white p-6 ring-1 ring-black/[0.06]">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div><h2 className="text-lg font-black text-[#0B2633]">{detail.title}</h2><p className="mt-1 text-xs text-black/45">{detail.kind === "ACTIVITY" ? "Activity" : "Event"} · {new Date(detail.startsAt).toLocaleString("en-KE")}</p></div>
              <span className="rounded-full bg-black/[0.05] px-3 py-1 text-[10px] font-black uppercase tracking-wider text-black/55">{detail.status}</span>
            </div>
          <form onSubmit={addParticipant} className="mb-5 flex flex-col gap-3 rounded-2xl bg-[#F8FBFC] p-4 sm:flex-row sm:items-end">
            <label className="flex-1 text-xs font-bold text-black/60">Add participant by member number
              <input required value={memberNumber} onChange={(event) => setMemberNumber(event.target.value)} placeholder="e.g. KUHRSA-STD-0001" className="mt-2 w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm text-[#0B2633]" />
            </label>
            <button type="submit" disabled={Boolean(savingMemberId) || detail.status !== "PUBLISHED"} className="rounded-xl bg-[#0B2633] px-5 py-3 text-xs font-black text-white disabled:opacity-40">Add participant</button>
          </form>
            {registrations.length === 0 ? <p className="rounded-xl bg-[#F8FBFC] p-5 text-sm text-black/50">No active registrations have been recorded for this event.</p> : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-left">
                  <thead><tr className="border-b border-black/[0.06]">{["Participant", "Member number", "Registered", "Attendance", "Action"].map((label) => <th key={label} className="px-3 py-3 text-[10px] font-black uppercase tracking-[0.12em] text-black/35 first:pl-0">{label}</th>)}</tr></thead>
                  <tbody>{visibleRegistrations.map((item) => {
                    const name = [item.member.user?.firstName, item.member.user?.lastName].filter(Boolean).join(" ") || "Name unavailable";
                    return <tr key={item.id} className="border-b border-black/[0.05] last:border-0">
                      <td className="px-3 py-4 text-sm font-bold text-[#0B2633] first:pl-0">{name}</td>
                      <td className="px-3 py-4 text-xs text-black/55">{item.member.memberNumber}</td>
                      <td className="px-3 py-4 text-xs text-black/55">{new Date(item.registeredAt).toLocaleDateString("en-KE")}</td>
                      <td className="px-3 py-4 text-xs">{item.attendance ? <span className="font-bold text-emerald-700">Present · {new Date(item.attendance.checkedInAt).toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" })}</span> : <span className="text-black/45">Not checked in</span>}</td>
                      <td className="px-3 py-4">{item.attendance ? <span className="text-xs font-bold text-black/35">Recorded</span> : <div className="flex flex-wrap gap-2"><button type="button" disabled={savingMemberId === item.memberId || detail.status === "CANCELLED"} onClick={() => void checkIn(item.memberId)} className="rounded-lg bg-[#0B2633] px-3 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">{savingMemberId === item.memberId ? "Saving…" : "Record attendance"}</button><button type="button" disabled={Boolean(savingMemberId)} onClick={() => void removeParticipant(item.memberId)} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700 disabled:opacity-40">Remove</button></div>}</td>
                    </tr>;
                  })}</tbody>
                </table>
                {visibleRegistrations.length === 0 ? <p className="py-5 text-sm text-black/45">No participants match that search.</p> : null}
              </div>
            )}
            <p className="mt-4 text-xs leading-5 text-black/40">Administrators can add eligible members by member number, cancel registrations before check-in, and record manual attendance. QR scanning is available in the dedicated QR Check-in workspace.</p>
          </section>
        </>
      ) : null}
    </div>
  );
}
