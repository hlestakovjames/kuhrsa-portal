"use client";

import { useEffect, useState, type FormEvent } from "react";
import { getToken } from "@/lib/auth";
import CmsDocumentLibrary from "@/components/administration/CmsDocumentLibrary";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const VIDEO_TYPES = ["video/mp4", "video/webm"];
const PAGE_SIZE = 24;

type MediaAsset = {
  id: string;
  fileName: string;
  contentType: string;
  kind: "IMAGE" | "VIDEO";
  sizeBytes: number;
  altText: string | null;
  caption: string | null;
  credit: string | null;
  width: number | null;
  height: number | null;
  durationSeconds: number | null;
  tags: string[];
  licenseName: string | null;
  rightsHolder: string | null;
  licenseExpiresAt: string | null;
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

function readVideoDuration(file: File): Promise<number | undefined> {
  return new Promise(resolve => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      const duration = Number.isFinite(video.duration) ? Math.max(1, Math.round(video.duration)) : undefined;
      URL.revokeObjectURL(url);
      resolve(duration);
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(undefined);
    };
    video.src = url;
  });
}

function formatDuration(seconds: number | null) {
  if (!seconds) return null;
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return minutes ? minutes + "m " + remainder + "s" : seconds + "s";
}

function MediaCard({ asset, onChange, onError }: {
  asset: MediaAsset;
  onChange: (asset: MediaAsset) => void;
  onError: (message: string) => void;
}) {
  const [altText, setAltText] = useState(asset.altText || "");
  const [caption, setCaption] = useState(asset.caption || "");
  const [credit, setCredit] = useState(asset.credit || "");
  const [tags, setTags] = useState((asset.tags || []).join(", "));
  const [licenseName, setLicenseName] = useState(asset.licenseName || "");
  const [rightsHolder, setRightsHolder] = useState(asset.rightsHolder || "");
  const [licenseExpiresAt, setLicenseExpiresAt] = useState(asset.licenseExpiresAt ? asset.licenseExpiresAt.slice(0, 10) : "");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setAltText(asset.altText || "");
    setCaption(asset.caption || "");
    setCredit(asset.credit || "");
    setTags((asset.tags || []).join(", "));
    setLicenseName(asset.licenseName || "");
    setRightsHolder(asset.rightsHolder || "");
    setLicenseExpiresAt(asset.licenseExpiresAt ? asset.licenseExpiresAt.slice(0, 10) : "");
  }, [asset.altText, asset.caption, asset.credit, asset.tags, asset.licenseName, asset.rightsHolder, asset.licenseExpiresAt]);

  const save = async () => {
    setBusy(true);
    try {
      const updated = await apiRequest("/cms/media/" + asset.id, {
        method: "PATCH",
        body: JSON.stringify({
          altText: asset.kind === "IMAGE" ? altText : null,
          caption,
          credit,
          tags: tags.split(",").map(tag => tag.trim()).filter(Boolean),
          licenseName: licenseName || null,
          rightsHolder: rightsHolder || null,
          licenseExpiresAt: licenseExpiresAt || null,
        }),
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
      onError(error instanceof Error ? error.message : "Unable to publish this media.");
    } finally {
      setBusy(false);
    }
  };

  const archive = async () => {
    setBusy(true);
    try {
      const result = await apiRequest("/cms/media/" + asset.id + "/usage");
      const count = Number(result?.total) || 0;
      const references = Array.isArray(result?.references) ? result.references : [];
      const details = references.slice(0, 5).map((item: { contentType: string; title: string; slug: string | null }) => "• " + item.contentType + ": " + item.title + (item.slug ? " (" + item.slug + ")" : "")).join("\\n");
      const warning = count ? "\\n\\nCurrently referenced by " + count + " published item(s):\\n" + details + (count > 5 ? "\\n…and " + (count - 5) + " more." : "") + "\\n\\nArchiving hides this asset from the library, but the existing published media URL remains available." : "\\n\\nNo published page or article references were found.";
      if (!window.confirm("Archive this media asset?" + warning)) return;
    } catch (error) {
      onError(error instanceof Error ? error.message : "Unable to check where this media is used.");
      return;
    } finally {
      setBusy(false);
    }
    setBusy(true);
    try {
      await apiRequest("/cms/media/" + asset.id, { method: "DELETE" });
      onChange({ ...asset, status: "ARCHIVED", publicUrl: null });
    } catch (error) {
      onError(error instanceof Error ? error.message : "Unable to archive this media.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="overflow-hidden rounded-2xl border border-black/[0.08] bg-white">
      <div className="flex aspect-[16/9] items-center justify-center overflow-hidden bg-[#F4F7F8]">
        {asset.publicUrl ? asset.kind === "VIDEO" ? (
          <video src={asset.publicUrl} controls playsInline preload="metadata" className="h-full w-full object-contain" aria-label={asset.caption || asset.fileName} />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={asset.publicUrl} alt={asset.altText || asset.fileName} className="h-full w-full object-cover" />
        ) : (
          <div className="px-5 text-center text-xs text-black/40">Private draft {asset.kind.toLowerCase()} · not publicly accessible</div>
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
        <p className="text-[11px] text-black/40">{asset.kind === "VIDEO" ? "Video" : "Image"} · {(asset.sizeBytes / 1024 / 1024).toFixed(2)} MB{asset.width && asset.height ? " · " + asset.width + " × " + asset.height : ""}{asset.kind === "VIDEO" && asset.durationSeconds ? " · " + formatDuration(asset.durationSeconds) : ""}</p>
        {(asset.licenseName || asset.rightsHolder || asset.licenseExpiresAt) && <p className="text-[11px] leading-5 text-black/45">Rights: {asset.licenseName || "Terms not specified"}{asset.rightsHolder ? " · " + asset.rightsHolder : ""}{asset.licenseExpiresAt ? " · Expires " + new Date(asset.licenseExpiresAt).toLocaleDateString() : ""}</p>}
        {asset.kind === "IMAGE" && <label className="block">
          <span className="mb-1 block text-xs font-bold text-black/60">Alternative text</span>
          <input value={altText} onChange={event => setAltText(event.target.value)} placeholder="Describe the image for screen readers" className="w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm outline-none focus:border-[#168DB8]" />
        </label>}
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-black/60">Caption / description</span>
          <input value={caption} onChange={event => setCaption(event.target.value)} placeholder="Optional public caption" className="w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm outline-none focus:border-[#168DB8]" />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-black/60">Photographer / source credit</span>
          <input value={credit} onChange={event => setCredit(event.target.value)} placeholder="Photographer, source or rights holder" className="w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm outline-none focus:border-[#168DB8]" />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-black/60">Tags</span>
          <input value={tags} onChange={event => setTags(event.target.value)} placeholder="e.g. orientation, students, campus" className="w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm outline-none focus:border-[#168DB8]" />
        </label>
        <label className="block"><span className="mb-1 block text-xs font-bold text-black/60">License / usage terms</span><input value={licenseName} onChange={event => setLicenseName(event.target.value)} placeholder="e.g. KUHRSA-owned, CC BY 4.0, permission granted" className="w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm outline-none focus:border-[#168DB8]" /></label>
        <label className="block"><span className="mb-1 block text-xs font-bold text-black/60">Rights holder</span><input value={rightsHolder} onChange={event => setRightsHolder(event.target.value)} placeholder="Owner or rights holder" className="w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm outline-none focus:border-[#168DB8]" /></label>
        <label className="block"><span className="mb-1 block text-xs font-bold text-black/60">Permission / license expiry</span><input type="date" value={licenseExpiresAt} onChange={event => setLicenseExpiresAt(event.target.value)} className="w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm outline-none focus:border-[#168DB8]" /></label>
        <div className="flex flex-wrap gap-2 pt-1">
          <button type="button" onClick={save} disabled={busy} className="rounded-xl border px-3 py-2 text-xs font-bold disabled:opacity-40">{busy ? "Saving…" : "Save details"}</button>
          {asset.status === "DRAFT" && <button type="button" onClick={publish} disabled={busy} className="rounded-xl bg-[#0B2633] px-3 py-2 text-xs font-bold text-white disabled:opacity-40">{busy ? "Working…" : "Publish media"}</button>}
          {asset.status !== "ARCHIVED" && <button type="button" onClick={archive} disabled={busy} className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 disabled:opacity-40">Archive</button>}
          {asset.publicUrl && <button type="button" onClick={() => void navigator.clipboard.writeText(asset.publicUrl || "")} className="rounded-xl border px-3 py-2 text-xs font-bold">Copy media URL</button>}
        </div>
      </div>
    </article>
  );
}

export default function CmsMediaLibrary() {
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [altText, setAltText] = useState("");
  const [caption, setCaption] = useState("");
  const [credit, setCredit] = useState("");
  const [tags, setTags] = useState("");
  const [licenseName, setLicenseName] = useState("");
  const [rightsHolder, setRightsHolder] = useState("");
  const [licenseExpiresAt, setLicenseExpiresAt] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [kindFilter, setKindFilter] = useState("ALL");
  const [sort, setSort] = useState("newest");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(1);
  const [total, setTotal] = useState(0);
  const [libraryTab, setLibraryTab] = useState<"images" | "documents">("images");

  const load = async (pageToLoad = page, searchToUse = search, kindToUse = kindFilter, statusToUse = filter, sortToUse = sort, tagToUse = tagFilter) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(pageToLoad), pageSize: String(PAGE_SIZE), sort: sortToUse });
      if (searchToUse) params.set("search", searchToUse);
      if (kindToUse !== "ALL") params.set("kind", kindToUse);
      if (statusToUse !== "ALL") params.set("status", statusToUse);
      if (tagToUse.trim()) params.set("tag", tagToUse.trim());
      const data = await apiRequest("/cms/media?" + params.toString());
      setAssets(Array.isArray(data?.items) ? data.items : []);
      setPage(Number(data?.page) || pageToLoad);
      setPageCount(Math.max(1, Number(data?.pageCount) || 1));
      setTotal(Number(data?.total) || 0);
      setNotice("");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to load the media library.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(1, "", "ALL", "ALL", "newest"); }, []);

  const upload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!files.length) return;
    setUploading(true);
    const failures: string[] = [];
    let completed = 0;
    for (let index = 0; index < files.length; index++) {
      const file = files[index];
      const isImage = IMAGE_TYPES.includes(file.type);
      const isVideo = VIDEO_TYPES.includes(file.type);
      if (!isImage && !isVideo) { failures.push(file.name + ": unsupported format"); continue; }
      const maxBytes = isVideo ? 100 * 1024 * 1024 : 12 * 1024 * 1024;
      if (file.size > maxBytes) { failures.push(file.name + ": exceeds the size limit"); continue; }
      try {
        setNotice("Uploading " + (index + 1) + " of " + files.length + ": " + file.name);
        const durationSeconds = isVideo ? await readVideoDuration(file) : undefined;
        if (durationSeconds !== undefined && durationSeconds > 3600) throw new Error("Video exceeds 60 minutes.");
        const intent = await apiRequest("/cms/media/upload-intent", {
          method: "POST",
          body: JSON.stringify({
            fileName: file.name, contentType: file.type, sizeBytes: file.size,
            altText: isImage ? altText : undefined, caption, credit,
            tags: tags.split(",").map(tag => tag.trim()).filter(Boolean),
            licenseName: licenseName || undefined, rightsHolder: rightsHolder || undefined,
            licenseExpiresAt: licenseExpiresAt || undefined, durationSeconds,
          }),
        });
        const put = await fetch(intent.uploadUrl, { method: "PUT", headers: intent.requiredHeaders || { "Content-Type": file.type }, body: file });
        if (!put.ok) throw new Error("File transfer failed.");
        await apiRequest("/cms/media/" + intent.asset.id + "/complete", { method: "POST" });
        completed++;
      } catch (error) {
        failures.push(file.name + ": " + (error instanceof Error ? error.message : "upload failed"));
      }
    }
    setFiles([]);
    const input = document.getElementById("cms-media-file") as HTMLInputElement | null;
    if (input) input.value = "";
    await load(1, search, kindFilter, filter, sort, tagFilter);
    setNotice(completed + " of " + files.length + " file(s) uploaded and verified as private drafts." + (failures.length ? " Issues: " + failures.join("; ") : " Publish each asset when it is ready."));
    setUploading(false);
  };

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearch(searchInput.trim());
    void load(1, searchInput.trim(), kindFilter, filter, sort, tagFilter);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2 rounded-2xl bg-[#EEF3F5] p-1.5" role="tablist" aria-label="CMS asset libraries">
        <button type="button" role="tab" aria-selected={libraryTab === "images"} onClick={() => setLibraryTab("images")} className={"rounded-xl px-4 py-2.5 text-xs font-black " + (libraryTab === "images" ? "bg-white text-[#0B2633] shadow-sm" : "text-black/50")}>Media library</button>
        <button type="button" role="tab" aria-selected={libraryTab === "documents"} onClick={() => setLibraryTab("documents")} className={"rounded-xl px-4 py-2.5 text-xs font-black " + (libraryTab === "documents" ? "bg-white text-[#0B2633] shadow-sm" : "text-black/50")}>Documents & files</button>
      </div>
      {libraryTab === "documents" ? <CmsDocumentLibrary /> : <>
      <section className="rounded-3xl bg-white p-5 ring-1 ring-black/[0.06] sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-[#0B2633]">KUHRSA Media Library</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-black/50">Manage reusable images and videos for website pages, articles, announcements, news, events and future gallery collections. Every asset has its own metadata and publishing lifecycle.</p>
          </div>
          <p className="rounded-xl bg-[#F5F8FA] px-3 py-2 text-xs font-bold text-[#0B2633]">{total} assets</p>
        </div>
        <form onSubmit={upload} className="mt-5 grid gap-3 rounded-2xl bg-[#F8FBFC] p-4 sm:grid-cols-2">
          <label className="sm:col-span-2">
            <span className="mb-1 block text-xs font-bold text-black/60">Choose image or video</span>
            <input id="cms-media-file" type="file" accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm" required multiple onChange={event => setFiles(Array.from(event.target.files || []))} className="w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[#0B2633] file:px-3 file:py-2 file:text-xs file:font-bold file:text-white" />
            <span className="mt-1 block text-[11px] text-black/40">Select multiple files. Images: JPEG, PNG, WebP or AVIF up to 12 MB each. Videos: MP4 or WebM up to 100 MB each. Unsupported and executable formats are rejected.</span>
          </label>
          <label><span className="mb-1 block text-xs font-bold text-black/60">Alternative text (images)</span><input value={altText} onChange={event => setAltText(event.target.value)} placeholder="Describe the image" className="w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm" /></label>
          <label><span className="mb-1 block text-xs font-bold text-black/60">Photographer / source credit</span><input value={credit} onChange={event => setCredit(event.target.value)} placeholder="Source or rights holder" className="w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm" /></label>
          <label className="sm:col-span-2"><span className="mb-1 block text-xs font-bold text-black/60">Caption / description</span><input value={caption} onChange={event => setCaption(event.target.value)} placeholder="Short media caption" className="w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm" /></label>
          <label><span className="mb-1 block text-xs font-bold text-black/60">License / usage terms</span><input value={licenseName} onChange={event => setLicenseName(event.target.value)} placeholder="KUHRSA-owned, CC BY 4.0, permission granted" className="w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm" /></label>
          <label><span className="mb-1 block text-xs font-bold text-black/60">Rights holder</span><input value={rightsHolder} onChange={event => setRightsHolder(event.target.value)} placeholder="Owner or rights holder" className="w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm" /></label>
          <label><span className="mb-1 block text-xs font-bold text-black/60">License expiry</span><input type="date" value={licenseExpiresAt} onChange={event => setLicenseExpiresAt(event.target.value)} className="w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm" /></label>
          <label className="sm:col-span-2"><span className="mb-1 block text-xs font-bold text-black/60">Tags (comma-separated)</span><input value={tags} onChange={event => setTags(event.target.value)} placeholder="e.g. orientation, students, campus" className="w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm" /></label>
          <div className="sm:col-span-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] leading-5 text-black/40">Uploads enter private storage first. Only an authorized publish action makes an asset publicly accessible.</p>
            <button type="submit" disabled={!files.length || uploading} className="rounded-xl bg-[#0B2633] px-5 py-3 text-xs font-black text-white disabled:opacity-40">{uploading ? "Uploading…" : files.length > 1 ? "Upload " + files.length + " media files" : "Upload media"}</button>
          </div>
        </form>
        {notice && <p role="status" className="mt-3 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">{notice}</p>}
      </section>
      <section className="rounded-3xl bg-white p-5 ring-1 ring-black/[0.06] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-lg font-black text-[#0B2633]">Stored media</h2><p className="mt-1 text-xs text-black/40">Search, filter, sort and manage published or private assets.</p></div>
          <button type="button" onClick={() => void load()} disabled={loading} className="rounded-xl border px-3 py-2 text-xs font-bold disabled:opacity-40">Refresh</button>
        </div>
        <form onSubmit={applyFilters} className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          <input value={searchInput} onChange={event => setSearchInput(event.target.value)} placeholder="Search filename, caption, credit…" className="rounded-xl border border-black/10 px-3 py-2.5 text-xs sm:col-span-2 lg:col-span-2" />
          <select value={kindFilter} onChange={event => setKindFilter(event.target.value)} className="rounded-xl border border-black/10 bg-white px-3 py-2.5 text-xs"><option value="ALL">All media types</option><option value="IMAGE">Images</option><option value="VIDEO">Videos</option></select>
          <select value={filter} onChange={event => setFilter(event.target.value)} className="rounded-xl border border-black/10 bg-white px-3 py-2.5 text-xs"><option value="ALL">All active statuses</option><option value="DRAFT">Private drafts</option><option value="PUBLISHED">Published</option><option value="REJECTED">Rejected</option><option value="PENDING_UPLOAD">Pending uploads</option><option value="ARCHIVED">Archived</option></select>
          <input value={tagFilter} onChange={event => setTagFilter(event.target.value)} placeholder="Filter by exact tag" className="rounded-xl border border-black/10 px-3 py-2.5 text-xs" /><div className="flex gap-2"><select value={sort} onChange={event => setSort(event.target.value)} className="min-w-0 flex-1 rounded-xl border border-black/10 bg-white px-3 py-2.5 text-xs"><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="name">Name</option><option value="largest">Largest</option></select><button type="submit" className="rounded-xl bg-[#0B2633] px-4 py-2.5 text-xs font-bold text-white">Apply</button></div>
        </form>
        {loading ? <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-black/50">Loading media assets…</p> :
          assets.length === 0 ? <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-black/50">No media assets match this view yet.</p> :
          <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {assets.map(asset => <MediaCard key={asset.id} asset={asset} onError={setNotice} onChange={updated => setAssets(current => current.map(item => item.id === updated.id ? updated : item))} />)}
          </div>}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-black/40">Page {page} of {pageCount} · {total} matching assets</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => void load(Math.max(1, page - 1))} disabled={loading || page <= 1} className="rounded-xl border px-3 py-2 text-xs font-bold disabled:opacity-40">Previous</button>
            <button type="button" onClick={() => void load(Math.min(pageCount, page + 1))} disabled={loading || page >= pageCount} className="rounded-xl border px-3 py-2 text-xs font-bold disabled:opacity-40">Next</button>
          </div>
        </div>
      </section>
      </>}
    </div>
  );
}
