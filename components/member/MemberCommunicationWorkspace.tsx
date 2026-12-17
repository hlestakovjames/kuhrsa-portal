"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getToken } from "@/lib/auth";

import MemberMessagesWorkspace from "@/components/member/MemberMessagesWorkspace";
import MemberSupportWorkspace from "@/components/member/MemberSupportWorkspace";
import MemberFeedbackWorkspace from "@/components/member/MemberFeedbackWorkspace";

type CommunicationView =
  | "overview"
  | "notifications"
  | "messages"
  | "support"
  | "feedback"
  | "preferences";

type MemberCommunicationWorkspaceProps = {
  view: CommunicationView;
};


function InfoTile({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-black/[0.06] bg-[#F8FBFC] p-4">
      <p className="text-[10px] font-black uppercase tracking-[0.14em] text-black/35">
        {label}
      </p>

      <p className="mt-2 break-words text-sm font-bold text-[#0B2633]">
        {value}
      </p>
    </div>
  );
}

function ActionLink({
  href,
  label,
}: {
  href: string;
  label: string;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center justify-between rounded-xl border border-black/[0.06] bg-white px-4 py-3 text-sm font-bold text-[#0B2633] transition hover:border-[#168DB8]/20 hover:bg-[#168DB8]/5"
    >
      {label}

      <span className="text-[#168DB8] transition-transform group-hover:translate-x-1">
        →
      </span>
    </Link>
  );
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
      <p className="text-xs font-black uppercase tracking-[0.17em] text-[#168DB8]">
        Communication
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


type MemberNotification = {
  id: string;
  type: string;
  channel: "IN_APP";
  status: string;
  subject: string | null;
  message?: string | null;
  attachments?: { id: string; fileName: string }[];
  createdAt: string;
  sentAt: string | null;
  readAt: string | null;
};

type MemberNotificationList = {
  data: MemberNotification[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

const API_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ??
  "http://localhost:3001";

async function notificationRequest<T>(
  path: string,
  method: "GET" | "PATCH" = "GET",
  body?: Record<string, boolean>,
): Promise<T> {
  const token = getToken();
  if (!token) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const message = Array.isArray(payload?.message)
      ? payload.message.join(", ")
      : payload?.message;
    throw new Error(
      typeof message === "string"
        ? message
        : response.status === 401
          ? "Your session has expired. Please sign in again."
          : `Notifications are unavailable (HTTP ${response.status}).`,
    );
  }

  return payload as T;
}

function formatNotificationDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleString("en-KE", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
}

function MemberCommunicationSummary() {
  const router = useRouter();
  const [total, setTotal] = useState<number | null>(null);
  const [unread, setUnread] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [feed, unreadResult] = await Promise.all([
        notificationRequest<MemberNotificationList>("/notifications/me?limit=1"),
        notificationRequest<{ unreadCount: number }>("/notifications/me/unread-count"),
      ]);
      setTotal(feed.pagination.total);
      setUnread(unreadResult.unreadCount);
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : "Unable to load communication activity.";
      if (/session|sign in/i.test(message)) router.replace("/login");
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  const read = total !== null && unread !== null
    ? Math.max(0, total - unread)
    : null;

  return (
    <section className="mt-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-black uppercase tracking-[0.14em] text-[#168DB8]">
          Your notification activity
        </p>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="rounded-xl border border-black/10 px-3 py-2 text-xs font-bold text-[#0B2633] hover:bg-black/[0.03] disabled:opacity-50"
        >
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </div>
      {error && (
        <p role="alert" className="mb-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {error}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <InfoTile label="Total Notifications" value={loading && total === null ? "Loading…" : total === null ? "Unavailable" : String(total)} />
        <InfoTile label="Unread Notifications" value={loading && unread === null ? "Loading…" : unread === null ? "Unavailable" : String(unread)} />
        <InfoTile label="Read Notifications" value={loading && read === null ? "Loading…" : read === null ? "Unavailable" : String(read)} />
      </div>
      <p className="mt-3 text-xs leading-5 text-black/40">
        Counts are drawn from notifications belonging to your authenticated KUHRSA account.
      </p>
    </section>
  );
}

function MemberNotificationFeed({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [notifications, setNotifications] = useState<MemberNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const limit = compact ? 3 : 100;
      const [feed, summary] = await Promise.all([
        notificationRequest<MemberNotificationList>(`/notifications/me?limit=${limit}`),
        notificationRequest<{ unreadCount: number }>("/notifications/me/unread-count"),
      ]);
      setNotifications(feed.data);
      setUnreadCount(summary.unreadCount);
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : "Unable to load notifications.";
      if (/session|sign in/i.test(message)) router.replace("/login");
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [compact, router]);

  useEffect(() => {
    void load();
  }, [load]);

  async function markAsRead(id: string) {
    setUpdating(id);
    try {
      await notificationRequest(`/notifications/me/${encodeURIComponent(id)}/read`, "PATCH");
      const now = new Date().toISOString();
      setNotifications((current) =>
        current.map((item) => item.id === id ? { ...item, readAt: now } : item),
      );
      setUnreadCount((current) => Math.max(0, current - 1));
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Unable to update notification.");
    } finally {
      setUpdating(null);
    }
  }

  async function downloadAttachment(id: string) {
    setUpdating(`attachment:${id}`);
    setError("");
    try {
      const result = await notificationRequest<{ downloadUrl: string }>(
        `/attachments/member/${encodeURIComponent(id)}/download`,
      );
      window.open(result.downloadUrl, "_blank", "noopener,noreferrer");
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : "Unable to download attachment.");
    } finally {
      setUpdating(null);
    }
  }

  async function markAllAsRead() {
    setUpdating("all");
    try {
      await notificationRequest("/notifications/me/read-all", "PATCH");
      const now = new Date().toISOString();
      setNotifications((current) => current.map((item) => ({ ...item, readAt: item.readAt ?? now })));
      setUnreadCount(0);
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Unable to update notifications.");
    } finally {
      setUpdating(null);
    }
  }

  return (
    <section className={compact ? "space-y-3" : "mt-6 space-y-3"}>
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-black/45">
            {unreadCount} unread {unreadCount === 1 ? "notification" : "notifications"}
          </p>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void markAllAsRead()}
                disabled={updating !== null}
                className="rounded-xl border border-black/10 px-3 py-2 text-xs font-bold text-[#0B2633] hover:bg-black/[0.03] disabled:opacity-50"
              >
                Mark all as read
              </button>
            )}
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading}
              className="rounded-xl border border-black/10 px-3 py-2 text-xs font-bold text-[#0B2633] hover:bg-black/[0.03] disabled:opacity-50"
            >
              Refresh
            </button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {error}
        </p>
      )}

      {loading ? (
        <p className="rounded-2xl border border-black/[0.06] bg-white p-5 text-sm text-black/45">
          Loading your notifications…
        </p>
      ) : notifications.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-black/10 bg-white p-6">
          <p className="text-sm font-bold text-[#0B2633]">No in-app notifications yet.</p>
          <p className="mt-1 text-xs leading-5 text-black/45">
            Important updates sent to your KUHRSA portal will appear here.
          </p>
        </div>
      ) : (
        notifications.map((notification) => (
          <article
            key={notification.id}
            className={`rounded-2xl border bg-white p-5 shadow-[0_8px_30px_rgba(11,38,51,0.04)] ${notification.readAt ? "border-black/[0.06]" : "border-[#168DB8]/25"}`}
          >
            <div className="flex items-start gap-4">
              <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#168DB8]/10 text-[#168DB8]">
                <span className="text-sm font-black">!</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-sm font-black text-[#0B2633]">
                      {notification.subject || notification.type.replace(/_/g, " ")}
                    </p>
                    <p className="mt-1 text-[10px] font-black uppercase tracking-[0.1em] text-[#168DB8]">
                      {notification.type.replace(/_/g, " ")}
                    </p>
                    {notification.message && (
                      <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-black/60">
                        {notification.message}
                      </p>
                    )}
                    {!!notification.attachments?.length && (
                      <div className="mt-4 space-y-2">
                        <p className="text-[10px] font-black uppercase tracking-[0.12em] text-black/40">Attachments</p>
                        {notification.attachments.map((file) => (
                          <button
                            key={file.id}
                            type="button"
                            onClick={() => void downloadAttachment(file.id)}
                            disabled={updating !== null}
                            className="flex max-w-full items-center gap-2 rounded-xl border border-black/[0.08] px-3 py-2 text-left text-xs font-bold text-[#168DB8] hover:bg-[#168DB8]/5 disabled:opacity-50"
                          >
                            <span aria-hidden="true">↧</span>
                            <span className="truncate">{file.fileName}</span>
                            <span className="text-[10px] text-black/35">Download</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <p className="text-[10px] font-bold text-black/30">
                    {formatNotificationDate(notification.createdAt)}
                  </p>
                </div>
              </div>
              {!notification.readAt && (
                <button
                  type="button"
                  onClick={() => void markAsRead(notification.id)}
                  disabled={updating !== null}
                  className="shrink-0 rounded-lg px-3 py-2 text-[11px] font-black text-[#168DB8] hover:bg-[#168DB8]/5 disabled:opacity-50"
                >
                  {updating === notification.id ? "Saving…" : "Mark read"}
                </button>
              )}
              {notification.readAt && (
                <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-black/15" />
              )}
            </div>
          </article>
        ))
      )}

      {compact && notifications.length > 0 && (
        <Link
          href="/dashboard/communication/notifications"
          className="inline-flex text-xs font-black text-[#168DB8] hover:underline"
        >
          View all notifications
        </Link>
      )}
    </section>
  );
}


type NotificationPreferenceKey =
  | "portalEnabled"
  | "emailEnabled"
  | "membershipReminders"
  | "eventReminders"
  | "financeNotifications"
  | "announcements"
  | "activityNotifications";

type NotificationPreferences = Record<NotificationPreferenceKey, boolean>;

const preferenceGroups: {
  title: string;
  description: string;
  key: NotificationPreferenceKey;
}[] = [
  { title: "Portal Notifications", description: "Show eligible updates inside your member portal.", key: "portalEnabled" },
  { title: "Email", description: "Receive eligible optional updates by email.", key: "emailEnabled" },
  { title: "Membership Reminders", description: "Receive membership and renewal reminders.", key: "membershipReminders" },
  { title: "Event Reminders", description: "Receive reminders and updates for registered events.", key: "eventReminders" },
  { title: "Finance Notifications", description: "Receive optional finance-related notices. Payment confirmations remain mandatory.", key: "financeNotifications" },
  { title: "Announcements", description: "Receive optional KUHRSA announcements.", key: "announcements" },
  { title: "Activity Notifications", description: "Receive optional updates about KUHRSA activities.", key: "activityNotifications" },
];

function NotificationPreferencesWorkspace() {
  const router = useRouter();
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<NotificationPreferenceKey | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await notificationRequest<NotificationPreferences>(
        "/notifications/me/preferences",
      );
      setPreferences(result);
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : "Unable to load your notification preferences.";
      if (/session|sign in/i.test(message)) router.replace("/login");
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  async function updatePreference(key: NotificationPreferenceKey) {
    if (!preferences || saving) return;
    const nextValue = !preferences[key];
    setSaving(key);
    setError("");
    try {
      const updated = await notificationRequest<NotificationPreferences>(
        "/notifications/me/preferences",
        "PATCH",
        { [key]: nextValue },
      );
      setPreferences(updated);
    } catch (updateError) {
      const message = updateError instanceof Error ? updateError.message : "Unable to save your notification preference.";
      if (/session|sign in/i.test(message)) router.replace("/login");
      setError(message);
    } finally {
      setSaving(null);
    }
  }

  return (
    <section className="mt-6 rounded-2xl border border-black/[0.06] bg-white p-6 shadow-[0_8px_30px_rgba(11,38,51,0.04)] sm:p-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-black text-[#0B2633]">Delivery and topic preferences</p>
          <p className="mt-1 text-xs leading-5 text-black/45">Changes are saved to your authenticated member account.</p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading || saving !== null}
          className="rounded-xl border border-black/10 px-3 py-2 text-xs font-bold text-[#0B2633] hover:bg-black/[0.03] disabled:opacity-50"
        >
          Refresh
        </button>
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{error}</p>
      )}

      {loading && !preferences ? (
        <p className="rounded-xl bg-[#F8FBFC] p-4 text-sm text-black/45">Loading your saved preferences…</p>
      ) : preferences ? (
        <div className="space-y-1">
          {preferenceGroups.map((item) => (
            <PreferenceRow
              key={item.key}
              label={item.title}
              description={item.description}
              enabled={preferences[item.key]}
              disabled={saving !== null}
              onToggle={() => void updatePreference(item.key)}
            />
          ))}
        </div>
      ) : (
        <p className="rounded-xl bg-[#F8FBFC] p-4 text-sm text-black/45">Your preferences could not be loaded. Refresh to try again.</p>
      )}

      <div className="mt-6 rounded-xl bg-[#F8FBFC] p-4">
        <p className="text-xs leading-5 text-black/55">
          Account activation, security alerts and payment confirmations are essential service messages.
          These are not disabled by optional communication preferences. SMS preferences are not available.
        </p>
      </div>
      {saving && <p className="mt-3 text-xs text-[#168DB8]">Saving preference…</p>}
    </section>
  );
}

export default function MemberCommunicationWorkspace({
  view,
}: MemberCommunicationWorkspaceProps) {
  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {view === "overview" && (
        <>
          <Header
            title="Communication Overview"
            description="Manage KUHRSA notifications, messages, support requests, feedback and communication preferences."
          />

          <MemberCommunicationSummary />

          <section className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="rounded-2xl border border-black/[0.06] bg-white p-6 shadow-[0_8px_30px_rgba(11,38,51,0.04)] sm:p-8">
              <p className="text-xs font-black uppercase tracking-[0.14em] text-[#168DB8]">
                Recent Notifications
              </p>
              <div className="mt-5">
                <MemberNotificationFeed compact />
              </div>
            </div>

            <div className="rounded-2xl border border-black/[0.06] bg-white p-6 shadow-[0_8px_30px_rgba(11,38,51,0.04)] sm:p-8">
              <p className="text-xs font-black uppercase tracking-[0.14em] text-[#168DB8]">
                Communication Services
              </p>

              <div className="mt-4 space-y-2">
                <ActionLink
                  href="/dashboard/communication/notifications"
                  label="Notifications"
                />

                <ActionLink
                  href="/dashboard/communication/messages"
                  label="Messages"
                />

                <ActionLink
                  href="/dashboard/communication/support"
                  label="Support"
                />

                <ActionLink
                  href="/dashboard/communication/feedback"
                  label="Feedback"
                />

                <ActionLink
                  href="/dashboard/communication/preferences"
                  label="Notification Preferences"
                />
              </div>
            </div>
          </section>
        </>
      )}

      {view === "notifications" && (
        <>
          <Header
            title="Notifications"
            description="Review and manage in-app notifications generated for your authenticated KUHRSA account."
          />
          <MemberNotificationFeed />
        </>
      )}

      {view === "messages" && (
        <>
          <Header
            title="Messages"
            description="Start and manage private conversations with the KUHRSA team. Your conversation history stays available in your member portal."
          />
          <MemberMessagesWorkspace />
        </>
      )}

      {view === "support" && (
        <>
          <Header
            title="Support"
            description="Submit and track support requests relating to your KUHRSA membership and services."
          />
          <MemberSupportWorkspace />
        </>
      )}

      {view === "feedback" && (
        <>
          <Header
            title="Feedback"
            description="Share feedback about your KUHRSA member experience and review official responses."
          />
          <MemberFeedbackWorkspace />
        </>
      )}

      {view === "preferences" && (
        <>
          <Header
            title="Notification Preferences"
            description="Choose how KUHRSA sends optional updates. Essential account, security and payment confirmations remain enabled."
          />
          <NotificationPreferencesWorkspace />
        </>
      )}

    </div>
  );
}

function PreferenceRow({
  label,
  description,
  enabled,
  disabled = false,
  onToggle,
}: {
  label: string;
  description: string;
  enabled: boolean;
  disabled?: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-5 border-b border-black/[0.05] py-4 last:border-b-0">
      <div>
        <p className="text-sm font-bold text-[#0B2633]">{label}</p>
        <p className="mt-1 text-xs leading-5 text-black/40">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label={label}
        onClick={onToggle}
        disabled={disabled}
        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full p-1 transition-colors disabled:cursor-wait disabled:opacity-60 ${enabled ? "bg-[#168DB8]" : "bg-black/10"}`}
      >
        <span className={`h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${enabled ? "translate-x-5" : "translate-x-0"}`} />
      </button>
    </div>
  );
}