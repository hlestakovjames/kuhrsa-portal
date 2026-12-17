"use client";

import { useState, type FormEvent } from "react";

type StudioView = "homepage" | "pages" | "media" | "gallery" | "banners";
type Item = { id: number; title: string; detail: string; status: string };

const initial: Record<StudioView, Item[]> = {
  homepage: [
    { id: 1, title: "Hero and introduction", detail: "Primary welcome message and call to action", status: "Active draft" },
    { id: 2, title: "Featured announcements", detail: "Selected public notices and member updates", status: "Active draft" },
    { id: 3, title: "Latest news and articles", detail: "Recent editorial publications", status: "Active draft" },
    { id: 4, title: "Featured events and activities", detail: "Publicity linked to Events & Activities records", status: "Active draft" },
  ],
  pages: [
    { id: 11, title: "About KUHRSA", detail: "Organizational overview and purpose", status: "Existing page" },
    { id: 12, title: "Leadership", detail: "Office bearers and leadership profiles", status: "Existing page" },
    { id: 13, title: "Departments and committees", detail: "Department descriptions and committee information", status: "Existing page" },
    { id: 14, title: "Membership", detail: "Membership information and guidance", status: "Existing page" },
  ],
  media: [
    { id: 21, title: "KUHRSA logo", detail: "Image · reusable identity asset · verify usage rights", status: "Illustrative asset" },
    { id: 22, title: "Association activity photograph", detail: "Image · activity coverage · add photographer credit", status: "Illustrative asset" },
  ],
  gallery: [
    { id: 31, title: "KUHRSA community", detail: "Curated community and association photographs", status: "Draft collection" },
    { id: 32, title: "Events and activities", detail: "Event-linked gallery collection", status: "Draft collection" },
  ],
  banners: [
    { id: 41, title: "Public website hero", detail: "Public website · Homepage · schedule not set", status: "Draft banner" },
    { id: 42, title: "Member Portal highlight", detail: "Member Portal · Dashboard · schedule not set", status: "Draft banner" },
  ],
};

const config: Record<StudioView, { title: string; helper: string; field: string; placeholder: string; detailLabel: string; detailPlaceholder: string }> = {
  homepage: { title: "Homepage section editor", helper: "Arrange content blocks that populate the existing public homepage. This changes content order only, not the established page design.", field: "Section name", placeholder: "e.g. Featured student opportunities", detailLabel: "Section purpose / content source", detailPlaceholder: "Describe the block, its content source and any call to action." },
  pages: { title: "Website page editor", helper: "Create a structured content outline for an existing public route. The public frontend keeps its current route, layout and components.", field: "Page title", placeholder: "e.g. Our departments", detailLabel: "Page introduction", detailPlaceholder: "Write the page introduction or editorial summary." },
  media: { title: "Media asset register", helper: "Register reusable media references and their attribution. Actual binary upload, storage, transformations and access controls require the later media API.", field: "Asset name", placeholder: "e.g. KUHRSA leadership group photo", detailLabel: "Media reference / URL", detailPlaceholder: "Paste a stable asset reference or approved URL." },
  gallery: { title: "Gallery collection editor", helper: "Curate collections from approved media assets. Do not upload or duplicate event records here.", field: "Gallery title", placeholder: "e.g. Student engagement activities", detailLabel: "Description and media references", detailPlaceholder: "Describe the collection and list approved asset references." },
  banners: { title: "Banner and campaign editor", helper: "Prepare banner copy and destination-specific display details. Scheduling and publication are not active until the backend workflow is connected.", field: "Banner title", placeholder: "e.g. Annual General Meeting", detailLabel: "Message / call to action", detailPlaceholder: "Enter the banner message and optional call-to-action text." },
};

export default function ContentManagementStudio({ view }: { view: StudioView }) {
  const [items, setItems] = useState<Item[]>(initial[view]);
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [extra, setExtra] = useState("");
  const [destination, setDestination] = useState(view === "banners" ? "Public website" : "Public website");
  const [audience, setAudience] = useState("Public");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [slug, setSlug] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [notice, setNotice] = useState("");
  const meta = config[view];

  const addItem = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim() || !detail.trim()) return;
    let description = detail.trim();
    if (view === "pages") description += ` · Route: /${slug.trim().replace(/^\/+/, "") || "to-be-defined"} · SEO: ${seoTitle.trim() || "not set"}`;
    if (view === "media") description += ` · Alt text: ${extra.trim() || "not set"}`;
    if (view === "gallery") description += ` · Assets: ${extra.trim() || "not selected"}`;
    if (view === "banners") description += ` · ${destination} · ${audience} · ${start || "no start"} to ${end || "no end"}`;
    setItems(current => [{ id: Date.now(), title: title.trim(), detail: description, status: "Local draft" }, ...current]);
    setTitle(""); setDetail(""); setExtra(""); setSlug(""); setSeoTitle(""); setSeoDescription(""); setStart(""); setEnd("");
    setNotice("Added to this temporary preview only. Nothing has been saved to the KUHRSA backend.");
  };

  const move = (id: number, direction: -1 | 1) => setItems(current => {
    const index = current.findIndex(item => item.id === id);
    const next = index + direction;
    if (index < 0 || next < 0 || next >= current.length) return current;
    const copy = [...current]; [copy[index], copy[next]] = [copy[next], copy[index]]; return copy;
  });

  return <div className="space-y-5">
    <section className="rounded-3xl bg-white p-5 ring-1 ring-black/[0.06] sm:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"><div><h2 className="text-lg font-black text-[#0B2633]">{meta.title}</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-black/50">{meta.helper}</p></div><span className="w-fit rounded-full bg-amber-50 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-amber-800">Preview workspace</span></div>
      <form onSubmit={addItem} className="mt-5 grid gap-3 rounded-2xl bg-[#F8FBFC] p-4 sm:grid-cols-2">
        <label className="sm:col-span-2"><span className="mb-1 block text-xs font-bold text-black/60">{meta.field}</span><input required value={title} onChange={e=>setTitle(e.target.value)} placeholder={meta.placeholder} className="w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm outline-none focus:border-[#CE26A4]"/></label>
        <label className="sm:col-span-2"><span className="mb-1 block text-xs font-bold text-black/60">{meta.detailLabel}</span><textarea required value={detail} onChange={e=>setDetail(e.target.value)} rows={3} placeholder={meta.detailPlaceholder} className="w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm outline-none focus:border-[#CE26A4]"/></label>
        {view === "pages" && <>
          <label><span className="mb-1 block text-xs font-bold text-black/60">Existing route / slug</span><input value={slug} onChange={e=>setSlug(e.target.value)} placeholder="about-kuhrsa" className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"/></label>
          <label><span className="mb-1 block text-xs font-bold text-black/60">SEO title</span><input value={seoTitle} onChange={e=>setSeoTitle(e.target.value)} className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"/></label>
          <label className="sm:col-span-2"><span className="mb-1 block text-xs font-bold text-black/60">SEO description</span><textarea value={seoDescription} onChange={e=>setSeoDescription(e.target.value)} rows={2} className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"/></label>
        </>}
        {view === "media" && <label className="sm:col-span-2"><span className="mb-1 block text-xs font-bold text-black/60">Alternative text</span><input value={extra} onChange={e=>setExtra(e.target.value)} placeholder="Describe the image for accessibility" className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"/></label>}
        {view === "gallery" && <label className="sm:col-span-2"><span className="mb-1 block text-xs font-bold text-black/60">Approved media references</span><input value={extra} onChange={e=>setExtra(e.target.value)} placeholder="Asset IDs or references, separated by commas" className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"/></label>}
        {view === "banners" && <>
          <label><span className="mb-1 block text-xs font-bold text-black/60">Destination</span><select value={destination} onChange={e=>setDestination(e.target.value)} className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"><option>Public website</option><option>Member Portal</option><option>Both destinations</option></select></label>
          <label><span className="mb-1 block text-xs font-bold text-black/60">Audience</span><select value={audience} onChange={e=>setAudience(e.target.value)} className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"><option>Public</option><option>All members</option><option>Active members</option><option>Executive team</option></select></label>
          <label><span className="mb-1 block text-xs font-bold text-black/60">Start date</span><input type="datetime-local" value={start} onChange={e=>setStart(e.target.value)} className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"/></label>
          <label><span className="mb-1 block text-xs font-bold text-black/60">End date</span><input type="datetime-local" value={end} onChange={e=>setEnd(e.target.value)} className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"/></label>
        </>}
        <div className="sm:col-span-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"><p className="text-[11px] leading-5 text-black/40">This action only adds a local preview record.</p><button type="submit" className="rounded-xl bg-[#0B2633] px-5 py-3 text-xs font-black text-white disabled:opacity-40" disabled={!title.trim() || !detail.trim()}>Add to preview</button></div>
      </form>
      {notice && <p role="status" className="mt-3 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">{notice}</p>}
    </section>
    <section className="rounded-3xl bg-white p-5 ring-1 ring-black/[0.06] sm:p-6">
      <div className="flex items-center justify-between gap-3"><div><h2 className="text-lg font-black text-[#0B2633]">Current {view === "pages" ? "page register" : view === "homepage" ? "homepage sections" : view === "media" ? "media assets" : view === "gallery" ? "gallery collections" : "banners"}</h2><p className="mt-1 text-xs text-black/40">Illustrative starter entries and local additions.</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">{items.length} items</span></div>
      <div className="mt-4 space-y-3">{items.map((item,index)=><article key={item.id} className="flex flex-col gap-3 rounded-2xl border border-black/[0.06] p-4 sm:flex-row sm:items-start sm:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-black text-[#0B2633]">{item.title}</h3><span className="rounded-full bg-slate-100 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-slate-500">{item.status}</span></div><p className="mt-2 whitespace-pre-wrap break-words text-xs leading-5 text-black/50">{item.detail}</p></div><div className="flex shrink-0 items-center gap-2"><button type="button" onClick={()=>move(item.id,-1)} disabled={index===0} aria-label={`Move ${item.title} up`} className="rounded-lg border px-3 py-2 text-xs font-bold disabled:opacity-30">↑</button><button type="button" onClick={()=>move(item.id,1)} disabled={index===items.length-1} aria-label={`Move ${item.title} down`} className="rounded-lg border px-3 py-2 text-xs font-bold disabled:opacity-30">↓</button><button type="button" onClick={()=>setItems(current=>current.filter(entry=>entry.id!==item.id))} aria-label={`Remove ${item.title} from preview`} className="rounded-lg border border-rose-100 px-3 py-2 text-xs font-bold text-rose-600">Remove</button></div></article>)}</div>
    </section>
  </div>;
}
