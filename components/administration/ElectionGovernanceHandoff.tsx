"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getToken, logout } from "@/lib/auth";

type Cycle = { id: string; code: string; title: string; status: string; finalResultsResolutionReference?: string | null; assumedAt?: string | null; assumptionEvidenceReference?: string | null };
type Term = { id: string; name: string; code: string; startsAt: string; endsAt: string; status: string };
type Tally = { results: Array<{ positionId: string; candidates: Array<{ applicationId: string; votes: number }> }> };

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001").replace(/\/+$/, "");

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getToken();
  if (!token) throw new Error("Your session is unavailable. Sign in again.");
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(init?.headers ?? {}) },
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null);
  if (response.status === 401) { logout(); throw new Error("Your session has expired. Sign in again."); }
  if (!response.ok) {
    const message = Array.isArray(payload?.message) ? payload.message.join(", ") : payload?.message;
    throw new Error(message || `Request failed (HTTP ${response.status}).`);
  }
  return payload as T;
}

export default function ElectionGovernanceHandoff() {
  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [terms, setTerms] = useState<Term[]>([]);
  const [cycleId, setCycleId] = useState("");
  const [termId, setTermId] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [tally, setTally] = useState<Tally | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const winners = useMemo(() => {
    if (!tally || !Array.isArray(tally.results)) return { ids: [] as string[], ties: [] as string[] };
    const ids: string[] = [];
    const ties: string[] = [];
    for (const result of tally.results) {
      if (!result.candidates?.length) { ties.push(result.positionId); continue; }
      const highest = Math.max(...result.candidates.map((candidate) => candidate.votes));
      const leaders = result.candidates.filter((candidate) => candidate.votes === highest);
      if (leaders.length !== 1) ties.push(result.positionId);
      else ids.push(leaders[0].applicationId);
    }
    return { ids, ties };
  }, [tally]);

  const load = useCallback(async () => {
    const [cycleRows, termRows] = await Promise.all([
      request<Cycle[]>("/governance/election-handoffs"),
      request<Term[]>("/governance/terms"),
    ]);
    const eligible = cycleRows.filter((cycle) => cycle.status === "ASSUMED" && cycle.assumptionEvidenceReference && cycle.finalResultsResolutionReference);
    setCycles(eligible);
    setTerms(termRows.filter((term) => !["COMPLETED", "CANCELLED"].includes(term.status)));
    if (eligible.length) {
      const nextCycle = eligible[0];
      setCycleId(nextCycle.id);
      const nextTally = await request<Tally>(`/governance/election-handoffs/${nextCycle.id}/tally`);
      setTally(nextTally);
    } else {
      setCycleId("");
      setTally(null);
    }
  }, []);

  useEffect(() => {
    load().catch((error) => setNotice(error instanceof Error ? error.message : "Could not load eligible election handoffs."));
  }, [load]);

  async function changeCycle(id: string) {
    setCycleId(id);
    setTally(null);
    try { setTally(await request<Tally>(`/governance/election-handoffs/${id}/tally`)); }
    catch (error) { setNotice(error instanceof Error ? error.message : "Could not load election tally."); }
  }

  async function submit() {
    if (!cycleId || !termId || !startsAt || !endsAt || winners.ties.length || !winners.ids.length) return;
    setBusy(true); setNotice("");
    try {
      const result = await request<{ assignments: Array<{ id: string }>; status: string }>("/governance/assignments/from-election", {
        method: "POST",
        body: JSON.stringify({
          electionCycleId: cycleId, termId,
          startsAt: new Date(`${startsAt}:00+03:00`).toISOString(), endsAt: new Date(`${endsAt}:00+03:00`).toISOString(),
          winningApplicationIds: winners.ids,
        }),
      });
      setNotice(`${result.assignments.length} pending governance assignments created. They still require the normal governance activation process.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Election handoff could not be created.");
    } finally { setBusy(false); }
  }

  return (
    <section className="rounded-3xl bg-white p-6 ring-1 ring-black/[0.06]">
      <p className="text-xs font-black uppercase tracking-[0.15em] text-[#CE26A4]">Election → Governance handoff</p>
      <h2 className="mt-2 text-lg font-black text-[#0B2633]">Prepare elected office-bearer assignments</h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-black/50">Only elections with final results, oath and recorded assumption are eligible. Unique highest-vote candidates are proposed from the recorded tally. The handoff creates PENDING assignments only; it does not activate office-bearers or set term dates automatically.</p>
      {cycles.length === 0 ? <p className="mt-4 rounded-2xl bg-[#F8FBFC] p-4 text-sm text-black/50">No election cycle is currently ready for governance handoff.</p> : (
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <label className="text-xs font-bold text-black/55">Assumed election cycle
            <select value={cycleId} onChange={(event) => changeCycle(event.target.value)} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm font-normal text-[#0B2633]">
              {cycles.map((cycle) => <option key={cycle.id} value={cycle.id}>{cycle.title} · {cycle.code}</option>)}
            </select>
          </label>
          <label className="text-xs font-bold text-black/55">Leadership term
            <select value={termId} onChange={(event) => setTermId(event.target.value)} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm font-normal text-[#0B2633]">
              <option value="">Select an existing term</option>
              {terms.map((term) => <option key={term.id} value={term.id}>{term.name} · {term.status}</option>)}
            </select>
          </label>
          <label className="text-xs font-bold text-black/55">Assignment start date (Africa/Nairobi)
            <input type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} className="mt-2 w-full rounded-xl border border-black/10 px-3 py-3 text-sm font-normal text-[#0B2633]" />
          </label>
          <label className="text-xs font-bold text-black/55">Assignment end date (Africa/Nairobi)
            <input type="datetime-local" value={endsAt} onChange={(event) => setEndsAt(event.target.value)} className="mt-2 w-full rounded-xl border border-black/10 px-3 py-3 text-sm font-normal text-[#0B2633]" />
          </label>
        </div>
      )}
      {tally && <div className="mt-4 rounded-2xl bg-[#F8FBFC] p-4"><p className="text-sm font-black text-[#0B2633]">Tally winner check</p><p className="mt-1 text-xs text-black/50">{winners.ids.length} unique winner application(s) identified from the tally.</p>{winners.ties.length > 0 && <p className="mt-2 text-xs font-bold text-amber-700">Tie / unresolved position(s): {winners.ties.join(", ")}. Resolve these through the IEC before handoff.</p>}</div>}
      <button type="button" disabled={busy || !cycleId || !termId || !startsAt || !endsAt || !winners.ids.length || winners.ties.length > 0} onClick={submit} className="mt-4 rounded-xl bg-[#0B2633] px-5 py-3 text-sm font-bold text-white disabled:opacity-40">{busy ? "Preparing…" : "Create pending assignments"}</button>
      {notice && <p role="status" className="mt-4 rounded-xl bg-[#F8FBFC] p-3 text-sm text-[#0B2633]">{notice}</p>}
    </section>
  );
}
