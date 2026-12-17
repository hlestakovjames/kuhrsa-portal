"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { getToken } from "@/lib/auth";

type Status = "DRAFT" | "IN_REVIEW" | "CHANGES_REQUESTED" | "APPROVED" | "PUBLISHED" | "ARCHIVED";
type MediaAsset = { id: string; fileName: string; kind: "IMAGE" | "VIDEO"; status: string; publicUrl: string | null; altText: string | null };
type GalleryItem = { mediaAssetId: string; caption?: string | null; altText?: string | null; mediaAsset?: MediaAsset };
type Gallery = { id: string; title: string; slug: string; description: string | null; category: string | null; coverMediaAssetId: string | null; featured: boolean; status: Status; updatedAt: string; items?: GalleryItem[]; revisions?: { revisionNumber: number }[]; reviews?: { decision: string; notes: string | null; createdAt: string }[]; _count?: { items: number; revisions: number } };

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
const PUBLIC_SITE_URL = process.env.NEXT_PUBLIC_PUBLIC_SITE_URL ?? "https://kuhrsa.nexushubgroup.co.ke";

async function request(path: string, token: string, init: RequestInit = {}) {
  const response = await fetch(API_URL + path, {
    ...init,
    headers: { Authorization: "Bearer " + token, ...(init.body ? { "Content-Type": "application/json" } : {}), ...init.headers },
    cache: "no-store",
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(Array.isArray(data?.message) ? data.message.join(", ") : data?.message || "The gallery request could not be completed.");
  return data;
}

export default function CmsGalleryWorkspace() {
  const [galleries, setGalleries] = useState<Gallery[]>([]);
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [coverId, setCoverId] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [featured, setFeatured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [previewLink, setPreviewLink] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const token = getToken();
  const publicUrl = useMemo(() => slug.trim() ? PUBLIC_SITE_URL.replace(/\/+$/, "") + "/gallery/" + encodeURIComponent(slug.trim()) : "", [slug]);

  const load = useCallback(async () => {
    if (!token) { setNotice("Your session is unavailable. Sign in again to manage galleries."); setLoading(false); return; }
    setLoading(true);
    try {
      const [rows, media] = await Promise.all([
        request("/cms/galleries", token),
        request("/cms/media?status=PUBLISHED&page=1&pageSize=100", token),
      ]);
      if (!Array.isArray(rows)) throw new Error("The gallery service returned an unexpected collection.");
      const mediaRows = Array.isArray(media) ? media : Array.isArray(media?.items) ? media.items : [];
      setGalleries(rows);
      setAssets(mediaRows.filter((asset: MediaAsset) => asset.status === "PUBLISHED" && !!asset.publicUrl && (asset.kind === "IMAGE" || asset.kind === "VIDEO")));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to load galleries.");
    } finally { setLoading(false); }
  }, [token]);

  useEffect(() => { void load(); }, [load]);

  const reset = () => {
    setEditingId(null); setTitle(""); setSlug(""); setDescription(""); setCategory(""); setCoverId("");
    setSelectedIds([]); setFeatured(false); setPreviewLink(null);
  };

  const edit = async (id: string) => {
    if (!token) return;
    setNotice("");
    try {
      const gallery = await request("/cms/galleries/" + id, token) as Gallery;
      setEditingId(gallery.id); setTitle(gallery.title); setSlug(gallery.slug);
      setDescription(gallery.description || ""); setCategory(gallery.category || "");
      setCoverId(gallery.coverMediaAssetId || ""); setFeatured(gallery.featured);
      setSelectedIds((gallery.items || []).map(item => item.mediaAssetId));
      setPreviewLink(null);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) { setNotice(error instanceof Error ? error.message : "Unable to load the selected gallery."); }
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token || !title.trim() || !slug.trim()) return;
    setSaving(true); setNotice(""); setPreviewLink(null);
    try {
      const payload = {
        title: title.trim(), slug: slug.trim().toLowerCase(), description: description.trim(),
        category: category.trim(), coverMediaAssetId: coverId || null, featured,
        items: selectedIds.map(mediaAssetId => ({ mediaAssetId, altText: assets.find(asset => asset.id === mediaAssetId)?.altText || undefined })),
        changeNote: editingId ? "Updated from Content Management Studio" : "Initial gallery draft",
      };
      const gallery = await request(editingId ? "/cms/galleries/" + editingId : "/cms/galleries", token, {
        method: editingId ? "PATCH" : "POST", body: JSON.stringify(payload),
      }) as Gallery;
      setNotice(editingId ? "Gallery revision saved. It remains unpublished until approved and published." : "Gallery draft saved. It is not published.");
      reset();
      await load();
    } catch (error) { setNotice(error instanceof Error ? error.message : "Unable to save the gallery."); }
    finally { setSaving(false); }
  };

  const action = async (id: string, actionName: "preview-grants" | "submit-review" | "review" | "publish" | "archive", decision?: "APPROVED" | "CHANGES_REQUESTED") => {
    if (!token) return;
    let body: string | undefined;
    if (actionName === "review") {
      const notes = window.prompt(decision === "APPROVED" ? "Optional approval note:" : "Explain the changes required:");
      if (notes === null) return;
      if (decision === "CHANGES_REQUESTED" && !notes.trim()) { setNotice("A reason is required when requesting changes."); return; }
      body = JSON.stringify({ decision, notes });
    }
    if (actionName === "publish" && !window.confirm("Publish the approved gallery revision?")) return;
    if (actionName === "archive" && !window.confirm("Archive this gallery and withdraw it from public delivery?")) return;
    setBusyId(id); setNotice("");
    try {
      const data = await request(`/cms/galleries/${id}/${actionName}`, token, { method: "POST", ...(body ? { body } : {}) });
      if (actionName === "preview-grants") {
        const url = PUBLIC_SITE_URL.replace(/\/+$/, "") + "/preview/" + encodeURIComponent(data.token);
        setPreviewLink(url);
        setNotice(`Private preview created for revision ${data.revisionNumber}. It expires at ${new Date(data.expiresAt).toLocaleString()}.`);
      } else {
        setNotice(actionName === "submit-review" ? "Gallery submitted for editorial review." : actionName === "review" ? decision === "APPROVED" ? "Gallery revision approved. Publishing remains a separate action." : "Changes requested. Update the gallery and submit a new revision." : actionName === "publish" ? "Gallery revision published." : "Gallery archived.");
      }
      await load();
    } catch (error) { setNotice(error instanceof Error ? error.message : "The gallery action failed."); }
    finally { setBusyId(null); }
  };

  return <div className="space-y-5">
    <section className="rounded-3xl bg-white p-5 ring-1 ring-black/[0.06] sm:p-6">
      <div><h2 className="text-lg font-black text-[#0B2633]">Gallery collection editor</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-black/50">Build curated collections from published media assets. Event and activity records remain owned by their operational modules.</p></div>
      <form onSubmit={save} className="mt-5 grid gap-3 rounded-2xl bg-[#F8FBFC] p-4 sm:grid-cols-2">
        <label className="sm:col-span-2"><span className="mb-1 block text-xs font-bold text-black/60">Gallery title</span><input required maxLength={200} value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Student engagement activities" className="w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm"/></label>
        <label><span className="mb-1 block text-xs font-bold text-black/60">Public URL slug</span><input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={slug} onChange={e=>setSlug(e.target.value.toLowerCase().replace(/\s+/g,"-"))} placeholder="student-engagement" className="w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm"/></label>
        <label><span className="mb-1 block text-xs font-bold text-black/60">Category</span><input maxLength={80} value={category} onChange={e=>setCategory(e.target.value)} placeholder="Community, Leadership, Events…" className="w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm"/></label>
        <label className="sm:col-span-2"><span className="mb-1 block text-xs font-bold text-black/60">Description</span><textarea value={description} onChange={e=>setDescription(e.target.value)} rows={3} maxLength={2000} placeholder="Describe the collection." className="w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm"/></label>
        <label><span className="mb-1 block text-xs font-bold text-black/60">Cover image</span><select value={coverId} onChange={e=>setCoverId(e.target.value)} className="w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm"><option value="">Use first image in collection</option>{assets.filter(asset=>asset.kind==="IMAGE").map(asset=><option key={asset.id} value={asset.id}>{asset.fileName}</option>)}</select></label>
        <label className="flex items-center gap-2 self-end rounded-xl border bg-white px-3 py-3 text-sm"><input type="checkbox" checked={featured} onChange={e=>setFeatured(e.target.checked)}/> Feature this gallery</label>
        <div className="sm:col-span-2 rounded-xl border bg-white p-3">
          <div className="mb-3 flex items-center justify-between gap-3"><span className="text-xs font-black">Collection media</span><span className="text-[10px] text-black/40">{selectedIds.length} selected · order follows selection</span></div>
          {assets.length ? <div className="grid gap-2 sm:grid-cols-2">{assets.map(asset=><label key={asset.id} className="flex items-center gap-3 rounded-lg bg-[#F8FBFC] p-3 text-xs"><input type="checkbox" checked={selectedIds.includes(asset.id)} onChange={e=>setSelectedIds(current=>e.target.checked?[...current,asset.id]:current.filter(id=>id!==asset.id))}/><span className="min-w-0 flex-1 truncate font-semibold">{asset.fileName}</span><span className="rounded bg-white px-2 py-1 text-[9px] font-bold uppercase">{asset.kind}</span></label>)}</div> : <p className="text-sm text-black/40">No published images or videos are available. Publish media in the Media Library first.</p>}
        </div>
        {publicUrl && <div className="sm:col-span-2 rounded-xl border border-[#168DB8]/20 bg-[#F4FAFC] p-3"><p className="text-[10px] font-black uppercase tracking-wider text-[#168DB8]">Public destination · Gallery</p><p className="mt-2 break-all font-mono text-sm font-semibold text-[#0B2633]">{publicUrl}</p><p className="mt-1 text-xs text-black/50">The destination becomes public only after editorial approval and publication.</p></div>}
        <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2"><p className="text-[11px] text-black/40">Saving creates a revision. It does not publish the collection.</p><div className="flex gap-2">{editingId && <button type="button" onClick={reset} className="rounded-xl border px-4 py-3 text-xs font-bold">Cancel edit</button>}<button type="submit" disabled={saving || !title.trim() || !slug.trim()} className="rounded-xl bg-[#0B2633] px-5 py-3 text-xs font-black text-white disabled:opacity-40">{saving ? "Saving…" : editingId ? "Save gallery revision" : "Save gallery draft"}</button></div></div>
      </form>
      {notice && <p role="status" className="mt-3 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">{notice}</p>}
      {previewLink && <a href={previewLink} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex rounded-xl bg-[#0B2633] px-4 py-2 text-xs font-bold text-white">Open private gallery preview ↗</a>}
    </section>
    <section className="rounded-3xl bg-white p-5 ring-1 ring-black/[0.06] sm:p-6">
      <div className="flex items-center justify-between"><div><h2 className="text-lg font-black text-[#0B2633]">Gallery register</h2><p className="mt-1 text-xs text-black/40">Saved gallery collections and their editorial state.</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">{galleries.length} galleries</span></div>
      <div className="mt-4 space-y-3">{loading ? <p className="rounded-xl bg-slate-50 p-4 text-sm text-black/50">Loading galleries…</p> : galleries.length ? galleries.map(gallery=><article key={gallery.id} className="rounded-2xl border border-black/[0.06] p-4"><div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-black text-[#0B2633]">{gallery.title}</h3><span className="rounded-full bg-slate-100 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-slate-600">{gallery.status.replaceAll("_"," ")}</span></div><p className="mt-2 text-xs leading-5 text-black/50">/{gallery.slug} · {gallery._count?.items ?? 0} media items · {gallery._count?.revisions ?? 0} revisions</p></div><div className="flex flex-wrap gap-2"><button onClick={()=>edit(gallery.id)} disabled={gallery.status==="ARCHIVED"} className="rounded-lg border px-3 py-2 text-[10px] font-bold disabled:opacity-40">Edit</button>{gallery.status!=="ARCHIVED" && <button onClick={()=>action(gallery.id,"preview-grants")} disabled={busyId===gallery.id} className="rounded-lg border border-[#168DB8]/40 px-3 py-2 text-[10px] font-bold text-[#168DB8]">Preview</button>}{(gallery.status==="DRAFT"||gallery.status==="CHANGES_REQUESTED") && <button onClick={()=>action(gallery.id,"submit-review")} disabled={busyId===gallery.id} className="rounded-lg bg-[#0B2633] px-3 py-2 text-[10px] font-bold text-white">Submit for review</button>}{gallery.status==="IN_REVIEW" && <><button onClick={()=>action(gallery.id,"review","APPROVED")} disabled={busyId===gallery.id} className="rounded-lg bg-emerald-700 px-3 py-2 text-[10px] font-bold text-white">Approve</button><button onClick={()=>action(gallery.id,"review","CHANGES_REQUESTED")} disabled={busyId===gallery.id} className="rounded-lg border border-amber-500 px-3 py-2 text-[10px] font-bold text-amber-800">Request changes</button></>}{gallery.status==="APPROVED" && <button onClick={()=>action(gallery.id,"publish")} disabled={busyId===gallery.id} className="rounded-lg bg-[#168DB8] px-3 py-2 text-[10px] font-bold text-white">Publish</button>}{gallery.status!=="ARCHIVED" && <button onClick={()=>action(gallery.id,"archive")} disabled={busyId===gallery.id} className="rounded-lg border border-rose-200 px-3 py-2 text-[10px] font-bold text-rose-700">Archive</button>}</div></div></article>) : <p className="rounded-xl bg-slate-50 p-4 text-sm text-black/50">No gallery drafts have been saved yet.</p>}</div>
    </section>
  </div>;
}
