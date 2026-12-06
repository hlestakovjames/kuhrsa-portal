"use client";

import { useEffect, useState } from "react";
import { electionsApi } from "@/lib/elections-api";
import { formatInstitutionalDate } from "@/lib/institutional-time";

type PetitionCycle = { id: string; code: string; title: string; declaredAt: string; petitionDeadline: string };

export default function MemberElectionPetitionWorkspace() {
  const [cycles, setCycles] = useState<PetitionCycle[]>([]);
  const [cycleId, setCycleId] = useState("");
  const [grounds, setGrounds] = useState("");
  const [evidenceReference, setEvidenceReference] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    electionsApi.memberPetitionCycles()
      .then((items) => { setCycles(items); setCycleId(items[0]?.id ?? ""); })
      .catch((error) => setNotice(error instanceof Error ? error.message : "Could not load petition periods."));
  }, []);

  async function submit() {
    if (!cycleId || !grounds.trim() || !evidenceReference.trim()) return;
    setBusy(true);
    setNotice("");
    try {
      await electionsApi.filePetition(cycleId, { grounds, evidenceReference });
      setNotice("Your petition has been submitted to the Electoral Commission.");
      setGrounds("");
      setEvidenceReference("");
      setCycles(await electionsApi.memberPetitionCycles());
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Petition submission failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/[0.06]">
        <p className="text-xs font-black uppercase tracking-[0.15em] text-[#CE26A4]">Election petitions</p>
        <h1 className="mt-2 text-2xl font-black text-[#0B2633]">Challenge declared election results</h1>
        <p className="mt-3 text-sm leading-6 text-black/55">Under Article IX 9.18, a candidate or voter may file a petition with the Electoral Commission within 48 hours after declaration of results. Your eligibility as a candidate or voter is checked by the backend.</p>
        {cycles.length === 0 ? <p className="mt-5 rounded-2xl bg-[#F8FBFC] p-4 text-sm text-black/55">There are no open petition filing periods at the moment.</p> : (
          <div className="mt-5 space-y-4">
            <label className="block text-xs font-bold text-black/55">Election cycle</label>
            <select value={cycleId} onChange={(event) => setCycleId(event.target.value)} className="w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm">
              {cycles.map((cycle) => <option key={cycle.id} value={cycle.id}>{cycle.title} · Deadline {formatInstitutionalDate(cycle.petitionDeadline)}</option>)}
            </select>
            <label className="block text-xs font-bold text-black/55">Petition grounds</label>
            <textarea value={grounds} onChange={(event) => setGrounds(event.target.value)} rows={5} className="w-full rounded-xl border border-black/10 px-3 py-3 text-sm" placeholder="Explain the grounds of your petition." />
            <label className="block text-xs font-bold text-black/55">Evidence reference</label>
            <input value={evidenceReference} onChange={(event) => setEvidenceReference(event.target.value)} className="w-full rounded-xl border border-black/10 px-3 py-3 text-sm" placeholder="Reference to supporting evidence or documents" />
            <button onClick={submit} disabled={busy || !cycleId || !grounds.trim() || !evidenceReference.trim()} className="rounded-xl bg-[#0B2633] px-5 py-3 text-sm font-bold text-white disabled:opacity-40">{busy ? "Submitting…" : "Submit petition"}</button>
          </div>
        )}
        {notice && <p role="status" className="mt-4 rounded-xl bg-[#F8FBFC] p-3 text-sm text-[#0B2633]">{notice}</p>}
      </section>
    </main>
  );
}
