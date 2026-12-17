"use client";

import { useEffect, useState, type FormEvent } from "react";
import { getToken } from "@/lib/auth";
import CmsDocumentLibrary from "@/components/administration/CmsDocumentLibrary";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

type MediaAsset = {
  id: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  altText: string | null;
  caption: string | null;
  credit: string | null;
  width: number | null;
  height: number | null;
  status: "PENDING_UPLOAD" | "DRAFT" | "PUBLISHED" | "ARCHIVED" | "REJECTED";
  publicUrl: string | null;
  createdAt: string;
  publishedAt: string | null;
};

async function apiRequest(path: string, init: RequestInit = {}) {
  const token = getToken();
  if (!token) throw new Error("Your session has expired. Sign in again to manage media.");
  const response = await fetch(API_URL + path, {
    ...init,
    headers: {
      ...(init.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      Authorization: "Bearer " + token,
      ...(init.headers || {}),
    },
    cache: "no-store",
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = Array.isArray(data?.message) ? data.message.join(", ") : data?.message;
    throw new Error(message || "The media request could not be completed.");
  }
  return data;
}

function MediaCard({ asset, onChange, onError }: {
  asset: MediaAsset;
  onChange: (asset: MediaAsset) => void;
  onError: (message: string) => void;
}) {
  const [altText, setAltText] = useState(asset.altText || "");
  const [caption, setCaption] = useState(asset.caption || "");
  const [credit, setCredit] = useState(asset.credit || "");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setAltText(asset.altText || "");
    setCaption(asset.caption || "");
    setCredit(asset.credit || "");
  }, [asset.altText, asset.caption, asset.credit]);

  const save = async () => {
    setBusy(true);
    try {
      const updated = await apiRequest("/cms/media/" + asset.id, {
        method: "PATCH",
        body: JSON.stringify({ altText, caption, credit }),
      });
      onChange({ ...asset, ...updated });
    } catch (error) {
      onError(error instanceof Error ? error.message : "Unable to save media details.");
    } finally {
      setBusy(false);
    }
  };

  const publish = async () => {
    setBusy(true);
    try {
      const updated = await apiRequest("/cms/media/" + asset.id + "/publish", { method: "POST" });
      onChange({ ...asset, ...updated });
    } catch (error) {
      onError(error instanceof Error ? error.message : "Unable to publish this image.");
    } finally {
      setBusy(false);
    }
  };

  const archive = async () => {
    if (!window.confirm("Archive this media asset from the library? Existing published page revisions will retain their image URLs.")) return;
    setBusy(true);
    try {
      await apiRequest("/cms/media/" + asset.id, { method: "DELETE" });
      onChange({ ...asset, status: "ARCHIVED", publicUrl: null });
    } catch (error) {
      onError(error instanceof Error ? error.message : "Unable to archive this image.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="overflow-hidden rounded-2xl border border-black/[0.08] bg-white">
      <div className="flex aspect-[16/9] items-center justify-center bg-[#F4F7F8]">
        {asset.publicUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={asset.publicUrl} alt={asset.altText || asset.fileName} className="h-full w-full object-cover" />
        ) : (
          <div className="px-5 text-center text-xs text-black/40">Private draft image · not publicly accessible</div>
        )}
      </div>
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="min-w-0 break-all text-sm font-black text-[#0B2633]">{asset.fileName}</h3>
          <span className={"rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide " + (
            asset.status === "PUBLISHED" ? "bg-emerald-50 text-emerald-700" :
            asset.status === "DRAFT" ? "bg-amber-50 text-amber-700" :
            "bg-slate-100 text-slate-600"
          )}>{asset.status.replaceAll("_", " ")}</span>
        </div>
        <p className="text-[11px] text-black/40">{asset.contentType} · {(asset.sizeBytes / 1024 / 1024).toFixed(2)} MB{asset.width && asset.height ? " · " + asset.width + " × " + asset.height : ""}</p>
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-black/60">Alternative text</span>
          <input value={altText} onChange={event => setAltText(event.target.value)} placeholder="Describe the image for screen readers" className="w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm outline-none focus:border-[#168DB8]" />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-black/60">Caption</span>
          <input value={caption} onChange={event => setCaption(event.target.value)} placeholder="Optional public caption" className="w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm outline-none focus:border-[#168DB8]" />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-black/60">Photographer / source credit</span>
          <input value={credit} onChange={event => setCredit(event.target.value)} placeholder="Photographer, source or rights holder" className="w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm outline-none focus:border-[#168DB8]" />
        </label>
        <div className="flex flex-wrap gap-2 pt-1">
          <button type="button" onClick={save} disabled={busy} className="rounded-xl border px-3 py-2 text-xs font-bold disabled:opacity-40">{busy ? "Saving…" : "Save details"}</button>
          {asset.status === "DRAFT" && <button type="button" onClick={publish} disabled={busy} className="rounded-xl bg-[#0B2633] px-3 py-2 text-xs font-bold text-white disabled:opacity-40">{busy ? "Working…" : "Publish image"}</button>}
          {asset.status !== "ARCHIVED" && <button type="button" onClick={archive} disabled={busy} className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 disabled:opacity-40">Archive</button>}
          {asset.publicUrl && <button type="button" onClick={() => navigator.clipboard.writeText(asset.publicUrl || "")} className="rounded-xl border px-3 py-2 text-xs font-bold">Copy image URL</button>}
        </div>
      </div>
    </article>
  );
}

export default function CmsMediaLibrary() {
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [altText, setAltText] = useState("");
  const [caption, setCaption] = useState("");
  const [credit, setCredit] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [libraryTab, setLibraryTab] = useState<"images" | "documents">("images");

  const load = async () => {
    setLoading(true);
    try {
      const data = await apiRequest("/cms/media");
      setAssets(Array.isArray(data) ? data : []);
      setNotice("");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to load the media library.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const upload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type)) {
      setNotice("Choose a JPEG, PNG, WebP or AVIF image.");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setNotice("Images must be 12 MB or smaller.");
      return;
    }
    setUploading(true);
    setNotice("Preparing secure upload…");
    try {
      const intent = await apiRequest("/cms/media/upload-intent", {
        method: "POST",
        body: JSON.stringify({
          fileName: file.name,
          contentType: file.type,
          sizeBytes: file.size,
          altText,
          caption,
          credit,
        }),
      });
      const put = await fetch(intent.uploadUrl, {
        method: "PUT",
        headers: intent.requiredHeaders || { "Content-Type": file.type },
        body: file,
      });
      if (!put.ok) throw new Error("The image could not be uploaded to Neon Object Storage.");
      setNotice("Verifying image and saving it as a private draft…");
      await apiRequest("/cms/media/" + intent.asset.id + "/complete", { method: "POST" });
      setFile(null);
      setAltText("");
      setCaption("");
      setCredit("");
      const input = document.getElementById("cms-media-file") as HTMLInputElement | null;
      if (input) input.value = "";
      await load();
      setNotice("Image uploaded and verified. It remains private until you publish it.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Image upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const visibleAssets = assets.filter(asset => filter === "ALL" || asset.status === filter);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2 rounded-2xl bg-[#EEF3F5] p-1.5" role="tablist" aria-label="CMS asset libraries">
        <button type="button" role="tab" aria-selected={libraryTab === "images"} onClick={() => setLibraryTab("images")} className={"rounded-xl px-4 py-2.5 text-xs font-black " + (libraryTab === "images" ? "bg-white text-[#0B2633] shadow-sm" : "text-black/50")}>Image library</button>
        <button type="button" role="tab" aria-selected={libraryTab === "documents"} onClick={() => setLibraryTab("documents")} className={"rounded-xl px-4 py-2.5 text-xs font-black " + (libraryTab === "documents" ? "bg-white text-[#0B2633] shadow-sm" : "text-black/50")}>Documents & files</button>
      </div>
      {libraryTab === "documents" ? <CmsDocumentLibrary /> : <>
      <section className="rounded-3xl bg-white p-5 ring-1 ring-black/[0.06] sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-[#0B2633]">KUHRSA Media Library</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-black/50">Upload, organize and publish reusable images for website pages, articles, announcements, news, events and gallery collections. Each content item can use its own image without changing the established public-site layout.</p>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-emerald-700">Neon Object Storage</span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-[#F5F8FA] p-3"><p className="text-[10px] font-bold uppercase tracking-wide text-black/40">All assets</p><p className="mt-1 text-2xl font-black text-[#0B2633]">{assets.length}</p></div>
          <div className="rounded-2xl bg-[#F5F8FA] p-3"><p className="text-[10px] font-bold uppercase tracking-wide text-black/40">Private drafts</p><p className="mt-1 text-2xl font-black text-[#0B2633]">{assets.filter(asset => asset.status === "DRAFT" || asset.status === "PENDING_UPLOAD").length}</p></div>
          <div className="rounded-2xl bg-[#F5F8FA] p-3"><p className="text-[10px] font-bold uppercase tracking-wide text-black/40">Published images</p><p className="mt-1 text-2xl font-black text-[#0B2633]">{assets.filter(asset => asset.status === "PUBLISHED").length}</p></div>
        </div>
        <form onSubmit={upload} className="mt-5 grid gap-3 rounded-2xl bg-[#F8FBFC] p-4 sm:grid-cols-2">
          <label className="sm:col-span-2">
            <span className="mb-1 block text-xs font-bold text-black/60">Choose image</span>
            <input id="cms-media-file" type="file" accept="image/jpeg,image/png,image/webp,image/avif" required onChange={event => setFile(event.target.files?.[0] || null)} className="w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[#0B2633] file:px-3 file:py-2 file:text-xs file:font-bold file:text-white" />
            <span className="mt-1 block text-[11px] text-black/40">JPEG, PNG, WebP or AVIF · maximum 12 MB · SVG and executable formats are not accepted.</span>
          </label>
          <label><span className="mb-1 block text-xs font-bold text-black/60">Alternative text</span><input value={altText} onChange={event => setAltText(event.target.value)} placeholder="Describe the image" className="w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm" /></label>
          <label><span className="mb-1 block text-xs font-bold text-black/60">Photographer / source credit</span><input value={credit} onChange={event => setCredit(event.target.value)} placeholder="Source or rights holder" className="w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm" /></label>
          <label className="sm:col-span-2"><span className="mb-1 block text-xs font-bold text-black/60">Caption (optional)</span><input value={caption} onChange={event => setCaption(event.target.value)} placeholder="Short image caption" className="w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm" /></label>
          <div className="sm:col-span-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] leading-5 text-black/40">Uploads first enter a private staging bucket. Only an authorized publish action copies them to the public-read bucket.</p>
            <button type="submit" disabled={!file || uploading} className="rounded-xl bg-[#0B2633] px-5 py-3 text-xs font-black text-white disabled:opacity-40">{uploading ? "Uploading…" : "Upload image"}</button>
          </div>
        </form>
        {notice && <p role="status" className="mt-3 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">{notice}</p>}
      </section>
      <section className="rounded-3xl bg-white p-5 ring-1 ring-black/[0.06] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-lg font-black text-[#0B2633]">Stored media assets</h2><p className="mt-1 text-xs text-black/40">Each asset has its own metadata and independent lifecycle.</p></div>
          <div className="flex items-center gap-2">
            <select value={filter} onChange={event => setFilter(event.target.value)} className="rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-bold">
              <option value="ALL">All statuses</option><option value="DRAFT">Private drafts</option><option value="PUBLISHED">Published</option><option value="REJECTED">Rejected</option>
            </select>
            <button type="button" onClick={() => void load()} disabled={loading} className="rounded-xl border px-3 py-2 text-xs font-bold disabled:opacity-40">Refresh</button>
          </div>
        </div>
        {loading ? <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-black/50">Loading media assets…</p> :
          visibleAssets.length === 0 ? <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-black/50">No media assets match this view yet.</p> :
          <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visibleAssets.map(asset => <MediaCard key={asset.id} asset={asset} onError={setNotice} onChange={updated => setAssets(current => current.map(item => item.id === updated.id ? updated : item))} />)}
          </div>}
      </section>
      </>}
    </div>
  );
}
