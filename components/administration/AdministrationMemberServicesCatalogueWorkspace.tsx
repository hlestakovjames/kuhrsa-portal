"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  createMemberServiceDefinition,
  getMemberServicesCatalogue,
  type MemberServiceCatalogueItem,
  type ServiceAccessClassification,
} from "@/lib/member-services-api";

const accessOptions: ServiceAccessClassification[] = [
  "PUBLIC", "ACCOUNT_SUPPORT", "LIMITED_FORMER_MEMBER", "CURRENT_MEMBER", "STAFF_ONLY",
];

export default function AdministrationMemberServicesCatalogueWorkspace() {
  const [items, setItems] = useState<MemberServiceCatalogueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [access, setAccess] = useState<ServiceAccessClassification>("CURRENT_MEMBER");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try { setItems(await getMemberServicesCatalogue()); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to load the service catalogue."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setSuccess("");
    try {
      await createMemberServiceDefinition({
        code: code.trim().toUpperCase(),
        title: title.trim(),
        category: category.trim(),
        description: description.trim(),
        accessClassification: access,
        enabled: true,
      });
      setCode(""); setTitle(""); setCategory(""); setDescription("");
      setSuccess("Service definition created.");
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to create service definition.");
    } finally { setBusy(false); }
  }

  return (
    <main className="mx-auto w-full max-w-[1500px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <section className="rounded-3xl bg-white p-6 ring-1 ring-black/[0.06] sm:p-8">
        <p className="text-xs font-black uppercase tracking-[0.17em] text-[#168DB8]">Member Services · Administration</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-[#0B2633]">Service Catalogue</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-black/50">Create organization-scoped services and assign an access classification. Availability is always rechecked by the backend when a member submits a request.</p>
      </section>
      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
      {success && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">{success}</p>}
      <form onSubmit={submit} className="rounded-2xl border border-black/[0.06] bg-white p-6">
        <h2 className="text-lg font-black text-[#0B2633]">Add a service</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <label className="text-xs font-bold text-black/55">Service code<input required minLength={2} maxLength={100} value={code} onChange={(e) => setCode(e.target.value)} className="mt-2 w-full rounded-xl border border-black/10 bg-[#F8FBFC] px-3 py-3 text-sm" placeholder="e.g. ACADEMIC_SUPPORT" /></label>
          <label className="text-xs font-bold text-black/55">Title<input required minLength={2} maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} className="mt-2 w-full rounded-xl border border-black/10 bg-[#F8FBFC] px-3 py-3 text-sm" /></label>
          <label className="text-xs font-bold text-black/55">Category<input required maxLength={100} value={category} onChange={(e) => setCategory(e.target.value)} className="mt-2 w-full rounded-xl border border-black/10 bg-[#F8FBFC] px-3 py-3 text-sm" placeholder="e.g. Member Support" /></label>
          <label className="text-xs font-bold text-black/55">Access classification<select value={access} onChange={(e) => setAccess(e.target.value as ServiceAccessClassification)} className="mt-2 w-full rounded-xl border border-black/10 bg-[#F8FBFC] px-3 py-3 text-sm">{accessOptions.map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}</select></label>
          <label className="text-xs font-bold text-black/55 md:col-span-2">Description<textarea required minLength={5} maxLength={2000} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="mt-2 w-full rounded-xl border border-black/10 bg-[#F8FBFC] px-3 py-3 text-sm" /></label>
        </div>
        {access === "LIMITED_FORMER_MEMBER" && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">Former-member access is currently fail-closed. This classification will not grant access until the approved organization policy is connected to the backend.</p>}
        <button disabled={busy} className="mt-5 rounded-xl bg-[#0B2633] px-5 py-3 text-xs font-black text-white disabled:opacity-50">{busy ? "Creating…" : "Create service"}</button>
      </form>
      <section className="rounded-2xl border border-black/[0.06] bg-white p-6">
        <h2 className="text-lg font-black text-[#0B2633]">Published services</h2>
        {loading ? <p className="mt-4 text-sm text-black/45">Loading catalogue…</p> : items.length === 0 ? <p className="mt-4 text-sm text-black/45">No published services yet.</p> : <div className="mt-4 divide-y divide-black/[0.05]">{items.map((item) => <article key={item.id} className="py-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-black text-[#0B2633]">{item.title}</h3><span className="rounded-full bg-[#168DB8]/10 px-3 py-1 text-[10px] font-black text-[#168DB8]">{item.accessClassification.replaceAll("_", " ")}</span></div><p className="mt-1 text-xs text-black/45">{item.code} · {item.category}</p><p className="mt-2 text-sm text-black/55">{item.description}</p></article>)}</div>}
      </section>
    </main>
  );
}
