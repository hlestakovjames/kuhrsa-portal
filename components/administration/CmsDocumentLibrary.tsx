"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { getToken } from "@/lib/auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
const MAX_FILE_BYTES = 20 * 1024 * 1024;
const ALLOWED_TYPES = new Map([
  ["application/pdf", ".pdf"],
  ["text/plain", ".txt"],
  ["text/csv", ".csv"],
]);

type CmsDocument = {
  id: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  access: "ORGANIZATION" | "RESTRICTED";
  purpose: string | null;
  status: "PENDING_UPLOAD" | "READY" | "ARCHIVED" | "REJECTED";
  createdAt: string;
  uploadedByUserId: string;
};

async function apiRequest(path: string, init: RequestInit = {}) {
  const token = getToken();
  if (!token) throw new Error("Your session has expired. Sign in again to manage CMS documents.");
  const response = await fetch(API_URL + path, {
    ...init,
    headers: {
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      Authorization: "Bearer " + token,
      ...(init.headers || {}),
    },
    cache: "no-store",
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = Array.isArray(data?.message) ? data.message.join(", ") : data?.message;
    throw new Error(message || "The document request could not be completed.");
  }
  return data;
}

function formatBytes(bytes: number) {
  return bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(0)} KB` : `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export default function CmsDocumentLibrary() {
  const [documents, setDocuments] = useState<CmsDocument[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [purpose, setPurpose] = useState("");
  const [access, setAccess] = useState<"RESTRICTED" | "ORGANIZATION">("RESTRICTED");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest("/files");
      setDocuments(Array.isArray(data) ? data : []);
      setNotice("");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to load CMS documents.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const upload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file) return;
    const expectedExtension = ALLOWED_TYPES.get(file.type);
    const suppliedExtension = file.name.toLowerCase().match(/\.[a-z0-9]+$/)?.[0];
    if (!expectedExtension || suppliedExtension !== expectedExtension) {
      setNotice("Choose a PDF, TXT or CSV file with a matching extension.");
      return;
    }
    if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
      setNotice("Documents must be larger than zero bytes and no more than 20 MB.");
      return;
    }
    setUploading(true);
    setNotice("Preparing secure private upload…");
    try {
      const intent = await apiRequest("/files/upload-intent", {
        method: "POST",
        body: JSON.stringify({
          fileName: file.name,
          contentType: file.type,
          sizeBytes: file.size,
          access,
          purpose: purpose.trim() || undefined,
        }),
      });
      const put = await fetch(intent.uploadUrl, {
        method: "PUT",
        headers: intent.requiredHeaders || { "Content-Type": file.type },
        body: file,
      });
      if (!put.ok) throw new Error("The document could not be uploaded to private Neon Object Storage.");
      setNotice("Verifying document contents and recording the asset…");
      await apiRequest("/files/" + intent.asset.id + "/complete", { method: "POST" });
      setFile(null);
      setPurpose("");
      const input = document.getElementById("cms-document-file") as HTMLInputElement | null;
      if (input) input.value = "";
      await load();
      setNotice("Document uploaded, verified and stored privately.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Document upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const download = async (asset: CmsDocument) => {
    setBusyId(asset.id);
    try {
      const result = await apiRequest("/files/" + asset.id + "/download");
      window.open(result.downloadUrl, "_blank", "noopener,noreferrer");
      setNotice("A short-lived private download link has been opened.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to download this document.");
    } finally {
      setBusyId(null);
    }
  };

  const archive = async (asset: CmsDocument) => {
    if (!window.confirm(`Archive "${asset.fileName}"? It will no longer be available in the active CMS file library.`)) return;
    setBusyId(asset.id);
    try {
      await apiRequest("/files/" + asset.id, { method: "DELETE" });
      setDocuments(current => current.filter(item => item.id !== asset.id));
      setNotice("Document archived. Its stored object has not been physically deleted.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to archive this document.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <section className="rounded-3xl bg-white p-5 ring-1 ring-black/[0.06] sm:p-6">
        <div>
          <h2 className="text-lg font-black text-[#0B2633]">CMS document library</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-black/50">Store editorial source documents and working attachments separately from public website images. Documents remain private in Neon Object Storage and are accessible only through authenticated, time-limited download links.</p>
        </div>
        <form onSubmit={upload} className="mt-5 grid gap-3 rounded-2xl bg-[#F8FBFC] p-4 sm:grid-cols-2">
          <label className="sm:col-span-2">
            <span className="mb-1 block text-xs font-bold text-black/60">Choose document</span>
            <input id="cms-document-file" type="file" accept=".pdf,.txt,.csv,application/pdf,text/plain,text/csv" required onChange={event => setFile(event.target.files?.[0] || null)} className="w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[#0B2633] file:px-3 file:py-2 file:text-xs file:font-bold file:text-white" />
            <span className="mt-1 block text-[11px] text-black/40">PDF, TXT or CSV · maximum 20 MB · Office archives and executable files are not enabled.</span>
          </label>
          <label>
            <span className="mb-1 block text-xs font-bold text-black/60">Purpose / description</span>
            <input value={purpose} onChange={event => setPurpose(event.target.value)} maxLength={120} placeholder="e.g. Editorial source material" className="w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm" />
          </label>
          <label>
            <span className="mb-1 block text-xs font-bold text-black/60">Who can access this file?</span>
            <select value={access} onChange={event => setAccess(event.target.value as "RESTRICTED" | "ORGANIZATION")} className="w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm">
              <option value="RESTRICTED">Uploader and authorized CMS managers</option>
              <option value="ORGANIZATION">Authorized users in this organization</option>
            </select>
          </label>
          <div className="sm:col-span-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] leading-5 text-black/40">Access is checked by the backend. Uploads are verified before becoming available.</p>
            <button type="submit" disabled={!file || uploading} className="rounded-xl bg-[#0B2633] px-5 py-3 text-xs font-black text-white disabled:opacity-40">{uploading ? "Uploading…" : "Upload document"}</button>
          </div>
        </form>
        {notice && <p role="status" className="mt-3 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">{notice}</p>}
      </section>

      <section className="rounded-3xl bg-white p-5 ring-1 ring-black/[0.06] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-lg font-black text-[#0B2633]">Stored CMS documents</h2><p className="mt-1 text-xs text-black/40">Private assets · {documents.length} active file{documents.length === 1 ? "" : "s"}</p></div>
          <button type="button" onClick={() => void load()} disabled={loading} className="rounded-xl border px-3 py-2 text-xs font-bold disabled:opacity-40">Refresh</button>
        </div>
        {loading ? <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-black/50">Loading documents…</p> :
          documents.length === 0 ? <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-black/50">No CMS documents have been uploaded yet.</p> :
          <div className="mt-4 divide-y divide-black/[0.06]">
            {documents.map(asset => <article key={asset.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F0F4F6] text-[10px] font-black uppercase text-[#0B2633]">{asset.contentType === "application/pdf" ? "PDF" : asset.contentType === "text/csv" ? "CSV" : "TXT"}</div>
              <div className="min-w-0 flex-1">
                <p className="break-all text-sm font-bold text-[#0B2633]">{asset.fileName}</p>
                <p className="mt-1 text-[11px] text-black/45">{formatBytes(asset.sizeBytes)} · {asset.purpose || "No description"} · {asset.access === "RESTRICTED" ? "Restricted" : "Organization access"}</p>
                <p className="mt-1 text-[10px] text-black/35">Uploaded {new Date(asset.createdAt).toLocaleDateString()} · Private file</p>
              </div>
              <div className="flex shrink-0 gap-2">
                <button type="button" onClick={() => void download(asset)} disabled={busyId === asset.id} className="rounded-lg border px-3 py-2 text-xs font-bold disabled:opacity-40">{busyId === asset.id ? "Working…" : "Download"}</button>
                <button type="button" onClick={() => void archive(asset)} disabled={busyId === asset.id} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 disabled:opacity-40">Archive</button>
              </div>
            </article>)}
          </div>}
      </section>
    </div>
  );
}
