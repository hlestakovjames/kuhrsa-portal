"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

import {
  createMemberServiceRequest,
  getMemberServicesCatalogue,
  getMyMemberServiceRequests,
  type MemberServiceCatalogueItem,
  type MemberServiceRequest,
  type MemberServiceRequestStatus,
} from "@/lib/member-services-api";

type ServicesView = "overview" | "submit" | "requests" | "status" | "help";

type MemberServicesWorkspaceProps = { view: ServicesView };

const statusLabels: Record<MemberServiceRequestStatus, string> = {
  SUBMITTED: "Submitted",
  RECEIVED: "Received",
  IN_REVIEW: "In review",
  IN_PROGRESS: "In progress",
  WAITING_FOR_MEMBER: "Awaiting your response",
  WAITING_FOR_EXTERNAL_PARTY: "Awaiting external party",
  RESOLVED: "Resolved",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
  CLOSED: "Closed",
};

function statusClass(status: MemberServiceRequestStatus) {
  if (["SUBMITTED", "RECEIVED", "IN_REVIEW"].includes(status)) {
    return "bg-amber-50 text-amber-700";
  }
  if (status === "IN_PROGRESS" || status.startsWith("WAITING")) {
    return "bg-[#168DB8]/10 text-[#168DB8]";
  }
  if (status === "RESOLVED" || status === "CLOSED") {
    return "bg-emerald-50 text-emerald-700";
  }
  return "bg-rose-50 text-rose-700";
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat("en-KE", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Africa/Nairobi",
      }).format(date);
}

function Header({ title, description }: { title: string; description: string }) {
  return (
    <section className="rounded-3xl bg-white p-6 shadow-[0_8px_30px_rgba(11,38,51,0.04)] ring-1 ring-black/[0.06] sm:p-8">
      <p className="text-xs font-black uppercase tracking-[0.17em] text-[#168DB8]">Member Services</p>
      <h1 className="mt-2 text-3xl font-black tracking-tight text-[#0B2633]">{title}</h1>
      <p className="mt-3 max-w-3xl text-sm leading-6 text-black/50">{description}</p>
    </section>
  );
}

function Notice({ error, success }: { error: string; success: string }) {
  return (
    <>
      {error && <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
      {success && <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">{success}</p>}
    </>
  );
}

function RequestCard({ item }: { item: MemberServiceRequest }) {
  return (
    <article className="p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.13em] text-[#168DB8]">{item.reference}</p>
          <h2 className="mt-2 text-sm font-black text-[#0B2633]">{item.subject}</h2>
          <p className="mt-1 text-xs text-black/40">{item.serviceTitle} · Submitted {formatDate(item.submittedAt)}</p>
        </div>
        <span className={`rounded-full px-3 py-1.5 text-[10px] font-black ${statusClass(item.status)}`}>{statusLabels[item.status]}</span>
      </div>
      <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-black/55">{item.description}</p>
      {item.latestMemberVisibleResponse && (
        <div className="mt-4 rounded-xl bg-[#F8FBFC] p-4">
          <p className="text-[10px] font-black uppercase tracking-[0.13em] text-black/35">Latest response</p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-black/60">{item.latestMemberVisibleResponse}</p>
        </div>
      )}
      <p className="mt-3 text-[11px] text-black/35">Last updated {formatDate(item.updatedAt)}</p>
    </article>
  );
}

export default function MemberServicesWorkspace({ view }: MemberServicesWorkspaceProps) {
  const [catalogue, setCatalogue] = useState<MemberServiceCatalogueItem[]>([]);
  const [requests, setRequests] = useState<MemberServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [serviceCode, setServiceCode] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [services, mine] = await Promise.all([
        getMemberServicesCatalogue(),
        getMyMemberServiceRequests(),
      ]);
      setCatalogue(services);
      setRequests(mine);
      setServiceCode((current) => current || services.find((item) => item.available)?.code || "");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load Member Services.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const openRequests = useMemo(
    () => requests.filter((item) => !["RESOLVED", "REJECTED", "WITHDRAWN", "CLOSED"].includes(item.status)).length,
    [requests],
  );
  const resolvedRequests = useMemo(
    () => requests.filter((item) => item.status === "RESOLVED" || item.status === "CLOSED").length,
    [requests],
  );
  const selectedService = catalogue.find((item) => item.code === serviceCode);

  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (!selectedService?.available) {
      setError("Choose a service currently available to your account.");
      return;
    }
    if (subject.trim().length < 4 || description.trim().length < 10) {
      setError("Enter a subject of at least 4 characters and a description of at least 10 characters.");
      return;
    }
    setBusy(true);
    try {
      await createMemberServiceRequest({
        serviceCode,
        subject: subject.trim(),
        description: description.trim(),
        idempotencyKey: crypto.randomUUID(),
      });
      setSubject("");
      setDescription("");
      setSuccess("Your request has been submitted. You can follow its progress under My Requests.");
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Your request could not be submitted.");
    } finally {
      setBusy(false);
    }
  }

  const shell = "mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8";

  if (view === "help") {
    return (
      <div className={shell}>
        <Header title="Help & Support" description="Use the service catalogue to select the right support channel. Your submitted requests and their updates remain available in your account." />
        <div className="mt-6 rounded-2xl border border-black/[0.06] bg-white p-6">
          <p className="text-sm leading-6 text-black/60">If you cannot access a service, contact the KUHRSA Secretariat through the official contact channels. Do not submit passwords, payment PINs or other authentication secrets in a service request.</p>
          <Link href="/dashboard/services/overview" className="mt-5 inline-flex text-sm font-black text-[#168DB8]">Back to services →</Link>
        </div>
      </div>
    );
  }

  return (
    <div className={shell}>
      <Header
        title={view === "submit" ? "Submit Request" : view === "requests" ? "My Requests" : view === "status" ? "Request Status" : "Services Overview"}
        description="Access services available to your membership status, submit requests and track responses from KUHRSA."
      />
      <Notice error={error} success={success} />

      {loading ? (
        <div className="mt-6 rounded-2xl bg-white p-8 text-sm text-black/50">Loading your services and requests…</div>
      ) : (
        <>
          {view === "overview" && (
            <>
              <section className="mt-6 grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-black/[0.06] bg-white p-5"><p className="text-[10px] font-black uppercase tracking-widest text-black/35">Available services</p><p className="mt-2 text-2xl font-black text-[#0B2633]">{catalogue.filter((item) => item.available).length}</p></div>
                <div className="rounded-2xl border border-black/[0.06] bg-white p-5"><p className="text-[10px] font-black uppercase tracking-widest text-black/35">Open requests</p><p className="mt-2 text-2xl font-black text-[#0B2633]">{openRequests}</p></div>
                <div className="rounded-2xl border border-black/[0.06] bg-white p-5"><p className="text-[10px] font-black uppercase tracking-widest text-black/35">Resolved requests</p><p className="mt-2 text-2xl font-black text-[#0B2633]">{resolvedRequests}</p></div>
              </section>
              <section className="mt-6 rounded-2xl border border-black/[0.06] bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-black text-[#0B2633]">Available Services</h2><Link href="/dashboard/services/submit" className="rounded-xl bg-[#0B2633] px-4 py-2.5 text-xs font-black text-white">Submit Request</Link></div>
                {catalogue.length === 0 ? <p className="mt-5 text-sm text-black/45">No services have been published yet.</p> : <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{catalogue.map((item) => <article key={item.id} className="rounded-xl border border-black/[0.06] p-4"><p className="text-[10px] font-black uppercase tracking-widest text-[#168DB8]">{item.category}</p><h3 className="mt-2 text-sm font-black text-[#0B2633]">{item.title}</h3><p className="mt-2 text-xs leading-5 text-black/50">{item.description}</p><p className="mt-3 text-[11px] font-bold text-black/40">{item.available ? "Available to your account" : item.nextStep || "Not currently available"}</p></article>)}</div>}
              </section>
              <section className="mt-6 rounded-2xl border border-black/[0.06] bg-white p-6"><div className="flex items-center justify-between"><h2 className="text-lg font-black text-[#0B2633]">Recent Requests</h2><Link href="/dashboard/services/requests" className="text-xs font-black text-[#168DB8]">View all →</Link></div><div className="mt-4 divide-y divide-black/[0.05]">{requests.slice(0, 3).map((item) => <RequestCard key={item.id} item={item} />)}{requests.length === 0 && <p className="py-5 text-sm text-black/45">You have not submitted any requests.</p>}</div></section>
            </>
          )}

          {view === "submit" && (
            <form onSubmit={submitRequest} className="mt-6 rounded-2xl border border-black/[0.06] bg-white p-6 shadow-[0_8px_30px_rgba(11,38,51,0.04)] sm:p-8">
              <label className="block text-xs font-black uppercase tracking-widest text-black/45" htmlFor="service">Service</label>
              <select id="service" value={serviceCode} onChange={(event) => setServiceCode(event.target.value)} className="mt-2 w-full rounded-xl border border-black/10 bg-[#F8FBFC] px-4 py-3 text-sm" required>
                <option value="">Select a service</option>
                {catalogue.map((item) => <option key={item.code} value={item.code} disabled={!item.available}>{item.title}{item.available ? "" : " (unavailable)"}</option>)}
              </select>
              {selectedService && <p className="mt-2 text-xs text-black/45">{selectedService.description}</p>}
              <label className="mt-5 block text-xs font-black uppercase tracking-widest text-black/45" htmlFor="subject">Subject</label>
              <input id="subject" value={subject} onChange={(event) => setSubject(event.target.value)} maxLength={160} required minLength={4} className="mt-2 w-full rounded-xl border border-black/10 bg-[#F8FBFC] px-4 py-3 text-sm" placeholder="Briefly describe what you need" />
              <label className="mt-5 block text-xs font-black uppercase tracking-widest text-black/45" htmlFor="description">Description</label>
              <textarea id="description" value={description} onChange={(event) => setDescription(event.target.value)} required minLength={10} maxLength={5000} rows={6} className="mt-2 w-full rounded-xl border border-black/10 bg-[#F8FBFC] px-4 py-3 text-sm" placeholder="Provide the details needed to review your request" />
              <p className="mt-2 text-xs text-black/40">Do not include passwords, M-Pesa PINs or other authentication secrets.</p>
              <button type="submit" disabled={busy || !selectedService?.available} className="mt-6 rounded-xl bg-[#0B2633] px-5 py-3 text-xs font-black text-white disabled:cursor-not-allowed disabled:opacity-50">{busy ? "Submitting…" : "Submit Request"}</button>
            </form>
          )}

          {(view === "requests" || view === "status") && (
            <section className="mt-6 divide-y divide-black/[0.05] rounded-2xl border border-black/[0.06] bg-white shadow-[0_8px_30px_rgba(11,38,51,0.04)]">
              {requests.map((item) => <RequestCard key={item.id} item={item} />)}
              {requests.length === 0 && <p className="p-6 text-sm text-black/45">No requests are available for your account yet.</p>}
            </section>
          )}
        </>
      )}
    </div>
  );
}
