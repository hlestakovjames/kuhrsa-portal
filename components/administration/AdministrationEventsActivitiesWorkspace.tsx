"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useState, type FormEvent } from "react";
import { getToken, logout } from "@/lib/auth";
import ParticipantsAttendancePanel from "./ParticipantsAttendancePanel";
import EventOperationsWorkspace from "./EventOperationsWorkspace";

type EventsActivitiesView =
  | "dashboard"
  | "events"
  | "activities"
  | "event-registration"
  | "activity-registration"
  | "attendance"
  | "qr-check-in"
  | "venues"
  | "participants"
  | "logistics"
  | "tasks"
  | "documents"
  | "reports"
  | "certificates";

type Props = {
  view: EventsActivitiesView;
};

type EventFormRecord = {
  id: string;
  title: string;
  date: string;
  startsAt: string;
  endsAt: string;
  registrationOpensAt: string | null;
  registrationClosesAt: string | null;
  venueId: string | null;
  capacity: number | null;
  description: string;
  publicSummary: string;
  category: string;
  coverImageUrl: string;
  isFeatured: boolean;
  status: string;
};

type EventRecord = EventFormRecord & {
  venue: string;
  registrations: number;
  attendance: number;
};

type ActivityRecord = EventFormRecord & {
  participants: number;
  attendance: number;
};

type VenueRecord = { id: string; name: string; capacity: number; location: string; notes: string; status: string };

const EventsActivitiesDataContext = createContext<{
  events: EventRecord[];
  activities: ActivityRecord[];
  venues: VenueRecord[];
  refresh: () => void;
} | null>(null);

function useEventsActivitiesData() {
  const context = useContext(EventsActivitiesDataContext);
  if (!context) throw new Error("Events & Activities data context is unavailable.");
  return context;
}

function Header({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <section className="rounded-3xl bg-white p-6 shadow-[0_8px_30px_rgba(11,38,51,0.04)] ring-1 ring-black/[0.06] sm:p-8">
      <p className="text-xs font-black uppercase tracking-[0.17em] text-[#CE26A4]">
        Events & Activities
      </p>

      <h1 className="mt-2 text-3xl font-black tracking-tight text-[#0B2633]">
        {title}
      </h1>

      <p className="mt-3 max-w-3xl text-sm leading-6 text-black/50">
        {description}
      </p>
    </section>
  );
}

function StatCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-[0_6px_20px_rgba(11,38,51,0.03)]">
      <p className="text-[10px] font-black uppercase tracking-[0.14em] text-black/35">
        {label}
      </p>

      <p className="mt-2 text-2xl font-black tracking-tight text-[#0B2633]">
        {value}
      </p>
    </div>
  );
}

function Badge({ value }: { value: string }) {
  const positive =
    value === "Upcoming" ||
    value === "Available" ||
    value === "Registered" ||
    value === "Confirmed" ||
    value === "Attended" ||
    value === "Completed";

  const active =
    value === "Registration Open" ||
    value === "Planned" ||
    value === "Pending" ||
    value === "In Progress" ||
    value === "Reserved";

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.08em] ${
        positive
          ? "bg-emerald-50 text-emerald-700"
          : active
            ? "bg-[#CE26A4]/10 text-[#CE26A4]"
            : "bg-black/[0.05] text-black/50"
      }`}
    >
      {value}
    </span>
  );
}

function EventsTable() {
  const { events } = useEventsActivitiesData();
  return (
    <section className="rounded-3xl bg-white p-6 ring-1 ring-black/[0.06]">
      <div className="mb-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-[#0B2633]">
            Upcoming Events
          </h2>

          <p className="mt-1 text-sm text-black/40">
            Live event records from the KUHRSA Events API.
          </p>
        </div>

        <Link
          href="/administration/events/all"
          className="text-sm font-black text-[#CE26A4]"
        >
          View all →
        </Link>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full text-left">
          <thead>
            <tr className="border-b border-black/[0.06]">
              {[
                "Event",
                "Date",
                "Venue",
                "Registrations",
                "Status",
              ].map((item) => (
                <th
                  key={item}
                  className="px-3 py-3 text-[10px] font-black uppercase tracking-[0.12em] text-black/35 first:pl-0"
                >
                  {item}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {events.map((item) => (
              <tr
                key={item.title}
                className="border-b border-black/[0.05] last:border-0"
              >
                <td className="px-3 py-4 text-sm font-black text-[#0B2633] first:pl-0">
                  {item.title}
                </td>

                <td className="px-3 py-4 text-xs text-black/55">
                  {item.date}
                </td>

                <td className="px-3 py-4 text-xs text-black/55">
                  {item.venue}
                </td>

                <td className="px-3 py-4 text-xs font-black text-[#0B2633]">
                  {item.registrations}
                </td>

                <td className="px-3 py-4">
                  <Badge value={item.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ActivitiesTable() {
  const { activities } = useEventsActivitiesData();
  return (
    <section className="rounded-3xl bg-white p-6 ring-1 ring-black/[0.06]">
      <div className="mb-5">
        <h2 className="text-lg font-black text-[#0B2633]">
          Upcoming Activities
        </h2>

        <p className="mt-1 text-sm text-black/40">
          Live activity records from the KUHRSA Events API.
        </p>
      </div>

      <div className="space-y-3">
        {activities.map((item) => (
          <div
            key={item.title}
            className="rounded-2xl bg-[#F8FBFC] p-4"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-black text-[#0B2633]">
                  {item.title}
                </p>

                <p className="mt-1 text-xs text-black/40">
                  {item.date} • {item.participants} participants
                </p>
              </div>

              <Badge value={item.status} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function DashboardView() {
  const { events, activities } = useEventsActivitiesData();
  return (
    <div className="space-y-6">
      <Header
        title="Events Dashboard"
        description="Administrative oversight of KUHRSA events, activities, registration, attendance, venues, logistics and participation."
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Events" value={String(events.length)} />
        <StatCard label="Activities" value={String(activities.length)} />
        <StatCard label="Registrations" value={String(events.reduce((total, item) => total + item.registrations, 0) + activities.reduce((total, item) => total + item.participants, 0))} />
        <StatCard label="Attendance Rate" value={(() => { const completed = [...events, ...activities].filter((item) => item.status === "Completed"); const registered = completed.reduce((sum, item) => sum + ("registrations" in item ? item.registrations : item.participants), 0); const attended = completed.reduce((sum, item) => sum + item.attendance, 0); return registered ? `${Math.round((attended / registered) * 100)}%` : "Not available"; })()} />
      </section>

      <EventsTable />

      <div className="grid gap-6 xl:grid-cols-2">
        <ActivitiesTable />

        <section className="rounded-3xl bg-white p-6 ring-1 ring-black/[0.06]">
          <h2 className="text-lg font-black text-[#0B2633]">
            Event Operations
          </h2>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {[
              ["Registration", "/administration/events/registration"],
              ["Attendance", "/administration/events/attendance"],
              ["QR Check-in", "/administration/events/qr-check-in"],
              ["Venues", "/administration/events/venues"],
              ["Participants", "/administration/events/participants"],
              ["Logistics", "/administration/events/logistics"],
              ["Tasks", "/administration/events/tasks"],
              ["Documents", "/administration/events/documents"],
              ["Reports", "/administration/events/reports"],
              ["Certificates", "/administration/events/certificates"],
            ].map(([label, href]) => (
              <Link
                key={href}
                href={href}
                className="rounded-2xl bg-[#F8FBFC] p-4 text-sm font-bold text-[#0B2633] transition hover:bg-[#FFF7FC]"
              >
                {label}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function EventManagementPanel({ kind }: { kind: "EVENT" | "ACTIVITY" }) {
  const { events, activities, venues, refresh } = useEventsActivitiesData();
  const records = kind === "EVENT" ? events : activities;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [reviewRecord, setReviewRecord] = useState<EventFormRecord | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [publicSummary, setPublicSummary] = useState("");
  const [category, setCategory] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [registrationOpensAt, setRegistrationOpensAt] = useState("");
  const [registrationClosesAt, setRegistrationClosesAt] = useState("");
  const [venueId, setVenueId] = useState("");
  const [capacity, setCapacity] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setPublicSummary("");
    setCategory("");
    setCoverImageUrl("");
    setIsFeatured(false);
    setStartsAt("");
    setEndsAt("");
    setRegistrationOpensAt("");
    setRegistrationClosesAt("");
    setVenueId("");
    setCapacity("");
    setError(null);
  };

  const toLocalInput = (value: string | null) => {
    if (!value) return "";
    const date = new Date(value);
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
  };

  const editRecord = (record: EventFormRecord) => {
    setEditingId(record.id);
    setTitle(record.title);
    setDescription(record.description ?? "");
    setPublicSummary(record.publicSummary ?? "");
    setCategory(record.category ?? "");
    setCoverImageUrl(record.coverImageUrl ?? "");
    setIsFeatured(record.isFeatured ?? false);
    setStartsAt(toLocalInput(record.startsAt));
    setEndsAt(toLocalInput(record.endsAt));
    setRegistrationOpensAt(toLocalInput(record.registrationOpensAt));
    setRegistrationClosesAt(toLocalInput(record.registrationClosesAt));
    setVenueId(record.venueId ?? "");
    setCapacity(record.capacity == null ? "" : String(record.capacity));
    setError(null);
  };

  const apiRequest = async (path: string, method: string, body?: unknown) => {
    const token = getToken();
    if (!token) {
      logout();
      throw new Error("Your session has expired. Please sign in again.");
    }
    const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ?? "http://localhost:3001";
    const response = await fetch(`${apiUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const data = await response.json().catch(() => null);
    if (response.status === 401) {
      logout();
      throw new Error("Your session has expired. Please sign in again.");
    }
    if (!response.ok) {
      const message = Array.isArray(data?.message) ? data.message.join(", ") : data?.message;
      throw new Error(message || "The event operation could not be completed.");
    }
    return data;
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload: Record<string, unknown> = {
        title: title.trim(),
        description: description.trim(),
        publicSummary: publicSummary.trim() || null,
        category: category.trim() || null,
        coverImageUrl: coverImageUrl.trim() || null,
        isFeatured,
        startsAt: new Date(startsAt).toISOString(),
        endsAt: new Date(endsAt).toISOString(),
      };
      if (!editingId) payload.kind = kind;
      if (registrationOpensAt) payload.registrationOpensAt = new Date(registrationOpensAt).toISOString();
      else if (editingId) payload.registrationOpensAt = null;
      if (registrationClosesAt) payload.registrationClosesAt = new Date(registrationClosesAt).toISOString();
      else if (editingId) payload.registrationClosesAt = null;
      if (venueId) payload.venueId = venueId;
      else if (editingId) payload.venueId = null;
      if (capacity.trim()) payload.capacity = Number(capacity);
      else if (editingId) payload.capacity = null;

      await apiRequest(editingId ? `/events/${editingId}` : "/events", editingId ? "PATCH" : "POST", payload);
      reset();
      refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to save the event.");
    } finally {
      setSaving(false);
    }
  };

  const runAction = async (record: EventFormRecord, action: "publish" | "cancel" | "complete") => {
    setError(null);
    try {
      await apiRequest(`/events/${record.id}/${action}`, "POST");
      refresh();
      return true;
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to update the event.");
      return false;
    }
  };

  return (
    <section className="space-y-5 rounded-3xl bg-white p-6 ring-1 ring-black/[0.06]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-[#0B2633]">
            {editingId ? "Edit record" : `Create ${kind === "EVENT" ? "event" : "activity"}`}
          </h2>
          <p className="mt-1 text-sm text-black/45">
            Changes are saved to the KUHRSA backend.
          </p>
        </div>
        {editingId ? (
          <button type="button" onClick={reset} className="rounded-xl border border-black/10 px-4 py-2 text-xs font-bold">
            Cancel editing
          </button>
        ) : null}
      </div>

      <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
        <label className="space-y-1 text-xs font-bold text-black/60 md:col-span-2">
          Title
          <input required maxLength={180} value={title} onChange={(event) => setTitle(event.target.value)} className="w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm text-[#0B2633]" />
        </label>
        <label className="space-y-1 text-xs font-bold text-black/60 md:col-span-2">
          Description
          <textarea maxLength={5000} value={description} onChange={(event) => setDescription(event.target.value)} className="w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm text-[#0B2633]" rows={3} />
        </label>
        <label className="space-y-1 text-xs font-bold text-black/60 md:col-span-2">
          Public summary
          <textarea maxLength={300} value={publicSummary} onChange={(event) => setPublicSummary(event.target.value)} placeholder="Short description shown on the public KUHRSA website" className="w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm text-[#0B2633]" rows={2} />
        </label>
        <label className="space-y-1 text-xs font-bold text-black/60">
          Public category
          <input maxLength={80} value={category} onChange={(event) => setCategory(event.target.value)} placeholder="Leadership, Academic, Networking…" className="w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm text-[#0B2633]" />
        </label>
        <label className="space-y-1 text-xs font-bold text-black/60">
          Public cover image URL (optional)
          <input maxLength={1000} type="url" value={coverImageUrl} onChange={(event) => setCoverImageUrl(event.target.value)} placeholder="https://…" className="w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm text-[#0B2633]" />
        </label>
        <label className="flex items-center gap-2 text-xs font-bold text-black/60 md:col-span-2">
          <input type="checkbox" checked={isFeatured} onChange={(event) => setIsFeatured(event.target.checked)} />
          Feature this item on the public KUHRSA Events page after publication
        </label>
        <label className="space-y-1 text-xs font-bold text-black/60">
          Starts
          <input required type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} className="w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm text-[#0B2633]" />
        </label>
        <label className="space-y-1 text-xs font-bold text-black/60">
          Ends
          <input required type="datetime-local" value={endsAt} onChange={(event) => setEndsAt(event.target.value)} className="w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm text-[#0B2633]" />
        </label>
        <label className="space-y-1 text-xs font-bold text-black/60">
          Registration opens
          <input type="datetime-local" value={registrationOpensAt} onChange={(event) => setRegistrationOpensAt(event.target.value)} className="w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm text-[#0B2633]" />
        </label>
        <label className="space-y-1 text-xs font-bold text-black/60">
          Registration closes
          <input type="datetime-local" value={registrationClosesAt} onChange={(event) => setRegistrationClosesAt(event.target.value)} className="w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm text-[#0B2633]" />
        </label>
        <label className="space-y-1 text-xs font-bold text-black/60">
          Venue
          <select value={venueId} onChange={(event) => setVenueId(event.target.value)} className="w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm text-[#0B2633]">
            <option value="">No venue assigned</option>
            {venues.map((venue) => <option key={venue.id} value={venue.id}>{venue.name}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-xs font-bold text-black/60">
          Capacity (optional)
          <input type="number" min="1" step="1" value={capacity} onChange={(event) => setCapacity(event.target.value)} className="w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm text-[#0B2633]" />
        </label>
        {error ? <p role="alert" className="text-sm text-red-700 md:col-span-2">{error}</p> : null}
        <div className="flex gap-2 md:col-span-2">
          <button disabled={saving} type="submit" className="rounded-xl bg-[#0B2633] px-5 py-3 text-xs font-black text-white disabled:opacity-50">
            {saving ? "Saving…" : editingId ? "Save changes" : "Create draft"}
          </button>
          {editingId ? <button type="button" onClick={reset} className="rounded-xl border border-black/10 px-5 py-3 text-xs font-bold">Discard</button> : null}
        </div>
      </form>

      <div className="space-y-2 border-t border-black/[0.06] pt-5">
        <h3 className="text-sm font-black text-[#0B2633]">Existing {kind === "EVENT" ? "events" : "activities"}</h3>
        {records.length === 0 ? <p className="text-sm text-black/45">No records have been created yet.</p> : records.map((record) => (
          <div key={record.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F8FBFC] p-4">
            <div>
              <p className="text-sm font-bold text-[#0B2633]">{record.title}</p>
              <p className="mt-1 text-xs text-black/45">{record.date} · {record.status}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {record.status !== "Cancelled" && record.status !== "Completed" ? (
                <button type="button" onClick={() => editRecord(record)} className="rounded-lg border border-black/10 px-3 py-2 text-xs font-bold">Edit</button>
              ) : null}
              {record.status === "Draft" ? (
                <button type="button" onClick={() => setReviewRecord(record)} className="rounded-lg bg-[#0B2633] px-3 py-2 text-xs font-bold text-white">Review before publishing</button>
              ) : null}
              {record.status !== "Cancelled" && record.status !== "Completed" ? (
                <button type="button" onClick={() => void runAction(record, "cancel")} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700">Cancel</button>
              ) : null}
            </div>
          </div>
        ))}

      </div>

      {reviewRecord ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#071923]/75 p-4" role="dialog" aria-modal="true" aria-labelledby="event-public-review-title">
          <div className="my-auto w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 px-6 py-5">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#168DB8]">Pre-publication checkpoint</p>
                <h3 id="event-public-review-title" className="mt-1 text-xl font-black text-[#0B2633]">Review public presentation</h3>
                <p className="mt-1 text-xs text-black/50">This previews the information visitors will see. The draft is not public yet.</p>
              </div>
              <button type="button" onClick={() => setReviewRecord(null)} className="rounded-xl border border-black/10 px-4 py-2 text-xs font-bold">Close review</button>
            </div>
            <div className="max-h-[65vh] space-y-5 overflow-y-auto p-6">
              <article className="overflow-hidden rounded-3xl bg-[#F4FAFC] ring-1 ring-black/10">
                {reviewRecord.coverImageUrl ? (
                  <div role="img" aria-label={reviewRecord.title + " cover image"} className="h-52 bg-cover bg-center" style={{ backgroundImage: 'url("' + reviewRecord.coverImageUrl.replace(/"/g, "%22") + '")' }} />
                ) : null}
                <div className="space-y-3 p-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-white px-3 py-1 text-[10px] font-black uppercase tracking-wider text-[#168DB8]">{reviewRecord.category || (kind === "ACTIVITY" ? "Activity" : "Event")}</span>
                    {reviewRecord.isFeatured ? <span className="rounded-full bg-[#FFF1D8] px-3 py-1 text-[10px] font-black uppercase tracking-wider text-[#8A5A00]">Featured</span> : null}
                  </div>
                  <h4 className="text-2xl font-black tracking-tight text-[#0B2633]">{reviewRecord.title}</h4>
                  <p className="text-sm font-semibold text-[#168DB8]">{new Date(reviewRecord.startsAt).toLocaleString("en-KE", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Nairobi" })}</p>
                  <p className="text-sm leading-6 text-black/65">{reviewRecord.publicSummary || reviewRecord.description || "No public summary has been provided."}</p>
                  <div className="border-t border-black/10 pt-4 text-xs text-black/55">
                    <p><strong>Venue:</strong> {venues.find((venue) => venue.id === reviewRecord.venueId)?.name ?? "To be announced"}</p>
                    <p className="mt-1"><strong>Ends:</strong> {new Date(reviewRecord.endsAt).toLocaleString("en-KE", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Nairobi" })}</p>
                  </div>
                </div>
              </article>
              <div className="rounded-2xl bg-[#F8FBFC] p-4 text-xs leading-5 text-black/60">
                <p className="font-black text-[#0B2633]">Publishing checklist</p>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  <li>Title, public summary and category are accurate.</li>
                  <li>Event dates, venue and registration window are correct.</li>
                  <li>Cover image is appropriate and accessible.</li>
                  <li>Featured placement is intentional.</li>
                </ul>
                <p className="mt-3">Participant lists, internal tasks, logistics and documents remain restricted to authorized KUHRSA users.</p>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2 border-t border-black/10 px-6 py-5">
              <button type="button" onClick={() => { editRecord(reviewRecord); setReviewRecord(null); }} className="rounded-xl border border-black/10 px-4 py-3 text-xs font-bold">Edit draft</button>
              <button type="button" onClick={async () => { const published = await runAction(reviewRecord, "publish"); if (published) setReviewRecord(null); }} className="rounded-xl bg-[#0B2633] px-5 py-3 text-xs font-black text-white">Confirm and publish</button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function EventsView() {
  const { events } = useEventsActivitiesData();
  return (
    <div className="space-y-6">
      <Header
        title="Events"
        description="Manage KUHRSA event records and their lifecycle."
      />

      <EventManagementPanel kind="EVENT" />

      <EventsTable />

      <section className="rounded-3xl bg-white p-6 ring-1 ring-black/[0.06]">
        <h2 className="text-lg font-black text-[#0B2633]">
          Event Status Overview
        </h2>

        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {[
            ["Published", String(events.filter((item) => item.status === "Published").length)],
            ["Draft", String(events.filter((item) => item.status === "Draft").length)],
            ["Completed", String(events.filter((item) => item.status === "Completed").length)],
          ].map(([label, value]) => (
            <StatCard key={label} label={label} value={value} />
          ))}
        </div>
      </section>
    </div>
  );
}

function ActivitiesView() {
  const { activities } = useEventsActivitiesData();
  return (
    <div className="space-y-6">
      <Header
        title="Activities"
        description="Manage KUHRSA activities separately from event records."
      />

      <EventManagementPanel kind="ACTIVITY" />

      <ActivitiesTable />

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Activities" value={String(activities.length)} />
        <StatCard label="Registrations" value={String(activities.reduce((total, item) => total + item.participants, 0))} />
        <StatCard label="Completed" value={String(activities.filter((item) => item.status === "Completed").length)} />
      </section>
    </div>
  );
}

function EventRegistrationView() {
  const { events } = useEventsActivitiesData();
  return (
    <div className="space-y-6">
      <Header
        title="Event Registration"
        description="Manage registration and participation for KUHRSA events."
      />

      <section className="space-y-3">
        {events.map((item) => (
          <div
            key={item.title}
            className="rounded-3xl bg-white p-6 ring-1 ring-black/[0.06]"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-black text-[#0B2633]">
                  {item.title}
                </p>

                <p className="mt-1 text-xs text-black/40">
                  {item.date} • {item.registrations} registrations
                </p>
              </div>

              <button
                type="button"
                className="rounded-xl bg-[#0B2633] px-4 py-2 text-xs font-black text-white"
              >
                Manage
              </button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

function ActivityRegistrationView() {
  const { activities } = useEventsActivitiesData();
  return (
    <div className="space-y-6">
      <Header
        title="Activity Registration"
        description="Manage registration for KUHRSA activities."
      />

      <section className="space-y-3">
        {activities.map((item) => (
          <div
            key={item.title}
            className="rounded-3xl bg-white p-6 ring-1 ring-black/[0.06]"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-black text-[#0B2633]">
                  {item.title}
                </p>

                <p className="mt-1 text-xs text-black/40">
                  {item.date} • {item.participants} participants
                </p>
              </div>

              <button
                type="button"
                className="rounded-xl bg-[#0B2633] px-4 py-2 text-xs font-black text-white"
              >
                Manage
              </button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

function AttendanceView() {
  const { events, activities } = useEventsActivitiesData();
  const options = [...events, ...activities].map((item) => ({
    id: item.id,
    title: item.title,
    date: item.date,
    status: item.status,
  }));
  return (
    <ParticipantsAttendancePanel
      events={options}
      title="Attendance"
      description="Review registrations and record attendance for KUHRSA events and activities."
    />
  );
}

function VenuesView() {
  const { venues, refresh } = useEventsActivitiesData();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [capacity, setCapacity] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const reset = () => { setEditingId(null); setName(""); setLocation(""); setCapacity(""); setNotes(""); setError(""); };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const token = getToken();
      if (!token) { logout(); throw new Error("Your session has expired. Sign in again."); }
      const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ?? "http://localhost:3001";
      const response = await fetch(`${apiUrl}${editingId ? `/events/venues/${editingId}` : "/events/venues"}`, {
        method: editingId ? "PATCH" : "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), location: location.trim() || null, capacity: capacity ? Number(capacity) : null, notes: notes.trim() || null }),
      });
      const data = await response.json().catch(() => null);
      if (response.status === 401) { logout(); throw new Error("Your session has expired. Sign in again."); }
      if (!response.ok) throw new Error(data?.message || "Venue could not be saved.");
      reset(); refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Venue could not be saved."); }
    finally { setBusy(false); }
  };

  const edit = (venue: VenueRecord) => {
    setEditingId(venue.id); setName(venue.name); setLocation(venue.location === "Location not specified" ? "" : venue.location);
    setCapacity(venue.capacity ? String(venue.capacity) : ""); setNotes(venue.notes); setError("");
  };

  const toggleActive = async (venue: VenueRecord) => {
    setBusy(true); setError("");
    try {
      const token = getToken();
      if (!token) { logout(); throw new Error("Your session has expired. Sign in again."); }
      const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ?? "http://localhost:3001";
      const response = await fetch(`${apiUrl}/events/venues/${venue.id}/${venue.status === "Available" ? "deactivate" : "reactivate"}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.message || "Venue status could not be updated.");
      refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Venue status could not be updated."); }
    finally { setBusy(false); }
  };

  return (
    <div className="space-y-6">
      <Header title="Venues" description="Manage KUHRSA event venues, capacity, location and availability." />
      <form onSubmit={save} className="grid gap-3 rounded-3xl bg-white p-6 ring-1 ring-black/[0.06] md:grid-cols-4">
        <input required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="Venue name" className="rounded-xl border p-3 text-sm" />
        <input maxLength={240} value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location" className="rounded-xl border p-3 text-sm" />
        <input type="number" min="1" value={capacity} onChange={(e) => setCapacity(e.target.value)} placeholder="Capacity" className="rounded-xl border p-3 text-sm" />
        <div className="flex gap-2"><button disabled={busy} className="flex-1 rounded-xl bg-[#0B2633] p-3 text-xs font-bold text-white">{editingId ? "Save venue" : "Add venue"}</button>{editingId ? <button type="button" onClick={reset} className="rounded-xl border px-3 text-xs font-bold">Cancel</button> : null}</div>
        <input maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Venue notes (optional)" className="rounded-xl border p-3 text-sm md:col-span-4" />
        {error ? <p role="alert" className="text-sm text-red-700 md:col-span-4">{error}</p> : null}
      </form>
      <section className="grid gap-4 lg:grid-cols-2">
        {venues.map((venue) => (
          <div key={venue.id} className="rounded-3xl bg-white p-6 ring-1 ring-black/[0.06]">
            <div className="flex items-start justify-between gap-3"><h2 className="text-lg font-black text-[#0B2633]">{venue.name}</h2><Badge value={venue.status} /></div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2"><StatCard label="Capacity" value={venue.capacity ? String(venue.capacity) : "Not specified"} /><StatCard label="Location" value={venue.location} /></div>
            <div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={() => edit(venue)} className="rounded-lg border border-black/10 px-3 py-2 text-xs font-bold">Edit</button><button type="button" disabled={busy} onClick={() => void toggleActive(venue)} className="rounded-lg border border-black/10 px-3 py-2 text-xs font-bold disabled:opacity-40">{venue.status === "Available" ? "Deactivate" : "Reactivate"}</button></div>
          </div>
        ))}
        {!venues.length ? <p className="text-sm text-black/45">No venues have been created.</p> : null}
      </section>
    </div>
  );
}

function ParticipantsView() {
  const { events, activities } = useEventsActivitiesData();
  const options = [...events, ...activities].map((item) => ({
    id: item.id,
    title: item.title,
    date: item.date,
    status: item.status,
  }));
  return (
    <ParticipantsAttendancePanel
      events={options}
      title="Participants"
      description="View the live registered-participant list for a selected KUHRSA event or activity."
    />
  );
}

export default function AdministrationEventsActivitiesWorkspace({
  view,
}: Props) {
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [activities, setActivities] = useState<ActivityRecord[]>([]);
  const [venues, setVenues] = useState<VenueRecord[]>([]);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const refresh = () => setRefreshVersion((version) => version + 1);

  useEffect(() => {
    let active = true;

    async function loadEvents() {
      const token = getToken();
      if (!token) {
        if (active) setLoadError("Your session has expired. Please sign in again.");
        return;
      }

      const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ?? "http://localhost:3001";
      const request = async (path: string) => {
        const response = await fetch(`${apiUrl}${path}`, {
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
          throw new Error(message || "Events and activities could not be loaded.");
        }
        return data;
      };

      try {
        const [eventRows, activityRows, venueRows] = await Promise.all([
          request("/events?kind=EVENT"),
          request("/events?kind=ACTIVITY"),
          request("/events/venues"),
        ]);
        if (!active) return;

        const formatDate = (value: string) =>
          new Date(value).toLocaleDateString("en-KE", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          });
        const statusLabel = (value: string) => ({
          DRAFT: "Draft",
          PUBLISHED: "Published",
          CANCELLED: "Cancelled",
          COMPLETED: "Completed",
        }[value] ?? value);

        setEvents((Array.isArray(eventRows) ? eventRows : []).map((item: any) => ({
          id: item.id,
          title: item.title,
          description: item.description ?? "",
          publicSummary: item.publicSummary ?? "",
          category: item.category ?? "",
          coverImageUrl: item.coverImageUrl ?? "",
          isFeatured: item.isFeatured ?? false,
          startsAt: item.startsAt,
          endsAt: item.endsAt,
          registrationOpensAt: item.registrationOpensAt,
          registrationClosesAt: item.registrationClosesAt,
          venueId: item.venueId ?? null,
          capacity: item.capacity ?? null,
          date: formatDate(item.startsAt),
          venue: item.venue?.name ?? "Venue not assigned",
          registrations: item._count?.registrations ?? 0,
          attendance: item._count?.attendances ?? 0,
          status: statusLabel(item.status),
        })));
        setActivities((Array.isArray(activityRows) ? activityRows : []).map((item: any) => ({
          id: item.id,
          title: item.title,
          description: item.description ?? "",
          publicSummary: item.publicSummary ?? "",
          category: item.category ?? "",
          coverImageUrl: item.coverImageUrl ?? "",
          isFeatured: item.isFeatured ?? false,
          startsAt: item.startsAt,
          endsAt: item.endsAt,
          registrationOpensAt: item.registrationOpensAt,
          registrationClosesAt: item.registrationClosesAt,
          venueId: item.venueId ?? null,
          capacity: item.capacity ?? null,
          date: formatDate(item.startsAt),
          participants: item._count?.registrations ?? 0,
          attendance: item._count?.attendances ?? 0,
          status: statusLabel(item.status),
        })));
        setVenues((Array.isArray(venueRows) ? venueRows : []).map((item: any) => ({
          id: item.id,
          name: item.name,
          capacity: item.capacity ?? 0,
          location: item.location ?? "Location not specified",
          notes: item.notes ?? "",
          status: item.isActive ? "Available" : "Inactive",
        })));
        setLoadError(null);
      } catch (error) {
        if (active) setLoadError(error instanceof Error ? error.message : "Unable to load event data.");
      }
    }

    void loadEvents();
    return () => {
      active = false;
    };
  }, [refreshVersion]);

  const content = (() => {
    switch (view) {
      case "events":
        return <EventsView />;

      case "activities":
        return <ActivitiesView />;

      case "event-registration":
        return <EventRegistrationView />;

      case "activity-registration":
        return <ActivityRegistrationView />;

      case "attendance":
        return <AttendanceView />;

      case "qr-check-in":
        return <EventOperationsWorkspace view="qr-check-in" />;

      case "venues":
        return <VenuesView />;

      case "participants":
        return <ParticipantsView />;

      case "logistics":
        return <EventOperationsWorkspace view="logistics" />;

      case "tasks":
        return <EventOperationsWorkspace view="tasks" />;

      case "documents":
        return <EventOperationsWorkspace view="documents" />;

      case "reports":
        return <EventOperationsWorkspace view="reports" />;

      case "certificates":
        return <EventOperationsWorkspace view="certificates" />;

      case "dashboard":
      default:
        return <DashboardView />;
    }
  })();

  return (
    <div className="space-y-4">
      {loadError ? (
        <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Live event data is unavailable: {loadError}
        </div>
      ) : null}
      <EventsActivitiesDataContext.Provider value={{ events, activities, venues, refresh }}>
        {content}
      </EventsActivitiesDataContext.Provider>
    </div>
  );
}
