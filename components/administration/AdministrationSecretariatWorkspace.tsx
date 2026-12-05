"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AdministrationSecretariatDraftWorkspace from "@/components/administration/AdministrationSecretariatDraftWorkspace";
import AdministrationSecretariatDocumentsWorkspace from "@/components/administration/AdministrationSecretariatDocumentsWorkspace";
import AdministrationSecretariatReportsWorkspace from "@/components/administration/AdministrationSecretariatReportsWorkspace";
import {
  createCorrespondence,
  getCorrespondence,
  updateCorrespondenceStatus,
  type CorrespondenceRecord,
  type SecretariatDirection,
  type SecretariatStatus,
} from "@/lib/secretariat-api";

type SecretariatView =
  | "dashboard" | "correspondence" | "incoming" | "outgoing"
  | "letters" | "notices" | "requests" | "documents" | "reports";

type Props = { view: SecretariatView };

const statusLabels: Record<SecretariatStatus, string> = {
  REGISTERED: "Registered",
  UNDER_REVIEW: "Under review",
  ACTION_REQUIRED: "Action required",
  CLOSED: "Closed",
  ARCHIVED: "Archived",
};

const transitions: Record<SecretariatStatus, SecretariatStatus[]> = {
  REGISTERED: ["UNDER_REVIEW", "ACTION_REQUIRED", "CLOSED"],
  UNDER_REVIEW: ["ACTION_REQUIRED", "CLOSED"],
  ACTION_REQUIRED: ["UNDER_REVIEW", "CLOSED"],
  CLOSED: ["ARCHIVED"],
  ARCHIVED: [],
};

function date(value?: string | null) {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat("en-KE", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Nairobi" }).format(parsed);
}

function Header({ title, description }: { title: string; description: string }) {
  return (
    <section className="rounded-3xl bg-white p-6 shadow-[0_8px_30px_rgba(11,38,51,0.04)] ring-1 ring-black/[0.06] sm:p-8">
      <p className="text-xs font-black uppercase tracking-[0.17em] text-[#CE26A4]">Secretariat</p>
      <h1 className="mt-2 text-3xl font-black tracking-tight text-[#0B2633]">{title}</h1>
      <p className="mt-3 max-w-3xl text-sm leading-6 text-black/50">{description}</p>
    </section>
  );
}

function Status({ value }: { value: SecretariatStatus }) {
  return <span className="inline-flex rounded-full bg-[#168DB8]/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-wide text-[#168DB8]">{statusLabels[value]}</span>;
}

export default function AdministrationSecretariatWorkspace({ view }: Props) {
  const direction: SecretariatDirection | undefined =
    view === "incoming" ? "INCOMING" : view === "outgoing" ? "OUTGOING" : undefined;
  const [items, setItems] = useState<CorrespondenceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [formDirection, setFormDirection] = useState<SecretariatDirection>(direction ?? "INCOMING");
  const [subject, setSubject] = useState("");
  const [sender, setSender] = useState("");
  const [recipient, setRecipient] = useState("");
  const [summary, setSummary] = useState("");
  const [nextStatuses, setNextStatuses] = useState<Record<string, SecretariatStatus>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getCorrespondence(direction);
      setItems(result);
      setNextStatuses(Object.fromEntries(result.map((item) => [item.id, item.status])));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load Secretariat correspondence.");
    } finally {
      setLoading(false);
    }
  }, [direction]);

  useEffect(() => { void refresh(); }, [refresh]);

  const openCount = useMemo(
    () => items.filter((item) => !["CLOSED", "ARCHIVED"].includes(item.status)).length,
    [items],
  );
  const incomingCount = useMemo(() => items.filter((item) => item.direction === "INCOMING").length, [items]);
  const outgoingCount = useMemo(() => items.filter((item) => item.direction === "OUTGOING").length, [items]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (subject.trim().length < 3) {
      setError("Enter a subject of at least 3 characters.");
      return;
    }
    setBusy(true);
    try {
      await createCorrespondence({
        direction: formDirection,
        subject: subject.trim(),
        ...(sender.trim() ? { sender: sender.trim() } : {}),
        ...(recipient.trim() ? { recipient: recipient.trim() } : {}),
        ...(summary.trim() ? { summary: summary.trim() } : {}),
      });
      setSubject(""); setSender(""); setRecipient(""); setSummary("");
      setShowForm(false);
      setSuccess("Correspondence has been registered.");
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to register correspondence.");
    } finally {
      setBusy(false);
    }
  }

  async function saveStatus(item: CorrespondenceRecord) {
    const status = nextStatuses[item.id] ?? item.status;
    const note = notes[item.id]?.trim();
    if (status === item.status && !note) {
      setError("Choose a new status or add an activity note.");
      return;
    }
    setBusyId(item.id); setError(""); setSuccess("");
    try {
      await updateCorrespondenceStatus(item.id, { status, ...(note ? { note } : {}) });
      setNotes((current) => ({ ...current, [item.id]: "" }));
      setSuccess(`Correspondence ${item.reference} updated.`);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to update correspondence.");
    } finally {
      setBusyId("");
    }
  }

  const shell = "mx-auto w-full max-w-[1500px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8";

  if (view === "documents") return <AdministrationSecretariatDocumentsWorkspace />;
  if (view === "reports") return <AdministrationSecretariatReportsWorkspace />;

  if (view === "letters" || view === "notices") {\n    return <AdministrationSecretariatDraftWorkspace kind={view} />;\n  }\n\n  if (!["dashboard", "correspondence", "incoming", "outgoing"].includes(view)) {
    return <main className={shell}>
      <Header title="Secretariat workspace" description="This section is awaiting its approved workflow and backend integration." />
      <section className="rounded-2xl border border-black/[0.06] bg-white p-6">
        <p className="text-sm leading-6 text-black/55">This screen no longer displays synthetic sample records. Official letters, notices, document storage, dispatch and reporting will be connected after their approval, signatory, retention and AI-03 storage contracts are confirmed.</p>
        <Link href="/administration/secretariat/correspondence" className="mt-5 inline-flex text-sm font-black text-[#CE26A4]">Open correspondence register →</Link>
      </section>
    </main>;
  }

  return <main className={shell}>
    <Header
      title={view === "dashboard" ? "Secretariat Dashboard" : view === "incoming" ? "Incoming Correspondence" : view === "outgoing" ? "Outgoing Correspondence" : "Correspondence Register"}
      description="Register and track official KUHRSA correspondence. Statuses describe administrative tracking only; they do not confer approval, signature or dispatch authority."
    />

    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
    {success && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">{success}</p>}

    {view === "dashboard" && <section className="grid gap-4 sm:grid-cols-3">
      <div className="rounded-2xl border border-black/[0.06] bg-white p-5"><p className="text-[10px] font-black uppercase tracking-widest text-black/35">Open correspondence</p><p className="mt-2 text-2xl font-black text-[#0B2633]">{loading ? "—" : openCount}</p></div>
      <div className="rounded-2xl border border-black/[0.06] bg-white p-5"><p className="text-[10px] font-black uppercase tracking-widest text-black/35">Incoming records</p><p className="mt-2 text-2xl font-black text-[#0B2633]">{loading ? "—" : incomingCount}</p></div>
      <div className="rounded-2xl border border-black/[0.06] bg-white p-5"><p className="text-[10px] font-black uppercase tracking-widest text-black/35">Outgoing register entries</p><p className="mt-2 text-2xl font-black text-[#0B2633]">{loading ? "—" : outgoingCount}</p></div>
    </section>}

    <section className="rounded-3xl bg-white p-5 ring-1 ring-black/[0.06] sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-lg font-black text-[#0B2633]">{view === "dashboard" ? "Recent correspondence" : "Correspondence records"}</h2><p className="mt-1 text-xs text-black/40">Live records retrieved from the Secretariat API.</p></div>
        <div className="flex flex-wrap gap-2">
          <Link href="/administration/secretariat/correspondence" className="rounded-xl border border-black/10 px-3 py-2 text-xs font-bold text-[#0B2633]">All</Link>
          <Link href="/administration/secretariat/incoming" className="rounded-xl border border-black/10 px-3 py-2 text-xs font-bold text-[#0B2633]">Incoming</Link>
          <Link href="/administration/secretariat/outgoing" className="rounded-xl border border-black/10 px-3 py-2 text-xs font-bold text-[#0B2633]">Outgoing</Link>
          <button type="button" onClick={() => setShowForm((value) => !value)} className="rounded-xl bg-[#0B2633] px-4 py-2 text-xs font-black text-white">Register correspondence</button>
        </div>
      </div>

      {showForm && <form onSubmit={submit} className="mt-5 grid gap-4 rounded-2xl bg-[#F8FBFC] p-4 sm:grid-cols-2">
        <label className="text-xs font-bold text-black/55">Direction<select value={formDirection} onChange={(event) => setFormDirection(event.target.value as SecretariatDirection)} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm"><option value="INCOMING">Incoming</option><option value="OUTGOING">Outgoing</option></select></label>
        <label className="text-xs font-bold text-black/55">Subject<input value={subject} onChange={(event) => setSubject(event.target.value)} required minLength={3} maxLength={240} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm" placeholder="Correspondence subject" /></label>
        <label className="text-xs font-bold text-black/55">Sender<input value={sender} onChange={(event) => setSender(event.target.value)} maxLength={240} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm" /></label>
        <label className="text-xs font-bold text-black/55">Recipient<input value={recipient} onChange={(event) => setRecipient(event.target.value)} maxLength={240} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm" /></label>
        <label className="text-xs font-bold text-black/55 sm:col-span-2">Summary / notes<textarea value={summary} onChange={(event) => setSummary(event.target.value)} rows={3} maxLength={4000} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm" /></label>
        <div className="sm:col-span-2"><p className="text-xs text-black/40">Creating an outgoing entry records it only. It does not approve, sign or dispatch the correspondence.</p><button type="submit" disabled={busy} className="mt-3 rounded-xl bg-[#0B2633] px-5 py-3 text-xs font-black text-white disabled:opacity-50">{busy ? "Saving…" : "Save register entry"}</button></div>
      </form>}

      {loading ? <p className="py-8 text-sm text-black/45">Loading correspondence…</p> :
        items.length === 0 ? <p className="py-8 text-sm text-black/45">No correspondence records found for this view.</p> :
        <div className="mt-5 space-y-4">{items.map((item) => <article key={item.id} className="rounded-2xl border border-black/[0.06] p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div><p className="text-[10px] font-black uppercase tracking-widest text-[#CE26A4]">{item.reference} · {item.direction}</p><h3 className="mt-2 text-sm font-black text-[#0B2633]">{item.subject}</h3><p className="mt-1 text-xs text-black/40">Sender: {item.sender || "—"} · Recipient: {item.recipient || "—"}</p><p className="mt-1 text-xs text-black/40">Recorded {date(item.createdAt)}</p></div>
            <Status value={item.status} />
          </div>
          {item.summary && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-black/55">{item.summary}</p>}
          <div className="mt-4 rounded-xl bg-[#F8FBFC] p-3">
            <p className="text-[10px] font-black uppercase tracking-widest text-black/35">Activity history</p>
            <div className="mt-2 space-y-2">{item.activities.map((activity) => <div key={activity.id} className="text-xs text-black/55"><span className="font-bold">{activity.action.replaceAll("_", " ")}</span> · {date(activity.createdAt)}{activity.note ? <p className="mt-1">{activity.note}</p> : null}</div>)}</div>
          </div>
          {item.status !== "ARCHIVED" && <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_2fr_auto]">
            <label className="text-xs font-bold text-black/55">Tracking status<select value={nextStatuses[item.id] ?? item.status} onChange={(event) => setNextStatuses((current) => ({ ...current, [item.id]: event.target.value as SecretariatStatus }))} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm">{[item.status, ...transitions[item.status]].map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}</select></label>
            <label className="text-xs font-bold text-black/55">Activity note<textarea value={notes[item.id] ?? ""} onChange={(event) => setNotes((current) => ({ ...current, [item.id]: event.target.value }))} rows={2} maxLength={2000} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm" placeholder="Optional internal tracking note" /></label>
            <button type="button" onClick={() => void saveStatus(item)} disabled={busyId === item.id} className="self-end rounded-xl bg-[#0B2633] px-4 py-3 text-xs font-black text-white disabled:opacity-50">{busyId === item.id ? "Saving…" : "Save update"}</button>
          </div>}
        </article>)}</div>}
    </section>
  </main>;
}
