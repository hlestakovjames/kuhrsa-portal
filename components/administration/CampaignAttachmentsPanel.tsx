"use client";

import { useCallback, useEffect, useState } from "react";
import { getToken } from "@/lib/auth";

type Attachment = {
  id: string;
  originalName: string;
  contentType: string;
  sizeBytes: number;
  status: "PENDING_UPLOAD" | "PENDING_SCAN" | "SCANNING" | "AVAILABLE" | "REJECTED" | "DELETED";
  scanStatus: string;
  createdAt: string;
};
type UploadIntent = {
  attachment: { id: string };
  uploadUrl: string;
  method: "PUT";
  requiredHeaders: Record<string, string>;
};
const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ?? "http://localhost:3001";
const buttonClass = "rounded-xl border border-black/10 px-3 py-2 text-[11px] font-bold text-[#0B2633] disabled:opacity-50";

async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const token = getToken();
  if (!token) throw new Error("Your session has expired. Please sign in again.");
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message = Array.isArray(payload?.message) ? payload.message.join(", ") : payload?.message;
    throw new Error(typeof message === "string" ? message : `Attachment request failed (HTTP ${response.status}).`);
  }
  return payload as T;
}
function sizeLabel(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
function statusLabel(status: Attachment["status"]) {
  return status === "PENDING_SCAN" ? "Quarantined · scanning required" : status === "SCANNING" ? "Malware scan in progress" : status.replaceAll("_", " ");
}

export default function CampaignAttachmentsPanel({ campaignId, editable }: { campaignId: string; editable: boolean }) {
  const [items, setItems] = useState<Attachment[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await request<Attachment[]>(`/attachments/campaign/${campaignId}`));
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load campaign attachments.");
    } finally {
      setLoading(false);
    }
  }, [campaignId]);
  useEffect(() => { void load(); }, [load]);

  const upload = async (files: FileList | null) => {
    if (!files?.length || !editable) return;
    setBusy(true); setError(""); setNotice("");
    try {
      for (const file of Array.from(files)) {
        if (file.size < 1 || file.size > 10 * 1024 * 1024) {
          throw new Error(`${file.name}: files must be between 1 byte and 10 MB.`);
        }
        const intent = await request<UploadIntent>("/attachments/upload-intent", "POST", {
          fileName: file.name,
          contentType: file.type || "application/octet-stream",
          sizeBytes: file.size,
          contextType: "CAMPAIGN",
          contextId: campaignId,
        });
        const uploaded = await fetch(intent.uploadUrl, {
          method: intent.method,
          headers: intent.requiredHeaders,
          body: file,
        });
        if (!uploaded.ok) throw new Error(`Neon storage upload failed for ${file.name} (HTTP ${uploaded.status}).`);
        const completed = await request<{ status: Attachment["status"]; note?: string }>(`/attachments/${intent.attachment.id}/complete`, "POST");
        setNotice(completed.note ?? `${file.name} uploaded.`);
      }
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to upload attachment.");
      await load();
    } finally {
      setBusy(false);
    }
  };

  const retryScan = async (item: Attachment) => {
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await request<{ status: Attachment["status"]; note?: string }>(`/attachments/${item.id}/complete`, "POST");
      setNotice(result.note ?? "Attachment scan status updated.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to retry attachment scanning.");
    } finally {
      setBusy(false);
    }
  };

  const download = async (item: Attachment) => {
    setBusy(true); setError("");
    try {
      const result = await request<{ downloadUrl: string }>(`/attachments/${item.id}/download`);
      window.open(result.downloadUrl, "_blank", "noopener,noreferrer");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to download attachment.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (item: Attachment) => {
    if (!window.confirm(`Delete ${item.originalName} from this campaign draft?`)) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await request(`/attachments/${item.id}`, "DELETE");
      setNotice("Attachment deleted.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to delete attachment.");
    } finally {
      setBusy(false);
    }
  };

  return <section className="space-y-3 rounded-2xl border border-black/[0.06] p-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h4 className="font-black text-[#0B2633]">Attachments</h4><p className="mt-1 text-[10px] text-black/45">Private files stored in Neon Object Storage · maximum 10 MB each</p></div>
      {editable && <label className={`${buttonClass} cursor-pointer`}>{busy ? "Working…" : "Add files"}<input type="file" multiple disabled={busy} className="sr-only" accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.webp,.txt" onChange={(event) => { void upload(event.target.files); event.currentTarget.value = ""; }} /></label>}
    </div>
    {error && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">{error}</p>}
    {notice && <p role="status" className="rounded-lg bg-[#F1F8FA] p-3 text-xs text-[#0B526B]">{notice}</p>}
    {loading ? <p className="text-xs text-black/45">Loading attachments…</p> : items.length === 0 ? <p className="rounded-xl bg-[#F7FAFB] p-4 text-xs text-black/45">No files attached to this campaign.</p> :
      <div className="divide-y divide-black/[0.05]">{items.map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
        <div className="min-w-0"><p className="truncate text-xs font-bold text-[#0B2633]">{item.originalName}</p><p className="mt-1 text-[10px] text-black/40">{sizeLabel(item.sizeBytes)} · {statusLabel(item.status)}</p></div>
        <div className="flex gap-2">{item.status === "AVAILABLE" && <button type="button" disabled={busy} onClick={() => void download(item)} className={buttonClass}>Download</button>}{item.status === "PENDING_SCAN" && <button type="button" disabled={busy} onClick={() => void retryScan(item)} className={buttonClass}>Retry scan</button>}{editable && <button type="button" disabled={busy} onClick={() => void remove(item)} className={buttonClass}>Remove</button>}</div>
      </div>)}</div>}
    <p className="text-[10px] leading-5 text-black/40">Clean-scanned files are included in campaign email delivery and can be downloaded securely from the member notification inbox. Files remain unavailable until the configured malware scanner marks them clean.</p>
  </section>;
}
