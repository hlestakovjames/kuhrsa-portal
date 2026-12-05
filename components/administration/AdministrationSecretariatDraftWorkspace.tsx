"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  createLetterDraft, createNoticeDraft, editLetterDraft, editNoticeDraft, getLetterDrafts, getNoticeDrafts,
  updateLetterDraftStatus, updateNoticeDraftStatus,
  type LetterDraft, type NoticeDraft, type SecretariatDraftStatus,
} from "@/lib/secretariat-api";

type Kind = "letters" | "notices";
type Draft = LetterDraft | NoticeDraft;
const labels: Record<SecretariatDraftStatus, string> = {
  DRAFT: "Draft", READY_FOR_REVIEW: "Ready for review", RETURNED: "Returned", ARCHIVED: "Archived",
};
const transitions: Record<SecretariatDraftStatus, SecretariatDraftStatus[]> = {
  DRAFT: ["READY_FOR_REVIEW", "ARCHIVED"],
  READY_FOR_REVIEW: ["RETURNED", "ARCHIVED"],
  RETURNED: ["DRAFT", "ARCHIVED"],
  ARCHIVED: [],
};

function formatDate(value: string) {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "Date unavailable" :
    new Intl.DateTimeFormat("en-KE", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Nairobi" }).format(parsed);
}

export default function AdministrationSecretariatDraftWorkspace({ kind }: { kind: Kind }) {
  const isLetter = kind === "letters";
  const [items, setItems] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingId, setSavingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [recipient, setRecipient] = useState("");
  const [audience, setAudience] = useState("");
  const [body, setBody] = useState("");
  const [statusSelection, setStatusSelection] = useState<Record<string, SecretariatDraftStatus>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editMeta, setEditMeta] = useState("");
  const [editBody, setEditBody] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const records = isLetter ? await getLetterDrafts() : await getNoticeDrafts();
      setItems(records);
      setStatusSelection(Object.fromEntries(records.map((record) => [record.id, record.status])));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load Secretariat drafts.");
    } finally { setLoading(false); }
  }, [isLetter]);

  useEffect(() => { void refresh(); }, [refresh]);
  const draftCount = useMemo(() => items.filter((item) => item.status === "DRAFT").length, [items]);
  const reviewCount = useMemo(() => items.filter((item) => item.status === "READY_FOR_REVIEW").length, [items]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setSuccess("");
    if (title.trim().length < 3 || !body.trim()) {
      setError("Enter a title/subject and the full draft text.");
      return;
    }
    setSaving(true);
    try {
      if (isLetter) {
        await createLetterDraft({ subject: title.trim(), ...(recipient.trim() ? { recipient: recipient.trim() } : {}), body: body.trim() });
      } else {
        await createNoticeDraft({ title: title.trim(), body: body.trim(), ...(audience.trim() ? { intendedAudience: audience.trim() } : {}) });
      }
      setTitle(""); setRecipient(""); setAudience(""); setBody(""); setShowForm(false);
      setSuccess(isLetter ? "Letter draft saved." : "Notice draft saved.");
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save draft.");
    } finally { setSaving(false); }
  }


  function beginEdit(item: Draft) {
    setEditingId(item.id);
    setEditTitle(isLetter ? (item as LetterDraft).subject : (item as NoticeDraft).title);
    setEditMeta(isLetter ? ((item as LetterDraft).recipient ?? "") : ((item as NoticeDraft).intendedAudience ?? ""));
    setEditBody(item.body);
  }

  async function saveEdit(item: Draft) {
    if (editTitle.trim().length < 3 || !editBody.trim()) {
      setError("A title/subject and draft content are required.");
      return;
    }
    setSavingId(item.id); setError(""); setSuccess("");
    try {
      if (isLetter) {
        await editLetterDraft(item.id, { subject: editTitle.trim(), recipient: editMeta.trim(), body: editBody.trim() });
      } else {
        await editNoticeDraft(item.id, { title: editTitle.trim(), intendedAudience: editMeta.trim(), body: editBody.trim() });
      }
      setEditingId("");
      setSuccess("Draft content updated.");
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to edit draft.");
    } finally { setSavingId(""); }
  }

  async function saveStatus(item: Draft) {
    const status = statusSelection[item.id] ?? item.status;
    const note = notes[item.id]?.trim();
    if (status === item.status && !note) { setError("Choose a new tracking status or add a note."); return; }
    setSavingId(item.id); setError(""); setSuccess("");
    try {
      if (isLetter) await updateLetterDraftStatus(item.id, { status, ...(note ? { note } : {}) });
      else await updateNoticeDraftStatus(item.id, { status, ...(note ? { note } : {}) });
      setNotes((current) => ({ ...current, [item.id]: "" }));
      setSuccess("Draft tracking updated.");
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to update draft.");
    } finally { setSavingId(""); }
  }

  const heading = isLetter ? "Official Letter Drafts" : "Secretariat Notice Drafts";
  return <main className="mx-auto w-full max-w-[1500px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
    <section className="rounded-3xl bg-white p-6 shadow-[0_8px_30px_rgba(11,38,51,0.04)] ring-1 ring-black/[0.06] sm:p-8">
      <p className="text-xs font-black uppercase tracking-[0.17em] text-[#CE26A4]">Secretariat</p>
      <h1 className="mt-2 text-3xl font-black tracking-tight text-[#0B2633]">{heading}</h1>
      <p className="mt-3 max-w-3xl text-sm leading-6 text-black/50">
        Prepare and track {isLetter ? "official letter" : "internal notice"} drafts. “Ready for review” is a hand-off status only; it is not approval, signature, issuance, publication or dispatch.
      </p>
    </section>
    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
    {success && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">{success}</p>}
    <section className="grid gap-4 sm:grid-cols-3">
      <div className="rounded-2xl border border-black/[0.06] bg-white p-5"><p className="text-[10px] font-black uppercase tracking-widest text-black/35">Total drafts</p><p className="mt-2 text-2xl font-black text-[#0B2633]">{loading ? "—" : items.length}</p></div>
      <div className="rounded-2xl border border-black/[0.06] bg-white p-5"><p className="text-[10px] font-black uppercase tracking-widest text-black/35">In draft</p><p className="mt-2 text-2xl font-black text-[#0B2633]">{loading ? "—" : draftCount}</p></div>
      <div className="rounded-2xl border border-black/[0.06] bg-white p-5"><p className="text-[10px] font-black uppercase tracking-widest text-black/35">Ready for review</p><p className="mt-2 text-2xl font-black text-[#0B2633]">{loading ? "—" : reviewCount}</p></div>
    </section>
    <section className="rounded-3xl bg-white p-5 ring-1 ring-black/[0.06] sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-lg font-black text-[#0B2633]">{isLetter ? "Letter register" : "Notice register"}</h2><p className="mt-1 text-xs text-black/40">Live drafts retrieved from the Secretariat API.</p></div>
        <button type="button" onClick={() => setShowForm((value) => !value)} className="rounded-xl bg-[#0B2633] px-4 py-2 text-xs font-black text-white">Create draft</button>
      </div>
      {showForm && <form onSubmit={submit} className="mt-5 grid gap-4 rounded-2xl bg-[#F8FBFC] p-4">
        <label className="text-xs font-bold text-black/55">{isLetter ? "Subject" : "Notice title"}<input required minLength={3} maxLength={240} value={title} onChange={(event) => setTitle(event.target.value)} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm" /></label>
        {isLetter ? <label className="text-xs font-bold text-black/55">Intended recipient<input maxLength={240} value={recipient} onChange={(event) => setRecipient(event.target.value)} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm" /></label> :
          <label className="text-xs font-bold text-black/55">Intended audience (description only)<input maxLength={240} value={audience} onChange={(event) => setAudience(event.target.value)} placeholder="e.g. All active members" className="mt-2 w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm" /></label>}
        <label className="text-xs font-bold text-black/55">Draft content<textarea required rows={9} maxLength={20000} value={body} onChange={(event) => setBody(event.target.value)} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm" placeholder="Write the draft content…" /></label>
        <p className="text-xs text-black/40">Saving creates a private draft record only. It does not send or publish anything.</p>
        <div><button disabled={saving} type="submit" className="rounded-xl bg-[#0B2633] px-5 py-3 text-xs font-black text-white disabled:opacity-50">{saving ? "Saving…" : "Save draft"}</button></div>
      </form>}
      {loading ? <p className="py-8 text-sm text-black/45">Loading drafts…</p> : items.length === 0 ? <p className="py-8 text-sm text-black/45">No drafts have been created.</p> :
        <div className="mt-5 space-y-4">{items.map((item) => <article key={item.id} className="rounded-2xl border border-black/[0.06] p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="text-[10px] font-black uppercase tracking-widest text-[#CE26A4]">{item.reference}</p><h3 className="mt-2 text-sm font-black text-[#0B2633]">{isLetter ? (item as LetterDraft).subject : (item as NoticeDraft).title}</h3>
              {isLetter ? <p className="mt-1 text-xs text-black/40">Recipient: {(item as LetterDraft).recipient || "Not specified"}</p> : <p className="mt-1 text-xs text-black/40">Audience: {(item as NoticeDraft).intendedAudience || "Not specified"}</p>}
              <p className="mt-1 text-xs text-black/40">Last updated {formatDate(item.updatedAt)}</p></div>
            <span className="rounded-full bg-[#168DB8]/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-wide text-[#168DB8]">{labels[item.status]}</span>
          </div>
          <details className="mt-4"><summary className="cursor-pointer text-xs font-bold text-[#168DB8]">View draft content and activity</summary><div className="mt-3 whitespace-pre-wrap rounded-xl bg-[#F8FBFC] p-4 text-sm leading-6 text-black/65">{item.body}</div>
            <div className="mt-3 space-y-2">{item.activities.map((activity) => <p key={activity.id} className="text-xs text-black/45"><strong>{activity.action.replaceAll("_", " ")}</strong> · {formatDate(activity.createdAt)}{activity.note ? ` · ${activity.note}` : ""}</p>)}</div></details>
          {(item.status === "DRAFT" || item.status === "RETURNED") && <button type="button" onClick={() => beginEdit(item)} className="mt-3 rounded-xl border border-black/10 px-3 py-2 text-xs font-bold text-[#0B2633]">Edit draft content</button>}
          {editingId === item.id && <div className="mt-4 space-y-3 rounded-xl bg-[#F8FBFC] p-4">
            <label className="block text-xs font-bold text-black/55">{isLetter ? "Subject" : "Notice title"}<input value={editTitle} onChange={(event) => setEditTitle(event.target.value)} maxLength={240} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm" /></label>
            <label className="block text-xs font-bold text-black/55">{isLetter ? "Recipient" : "Intended audience"}<input value={editMeta} onChange={(event) => setEditMeta(event.target.value)} maxLength={240} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm" /></label>
            <label className="block text-xs font-bold text-black/55">Draft content<textarea value={editBody} onChange={(event) => setEditBody(event.target.value)} rows={8} maxLength={20000} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm" /></label>
            <div className="flex gap-2"><button type="button" onClick={() => void saveEdit(item)} disabled={savingId === item.id} className="rounded-xl bg-[#0B2633] px-4 py-2 text-xs font-black text-white disabled:opacity-50">{savingId === item.id ? "Saving…" : "Save changes"}</button><button type="button" onClick={() => setEditingId("")} className="rounded-xl border border-black/10 px-4 py-2 text-xs font-bold">Cancel</button></div>
          </div>}
          {item.status !== "ARCHIVED" && <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_2fr_auto]">
            <label className="text-xs font-bold text-black/55">Draft status<select value={statusSelection[item.id] ?? item.status} onChange={(event) => setStatusSelection((current) => ({ ...current, [item.id]: event.target.value as SecretariatDraftStatus }))} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm">{[item.status, ...transitions[item.status]].map((status) => <option key={status} value={status}>{labels[status]}</option>)}</select></label>
            <label className="text-xs font-bold text-black/55">Internal note<textarea rows={2} maxLength={2000} value={notes[item.id] ?? ""} onChange={(event) => setNotes((current) => ({ ...current, [item.id]: event.target.value }))} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm" /></label>
            <button type="button" onClick={() => void saveStatus(item)} disabled={savingId === item.id} className="self-end rounded-xl bg-[#0B2633] px-4 py-3 text-xs font-black text-white disabled:opacity-50">{savingId === item.id ? "Saving…" : "Save update"}</button>
          </div>}
        </article>)}</div>}
    </section>
  </main>;
}
