"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { createSecretariatDocument, getSecretariatDocuments, type SecretariatDocument } from "@/lib/secretariat-api";

export default function AdministrationSecretariatDocumentsWorkspace() {
  const [items, setItems] = useState<SecretariatDocument[]>([]);
  const [title, setTitle] = useState("");
  const [documentType, setDocumentType] = useState("GENERAL");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try { setItems(await getSecretariatDocuments()); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load document register."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setSuccess("");
    try {
      await createSecretariatDocument({ title: title.trim(), documentType: documentType.trim(), ...(description.trim() ? { description: description.trim() } : {}) });
      setTitle(""); setDescription(""); setSuccess("Document metadata registered. File attachment remains unavailable until the storage integration is approved.");
      await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to register document."); }
    finally { setBusy(false); }
  }

  return <main className="mx-auto w-full max-w-[1500px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
    <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/[0.06] sm:p-8">
      <p className="text-xs font-black uppercase tracking-[0.17em] text-[#CE26A4]">Secretariat</p>
      <h1 className="mt-2 text-3xl font-black tracking-tight text-[#0B2633]">Document Register</h1>
      <p className="mt-3 text-sm leading-6 text-black/50">Register document metadata and references. This screen does not upload, store, preview, download or delete files.</p>
    </section>
    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
    {success && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">{success}</p>}
    <section className="rounded-3xl bg-white p-5 ring-1 ring-black/[0.06] sm:p-6">
      <h2 className="text-lg font-black text-[#0B2633]">Register document details</h2>
      <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="text-xs font-bold text-black/55">Document title<input required minLength={3} maxLength={240} value={title} onChange={e=>setTitle(e.target.value)} className="mt-2 w-full rounded-xl border border-black/10 px-3 py-3 text-sm" /></label>
        <label className="text-xs font-bold text-black/55">Document type<input required minLength={2} maxLength={100} value={documentType} onChange={e=>setDocumentType(e.target.value)} className="mt-2 w-full rounded-xl border border-black/10 px-3 py-3 text-sm" /></label>
        <label className="text-xs font-bold text-black/55 sm:col-span-2">Description / reference notes<textarea maxLength={2000} rows={3} value={description} onChange={e=>setDescription(e.target.value)} className="mt-2 w-full rounded-xl border border-black/10 px-3 py-3 text-sm" /></label>
        <div className="sm:col-span-2"><button disabled={busy} className="rounded-xl bg-[#0B2633] px-5 py-3 text-xs font-black text-white disabled:opacity-50">{busy ? "Saving…" : "Register metadata"}</button></div>
      </form>
    </section>
    <section className="rounded-3xl bg-white p-5 ring-1 ring-black/[0.06] sm:p-6">
      <h2 className="text-lg font-black text-[#0B2633]">Registered documents</h2>
      {loading ? <p className="py-6 text-sm text-black/45">Loading register…</p> : items.length === 0 ? <p className="py-6 text-sm text-black/45">No documents registered.</p> :
        <div className="mt-4 space-y-3">{items.map(item=><article key={item.id} className="rounded-2xl border border-black/[0.06] p-4">
          <p className="text-[10px] font-black uppercase tracking-widest text-[#CE26A4]">{item.reference} · {item.documentType}</p>
          <h3 className="mt-1 text-sm font-black text-[#0B2633]">{item.title}</h3>
          {item.description && <p className="mt-2 whitespace-pre-wrap text-sm text-black/55">{item.description}</p>}
          <p className="mt-3 text-xs text-amber-700">File link pending — metadata only</p>
        </article>)}</div>}
    </section>
  </main>;
}
