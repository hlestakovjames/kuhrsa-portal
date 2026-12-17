"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { getToken } from "@/lib/auth";

type Status = "DRAFT" | "IN_REVIEW" | "CHANGES_REQUESTED" | "APPROVED" | "PUBLISHED" | "ARCHIVED";
type Placement = "HOMEPAGE_HERO" | "PAGE_SECTION" | "NEWS_HIGHLIGHT";
type MediaAsset = { id: string; fileName: string; kind: string; status: string; publicUrl: string | null; altText: string | null };
type Banner = { id: string; title: string; eyebrow: string | null; message: string; mediaAssetId: string; placement: Placement; ctaLabel: string | null; ctaUrl: string | null; priority: number; startAt: string | null; endAt: string | null; status: Status; publishedRevisionNumber: number | null; updatedAt: string; mediaAsset?: MediaAsset; _count?: { revisions: number; reviews: number } };

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
const PUBLIC_SITE_URL = process.env.NEXT_PUBLIC_PUBLIC_SITE_URL ?? "https://kuhrsa.nexushubgroup.co.ke";

async function request(path: string, token: string, init: RequestInit = {}) {
  const response = await fetch(API_URL + path, {
    ...init,
    headers: { Authorization: "Bearer " + token, ...(init.body ? { "Content-Type": "application/json" } : {}), ...init.headers },
    cache: "no-store",
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(Array.isArray(data?.message) ? data.message.join(", ") : data?.message || "The banner request could not be completed.");
  return data;
}
const toIso = (value: string) => value ? new Date(value).toISOString() : null;
const toInput = (value: string | null) => value ? new Date(value).toISOString().slice(0,16) : "";

export default function CmsBannerWorkspace() {
  const [banners,setBanners]=useState<Banner[]>([]);
  const [assets,setAssets]=useState<MediaAsset[]>([]);
  const [editingId,setEditingId]=useState<string|null>(null);
  const [title,setTitle]=useState("");
  const [eyebrow,setEyebrow]=useState("");
  const [message,setMessage]=useState("");
  const [mediaAssetId,setMediaAssetId]=useState("");
  const [placement,setPlacement]=useState<Placement>("HOMEPAGE_HERO");
  const [ctaLabel,setCtaLabel]=useState("");
  const [ctaUrl,setCtaUrl]=useState("");
  const [priority,setPriority]=useState("0");
  const [startAt,setStartAt]=useState("");
  const [endAt,setEndAt]=useState("");
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [busyId,setBusyId]=useState<string|null>(null);
  const [notice,setNotice]=useState("");
  const [previewLink,setPreviewLink]=useState<string|null>(null);
  const token=getToken();

  const load=useCallback(async()=>{
    if(!token){setNotice("Your session is unavailable. Sign in again to manage banners.");setLoading(false);return;}
    setLoading(true);
    try{
      const [rows,media]=await Promise.all([
        request("/cms/banners",token),
        request("/cms/media?status=PUBLISHED&kind=IMAGE&page=1&pageSize=100",token),
      ]);
      setBanners(Array.isArray(rows)?rows:[]);
      const mediaRows=Array.isArray(media)?media:Array.isArray(media?.items)?media.items:[];
      setAssets(mediaRows.filter((item:MediaAsset)=>item.kind==="IMAGE"&&item.status==="PUBLISHED"&&!!item.publicUrl));
    }catch(error){setNotice(error instanceof Error?error.message:"Unable to load banners.");}
    finally{setLoading(false);}
  },[token]);
  useEffect(()=>{void load();},[load]);

  const reset=()=>{
    setEditingId(null);setTitle("");setEyebrow("");setMessage("");setMediaAssetId("");
    setPlacement("HOMEPAGE_HERO");setCtaLabel("");setCtaUrl("");setPriority("0");
    setStartAt("");setEndAt("");setPreviewLink(null);
  };
  const edit=async(id:string)=>{
    if(!token)return;
    try{
      const banner=await request("/cms/banners/"+id,token) as Banner;
      setEditingId(banner.id);setTitle(banner.title);setEyebrow(banner.eyebrow||"");
      setMessage(banner.message);setMediaAssetId(banner.mediaAssetId);setPlacement(banner.placement);
      setCtaLabel(banner.ctaLabel||"");setCtaUrl(banner.ctaUrl||"");setPriority(String(banner.priority));
      setStartAt(toInput(banner.startAt));setEndAt(toInput(banner.endAt));setPreviewLink(null);
      window.scrollTo({top:0,behavior:"smooth"});
    }catch(error){setNotice(error instanceof Error?error.message:"Unable to load banner.");}
  };
  const save=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();if(!token||!title.trim()||!message.trim()||!mediaAssetId)return;
    setSaving(true);setNotice("");setPreviewLink(null);
    try{
      const payload={
        title:title.trim(),eyebrow:eyebrow.trim()||null,message:message.trim(),mediaAssetId,placement,
        ctaLabel:ctaLabel.trim()||null,ctaUrl:ctaUrl.trim()||null,priority:Number(priority)||0,
        startAt:toIso(startAt),endAt:toIso(endAt),changeNote:editingId?"Updated from Content Management Studio":"Initial banner draft",
      };
      await request(editingId?"/cms/banners/"+editingId:"/cms/banners",token,{method:editingId?"PATCH":"POST",body:JSON.stringify(payload)});
      setNotice(editingId?"Banner revision saved. The existing published revision remains live until the new revision is published.":"Banner draft saved. It is not public until approved and published.");
      reset();await load();
    }catch(error){setNotice(error instanceof Error?error.message:"Unable to save banner.");}
    finally{setSaving(false);}
  };
  const action=async(id:string,name:"preview-grants"|"submit-review"|"review"|"publish"|"archive",decision?:"APPROVED"|"CHANGES_REQUESTED")=>{
    if(!token)return;
    let body:string|undefined;
    if(name==="review"){
      const notes=window.prompt(decision==="APPROVED"?"Optional approval note:":"Explain the changes required:");
      if(notes===null)return;
      if(decision==="CHANGES_REQUESTED"&&!notes.trim()){setNotice("A reason is required when requesting changes.");return;}
      body=JSON.stringify({decision,notes});
    }
    if(name==="publish"&&!window.confirm("Publish the approved banner revision to the public website?"))return;
    if(name==="archive"&&!window.confirm("Archive this banner and remove it from public delivery?"))return;
    setBusyId(id);setNotice("");
    try{
      const data=await request(`/cms/banners/${id}/${name}`,token,{method:"POST",...(body?{body}:{})});
      if(name==="preview-grants"){
        setPreviewLink(PUBLIC_SITE_URL.replace(/\/+$/,"")+"/preview/"+encodeURIComponent(data.token));
        setNotice(`Private preview created for revision ${data.revisionNumber}; it expires at ${new Date(data.expiresAt).toLocaleString()}.`);
      }else{
        setNotice(name==="submit-review"?"Banner submitted for editorial review.":name==="review"?(decision==="APPROVED"?"Banner approved. Publishing remains a separate action.":"Changes requested; save a new revision before resubmitting."):name==="publish"?"Banner published.": "Banner archived.");
      }
      await load();
    }catch(error){setNotice(error instanceof Error?error.message:"Banner action failed.");}
    finally{setBusyId(null);}
  };

  return <div className="space-y-5">
    <section className="rounded-3xl bg-white p-5 ring-1 ring-black/[0.06] sm:p-6">
      <h2 className="text-lg font-black text-[#0B2633]">Public website banner editor</h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-black/50">Create homepage hero, page-section and news-highlight banners from published image assets. Member Portal banners are not enabled in this first public-site release.</p>
      <form onSubmit={save} className="mt-5 grid gap-3 rounded-2xl bg-[#F8FBFC] p-4 sm:grid-cols-2">
        <label className="sm:col-span-2"><span className="mb-1 block text-xs font-bold text-black/60">Banner title</span><input required maxLength={160} value={title} onChange={e=>setTitle(e.target.value)} className="w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm" placeholder="e.g. Join the KUHRSA community"/></label>
        <label><span className="mb-1 block text-xs font-bold text-black/60">Eyebrow</span><input maxLength={80} value={eyebrow} onChange={e=>setEyebrow(e.target.value)} className="w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm" placeholder="KUHRSA"/></label>
        <label><span className="mb-1 block text-xs font-bold text-black/60">Placement</span><select value={placement} onChange={e=>setPlacement(e.target.value as Placement)} className="w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm"><option value="HOMEPAGE_HERO">Homepage hero</option><option value="PAGE_SECTION">Page section</option><option value="NEWS_HIGHLIGHT">News highlight</option></select></label>
        <label className="sm:col-span-2"><span className="mb-1 block text-xs font-bold text-black/60">Banner message</span><textarea required rows={3} maxLength={1200} value={message} onChange={e=>setMessage(e.target.value)} className="w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm" placeholder="Write the supporting message displayed with the banner."/></label>
        <label><span className="mb-1 block text-xs font-bold text-black/60">Published banner image</span><select required value={mediaAssetId} onChange={e=>setMediaAssetId(e.target.value)} className="w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm"><option value="">Select an image</option>{assets.map(asset=><option key={asset.id} value={asset.id}>{asset.fileName}</option>)}</select></label>
        <label><span className="mb-1 block text-xs font-bold text-black/60">Display priority</span><input type="number" min="0" value={priority} onChange={e=>setPriority(e.target.value)} className="w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm"/></label>
        <label><span className="mb-1 block text-xs font-bold text-black/60">Call-to-action label</span><input maxLength={80} value={ctaLabel} onChange={e=>setCtaLabel(e.target.value)} className="w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm" placeholder="Register"/></label>
        <label><span className="mb-1 block text-xs font-bold text-black/60">Call-to-action URL</span><input maxLength={500} value={ctaUrl} onChange={e=>setCtaUrl(e.target.value)} className="w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm" placeholder="/membership or https://…"/></label>
        <label><span className="mb-1 block text-xs font-bold text-black/60">Start display time (optional)</span><input type="datetime-local" value={startAt} onChange={e=>setStartAt(e.target.value)} className="w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm"/></label>
        <label><span className="mb-1 block text-xs font-bold text-black/60">End display time (optional)</span><input type="datetime-local" value={endAt} onChange={e=>setEndAt(e.target.value)} className="w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm"/></label>
        <div className="sm:col-span-2 rounded-xl border border-[#168DB8]/20 bg-[#F4FAFC] p-3"><p className="text-[10px] font-black uppercase tracking-wider text-[#168DB8]">Publishing destination</p><p className="mt-2 text-sm font-semibold text-[#0B2633]">Public website · {placement==="HOMEPAGE_HERO"?"Homepage hero":placement==="PAGE_SECTION"?"Page section":"News highlight"}</p><p className="mt-1 text-xs text-black/50">The banner appears only after review, approval and publication, and only within its display window.</p></div>
        <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2"><p className="text-[11px] text-black/40">Saving creates a revision; previewing does not publish.</p><div className="flex gap-2">{editingId&&<button type="button" onClick={reset} className="rounded-xl border px-4 py-3 text-xs font-bold">Cancel edit</button>}<button type="submit" disabled={saving||!title.trim()||!message.trim()||!mediaAssetId} className="rounded-xl bg-[#0B2633] px-5 py-3 text-xs font-black text-white disabled:opacity-40">{saving?"Saving…":editingId?"Save banner revision":"Save banner draft"}</button></div></div>
      </form>
      {notice&&<p role="status" className="mt-3 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">{notice}</p>}
      {previewLink&&<a href={previewLink} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex rounded-xl bg-[#0B2633] px-4 py-2 text-xs font-bold text-white">Open private banner preview ↗</a>}
    </section>
    <section className="rounded-3xl bg-white p-5 ring-1 ring-black/[0.06] sm:p-6">
      <div className="flex items-center justify-between gap-3"><div><h2 className="text-lg font-black text-[#0B2633]">Banner register</h2><p className="mt-1 text-xs text-black/40">Public-site banners and their editorial state.</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">{banners.length} banners</span></div>
      <div className="mt-4 space-y-3">{loading?<p className="rounded-xl bg-slate-50 p-4 text-sm text-black/50">Loading banners…</p>:banners.length?banners.map(banner=><article key={banner.id} className="rounded-2xl border border-black/[0.06] p-4"><div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-black text-[#0B2633]">{banner.title}</h3><span className="rounded-full bg-slate-100 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-slate-600">{banner.status.replaceAll("_"," ")}</span></div><p className="mt-2 text-xs leading-5 text-black/50">Public website · {banner.placement.replaceAll("_"," ").toLowerCase()} · {banner._count?.revisions??0} revisions</p></div><div className="flex flex-wrap gap-2"><button onClick={()=>edit(banner.id)} disabled={banner.status==="ARCHIVED"} className="rounded-lg border px-3 py-2 text-[10px] font-bold disabled:opacity-40">Edit</button>{banner.status!=="ARCHIVED"&&<button onClick={()=>action(banner.id,"preview-grants")} disabled={busyId===banner.id} className="rounded-lg border border-[#168DB8]/40 px-3 py-2 text-[10px] font-bold text-[#168DB8]">Preview</button>}{(banner.status==="DRAFT"||banner.status==="CHANGES_REQUESTED")&&<button onClick={()=>action(banner.id,"submit-review")} disabled={busyId===banner.id} className="rounded-lg bg-[#0B2633] px-3 py-2 text-[10px] font-bold text-white">Submit for review</button>}{banner.status==="IN_REVIEW"&&<><button onClick={()=>action(banner.id,"review","APPROVED")} disabled={busyId===banner.id} className="rounded-lg bg-emerald-700 px-3 py-2 text-[10px] font-bold text-white">Approve</button><button onClick={()=>action(banner.id,"review","CHANGES_REQUESTED")} disabled={busyId===banner.id} className="rounded-lg border border-amber-500 px-3 py-2 text-[10px] font-bold text-amber-800">Request changes</button></>}{banner.status==="APPROVED"&&<button onClick={()=>action(banner.id,"publish")} disabled={busyId===banner.id} className="rounded-lg bg-[#168DB8] px-3 py-2 text-[10px] font-bold text-white">Publish</button>}{banner.status!=="ARCHIVED"&&<button onClick={()=>action(banner.id,"archive")} disabled={busyId===banner.id} className="rounded-lg border border-rose-200 px-3 py-2 text-[10px] font-bold text-rose-700">Archive</button>}</div></div></article>):<p className="rounded-xl bg-slate-50 p-4 text-sm text-black/50">No banner drafts have been saved yet.</p>}</div>
    </section>
  </div>;
}
