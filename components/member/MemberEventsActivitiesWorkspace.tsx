"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { getToken, logout } from "@/lib/auth";
import { QRCodeSVG } from "qrcode.react";

type EventsActivitiesView =
  | "overview"
  | "events"
  | "activities"
  | "upcoming-events"
  | "upcoming-activities"
  | "event-registration"
  | "activity-registration"
  | "registrations"
  | "attendance"
  | "history"
  | "certificates";

type WorkspaceProps = { view: EventsActivitiesView };
type EventKind = "EVENT" | "ACTIVITY";
type ApiEvent = {
  id: string;
  title: string;
  description: string | null;
  kind: EventKind;
  status: string;
  startsAt: string;
  endsAt: string;
  registrationOpensAt: string | null;
  registrationClosesAt: string | null;
  capacity: number | null;
  venue: { name: string; location: string | null } | null;
  _count?: { registrations?: number };
};
type ApiCertificate = { id: string; recipientName: string; certificateCode: string; issuedAt: string; revokedAt: string | null; revokedReason: string | null; event: { title: string; kind: string; startsAt: string; endsAt: string } };
type ApiRegistration = {
  id: string;
  eventId: string;
  registeredAt: string;
  cancelledAt: string | null;
  status: "REGISTERED" | "CANCELLED";
  event: ApiEvent;
  attendance: { id: string; checkedInAt: string } | null;
};

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001").replace(/\/+$/, "");

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
  }).format(new Date(value));
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatDateTime(value: string) {
  return `${formatDate(value)} · ${formatTime(value)}`;
}

function statusClass(status: string) {
  if (status === "Registered" || status === "Present" || status === "Open") {
    return "bg-emerald-50 text-emerald-700";
  }
  if (status === "Cancelled") return "bg-red-50 text-red-700";
  return "bg-black/[0.05] text-black/55";
}

async function apiRequest<T>(path: string, method = "GET"): Promise<T> {
  const token = getToken();
  if (!token) {
    logout();
    throw new Error("Your session has expired. Please sign in again.");
  }

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const data = await response.json().catch(() => null);

  if (response.status === 401) {
    logout();
    throw new Error("Your session has expired. Please sign in again.");
  }
  if (!response.ok) {
    const message = Array.isArray(data?.message) ? data.message.join(", ") : data?.message;
    throw new Error(message || "The request could not be completed.");
  }
  return data as T;
}

function ViewHeader({ title, description }: { title: string; description: string }) {
  return (
    <section className="rounded-3xl bg-white p-6 shadow-[0_8px_30px_rgba(11,38,51,0.04)] ring-1 ring-black/[0.06] sm:p-8">
      <p className="text-xs font-black uppercase tracking-[0.17em] text-[#168DB8]">Events & Activities</p>
      <h1 className="mt-2 text-3xl font-black tracking-tight text-[#0B2633]">{title}</h1>
      <p className="mt-3 max-w-3xl text-sm leading-6 text-black/50">{description}</p>
    </section>
  );
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-black/[0.06] bg-[#F8FBFC] p-4">
      <p className="text-[10px] font-black uppercase tracking-[0.14em] text-black/35">{label}</p>
      <p className="mt-2 break-words text-sm font-bold text-[#0B2633]">{value}</p>
    </div>
  );
}

function EventCard({
  event,
  registration,
  busy,
  onRegister,
  onCancel,
  onQr,
  qrCredential,
}: {
  event: ApiEvent;
  registration?: ApiRegistration;
  busy: boolean;
  onRegister: (id: string) => void;
  onCancel: (id: string) => void;
  onQr: (id: string) => void;
  qrCredential?: { token: string; expiresAt: string };
}) {
  const now = Date.now();
  const opens = event.registrationOpensAt ? new Date(event.registrationOpensAt).getTime() : null;
  const closes = event.registrationClosesAt ? new Date(event.registrationClosesAt).getTime() : null;
  const isOpen = (!opens || now >= opens) && (!closes || now <= closes) && now < new Date(event.startsAt).getTime();
  const atCapacity = event.capacity !== null && (event._count?.registrations ?? 0) >= event.capacity;
  const registered = Boolean(registration);
  const registrationLabel = registered ? "Registered" : atCapacity ? "Full" : isOpen ? "Open" : "Registration closed";

  return (
    <article className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-[0_8px_30px_rgba(11,38,51,0.04)]">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-[0.13em] text-[#168DB8]">{event.kind === "EVENT" ? "Event" : "Activity"}</p>
          <h2 className="mt-2 text-lg font-black text-[#0B2633]">{event.title}</h2>
          <p className="mt-1 text-xs text-black/45">{event.venue?.name ?? "Venue to be announced"}{event.venue?.location ? ` · ${event.venue.location}` : ""}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2.5 py-1 text-[10px] font-black ${statusClass(registrationLabel)}`}>{registrationLabel}</span>
          {registration?.attendance ? <span className={`rounded-full px-2.5 py-1 text-[10px] font-black ${statusClass("Present")}`}>Attended</span> : null}
        </div>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <InfoTile label="Date" value={formatDate(event.startsAt)} />
        <InfoTile label="Time" value={`${formatTime(event.startsAt)} – ${formatTime(event.endsAt)}`} />
        <InfoTile label="Places" value={event.capacity === null ? `${event._count?.registrations ?? 0} registered` : `${event._count?.registrations ?? 0} / ${event.capacity}`} />
      </div>
      {event.description ? <p className="mt-4 whitespace-pre-line text-sm leading-6 text-black/50">{event.description}</p> : null}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        {registered ? (
          <button type="button" disabled={busy || Boolean(registration?.attendance)} onClick={() => onCancel(event.id)} className="rounded-xl border border-red-200 px-4 py-2.5 text-xs font-black text-red-700 disabled:cursor-not-allowed disabled:opacity-50">
            {busy ? "Please wait…" : registration?.attendance ? "Attendance recorded" : "Cancel registration"}
          </button>
        ) : (
          <button type="button" disabled={busy || !isOpen || atCapacity} onClick={() => onRegister(event.id)} className="rounded-xl bg-[#0B2633] px-4 py-2.5 text-xs font-black text-white disabled:cursor-not-allowed disabled:opacity-40">
            {busy ? "Please wait…" : atCapacity ? "Fully booked" : isOpen ? "Register" : "Registration unavailable"}
          </button>
        )}
        {event.registrationClosesAt ? <p className="text-xs text-black/40">Registration closes {formatDateTime(event.registrationClosesAt)}</p> : null}
      </div>
      {registered && !registration?.attendance ? (
        <div className="mt-4">
          <button type="button" disabled={busy} onClick={() => onQr(event.id)} className="rounded-xl border border-[#168DB8] px-4 py-2.5 text-xs font-black text-[#168DB8] disabled:opacity-40">Get event check-in QR</button>
          {qrCredential ? (
            <div className="mt-4 inline-flex flex-col items-center gap-3 rounded-2xl border border-black/10 bg-white p-4">
              <QRCodeSVG value={qrCredential.token} size={220} level="M" />
              <p className="text-xs font-bold text-[#0B2633]">Show this code at the event check-in desk</p>
              <p className="text-[11px] text-black/45">Expires {new Date(qrCredential.expiresAt).toLocaleTimeString()}</p>
            </div>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

export default function MemberEventsActivitiesWorkspace({ view }: WorkspaceProps) {
  const [events, setEvents] = useState<ApiEvent[]>([]);
  const [activities, setActivities] = useState<ApiEvent[]>([]);
  const [registrations, setRegistrations] = useState<ApiRegistration[]>([]);
  const [certificates, setCertificates] = useState<ApiCertificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [qrCredential, setQrCredential] = useState<{ eventId: string; token: string; expiresAt: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [eventRows, activityRows, registrationRows] = await Promise.all([
        apiRequest<ApiEvent[]>("/events/discover?kind=EVENT"),
        apiRequest<ApiEvent[]>("/events/discover?kind=ACTIVITY"),
        apiRequest<ApiRegistration[]>("/events/member/registrations"),
      ]);
      const certificateRows = view === "certificates" ? await apiRequest<ApiCertificate[]>("/events/member/certificates") : [];
      setEvents(Array.isArray(eventRows) ? eventRows : []);
      setActivities(Array.isArray(activityRows) ? activityRows : []);
      setRegistrations(Array.isArray(registrationRows) ? registrationRows : []);
      setCertificates(Array.isArray(certificateRows) ? certificateRows : []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load Events & Activities.");
    } finally {
      setLoading(false);
    }
  }, [view]);

  useEffect(() => {
    void load();
  }, [load, refreshVersion]);

  const activeRegistrations = useMemo(
    () => registrations.filter((registration) => registration.status === "REGISTERED"),
    [registrations],
  );
  const registeredByEvent = useMemo(
    () => new Map(activeRegistrations.map((registration) => [registration.eventId, registration])),
    [activeRegistrations],
  );
  const allEvents = useMemo(() => [...events, ...activities], [events, activities]);
  const upcomingRegistrations = activeRegistrations.filter((registration) => new Date(registration.event.startsAt).getTime() >= Date.now());
  const pastRegistrations = registrations.filter((registration) =>
    registration.status === "CANCELLED" || new Date(registration.event.startsAt).getTime() < Date.now(),
  );

  const runRegistrationAction = async (eventId: string, action: "register" | "cancel-registration") => {
    setBusyId(eventId);
    setError("");
    setNotice("");
    try {
      await apiRequest(`/events/${eventId}/${action}`, "POST");
      setNotice(action === "register" ? "Your registration has been recorded." : "Your registration has been cancelled.");
      setRefreshVersion((value) => value + 1);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The registration could not be completed.");
    } finally {
      setBusyId(null);
    }
  };


  const requestQrCredential = async (eventId: string) => {
    setBusyId(eventId); setError(""); setNotice("");
    try {
      const result = await apiRequest<{ token: string; expiresAt: string }>(`/events/${eventId}/qr-token`);
      setQrCredential({ eventId, token: result.token, expiresAt: result.expiresAt });
      setNotice('Your secure event check-in QR is ready. It expires shortly, so generate a fresh one if needed.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to generate event QR credential.");
    } finally { setBusyId(null); }
  };

  const eventCards = (items: ApiEvent[]) => (
    <section className="mt-6 space-y-4">
      {items.length ? items.map((event) => (
        <EventCard
          key={event.id}
          event={event}
          registration={registeredByEvent.get(event.id)}
          busy={busyId === event.id}
          onRegister={(id) => void runRegistrationAction(id, "register")}
          onCancel={(id) => void runRegistrationAction(id, "cancel-registration")}
          onQr={(id) => void requestQrCredential(id)}
          qrCredential={qrCredential?.eventId === event.id ? qrCredential : undefined}
        />
      )) : <div className="rounded-2xl border border-dashed border-black/10 bg-white p-8 text-center text-sm text-black/45">No published items are currently available in this section.</div>}
    </section>
  );

  let title = "Events & Activities Overview";
  let description = "Discover published KUHRSA events and activities, register for opportunities and review your participation.";
  let content: ReactNode;

  if (view === "overview") {
    title = "Events & Activities Overview";
    content = (
      <>
        <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <InfoTile label="Upcoming Events" value={String(events.length)} />
          <InfoTile label="Upcoming Activities" value={String(activities.length)} />
          <InfoTile label="Active Registrations" value={String(activeRegistrations.length)} />
          <InfoTile label="Past Registered Items" value={String(pastRegistrations.length)} />
        </section>
        <section className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-black/[0.06] bg-white p-6">
            <h2 className="text-lg font-black text-[#0B2633]">Upcoming Events</h2>
            <div className="mt-4 space-y-3">
              {events.slice(0, 3).map((event) => <div key={event.id} className="rounded-xl border border-black/[0.05] p-4"><p className="text-sm font-bold text-[#0B2633]">{event.title}</p><p className="mt-1 text-xs text-black/45">{formatDateTime(event.startsAt)}</p></div>)}
              {!events.length ? <p className="text-sm text-black/45">No upcoming events published.</p> : null}
            </div>
          </div>
          <div className="rounded-2xl border border-black/[0.06] bg-white p-6">
            <h2 className="text-lg font-black text-[#0B2633]">Upcoming Activities</h2>
            <div className="mt-4 space-y-3">
              {activities.slice(0, 3).map((event) => <div key={event.id} className="rounded-xl border border-black/[0.05] p-4"><p className="text-sm font-bold text-[#0B2633]">{event.title}</p><p className="mt-1 text-xs text-black/45">{formatDateTime(event.startsAt)}</p></div>)}
              {!activities.length ? <p className="text-sm text-black/45">No upcoming activities published.</p> : null}
            </div>
          </div>
        </section>
        <section className="mt-6 rounded-2xl border border-black/[0.06] bg-white p-6">
          <h2 className="text-lg font-black text-[#0B2633]">My Participation</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <InfoTile label="Upcoming registrations" value={String(upcomingRegistrations.length)} />
            <InfoTile label="Attendance records" value={String(activeRegistrations.filter((item) => Boolean(item.attendance)).length)} />
          </div>
        </section>
      </>
    );
  } else if (view === "events" || view === "upcoming-events") {
    title = view === "events" ? "Events" : "Upcoming Events";
    description = "Explore published KUHRSA events, review details and register while registration is open.";
    content = eventCards(events);
  } else if (view === "activities" || view === "upcoming-activities") {
    title = view === "activities" ? "Activities" : "Upcoming Activities";
    description = "Explore published KUHRSA activities and manage your participation.";
    content = eventCards(activities);
  } else if (view === "event-registration") {
    title = "Event Registration";
    description = "Register for published events. Eligibility, registration windows and capacity are checked by KUHRSA.";
    content = eventCards(events.filter((event) => !registeredByEvent.has(event.id)));
  } else if (view === "activity-registration") {
    title = "Activity Registration";
    description = "Register for published activities. Eligibility, registration windows and capacity are checked by KUHRSA.";
    content = eventCards(activities.filter((event) => !registeredByEvent.has(event.id)));
  } else if (view === "registrations") {
    title = "My Registrations";
    description = "Review your active and cancelled registrations, including their status and cancellation dates.";
    content = (
      <section className="mt-6 space-y-4">
        {registrations.length ? registrations.map((registration) => registration.status === "CANCELLED" ? (
          <div key={registration.id} className="rounded-2xl border border-black/[0.06] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><p className="text-sm font-black text-[#0B2633]">{registration.event.title}</p><p className="mt-1 text-xs text-black/45">{formatDate(registration.event.startsAt)} · {registration.event.kind === "EVENT" ? "Event" : "Activity"}</p></div>
              <span className={`rounded-full px-3 py-1 text-xs font-black ${statusClass("Cancelled")}`}>Cancelled</span>
            </div>
            <p className="mt-3 text-xs text-black/50">Cancelled {registration.cancelledAt ? formatDateTime(registration.cancelledAt) : "date unavailable"}</p>
          </div>
        ) : (
          <EventCard key={registration.id} event={registration.event} registration={registration} busy={busyId === registration.eventId} onRegister={(id) => void runRegistrationAction(id, "register")} onCancel={(id) => void runRegistrationAction(id, "cancel-registration")} onQr={(id) => void requestQrCredential(id)} qrCredential={qrCredential?.eventId === registration.eventId ? qrCredential : undefined} />
        )) : <div className="rounded-2xl border border-dashed border-black/10 bg-white p-8 text-center text-sm text-black/45">You do not have any event or activity registration records yet.</div>}
      </section>
    );
  } else if (view === "attendance") {
    title = "Attendance";
    description = "Review attendance recorded against your event and activity registrations.";
    const attended = registrations.filter((registration) => registration.attendance);
    content = (
      <section className="mt-6 space-y-3">
        {attended.length ? attended.map((registration) => (
          <div key={registration.id} className="rounded-2xl border border-black/[0.06] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-black text-[#0B2633]">{registration.event.title}</p><p className="mt-1 text-xs text-black/45">{formatDate(registration.event.startsAt)}</p></div><span className={`rounded-full px-3 py-1 text-xs font-black ${statusClass("Present")}`}>Attendance recorded</span></div>
            <p className="mt-2 text-xs text-black/45">Checked in {formatDateTime(registration.attendance!.checkedInAt)}</p>
          </div>
        )) : <div className="rounded-2xl border border-dashed border-black/10 bg-white p-8 text-center text-sm text-black/45">No attendance records are currently available through your active registrations.</div>}
      </section>
    );
  } else if (view === "history") {
    title = "Participation History";
    description = "Review past participation and cancelled registrations, including recorded attendance where available.";
    content = (
      <section className="mt-6 space-y-3">
        {pastRegistrations.length ? pastRegistrations.map((registration) => (
          <div key={registration.id} className="rounded-2xl border border-black/[0.06] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-black text-[#0B2633]">{registration.event.title}</p><p className="mt-1 text-xs text-black/45">{formatDate(registration.event.startsAt)} · {registration.event.kind === "EVENT" ? "Event" : "Activity"}</p></div><span className={`rounded-full px-3 py-1 text-xs font-black ${statusClass(registration.status === "CANCELLED" ? "Cancelled" : registration.attendance ? "Present" : "Registered")}`}>{registration.status === "CANCELLED" ? "Registration cancelled" : registration.attendance ? "Attended" : registration.event.status === "CANCELLED" ? "Event cancelled" : registration.event.status === "COMPLETED" ? "Completed · attendance not recorded" : "Past registration"}</span></div>
            <p className="mt-2 text-xs text-black/50">{registration.status === "CANCELLED" ? `Cancelled ${registration.cancelledAt ? formatDateTime(registration.cancelledAt) : "date unavailable"}` : registration.attendance ? `Checked in ${formatDateTime(registration.attendance.checkedInAt)}` : registration.event.status === "COMPLETED" ? "The event is marked completed; no attendance record is available for this registration." : registration.event.status === "CANCELLED" ? "The event itself was cancelled." : "Attendance has not been recorded for this registration."}</p>
          </div>
        )) : <div className="rounded-2xl border border-dashed border-black/10 bg-white p-8 text-center text-sm text-black/45">No past or cancelled registrations are available yet.</div>}
      </section>
    );
  } else {
    title = "Certificates";
    description = "View certificates issued for your verified attendance and verify their authenticity.";
    content = (
      <section className="mt-6 grid gap-5 lg:grid-cols-2">
        {certificates.length ? certificates.map((certificate) => (
          <article key={certificate.id} className="rounded-3xl border border-black/10 bg-white p-6 shadow-sm">
            <p className="text-xs font-black uppercase tracking-widest text-[#168DB8]">KUHRSA Certificate</p>
            <h2 className="mt-3 text-2xl font-black text-[#0B2633]">{certificate.event.title}</h2>
            <p className="mt-2 text-sm text-black/55">{certificate.recipientName}</p>
            <p className="mt-4 text-xs text-black/45">Issued {formatDateTime(certificate.issuedAt)} · {certificate.certificateCode}</p>
            <span className={`mt-4 inline-flex rounded-full px-3 py-1 text-xs font-black ${certificate.revokedAt ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}>{certificate.revokedAt ? "Revoked" : "Valid"}</span>
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" disabled={Boolean(certificate.revokedAt)} onClick={() => {
                const verifyUrl = `${API_URL}/public/event-certificates/${encodeURIComponent(certificate.certificateCode)}/verify`;
                const escape = (value: string) => value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char] ?? char));
                const printWindow = window.open("", "_blank");
                if (!printWindow) { setError("Allow pop-ups to print your certificate."); return; }
                printWindow.document.write(`<!doctype html><html><head><title>KUHRSA Certificate</title><style>body{font-family:Georgia,serif;margin:0;padding:48px;color:#0B2633}.certificate{border:10px double #168DB8;padding:64px;text-align:center;min-height:600px;display:flex;flex-direction:column;justify-content:center}.eyebrow{letter-spacing:5px;text-transform:uppercase;color:#168DB8;font:700 13px Arial}.name{font-size:38px;margin:30px 0}.event{font-size:25px}.code{font:12px Arial;margin-top:50px;color:#555}a{color:#168DB8;font:12px Arial}@media print{body{padding:0}.certificate{min-height:90vh}}</style></head><body><main class="certificate"><p class="eyebrow">Kenya University Health Records Students Association</p><h1>Certificate of Participation</h1><p>This certifies that</p><h2 class="name">${escape(certificate.recipientName)}</h2><p>participated in</p><h2 class="event">${escape(certificate.event.title)}</h2><p>held on ${escape(formatDate(certificate.event.startsAt))}</p><p class="code">Certificate ID: ${escape(certificate.certificateCode)}</p><a href="${verifyUrl}">Verify certificate</a></main><script>window.print()</script></body></html>`);
                printWindow.document.close();
              }} className="rounded-xl bg-[#0B2633] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-40">Print / Save PDF</button>
              <a href={`${API_URL}/public/event-certificates/${encodeURIComponent(certificate.certificateCode)}/verify`} target="_blank" rel="noreferrer" className="rounded-xl border border-black/10 px-4 py-2.5 text-xs font-bold text-[#0B2633]">Verify certificate</a>
            </div>
          </article>
        )) : <div className="rounded-2xl border border-dashed border-black/10 bg-white p-8 text-sm text-black/50">No certificates have been issued to your account yet. Certificates become available after an event is completed and your attendance is verified.</div>}
      </section>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <ViewHeader title={title} description={description} />
      {error ? <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div> : null}
      {notice ? <div role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div> : null}
      {loading ? <div className="mt-6 rounded-2xl bg-white p-8 text-sm text-black/50">Loading published events, activities and your registrations…</div> : content}
      {!loading && allEvents.length === 0 && !error && view !== "certificates" ? <p className="sr-only">No events or activities were returned by the service.</p> : null}
      {!loading ? <div className="mt-6"><button type="button" onClick={() => setRefreshVersion((value) => value + 1)} className="rounded-xl border border-black/10 px-4 py-2.5 text-xs font-bold text-[#0B2633] hover:bg-black/[0.03]">Refresh</button></div> : null}
    </div>
  );
}
