"use client";

import { useState } from "react";
import { electionsApi } from "@/lib/elections-api";

type StudentRecord = {
  id: string;
  memberNumber: string;
  studentEntitlementStatus: string;
  studentEntitlementEvidenceReference?: string | null;
  studentEntitlementVerifiedAt?: string | null;
};

export default function StudentEntitlementVerificationWorkspace() {
  const [memberNumber, setMemberNumber] = useState("");
  const [record, setRecord] = useState<StudentRecord | null>(null);
  const [evidenceReference, setEvidenceReference] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function lookup() {
    if (!memberNumber.trim()) return;
    setLoading(true); setError(""); setNotice(""); setRecord(null);
    try {
      const result = await electionsApi.lookupStudentEntitlement(memberNumber.trim());
      setRecord(result);
      setEvidenceReference(result.studentEntitlementEvidenceReference ?? "");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to find Student record.");
    } finally { setLoading(false); }
  }

  async function update(status: "UNVERIFIED" | "VERIFIED" | "LIMIT_REACHED") {
    if (!record) return;
    if (status !== "UNVERIFIED" && !evidenceReference.trim()) {
      setError("Enter the authoritative evidence reference before recording a verification decision.");
      return;
    }
    setSaving(true); setError(""); setNotice("");
    try {
      const updated = await electionsApi.updateStudentEntitlement(record.id, { status, evidenceReference: evidenceReference.trim() || undefined });
      setRecord((current) => current ? { ...current, ...updated } : current);
      setNotice(`Student entitlement updated to ${status.replaceAll("_", " ")}. Candidate eligibility will use this verified record.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to update Student entitlement.");
    } finally { setSaving(false); }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-white p-6 shadow-[0_8px_30px_rgba(11,38,51,0.04)] ring-1 ring-black/[0.06] sm:p-8">
        <p className="text-xs font-black uppercase tracking-[0.17em] text-[#CE26A4]">Membership verification</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-[#0B2633]">Student four-year entitlement</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-black/50">Record an evidence-backed determination of whether a Student remains within the approved four-year membership entitlement. The default is UNVERIFIED; the Elections module will not accept candidacy without a VERIFIED record.</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <input value={memberNumber} onChange={(event) => setMemberNumber(event.target.value)} placeholder="Enter KUHRSA member number" className="min-w-0 flex-1 rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-[#168DB8]" />
          <button type="button" onClick={lookup} disabled={loading || !memberNumber.trim()} className="rounded-xl bg-[#0B2633] px-5 py-3 text-sm font-bold text-white disabled:opacity-40">{loading ? "Searching…" : "Find Student"}</button>
        </div>
        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}
      </section>

      {record && <section className="rounded-3xl bg-white p-6 ring-1 ring-black/[0.06] sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-black/40">Student record</p><h2 className="mt-1 text-xl font-black text-[#0B2633]">{record.memberNumber}</h2></div><span className="rounded-full bg-[#168DB8]/10 px-3 py-1.5 text-xs font-black uppercase text-[#168DB8]">{record.studentEntitlementStatus.replaceAll("_", " ")}</span></div>
        <label className="mt-6 block"><span className="text-xs font-bold text-black/55">Evidence reference (academic record / official confirmation)</span><input value={evidenceReference} onChange={(event) => setEvidenceReference(event.target.value)} placeholder="Record reference or verification evidence ID" className="mt-2 w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-[#168DB8]" /></label>
        {record.studentEntitlementVerifiedAt && <p className="mt-2 text-xs text-black/40">Last verified: {new Date(record.studentEntitlementVerifiedAt).toLocaleString()}</p>}
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" disabled={saving || !evidenceReference.trim()} onClick={() => update("VERIFIED")} className="rounded-xl bg-emerald-700 px-4 py-3 text-xs font-bold text-white disabled:opacity-40">Verify within four-year limit</button>
          <button type="button" disabled={saving || !evidenceReference.trim()} onClick={() => update("LIMIT_REACHED")} className="rounded-xl bg-amber-700 px-4 py-3 text-xs font-bold text-white disabled:opacity-40">Mark four-year limit reached</button>
          <button type="button" disabled={saving} onClick={() => update("UNVERIFIED")} className="rounded-xl border border-black/10 px-4 py-3 text-xs font-bold text-[#0B2633] disabled:opacity-40">Return to unverified</button>
        </div>
        <p className="mt-4 text-xs leading-5 text-black/45">Every change is recorded in the membership audit log with actor, evidence reference and timestamp. Use only authoritative University or approved membership evidence.</p>
      </section>}
    </div>
  );
}
