"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { getToken, logout } from "@/lib/auth";

type EventRow = { id: string; title: string; kind: string; startsAt: string; status: string };
type Task = { id: string; title: string; description: string | null; assignedTo: string | null; dueAt: string | null; status: string };
type Logistics = { id: string; category: string; title: string; description: string | null; quantity: number | null; owner: string | null; status: string; notes: string | null };
type DocumentRow = { id: string; name: string; description: string | null; mimeType: string; sizeBytes: number; visibility: string; createdAt: string };
type Attendance = { memberId: string; member: { memberNumber: string; user: { firstName: string | null; lastName: string | null } | null }; checkedInAt: string };
type Certificate = { id: string; memberId: string; recipientName: string; certificateCode: string; issuedAt: string; revokedAt: string | null };

const API = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001").replace(/\/+$/, "");

async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const token = getToken();
  if (!token) { logout(); throw new Error("Your session has expired. Sign in again."); }
  const response = await fetch(API + path, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
    cache: "no-store",
  });
  const data = await response.json().catch(() => null);
  if (response.status === 401) { logout(); throw new Error("Your session has expired. Sign in again."); }
  if (!response.ok) throw new Error(Array.isArray(data?.message) ? data.message.join(", ") : data?.message || "The operation could not be completed.");
  return data as T;
}

export default function EventOperationsWorkspace({ view }: { view: "qr-check-in" | "logistics" | "tasks" | "documents" | "reports" | "certificates" }) {
  const [events, setEvents] = useState<EventRow[]>([]);
  const [eventId, setEventId] = useState("");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [logistics, setLogistics] = useState<Logistics[]>([]);
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [report, setReport] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskOwner, setTaskOwner] = useState("");
  const [taskDue, setTaskDue] = useState("");
  const [logCategory, setLogCategory] = useState("Venue");
  const [logTitle, setLogTitle] = useState("");
  const [logOwner, setLogOwner] = useState("");
  const [qrToken, setQrToken] = useState("");
  const [scanning, setScanning] = useState(false);
  const [certificateMember, setCertificateMember] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [revokeReason, setRevokeReason] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimer = useRef<number | null>(null);

  const loadEvents = useCallback(async () => {
    try {
      const rows = await request<EventRow[]>("/events");
      setEvents(Array.isArray(rows) ? rows : []);
      if (!eventId && rows?.length) setEventId(rows[0].id);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load events."); }
  }, [eventId]);

  const loadSelected = useCallback(async () => {
    if (!eventId) return;
    setError("");
    try {
      if (view === "tasks") setTasks(await request<Task[]>(`/events/${eventId}/tasks`));
      if (view === "logistics") setLogistics(await request<Logistics[]>(`/events/${eventId}/logistics`));
      if (view === "documents") setDocuments(await request<DocumentRow[]>(`/events/${eventId}/documents`));
      if (view === "qr-check-in") setAttendance(await request<Attendance[]>(`/events/${eventId}/attendance`));
      if (view === "certificates") {
        const [attendees, issued] = await Promise.all([
          request<Attendance[]>(`/events/${eventId}/attendance`),
          request<Certificate[]>(`/events/${eventId}/certificates`),
        ]);
        setAttendance(attendees); setCertificates(issued);
      }
      if (view === "reports") setReport(await request<Record<string, unknown>>(`/events/${eventId}/report`));
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load event operations."); }
  }, [eventId, view]);

  useEffect(() => { void loadEvents(); }, [loadEvents]);
  useEffect(() => { void loadSelected(); }, [loadSelected]);

  const stopScanner = useCallback(() => {
    if (scanTimer.current !== null) window.clearTimeout(scanTimer.current);
    scanTimer.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setScanning(false);
  }, []);

  useEffect(() => () => stopScanner(), [stopScanner]);

  const checkInToken = async (token: string) => {
    if (!eventId || !token.trim()) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await request(`/events/${eventId}/qr-check-in`, "POST", { token: token.trim() });
      setNotice("QR credential verified and attendance recorded.");
      setQrToken("");
      stopScanner();
      await loadSelected();
    } catch (e) { setError(e instanceof Error ? e.message : "QR check-in failed."); }
    finally { setBusy(false); }
  };

  const startScanner = async () => {
    setError("");
    try {
      const Detector = (window as unknown as { BarcodeDetector?: new (options?: { formats: string[] }) => { detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue: string }>> } }).BarcodeDetector;
      if (!Detector) throw new Error("This browser does not support native QR scanning. Paste the member's QR credential below instead.");
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play(); }
      const detector = new Detector({ formats: ["qr_code"] });
      setScanning(true);
      const scan = async () => {
        if (!videoRef.current || !streamRef.current) return;
        try {
          const codes = await detector.detect(videoRef.current);
          if (codes[0]?.rawValue) { await checkInToken(codes[0].rawValue); return; }
        } catch { /* Camera frames can be temporarily unavailable while autofocus settles. */ }
        scanTimer.current = window.setTimeout(() => { void scan(); }, 350);
      };
      scanTimer.current = window.setTimeout(() => { void scan(); }, 350);
    } catch (e) { setError(e instanceof Error ? e.message : "Camera access failed."); stopScanner(); }
  };


  const deleteTask = async (taskId: string) => {
    if (!window.confirm("Delete this event task?")) return;
    try { await request(`/events/${eventId}/tasks/${taskId}/delete`, "POST"); setNotice("Event task deleted."); await loadSelected(); }
    catch (e) { setError(e instanceof Error ? e.message : "Task deletion failed."); }
  };

  const deleteLogistics = async (itemId: string) => {
    if (!window.confirm("Delete this logistics item?")) return;
    try { await request(`/events/${eventId}/logistics/${itemId}/delete`, "POST"); setNotice("Logistics item deleted."); await loadSelected(); }
    catch (e) { setError(e instanceof Error ? e.message : "Logistics deletion failed."); }
  };

  const addTask = async (event: FormEvent) => {
    event.preventDefault(); if (!eventId || !taskTitle.trim()) return;
    setBusy(true); setError("");
    try {
      await request(`/events/${eventId}/tasks`, "POST", { title: taskTitle.trim(), assignedTo: taskOwner.trim() || undefined, dueAt: taskDue ? new Date(taskDue).toISOString() : undefined });
      setTaskTitle(""); setTaskOwner(""); setTaskDue(""); setNotice("Event task added."); await loadSelected();
    } catch (e) { setError(e instanceof Error ? e.message : "Task could not be added."); }
    finally { setBusy(false); }
  };

  const addLogistics = async (event: FormEvent) => {
    event.preventDefault(); if (!eventId || !logTitle.trim()) return;
    setBusy(true); setError("");
    try {
      await request(`/events/${eventId}/logistics`, "POST", { category: logCategory, title: logTitle.trim(), owner: logOwner.trim() || undefined });
      setLogTitle(""); setLogOwner(""); setNotice("Logistics item added."); await loadSelected();
    } catch (e) { setError(e instanceof Error ? e.message : "Logistics item could not be added."); }
    finally { setBusy(false); }
  };

  const updateTaskStatus = async (task: Task, status: string) => {
    try { await request(`/events/${eventId}/tasks/${task.id}`, "PATCH", { status }); await loadSelected(); }
    catch (e) { setError(e instanceof Error ? e.message : "Task update failed."); }
  };

  const uploadDocument = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; if (!file || !eventId) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const target = await request<{ uploadUrl: string; storageKey: string; storageProvider: string; requiredHeaders: Record<string, string> }>(`/events/${eventId}/documents/upload-url`, "POST", { fileName: file.name, contentType: file.type, sizeBytes: file.size });
      const upload = await fetch(target.uploadUrl, { method: "PUT", headers: target.requiredHeaders, body: file });
      if (!upload.ok) throw new Error("The file could not be uploaded to private event storage.");
      await request(`/events/${eventId}/documents`, "POST", { name: file.name, storageKey: target.storageKey, storageProvider: target.storageProvider, mimeType: file.type, sizeBytes: file.size });
      setNotice("Event document uploaded."); await loadSelected();
    } catch (e) { setError(e instanceof Error ? e.message : "Document upload failed."); }
    finally { setBusy(false); event.target.value = ""; }
  };

  const downloadDocument = async (documentId: string) => {
    try {
      const result = await request<{ downloadUrl: string }>(`/events/${eventId}/documents/${documentId}/download-url`);
      window.open(result.downloadUrl, "_blank", "noopener,noreferrer");
    } catch (e) { setError(e instanceof Error ? e.message : "Document download failed."); }
  };


  const deleteDocument = async (documentId: string) => {
    if (!window.confirm("Delete this event document permanently?")) return;
    setBusy(true); setError("");
    try {
      await request(`/events/${eventId}/documents/${documentId}/delete-record`, "POST");
      setNotice("Event document deleted from private storage."); await loadSelected();
    } catch (e) { setError(e instanceof Error ? e.message : "Document deletion failed."); }
    finally { setBusy(false); }
  };

  const issueCertificate = async (event: FormEvent) => {
    event.preventDefault(); if (!certificateMember) return;
    setBusy(true); setError("");
    try {
      await request(`/events/${eventId}/certificates`, "POST", { memberId: certificateMember, recipientName: recipientName.trim() || undefined });
      setRecipientName(""); setNotice("Certificate issued to the verified attendee."); await loadSelected();
    } catch (e) { setError(e instanceof Error ? e.message : "Certificate could not be issued."); }
    finally { setBusy(false); }
  };

  const title = ({ "qr-check-in": "QR Check-in", logistics: "Event Logistics", tasks: "Event Tasks", documents: "Event Documents", reports: "Event Reports", certificates: "Event Certificates" } as const)[view];

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-white p-6 ring-1 ring-black/[0.06]">
        <p className="text-xs font-black uppercase tracking-[0.15em] text-[#CE26A4]">Events & Activities</p>
        <h1 className="mt-2 text-3xl font-black text-[#0B2633]">{title}</h1>
        <p className="mt-2 text-sm text-black/50">Manage persisted event operations using the KUHRSA Events API.</p>
        <label className="mt-5 block max-w-xl text-xs font-bold text-black/55">Select event or activity
          <select value={eventId} onChange={(e) => setEventId(e.target.value)} className="mt-2 w-full rounded-xl border border-black/15 bg-white p-3 text-sm text-[#0B2633]">
            <option value="">Choose an event</option>
            {events.map((event) => <option key={event.id} value={event.id}>{event.title} · {event.status}</option>)}
          </select>
        </label>
      </section>

      {error ? <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div> : null}
      {notice ? <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</div> : null}

      {!eventId ? <p className="rounded-2xl bg-white p-6 text-sm text-black/50">Select an event to manage its operations.</p> : null}

      {view === "qr-check-in" && eventId ? (
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl bg-[#0B2633] p-6 text-white">
            <h2 className="text-lg font-black">Secure QR scanner</h2>
            <p className="mt-2 text-sm text-white/60">Scan a member's short-lived KUHRSA event credential. Each registration can be checked in only once.</p>
            <video ref={videoRef} muted playsInline className={scanning ? "mt-5 aspect-video w-full rounded-2xl bg-black object-cover" : "hidden"} />
            <div className="mt-5 flex flex-wrap gap-3">
              {!scanning ? <button type="button" onClick={() => void startScanner()} className="rounded-xl bg-[#168DB8] px-4 py-3 text-sm font-bold text-white">Start camera</button> : <button type="button" onClick={stopScanner} className="rounded-xl bg-white/15 px-4 py-3 text-sm font-bold text-white">Stop camera</button>}
            </div>
            <label className="mt-6 block text-xs font-bold text-white/70">Or paste QR credential
              <textarea value={qrToken} onChange={(e) => setQrToken(e.target.value)} rows={3} className="mt-2 w-full rounded-xl bg-white p-3 text-xs text-[#0B2633]" />
            </label>
            <button type="button" disabled={busy || !qrToken.trim()} onClick={() => void checkInToken(qrToken)} className="mt-3 rounded-xl bg-white px-4 py-3 text-sm font-black text-[#0B2633] disabled:opacity-40">Verify and check in</button>
          </div>
          <div className="rounded-3xl bg-white p-6 ring-1 ring-black/[0.06]">
            <h2 className="text-lg font-black text-[#0B2633]">Attendance recorded</h2>
            <p className="mt-1 text-sm text-black/50">{attendance.length} verified check-ins</p>
            <div className="mt-4 space-y-2">{attendance.map((item) => <div key={item.memberId} className="rounded-xl bg-[#F8FBFC] p-3"><p className="text-sm font-bold text-[#0B2633]">{[item.member.user?.firstName, item.member.user?.lastName].filter(Boolean).join(" ") || item.member.memberNumber}</p><p className="text-xs text-black/45">{item.member.memberNumber} · {new Date(item.checkedInAt).toLocaleString()}</p></div>)}</div>
          </div>
        </section>
      ) : null}

      {view === "tasks" && eventId ? (
        <section className="space-y-4">
          <form onSubmit={addTask} className="grid gap-3 rounded-3xl bg-white p-6 ring-1 ring-black/[0.06] md:grid-cols-4">
            <input required value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="Task title" className="rounded-xl border p-3 text-sm" />
            <input value={taskOwner} onChange={(e) => setTaskOwner(e.target.value)} placeholder="Assignee / team" className="rounded-xl border p-3 text-sm" />
            <input type="datetime-local" value={taskDue} onChange={(e) => setTaskDue(e.target.value)} className="rounded-xl border p-3 text-sm" />
            <button disabled={busy} className="rounded-xl bg-[#0B2633] p-3 text-sm font-bold text-white disabled:opacity-50">Add task</button>
          </form>
          {tasks.map((task) => <div key={task.id} className="flex flex-col gap-3 rounded-2xl bg-white p-5 ring-1 ring-black/[0.06] sm:flex-row sm:items-center sm:justify-between"><div><p className="font-bold text-[#0B2633]">{task.title}</p><p className="mt-1 text-xs text-black/45">{task.assignedTo ?? "Unassigned"} · {task.dueAt ? new Date(task.dueAt).toLocaleString() : "No due date"}</p></div><div className="flex gap-2"><select value={task.status} onChange={(e) => void updateTaskStatus(task, e.target.value)} className="rounded-xl border p-2 text-sm"><option>TODO</option><option>IN_PROGRESS</option><option>BLOCKED</option><option>COMPLETED</option><option>CANCELLED</option></select><button type="button" onClick={() => void deleteTask(task.id)} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700">Delete</button></div></div>)}
        </section>
      ) : null}

      {view === "logistics" && eventId ? (
        <section className="space-y-4">
          <form onSubmit={addLogistics} className="grid gap-3 rounded-3xl bg-white p-6 ring-1 ring-black/[0.06] md:grid-cols-4">
            <select value={logCategory} onChange={(e) => setLogCategory(e.target.value)} className="rounded-xl border p-3 text-sm"><option>Venue</option><option>Equipment</option><option>Transport</option><option>Refreshments</option><option>Security</option><option>Personnel</option><option>Other</option></select>
            <input required value={logTitle} onChange={(e) => setLogTitle(e.target.value)} placeholder="Requirement" className="rounded-xl border p-3 text-sm" />
            <input value={logOwner} onChange={(e) => setLogOwner(e.target.value)} placeholder="Responsible person/team" className="rounded-xl border p-3 text-sm" />
            <button disabled={busy} className="rounded-xl bg-[#0B2633] p-3 text-sm font-bold text-white">Add requirement</button>
          </form>
          <div className="grid gap-3 md:grid-cols-2">{logistics.map((item) => <div key={item.id} className="rounded-2xl bg-white p-5 ring-1 ring-black/[0.06]"><p className="text-xs font-black uppercase text-[#168DB8]">{item.category}</p><h3 className="mt-2 font-bold text-[#0B2633]">{item.title}</h3><p className="mt-1 text-xs text-black/45">{item.owner ?? "Unassigned"} · {item.status}</p><div className="mt-3 flex gap-2"><select value={item.status} onChange={async (e) => { try { await request(`/events/${eventId}/logistics/${item.id}`, "PATCH", { status: e.target.value }); await loadSelected(); } catch (err) { setError(err instanceof Error ? err.message : "Update failed."); } }} className="rounded-lg border p-2 text-xs"><option>PENDING</option><option>IN_PROGRESS</option><option>READY</option><option>COMPLETED</option><option>CANCELLED</option></select><button type="button" onClick={() => void deleteLogistics(item.id)} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700">Delete</button></div></div>)}</div>
        </section>
      ) : null}

      {view === "documents" && eventId ? (
        <section className="space-y-4">
          <div className="rounded-3xl border border-cyan-200 bg-cyan-50 p-6"><h2 className="font-black text-cyan-950">Protected document handling</h2><p className="mt-1 text-sm text-cyan-900">New uploads are placed in private quarantine and scanned by ClamAV before they are approved and listed. Downloads are re-scanned before a short-lived private URL is issued. If the scanner is not configured or is unavailable, the backend rejects the operation rather than exposing an unscanned file.</p><input type="file" onChange={(e) => void uploadDocument(e)} disabled={busy} className="mt-4 block w-full text-sm disabled:opacity-50" /></div>
          <div className="space-y-2">{documents.map((doc) => <div key={doc.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-5 ring-1 ring-black/[0.06]"><div><p className="font-bold text-[#0B2633]">{doc.name}</p><p className="text-xs text-black/45">{doc.mimeType} · {(doc.sizeBytes / 1024 / 1024).toFixed(2)} MB · {doc.visibility}</p></div><div className="flex gap-2"><button type="button" disabled={busy} onClick={() => void downloadDocument(doc.id)} className="rounded-xl bg-[#0B2633] px-4 py-2 text-xs font-bold text-white disabled:opacity-40">Download (scan first)</button><button type="button" disabled={busy} onClick={() => void deleteDocument(doc.id)} className="rounded-xl border border-red-200 px-4 py-2 text-xs font-bold text-red-700 disabled:opacity-40">Delete</button></div></div>)}</div>
        </section>
      ) : null}

      {view === "reports" && eventId ? (
        <section className="rounded-3xl bg-white p-6 ring-1 ring-black/[0.06]">
          <h2 className="text-xl font-black text-[#0B2633]">Event performance</h2>
          {report ? <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{["registrations", "cancelledRegistrations", "attendance", "attendanceRate", "certificatesIssued"].map((key) => <div key={key} className="rounded-xl bg-[#F8FBFC] p-4"><p className="text-xs font-bold uppercase text-black/40">{key.replace(/[A-Z]/g, (c) => " " + c)}</p><p className="mt-2 text-2xl font-black text-[#0B2633]">{String(report[key] ?? 0)}{key === "attendanceRate" ? "%" : ""}</p></div>)}</div> : <p className="mt-3 text-sm text-black/50">No report data available.</p>}
          {report?.tasksByStatus ? <pre className="mt-5 overflow-auto rounded-xl bg-[#F8FBFC] p-4 text-xs">{JSON.stringify(report.tasksByStatus, null, 2)}</pre> : null}
        </section>
      ) : null}

      {view === "certificates" && eventId ? (
        <section className="space-y-4">
          <form onSubmit={issueCertificate} className="grid gap-3 rounded-3xl bg-white p-6 ring-1 ring-black/[0.06] md:grid-cols-3">
            <select required value={certificateMember} onChange={(e) => setCertificateMember(e.target.value)} className="rounded-xl border p-3 text-sm"><option value="">Select verified attendee</option>{attendance.map((item) => <option key={item.memberId} value={item.memberId}>{[item.member.user?.firstName, item.member.user?.lastName].filter(Boolean).join(" ") || item.member.memberNumber} · {item.member.memberNumber}</option>)}</select>
            <input value={recipientName} onChange={(e) => setRecipientName(e.target.value)} placeholder="Certificate display name (optional)" className="rounded-xl border p-3 text-sm" />
            <button disabled={busy || !certificateMember} className="rounded-xl bg-[#0B2633] p-3 text-sm font-bold text-white">Issue certificate</button>
          </form>
          {certificates.map((certificate) => <div key={certificate.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-5 ring-1 ring-black/[0.06]"><div><p className="font-bold text-[#0B2633]">{certificate.recipientName}</p><p className="text-xs text-black/45">{certificate.certificateCode} · {certificate.revokedAt ? "Revoked" : "Valid"}</p><p className="text-xs text-black/45">Verification: /public/event-certificates/{certificate.certificateCode}/verify</p></div>{!certificate.revokedAt ? <button type="button" onClick={async () => { const reason = window.prompt("Reason for revoking this certificate?"); if (!reason?.trim()) return; try { await request(`/events/certificates/${certificate.id}/revoke`, "POST", { reason }); await loadSelected(); } catch (e) { setError(e instanceof Error ? e.message : "Revocation failed."); } }} className="rounded-xl border border-red-200 px-4 py-2 text-xs font-bold text-red-700">Revoke</button> : null}</div>)}
        </section>
      ) : null}
    </div>
  );
}
