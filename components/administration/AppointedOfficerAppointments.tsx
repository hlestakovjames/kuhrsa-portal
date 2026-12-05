"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { getToken, logout } from "@/lib/auth";

type Position = { id: string; code: string; name: string; selectionMethod: string; status: string };
type Term = { id: string; code: string; name: string; startsAt: string; endsAt: string; status: string };
type Nomination = {
  id: string; status: string; startsAt: string; endsAt: string;
  executiveBoardResolutionReference: string; competenceEvidenceReference?: string | null; diversityConsiderationNote?: string | null; gaResolutionReference?: string | null;
  constitutionalAuthorityReference?: string | null; appointmentLetterReference?: string | null;
  oathEvidenceReference?: string | null; declarationEvidenceReference?: string | null;
  member: { id: string; memberNumber: string; user?: { firstName?: string | null; lastName?: string | null } | null };
  position: { id: string; code: string; name: string; establishmentResolutionReference?: string | null; establishmentResolutionDate?: string | null };
  term: { id: string; name: string; endsAt: string };
  assignment?: { id: string; status: string } | null;
};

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
function localIso(value: string) { return new Date(`${value}:00+03:00`).toISOString(); }
function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block text-xs font-bold text-black/55">{label}<div className="mt-2">{children}</div></label>;
}
const inputClass = "w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm font-normal text-[#0B2633]";
const buttonClass = "rounded-xl bg-[#0B2633] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-40";

export default function AppointedOfficerAppointments() {
  const [positions, setPositions] = useState<Position[]>([]);
  const [terms, setTerms] = useState<Term[]>([]);
  const [rows, setRows] = useState<Nomination[]>([]);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [memberNumber, setMemberNumber] = useState("");
  const [memberId, setMemberId] = useState("");
  const [positionId, setPositionId] = useState("");
  const [termId, setTermId] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [boardReference, setBoardReference] = useState("");
  const [competenceEvidence, setCompetenceEvidence] = useState("");
  const [diversityNote, setDiversityNote] = useState("");
  const [busyId, setBusyId] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [p, t, n, me] = await Promise.all([
        request<Position[]>("/governance/positions"),
        request<Term[]>("/governance/terms"),
        request<Nomination[]>("/governance/appointments"),
        request<{ access?: { permissions?: string[] } }>("/governance/me"),
      ]);
      setPositions(p.filter((item) => item.selectionMethod === "APPOINTED" && item.status === "ACTIVE"));
      setTerms(t.filter((item) => item.status === "ACTIVE"));
      setRows(n);
      setPermissions(me.access?.permissions ?? []);
      if (!positionId && p.some((item) => item.selectionMethod === "APPOINTED" && item.status === "ACTIVE")) {
        setPositionId(p.find((item) => item.selectionMethod === "APPOINTED" && item.status === "ACTIVE")!.id);
      }
      if (!termId && t.some((item) => item.status === "ACTIVE")) setTermId(t.find((item) => item.status === "ACTIVE")!.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load appointed-officer records.");
    }
  }, [positionId, termId]);

  useEffect(() => { void load(); }, [load]);

  async function recommend() {
    setBusyId("recommend"); setNotice(""); setError("");
    try {
      let resolvedMemberId = memberId;
      if (!resolvedMemberId) {
        const member = await request<{ id: string }>(`/governance/appointments/member-lookup?memberNumber=${encodeURIComponent(memberNumber.trim())}`);
        resolvedMemberId = member.id;
      }
      const term = terms.find((item) => item.id === termId);
      if (!term) throw new Error("Select the current Executive Board term.");
      await request("/governance/appointments/recommend", { method: "POST", body: JSON.stringify({
        memberId: resolvedMemberId, positionId, termId,
        startsAt: localIso(startsAt), endsAt: term.endsAt,
        executiveBoardResolutionReference: boardReference,
        competenceEvidenceReference: competenceEvidence || undefined,
        diversityConsiderationNote: diversityNote || undefined,
      }) });
      setMemberId(""); setMemberNumber(""); setBoardReference(""); setCompetenceEvidence(""); setDiversityNote(""); setStartsAt("");
      setNotice("Recommendation recorded. It is awaiting a General Assembly decision.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not submit recommendation."); }
    finally { setBusyId(""); }
  }

  async function decision(id: string, approved: boolean) {
    const resolutionReference = window.prompt("Enter the General Assembly resolution/minutes reference:");
    if (!resolutionReference?.trim()) return;
    const resolutionDate = window.prompt("Enter the General Assembly decision date (YYYY-MM-DD):");
    if (!resolutionDate?.trim()) return;
    const establishesOffice = approved && window.confirm("Does this same GA resolution explicitly establish this appointed office as well as approve the nominee? Choose OK only if the resolution/minutes expressly record both decisions. Choose Cancel if it approves the nominee only or the office was established separately.");
    const rejectionReason = approved ? undefined : window.prompt("Enter the reason for rejection:") || "";
    setBusyId(id); setError(""); setNotice("");
    try {
      await request(`/governance/appointments/${id}/ga-decision`, { method: "POST", body: JSON.stringify({
        approved, resolutionReference, resolutionDate: new Date(`${resolutionDate}T00:00:00+03:00`).toISOString(), establishesOffice, rejectionReason,
      }) });
      setNotice(approved ? (establishesOffice ? "GA approval and office establishment recorded from the same resolution." : "GA nominee approval recorded. Office-establishment evidence remains separately required unless already recorded.") : "Nomination rejection recorded.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not record the General Assembly decision."); }
    finally { setBusyId(""); }
  }

  async function formalize(id: string) {
    const row = rows.find((item) => item.id === id);
    const authority = row?.position.establishmentResolutionReference?.trim();
    if (!authority) {
      setError("The office has no recorded General Assembly establishment resolution. Record the establishment decision before formalising this appointment.");
      return;
    }
    const letter = window.prompt("Appointment letter reference:");
    if (!letter?.trim()) return;
    setBusyId(id); setError(""); setNotice("");
    try {
      await request(`/governance/appointments/${id}/formalize`, { method: "POST", body: JSON.stringify({
        appointmentLetterReference: letter, constitutionalAuthorityReference: authority,
      }) });
      setNotice("Formal appointment recorded. The assignment remains pending until the oath and declaration are recorded.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not formalize appointment."); }
    finally { setBusyId(""); }
  }

  async function recordOath(id: string) {
    const oath = window.prompt("Oath / affirmation evidence reference:");
    if (!oath?.trim()) return;
    const declaration = window.prompt("Integrity and confidentiality declaration reference:");
    if (!declaration?.trim()) return;
    setBusyId(id); setError(""); setNotice("");
    try {
      await request(`/governance/appointments/${id}/oath`, { method: "POST", body: JSON.stringify({
        oathEvidenceReference: oath, declarationEvidenceReference: declaration,
      }) });
      setNotice("Oath and declaration evidence recorded. The assignment may now proceed through the separately authorized activation step.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not record oath evidence."); }
    finally { setBusyId(""); }
  }

  const selectedTerm = terms.find((item) => item.id === termId);
  const canRecommend = permissions.includes("governance.appointments.recommend");
  const canApprove = permissions.includes("governance.appointments.ga_approve");
  const canFormalize = permissions.includes("governance.appointments.formalize");
  const canRecordOath = permissions.includes("governance.appointments.oath_record");
  return (
    <section className="rounded-3xl bg-white p-6 ring-1 ring-black/[0.06]">
      <p className="text-xs font-black uppercase tracking-[0.15em] text-[#CE26A4]">Appointed offices</p>
      <h2 className="mt-2 text-lg font-black text-[#0B2633]">Appointment governance workflow</h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-black/50">Executive Board recommendation → General Assembly decision → authorized Admin formal appointment → constitutional oath and declaration → separate assignment activation. Every stage requires its own permission and evidence.</p>
      {error && <p role="alert" className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{error}</p>}
      {notice && <p role="status" className="mt-4 rounded-xl bg-[#F8FBFC] p-3 text-sm text-[#0B2633]">{notice}</p>}

      {canRecommend && <div className="mt-5 rounded-2xl bg-[#F8FBFC] p-4">
        <h3 className="text-sm font-black text-[#0B2633]">Recommend a nominee</h3>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          <Field label="KUHRSA member number"><input className={inputClass} value={memberNumber} onChange={(e) => { setMemberNumber(e.target.value); setMemberId(""); }} placeholder="e.g. KUHRSA..." /></Field>
          <Field label="Appointed office"><select className={inputClass} value={positionId} onChange={(e) => setPositionId(e.target.value)}><option value="">Select office</option>{positions.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
          <Field label="Current Executive Board term"><select className={inputClass} value={termId} onChange={(e) => setTermId(e.target.value)}><option value="">Select term</option>{terms.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
          <Field label="Proposed start (effective date is set when oath is recorded, Africa/Nairobi)"><input type="datetime-local" className={inputClass} value={startsAt} onChange={(e) => setStartsAt(e.target.value)} /></Field>
          <Field label="Executive Board recommendation/minutes reference"><input className={inputClass} value={boardReference} onChange={(e) => setBoardReference(e.target.value)} placeholder="Reference number" /></Field>
          <Field label="ICT competence evidence reference (required for ICT Manager)"><input className={inputClass} value={competenceEvidence} onChange={(e) => setCompetenceEvidence(e.target.value)} placeholder="Assessment / portfolio / certificate reference" /></Field>
          <Field label="Appointive diversity consideration (where practicable)"><input className={inputClass} value={diversityNote} onChange={(e) => setDiversityNote(e.target.value)} placeholder="Consideration or reason not practicable" /></Field>
          {selectedTerm && <div className="self-end text-xs text-black/45">Appointment end is fixed to the selected term end: {new Date(selectedTerm.endsAt).toLocaleDateString("en-KE")}</div>}
        </div>
        <button type="button" className={buttonClass} disabled={busyId === "recommend" || !memberNumber.trim() || !positionId || !termId || !startsAt || !boardReference.trim()} onClick={() => void recommend()}>{busyId === "recommend" ? "Submitting…" : "Submit Executive Board recommendation"}</button>
      </div>}

      <div className="mt-5 space-y-3">
        <h3 className="text-sm font-black text-[#0B2633]">Nomination register</h3>
        {rows.length === 0 && <p className="rounded-2xl bg-[#F8FBFC] p-4 text-sm text-black/45">No appointed-officer nominations recorded.</p>}
        {rows.map((row) => {
          const nominee = [row.member.user?.firstName, row.member.user?.lastName].filter(Boolean).join(" ") || row.member.memberNumber;
          return <article key={row.id} className="rounded-2xl border border-black/[0.06] p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><p className="text-sm font-black text-[#0B2633]">{row.position.name}</p><p className="mt-1 text-xs text-black/50">{nominee} · {row.member.memberNumber}</p><p className="mt-1 text-xs text-black/40">{row.term.name} · Ends {new Date(row.endsAt).toLocaleDateString("en-KE")}</p><p className="mt-1 text-xs text-black/40">Executive Board reference: {row.executiveBoardResolutionReference}</p>{row.competenceEvidenceReference && <p className="mt-1 text-xs text-black/40">ICT competence evidence: {row.competenceEvidenceReference}</p>}{row.position.establishmentResolutionReference && <p className="mt-1 text-xs text-black/40">Office established by GA resolution: {row.position.establishmentResolutionReference}{row.position.establishmentResolutionDate ? ` · ${new Date(row.position.establishmentResolutionDate).toLocaleDateString("en-KE")}` : ""}</p>}{row.diversityConsiderationNote && <p className="mt-1 text-xs text-black/40">Diversity consideration: {row.diversityConsiderationNote}</p>}</div>
              <span className="rounded-full bg-black/[0.05] px-3 py-1 text-[10px] font-black uppercase text-black/60">{row.status.replaceAll("_", " ")}</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {row.status === "RECOMMENDED" && canApprove && <><button className={buttonClass} disabled={busyId === row.id} onClick={() => void decision(row.id, true)}>Record GA approval</button><button className="rounded-xl border border-black/10 px-4 py-2.5 text-xs font-bold text-black/60" disabled={busyId === row.id} onClick={() => void decision(row.id, false)}>Record rejection</button></>}
              {row.status === "GA_APPROVED" && canFormalize && <button className={buttonClass} disabled={busyId === row.id} onClick={() => void formalize(row.id)}>Formalize appointment</button>}
              {row.status === "APPOINTED" && canRecordOath && <button className={buttonClass} disabled={busyId === row.id} onClick={() => void recordOath(row.id)}>Record oath and declaration</button>}
              {row.assignment && <span className="self-center text-xs text-black/45">Assignment: {row.assignment.status}</span>}
            </div>
          </article>;
        })}
      </div>
    </section>
  );
}
