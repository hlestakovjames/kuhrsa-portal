"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { getToken } from "@/lib/auth";
import CampaignAttachmentsPanel from "./CampaignAttachmentsPanel";

type TemplateVersion = { id: string; version: number; subject: string; bodyText: string; createdAt: string };
type Template = {
  id: string; key: string; name: string; description?: string | null; currentVersion: number;
  status: "ACTIVE" | "ARCHIVED"; versions: TemplateVersion[]; _count?: { campaigns: number; versions: number };
};
type Campaign = {
  id: string; title: string; templateVersion: number; subjectSnapshot: string; bodySnapshot: string;
  status: "DRAFT" | "PENDING_APPROVAL" | "APPROVED" | "DISPATCHING" | "PAUSED" | "PARTIALLY_FAILED" | "COMPLETED" | "REJECTED" | "CANCELLED";
  audience: { memberStatus?: string; categories?: string[]; channels?: ('IN_APP' | 'EMAIL')[] }; reviewNote?: string | null;
  createdAt: string; updatedAt: string; template?: { id: string; name: string; key: string } | null;
  createdBy?: { id: string; firstName?: string | null; lastName?: string | null; email: string };
  reviewedBy?: { id: string; firstName?: string | null; lastName?: string | null; email: string } | null;
};
type DeliverySummary = {
  campaign: { id: string; title: string; status: Campaign["status"]; dispatchStartedAt?: string | null; dispatchCompletedAt?: string | null; pausedAt?: string | null; cancelledAt?: string | null };
  totals: Record<"PENDING" | "SENDING" | "SENT" | "FAILED" | "CANCELLED", number>;
  channelTotals?: Record<"IN_APP" | "EMAIL", Record<string, number>>;
  totalRecipients: number;
  pagination: { page: number; limit: number; totalPages: number };
  recipients: { id: string; name: string; memberNumber: string; category: string | null; email: string | null; channel: 'IN_APP' | 'EMAIL'; status: string; attempts: number; sentAt?: string | null; failedAt?: string | null; errorMessage?: string | null; providerMessageId?: string | null }[];
};
type Preview = { eligibleRecipients: number; channels?: ('IN_APP' | 'EMAIL')[]; channelTotals?: { IN_APP: number; EMAIL: number }; subjectPreview: string; bodyPreview: string; dispatchEnabled: false; note: string; recipients: { id: string; firstName: string; lastName: string; memberNumber: string; category: string; email: string | null; inAppEligible?: boolean; emailEligible?: boolean }[]; pagination: { page: number; limit: number; totalPages: number }; renderedFor: { id: string; name: string } | null };
const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ?? "http://localhost:3001";
const categories = ["STUDENT", "ALUMNI", "LECTURER"] as const;

async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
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
    throw new Error(typeof message === "string" ? message : `Communication request failed (HTTP ${response.status}).`);
  }
  return payload as T;
}
const inputClass = "w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#168DB8]";
const primaryClass = "rounded-xl bg-[#168DB8] px-4 py-2.5 text-xs font-black text-white disabled:opacity-50";
const secondaryClass = "rounded-xl border border-black/10 px-4 py-2.5 text-xs font-black text-[#0B2633] disabled:opacity-50";
function dateLabel(value: string) { return new Date(value).toLocaleDateString("en-KE", { day: "2-digit", month: "short", year: "numeric" }); }
function SectionHeading({ title, description }: { title: string; description: string }) {
  return <section className="rounded-3xl bg-white p-6 ring-1 ring-black/[0.06]"><h2 className="text-xl font-black text-[#0B2633]">{title}</h2><p className="mt-2 text-sm leading-6 text-black/50">{description}</p></section>;
}

function TemplatesWorkspace() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selected, setSelected] = useState<Template | null>(null);
  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [description, setDescription] = useState("");
  const [subject, setSubject] = useState("");
  const [bodyText, setBodyText] = useState("");
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const data = await api<Template[]>("/communication/templates");
      setTemplates(data);
      if (selected) setSelected(data.find((item) => item.id === selected.id) ?? null);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load templates."); }
    finally { setLoading(false); }
  }, [selected?.id]);
  useEffect(() => { void load(); }, [load]);

  const reset = () => { setSelected(null); setEditing(false); setName(""); setKey(""); setDescription(""); setSubject(""); setBodyText(""); };
  const choose = (item: Template) => {
    setSelected(item); setEditing(true); setName(item.name); setKey(item.key); setDescription(item.description ?? "");
    setSubject(item.versions[0]?.subject ?? ""); setBodyText(item.versions[0]?.bodyText ?? ""); setNotice("");
  };
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      if (selected) {
        await api(`/communication/templates/${selected.id}`, "PATCH", { name, description, subject, bodyText });
        setNotice("Template updated. A new content version was saved.");
      } else {
        await api("/communication/templates", "POST", { key: key.trim().toLowerCase(), name, description, subject, bodyText });
        setNotice("Template created.");
      }
      reset(); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save template."); }
    finally { setBusy(false); }
  };
  const archive = async (item: Template) => {
    if (!window.confirm(`Archive “${item.name}”? Existing campaign drafts keep their saved content snapshot.`)) return;
    setBusy(true); setError(""); setNotice("");
    try { await api(`/communication/templates/${item.id}/archive`, "POST"); setNotice("Template archived."); reset(); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to archive template."); }
    finally { setBusy(false); }
  };

  return <div className="space-y-5">
    <SectionHeading title="Communication Templates" description="Create reusable email content with immutable content versions. Existing campaigns retain the exact template version they were created from." />
    {error && <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">{error}</p>}
    {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(360px,0.9fr)]">
      <section className="overflow-hidden rounded-3xl border border-black/[0.06] bg-white">
        <div className="border-b border-black/[0.06] p-5"><h3 className="font-black text-[#0B2633]">Saved templates</h3><p className="mt-1 text-xs text-black/40">Organization-scoped reusable content</p></div>
        {loading ? <p className="p-5 text-sm text-black/45">Loading templates…</p> : templates.length === 0 ? <p className="p-5 text-sm text-black/45">No templates created yet.</p> :
          <div className="divide-y divide-black/[0.05]">{templates.map((item) => <button key={item.id} type="button" onClick={() => choose(item)} className={`block w-full p-5 text-left transition hover:bg-[#F7FAFB] ${selected?.id === item.id ? "bg-[#F1F8FA]" : ""}`}>
            <div className="flex items-start justify-between gap-3"><div><p className="font-bold text-[#0B2633]">{item.name}</p><p className="mt-1 text-[10px] text-black/40">{item.key} · v{item.currentVersion} · {item._count?.campaigns ?? 0} campaigns</p></div><span className="rounded-full bg-black/[0.05] px-2.5 py-1 text-[10px] font-black">{item.status}</span></div>
          </button>)}</div>}
      </section>
      <form onSubmit={save} className="space-y-4 rounded-3xl border border-black/[0.06] bg-white p-5">
        <div className="flex items-center justify-between gap-2"><h3 className="font-black text-[#0B2633]">{selected ? "Edit template" : "Create template"}</h3>{selected && <button type="button" onClick={reset} className="text-xs font-bold text-[#168DB8]">New template</button>}</div>
        {!selected && <label className="block space-y-1.5"><span className="text-xs font-bold text-black/55">Template key</span><input required value={key} onChange={(e) => setKey(e.target.value)} placeholder="member-announcement" className={inputClass} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" /></label>}
        <label className="block space-y-1.5"><span className="text-xs font-bold text-black/55">Name</span><input required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} /></label>
        <label className="block space-y-1.5"><span className="text-xs font-bold text-black/55">Description</span><input value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} /></label>
        <label className="block space-y-1.5"><span className="text-xs font-bold text-black/55">Email subject</span><input required value={subject} onChange={(e) => setSubject(e.target.value)} className={inputClass} /></label>
        <label className="block space-y-1.5"><span className="text-xs font-bold text-black/55">Plain-text message</span><textarea required rows={7} value={bodyText} onChange={(e) => setBodyText(e.target.value)} className={inputClass} placeholder={"Hello {{firstName}},\n\nYour message here…"} /></label>
        <p className="text-[11px] leading-5 text-black/45">Supported placeholders: <code>{"{{firstName}}"}</code>, <code>{"{{lastName}}"}</code>, <code>{"{{memberNumber}}"}</code>, <code>{"{{category}}"}</code>. Content is plain text and safely escaped for email rendering.</p>
        <div className="flex flex-wrap gap-2"><button disabled={busy} className={primaryClass}>{busy ? "Saving…" : selected ? "Save new version" : "Create template"}</button>{selected && selected.status === "ACTIVE" && <button type="button" disabled={busy} onClick={() => void archive(selected)} className={secondaryClass}>Archive</button>}</div>
        {selected && <p className="text-[10px] text-black/40">Version history: {selected.versions.map((version) => `v${version.version}`).join(" · ")}</p>}
      </form>
    </div>
  </div>;
}

function CampaignsWorkspace() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selected, setSelected] = useState<Campaign | null>(null);
  const [title, setTitle] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [templateId, setTemplateId] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [newCategories, setNewCategories] = useState<string[]>([]);
  const [selectedChannels, setSelectedChannels] = useState<('IN_APP' | 'EMAIL')[]>(['EMAIL']);
  const [newChannels, setNewChannels] = useState<('IN_APP' | 'EMAIL')[]>(['EMAIL']);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [delivery, setDelivery] = useState<DeliverySummary | null>(null);
  const [reviewNote, setReviewNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [nextTemplates, nextCampaigns] = await Promise.all([
        api<Template[]>("/communication/templates"), api<Campaign[]>("/communication/campaigns"),
      ]);
      setTemplates(nextTemplates.filter((item) => item.status === "ACTIVE"));
      setCampaigns(nextCampaigns);
      if (selected) setSelected(nextCampaigns.find((item) => item.id === selected.id) ?? null);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load campaigns."); }
    finally { setLoading(false); }
  }, [selected?.id]);
  useEffect(() => { void load(); }, [load]);

  const loadDelivery = async (campaignId: string, page = 1) => {
    const result = await api<DeliverySummary>(`/communication/campaigns/${campaignId}/delivery?page=${page}&limit=25`);
    setDelivery(result);
    setSelected((current) => current?.id === campaignId ? { ...current, status: result.campaign.status } : current);
  };
  const choose = (item: Campaign) => {
    setSelected(item); setTitle(item.title); setSelectedCategories(item.audience?.categories ?? []); setSelectedChannels(item.audience?.channels ?? ['EMAIL']); setPreview(null); setDelivery(null); setReviewNote("");
    if (["DISPATCHING", "PAUSED", "PARTIALLY_FAILED", "COMPLETED", "CANCELLED"].includes(item.status)) {
      void loadDelivery(item.id).catch((e) => setError(e instanceof Error ? e.message : "Unable to load campaign delivery."));
    }
  };
  const create = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const created = await api<Campaign>("/communication/campaigns", "POST", { title: newTitle, templateId, categories: newCategories, channels: newChannels });
      setNotice("Campaign draft saved. Nothing has been sent."); setNewTitle(""); setTemplateId(""); setNewCategories([]); setNewChannels(["EMAIL"]);
      await load(); choose(created);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to create campaign draft."); }
    finally { setBusy(false); }
  };
  const saveDraft = async () => {
    if (!selected) return;
    setBusy(true); setError(""); setNotice("");
    try { const updated = await api<Campaign>(`/communication/campaigns/${selected.id}`, "PATCH", { title, categories: selectedCategories, channels: selectedChannels }); setSelected(updated); setNotice("Draft changes saved."); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to save draft."); }
    finally { setBusy(false); }
  };
  const previewCampaign = async (page = 1) => {
    if (!selected) return;
    setBusy(true); setError("");
    try {
      const result = await api<Preview>(`/communication/campaigns/${selected.id}/preview?page=${page}&limit=25`);
      setPreview(result);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to preview campaign."); }
    finally { setBusy(false); }
  };
  const action = async (path: string, body?: unknown) => {
    if (!selected) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const updated = await api<Campaign>(`/communication/campaigns/${selected.id}/${path}`, "POST", body);
      setSelected(updated); setNotice(path === "submit" ? "Submitted for approval. No messages were sent." : path === "approve" ? "Campaign approved. Approval does not send messages." : "Campaign rejected with review feedback.");
      setPreview(null); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Campaign action failed."); }
    finally { setBusy(false); }
  };
  const deliveryAction = async (path: string, confirmation?: string) => {
    if (!selected) return;
    if (confirmation && !window.confirm(confirmation)) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await api<DeliverySummary>(`/communication/campaigns/${selected.id}/${path}`, "POST");
      setDelivery(result);
      setSelected((current) => current ? { ...current, status: result.campaign.status } : current);
      const messages: Record<string, string> = {
        dispatch: "Campaign dispatch started. The first batch has been processed.",
        process: "Next delivery batch processed.",
        pause: "Campaign paused. Any email request already in progress may finish.",
        resume: "Campaign resumed and the next batch was processed.",
        cancel: "Campaign cancelled. Pending recipients were cancelled; already sent messages cannot be recalled.",
        "retry-failed": "Failed recipients were queued for a controlled retry and the next batch was processed.",
      };
      setNotice(messages[path] ?? "Campaign delivery updated.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to update campaign delivery."); }
    finally { setBusy(false); }
  };
  const toggleCategory = (category: string) => setSelectedCategories((current) => current.includes(category) ? current.filter((item) => item !== category) : [...current, category]);
  const toggleNewCategory = (category: string) => setNewCategories((current) => current.includes(category) ? current.filter((item) => item !== category) : [...current, category]);
  const toggleChannel = (channel: 'IN_APP' | 'EMAIL', current: ('IN_APP' | 'EMAIL')[], setter: (value: ('IN_APP' | 'EMAIL')[]) => void) => {
    const next = current.includes(channel) ? current.filter((item) => item !== channel) : [...current, channel];
    setter(next.length ? next : current);
  };

  return <div className="space-y-5">
    <SectionHeading title="Communication Campaigns" description="Prepare in-app and/or email announcements, preview eligible members per channel, and submit drafts for independent review. Approval does not dispatch messages." />
    {error && <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">{error}</p>}
    {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}
    <div className="grid gap-5 xl:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.2fr)]">
      <div className="space-y-5">
        <form onSubmit={create} className="space-y-4 rounded-3xl border border-black/[0.06] bg-white p-5">
          <h3 className="font-black text-[#0B2633]">Create campaign draft</h3>
          <label className="block space-y-1.5"><span className="text-xs font-bold text-black/55">Campaign title</span><input required value={newTitle} onChange={(e) => setNewTitle(e.target.value)} className={inputClass} /></label>
          <label className="block space-y-1.5"><span className="text-xs font-bold text-black/55">Template</span><select required value={templateId} onChange={(e) => setTemplateId(e.target.value)} className={inputClass}><option value="">Select a template</option>{templates.map((item) => <option key={item.id} value={item.id}>{item.name} · v{item.currentVersion}</option>)}</select></label>
          <div><p className="mb-2 text-xs font-bold text-black/55">Delivery channels</p><div className="flex flex-wrap gap-3">{(['IN_APP','EMAIL'] as const).map((channel) => <label key={channel} className="flex items-center gap-2 text-xs text-black/65"><input type="checkbox" checked={newChannels.includes(channel)} onChange={() => toggleChannel(channel,newChannels,setNewChannels)} />{channel === 'IN_APP' ? 'In-app notification' : 'Email'}</label>)}</div><p className="mt-2 text-[10px] text-black/40">Select one or both. SMS is not available for campaigns.</p></div><div><p className="mb-2 text-xs font-bold text-black/55">Audience categories</p><div className="flex flex-wrap gap-3">{categories.map((category) => <label key={category} className="flex items-center gap-2 text-xs text-black/65"><input type="checkbox" checked={newCategories.includes(category)} onChange={() => toggleNewCategory(category)} />{category}</label>)}</div><p className="mt-2 text-[10px] text-black/40">Leave all unchecked to include every active member.</p></div>
          <button disabled={busy || templates.length === 0} className={primaryClass}>Save campaign draft</button>
          {templates.length === 0 && <p className="text-xs text-amber-700">Create an active template before starting a campaign.</p>}
        </form>
        <section className="overflow-hidden rounded-3xl border border-black/[0.06] bg-white">
          <div className="border-b border-black/[0.06] p-5"><h3 className="font-black text-[#0B2633]">Campaign register</h3><p className="mt-1 text-xs text-black/40">Drafts and approval history</p></div>
          {loading ? <p className="p-5 text-sm text-black/45">Loading campaigns…</p> : campaigns.length === 0 ? <p className="p-5 text-sm text-black/45">No campaign drafts yet.</p> :
            <div className="divide-y divide-black/[0.05]">{campaigns.map((item) => <button key={item.id} onClick={() => choose(item)} className={`block w-full p-4 text-left hover:bg-[#F7FAFB] ${selected?.id === item.id ? "bg-[#F1F8FA]" : ""}`}><div className="flex items-start justify-between gap-2"><span className="text-sm font-bold text-[#0B2633]">{item.title}</span><span className="rounded-full bg-black/[0.05] px-2 py-1 text-[9px] font-black">{item.status.replaceAll("_", " ")}</span></div><p className="mt-1 text-[10px] text-black/40">{item.template?.name ?? "Template unavailable"} · v{item.templateVersion} · {dateLabel(item.updatedAt)}</p></button>)}</div>}
        </section>
      </div>
      <section className="space-y-4 rounded-3xl border border-black/[0.06] bg-white p-5">
        {!selected ? <div className="py-12 text-center"><p className="font-bold text-[#0B2633]">Select a campaign</p><p className="mt-1 text-sm text-black/45">Choose a draft or approval request to review its details.</p></div> : <>
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-lg font-black text-[#0B2633]">{selected.title}</h3><p className="mt-1 text-xs text-black/45">{selected.template?.name ?? "Template"} · template version {selected.templateVersion}</p></div><span className="rounded-full bg-black/[0.05] px-3 py-1.5 text-[10px] font-black">{selected.status.replaceAll("_", " ")}</span></div>
          {(selected.status === "DRAFT" || selected.status === "REJECTED") && <div className="space-y-3 rounded-2xl bg-[#F7FAFB] p-4"><label className="block space-y-1"><span className="text-xs font-bold text-black/55">Campaign title</span><input value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} /></label><div><p className="mb-2 text-xs font-bold text-black/55">Delivery channels</p><div className="flex flex-wrap gap-3">{(['IN_APP','EMAIL'] as const).map((channel) => <label key={channel} className="flex items-center gap-2 text-xs text-black/65"><input type="checkbox" checked={selectedChannels.includes(channel)} onChange={() => toggleChannel(channel,selectedChannels,setSelectedChannels)} />{channel === 'IN_APP' ? 'In-app notification' : 'Email'}</label>)}</div></div><div><p className="mb-2 text-xs font-bold text-black/55">Audience categories</p><div className="flex flex-wrap gap-3">{categories.map((category) => <label key={category} className="flex items-center gap-2 text-xs text-black/65"><input type="checkbox" checked={selectedCategories.includes(category)} onChange={() => toggleCategory(category)} />{category}</label>)}</div></div><div className="flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={() => void saveDraft()} className={secondaryClass}>Save changes</button><button type="button" disabled={busy} onClick={() => void previewCampaign()} className={secondaryClass}>Preview audience & content</button><button type="button" disabled={busy} onClick={() => void action("submit")} className={primaryClass}>Submit for approval</button></div></div>}
          {selected.status === "PENDING_APPROVAL" && <div className="space-y-3 rounded-2xl bg-[#F7FAFB] p-4"><p className="text-xs text-black/55">Independent review required. The campaign author cannot approve or reject their own submission.</p><label className="block space-y-1"><span className="text-xs font-bold text-black/55">Review note (required for rejection)</span><textarea rows={2} value={reviewNote} onChange={(e) => setReviewNote(e.target.value)} className={inputClass} /></label><div className="flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={() => void action("approve")} className={primaryClass}>Approve campaign</button><button type="button" disabled={busy || reviewNote.trim().length < 5} onClick={() => void action("reject", { note: reviewNote })} className={secondaryClass}>Reject for revision</button><button type="button" disabled={busy} onClick={() => void previewCampaign()} className={secondaryClass}>Preview</button></div></div>}
          {selected.status === "APPROVED" && <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"><p>Approved by an independent reviewer. Approval alone does not send messages.</p><button type="button" disabled={busy} onClick={() => void deliveryAction("dispatch", `Start ${selectedChannels.join(" + ")} dispatch for “${selected.title}”? This will create in-app notifications and/or send emails to currently eligible members.`)} className={primaryClass}>Start campaign dispatch</button><p className="text-xs text-emerald-800">Dispatch is explicit and processes email deliveries in batches of 25. In-app notifications are persisted to member inboxes. SMS is not included.</p></div>}
          {selected.status === "DISPATCHING" && <div className="flex flex-wrap gap-2 rounded-2xl bg-[#F7FAFB] p-4"><button type="button" disabled={busy} onClick={() => void deliveryAction("process")} className={primaryClass}>Process next batch (up to 25)</button><button type="button" disabled={busy} onClick={() => void deliveryAction("pause")} className={secondaryClass}>Pause dispatch</button><button type="button" disabled={busy} onClick={() => void deliveryAction("cancel", "Cancel this campaign? Pending emails will be cancelled. Messages already sent cannot be recalled.")} className={secondaryClass}>Cancel campaign</button></div>}
          {selected.status === "PAUSED" && <div className="flex flex-wrap gap-2 rounded-2xl bg-amber-50 p-4"><p className="w-full text-xs text-amber-800">Dispatch is paused. In-flight email requests may have completed.</p><button type="button" disabled={busy} onClick={() => void deliveryAction("resume")} className={primaryClass}>Resume dispatch</button><button type="button" disabled={busy} onClick={() => void deliveryAction("cancel", "Cancel this campaign? Pending emails will be cancelled. Messages already sent cannot be recalled.")} className={secondaryClass}>Cancel campaign</button></div>}
          {selected.status === "PARTIALLY_FAILED" && <div className="flex flex-wrap gap-2 rounded-2xl bg-amber-50 p-4"><p className="w-full text-xs text-amber-800">Some recipients failed. Review the delivery report before retrying.</p><button type="button" disabled={busy} onClick={() => void deliveryAction("retry-failed", "Retry failed recipients? Successful deliveries will not be resent.")} className={primaryClass}>Retry failed recipients</button><button type="button" disabled={busy} onClick={() => void deliveryAction("cancel", "Cancel this campaign? Messages already sent cannot be recalled.")} className={secondaryClass}>Close campaign</button></div>}
          {selected.status === "COMPLETED" && <p className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-800">Dispatch processing is complete. Review the recipient-level results below. “Sent” means accepted by the email provider, not confirmed inbox delivery.</p>}
          {selected.status === "CANCELLED" && <p className="rounded-2xl bg-black/[0.04] p-4 text-sm text-black/60">Campaign cancelled. Messages already sent cannot be recalled.</p>}
          {delivery && <div className="space-y-4 rounded-2xl border border-black/[0.06] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-black text-[#0B2633]">Delivery report</h4><span className="text-xs text-black/45">{delivery.totalRecipients.toLocaleString()} channel deliveries</span></div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">{([["SENT","Sent"],["PENDING","Pending"],["SENDING","In progress"],["FAILED","Failed"],["CANCELLED","Cancelled"]] as const).map(([key,label]) => <div key={key} className="rounded-xl bg-[#F7FAFB] p-3"><p className="text-[10px] font-bold uppercase text-black/40">{label}</p><p className="mt-1 text-xl font-black text-[#0B2633]">{delivery.totals[key] ?? 0}</p></div>)}</div>
            <div className="grid gap-3 sm:grid-cols-2">
              {(['IN_APP','EMAIL'] as const).map((channel) => <div key={channel} className="rounded-xl border border-black/[0.06] p-3">
                <p className="text-xs font-black text-[#0B2633]">{channel === 'IN_APP' ? 'In-app' : 'Email'} delivery</p>
                <div className="mt-2 grid grid-cols-3 gap-2 text-center">{(['SENT','PENDING','FAILED'] as const).map((status) => <div key={status}><p className="text-[9px] uppercase text-black/40">{status}</p><p className="text-sm font-black text-[#0B2633]">{delivery.channelTotals?.[channel]?.[status] ?? 0}</p></div>)}</div>
              </div>)}
            </div>
            <div className="overflow-x-auto rounded-xl border border-black/[0.06]"><table className="w-full min-w-[650px] text-left text-xs"><thead className="bg-[#F7FAFB] text-[10px] uppercase text-black/45"><tr><th className="px-3 py-2">Member</th><th className="px-3 py-2">Channel</th><th className="px-3 py-2">Recipient</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Attempts</th><th className="px-3 py-2">Details</th></tr></thead><tbody className="divide-y divide-black/[0.05]">{delivery.recipients.map((recipient) => <tr key={recipient.id}><td className="px-3 py-2.5"><p className="font-semibold text-[#0B2633]">{recipient.name}</p><p className="text-[10px] text-black/40">{recipient.memberNumber} · {recipient.category ?? "—"}</p></td><td className="px-3 py-2.5">{recipient.channel === "IN_APP" ? "In-app" : "Email"}</td><td className="px-3 py-2.5 text-black/60">{recipient.email ?? recipient.memberNumber}</td><td className="px-3 py-2.5 font-bold">{recipient.status.replaceAll("_"," ")}</td><td className="px-3 py-2.5">{recipient.attempts}</td><td className="max-w-[220px] truncate px-3 py-2.5 text-black/50" title={recipient.errorMessage ?? recipient.providerMessageId ?? ""}>{recipient.errorMessage ?? (recipient.sentAt ? `Sent ${new Date(recipient.sentAt).toLocaleString()}` : recipient.providerMessageId ?? "—")}</td></tr>)}</tbody></table></div>
            <div className="flex items-center justify-between"><button type="button" disabled={busy || delivery.pagination.page <= 1} onClick={() => void loadDelivery(selected.id, delivery.pagination.page - 1)} className={secondaryClass}>Previous</button><span className="text-[10px] text-black/40">Page {delivery.pagination.page} of {Math.max(1, delivery.pagination.totalPages)}</span><button type="button" disabled={busy || delivery.pagination.page >= delivery.pagination.totalPages} onClick={() => void loadDelivery(selected.id, delivery.pagination.page + 1)} className={secondaryClass}>Next</button></div>
          </div>}
          {selected.status === "REJECTED" && selected.reviewNote && <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">Reviewer feedback: {selected.reviewNote}</p>}
          {preview && <div className="space-y-4 rounded-2xl border border-[#168DB8]/20 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-black text-[#0B2633]">Live recipient preview</h4><span className="text-sm font-black text-[#168DB8]">{preview.eligibleRecipients.toLocaleString()} eligible members · In-app {preview.channelTotals?.IN_APP ?? 0} · Email {preview.channelTotals?.EMAIL ?? 0}</span></div>
            <div className="rounded-xl bg-[#F7FAFB] p-3"><p className="text-[10px] font-black uppercase tracking-wider text-black/40">Rendered content example{preview.renderedFor?.name ? ` · ${preview.renderedFor.name}` : ""}</p><p className="mt-2 text-sm font-bold text-[#0B2633]">{preview.subjectPreview}</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-black/65">{preview.bodyPreview}</p></div>
            <div><div className="mb-2 flex items-center justify-between gap-2"><h5 className="text-sm font-black text-[#0B2633]">Actual recipients</h5><span className="text-[10px] text-black/40">Page {preview.pagination.page} of {Math.max(1, preview.pagination.totalPages)}</span></div>
              {preview.recipients.length === 0 ? <p className="rounded-xl bg-black/[0.03] p-4 text-xs text-black/50">No members currently meet this audience's eligibility rules.</p> : <div className="overflow-x-auto rounded-xl border border-black/[0.06]"><table className="w-full min-w-[620px] text-left text-xs"><thead className="bg-[#F7FAFB] text-[10px] uppercase tracking-wide text-black/45"><tr><th className="px-3 py-2">Member</th><th className="px-3 py-2">Member number</th><th className="px-3 py-2">Category</th><th className="px-3 py-2">In-app</th><th className="px-3 py-2">Email</th></tr></thead><tbody className="divide-y divide-black/[0.05]">{preview.recipients.map((recipient) => <tr key={recipient.id}><td className="px-3 py-2.5 font-semibold text-[#0B2633]">{[recipient.firstName, recipient.lastName].filter(Boolean).join(" ") || "Name not linked"}</td><td className="px-3 py-2.5 text-black/60">{recipient.memberNumber}</td><td className="px-3 py-2.5 text-black/60">{recipient.category}</td><td className="px-3 py-2.5 text-black/60">{recipient.inAppEligible ? "Eligible" : "—"}</td><td className="px-3 py-2.5 text-black/60">{recipient.emailEligible ? recipient.email : "—"}</td></tr>)}</tbody></table></div>}
              <div className="mt-3 flex items-center justify-between"><button type="button" disabled={busy || preview.pagination.page <= 1} onClick={() => void previewCampaign(preview.pagination.page - 1)} className={secondaryClass}>Previous</button><span className="text-[10px] text-black/40">Showing {preview.recipients.length} of {preview.eligibleRecipients.toLocaleString()}</span><button type="button" disabled={busy || preview.pagination.page >= preview.pagination.totalPages} onClick={() => void previewCampaign(preview.pagination.page + 1)} className={secondaryClass}>Next</button></div>
            </div>
            <p className="text-[10px] text-black/40">{preview.note}</p>
          </div>}
          <CampaignAttachmentsPanel campaignId={selected.id} editable={selected.status === "DRAFT"} />
          <div className="border-t border-black/[0.06] pt-4"><p className="text-[10px] font-black uppercase tracking-wider text-black/40">Saved content snapshot</p><p className="mt-2 text-sm font-bold text-[#0B2633]">{selected.subjectSnapshot}</p><p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-black/55">{selected.bodySnapshot}</p></div>
        </>}
      </section>
    </div>
    <p className="text-xs text-black/40">Campaign delivery uses explicit administrator dispatch, organization-scoped recipient snapshots and per-channel delivery tracking. SMS is not part of campaign dispatch.</p>
  </div>;
}

export default function CommunicationCampaignWorkspace({ view }: { view: "templates" | "campaigns" }) {
  return view === "templates" ? <TemplatesWorkspace /> : <CampaignsWorkspace />;
}
