"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type SystemView =
  | "dashboard"
  | "super-administrators"
  | "administrators"
  | "configuration"
  | "security"
  | "database"
  | "maintenance"
  | "audit"
  | "settings"
  | "health";

type Props = {
  view: SystemView;
};

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001").replace(/\\/+$/, "");

type LivenessResponse = {
  status?: string;
  service?: string;
  environment?: string;
  timestamp?: string;
};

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
        System Administration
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

function StatusPanel({
  title,
  status,
  detail,
}: {
  title: string;
  status: string;
  detail: string;
}) {
  return (
    <section className="rounded-3xl border border-amber-200 bg-amber-50 p-6">
      <p className="text-xs font-black uppercase tracking-[0.14em] text-amber-800">
        {status}
      </p>
      <h2 className="mt-2 text-base font-black text-amber-950">{title}</h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-amber-950/75">
        {detail}
      </p>
    </section>
  );
}

function DashboardView() {
  const items = [
    {
      title: "Privileged account management",
      status: "Backend-supported; portal integration pending",
      detail: "Protected Administrator and Super Administrator appointment operations exist in the backend. This workspace is not yet connected to those APIs.",
      href: "/administration/system/super-administrators",
      link: "Review privileged account status",
    },
    {
      title: "Configuration and settings",
      status: "Not operational",
      detail: "No persisted system configuration registry or settings API is connected to this workspace.",
      href: "/administration/system/configuration",
      link: "View configuration status",
    },
    {
      title: "Security posture",
      status: "Enforcement exists; live overview unavailable",
      detail: "Authentication, session and permission enforcement exist in the backend. There is no consolidated live security-posture endpoint for this screen.",
      href: "/administration/system/security",
      link: "View security status",
    },
    {
      title: "Database and maintenance",
      status: "Operational console unavailable",
      detail: "This workspace has no live database readiness, backup telemetry, migration-status or maintenance-control integration. No synthetic status is shown.",
      href: "/administration/system/database",
      link: "View database status",
    },
    {
      title: "Audit",
      status: "Persisted audit exists; system-wide console pending",
      detail: "The backend persists audit records and the Administration Dashboard exposes organization-scoped recent activity. This screen is not a system-wide audit console.",
      href: "/administration/system/audit",
      link: "View audit status",
    },
  ];

  return (
    <div className="space-y-6">
      <Header
        title="System Dashboard"
        description="A truthful overview of system-level administration capabilities and their current integration status."
      />
      <section className="grid gap-4 xl:grid-cols-2">
        {items.map((item) => (
          <div key={item.title} className="rounded-3xl bg-white p-6 ring-1 ring-black/[0.06]">
            <p className="text-xs font-black uppercase tracking-[0.12em] text-amber-800">{item.status}</p>
            <h2 className="mt-2 text-base font-black text-[#0B2633]">{item.title}</h2>
            <p className="mt-2 text-sm leading-6 text-black/55">{item.detail}</p>
            <Link href={item.href} className="mt-4 inline-flex text-sm font-black text-[#CE26A4]">
              {item.link} →
            </Link>
          </div>
        ))}
      </section>
      <div className="rounded-2xl border border-black/[0.06] bg-white p-5">
        <p className="text-sm font-black text-[#0B2633]">Live API liveness</p>
        <p className="mt-1 text-sm leading-6 text-black/55">
          The backend exposes a basic process-liveness endpoint. It does not establish database readiness, backup success or availability of every integrated service.
        </p>
        <Link href="/administration/system/health" className="mt-3 inline-flex text-sm font-black text-[#CE26A4]">
          Check API liveness →
        </Link>
      </div>
    </div>
  );
}

function SuperAdministratorsView() {
  return (
    <div className="space-y-6">
      <Header title="Super Administrators" description="Inspect the protected Super Administrator appointment capability." />
      <StatusPanel
        title="Appointment management is not connected to this screen"
        status="Backend-supported; portal integration pending"
        detail="The backend has a protected Super Administrator appointment path requiring its dedicated authority. This page does not yet load current assignments or perform appointments. The protected System Owner is a separate identity and is not a Super Administrator account."
      />
    </div>
  );
}

function AdministratorsView() {
  return (
    <div className="space-y-6">
      <Header title="Administrator Accounts" description="Inspect protected Administrator appointment capabilities." />
      <StatusPanel
        title="Appointment management is not connected to this screen"
        status="Backend-supported; portal integration pending"
        detail="The backend has a protected Administrator appointment path requiring its dedicated authority. This page does not yet load current assignments or perform appointments. No sample users, capacity limits or available-slot counts are presented."
      />
    </div>
  );
}

function ConfigurationView() {
  return (
    <div className="space-y-6">
      <Header title="System Configuration" description="Inspect the status of platform-level configuration management." />
      <StatusPanel
        title="No live configuration registry is connected"
        status="Not operational"
        detail="The former synthetic membership-cycle, fee, administrator-limit and audit-setting values were not read from a persisted system configuration API. They have been removed; no setting can be changed from this screen."
      />
    </div>
  );
}

function SecurityView() {
  return (
    <div className="space-y-6">
      <Header title="Security" description="Inspect the current boundary between implemented security enforcement and system-wide security monitoring." />
      <StatusPanel
        title="Security enforcement exists; consolidated posture reporting does not"
        status="Partially available"
        detail="Authentication, session handling, portal guards and permission checks are implemented in the backend. This screen has no live password-policy, session-monitoring or security-alert telemetry, so it does not report synthetic Healthy or Review states."
      />
    </div>
  );
}

function DatabaseView() {
  return (
    <div className="space-y-6">
      <Header title="Database" description="Inspect database operations and observability integration status." />
      <StatusPanel
        title="No live database operations telemetry is connected"
        status="Not operational"
        detail="The backend uses PostgreSQL and managed migrations, but this screen has no verified readiness, connection-pool, backup or migration-status API. It does not claim that a backup succeeded or that production migrations are current."
      />
    </div>
  );
}

function MaintenanceView() {
  return (
    <div className="space-y-6">
      <Header title="Maintenance" description="Inspect platform maintenance scheduling and operational controls." />
      <StatusPanel
        title="Maintenance scheduling is not implemented here"
        status="Not operational"
        detail="No persisted maintenance schedule, approval workflow, maintenance-mode control or execution history is connected. No synthetic tasks or dates are displayed."
      />
    </div>
  );
}

function AuditView() {
  return (
    <div className="space-y-6">
      <Header title="System Audit" description="Inspect audit coverage and system-wide audit-console availability." />
      <StatusPanel
        title="System-wide audit console is not connected"
        status="Partially available"
        detail="The backend persists audit records and the Administration Dashboard exposes recent records scoped to the active organization. A platform-wide audit query, filtering, export and retention-management interface is not implemented on this page."
      />
    </div>
  );
}

function SettingsView() {
  return (
    <div className="space-y-6">
      <Header title="System Settings" description="Inspect the status of platform-level settings management." />
      <StatusPanel
        title="No live system settings API is connected"
        status="Not operational"
        detail="The former Enabled/Disabled values were illustrative only. This screen does not change audit logging, session monitoring, notifications, maintenance mode, backups or security monitoring."
      />
    </div>
  );
}

function HealthView() {
  const [data, setData] = useState<LivenessResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    async function loadLiveness() {
      try {
        setLoading(true);
        setError("");
        const response = await fetch(`${API_URL}/health`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`Health endpoint returned HTTP ${response.status}.`);
        }
        const result = (await response.json()) as LivenessResponse;
        if (result.status !== "ok") {
          throw new Error("The API did not report an OK liveness status.");
        }
        setData(result);
      } catch (cause) {
        if (cause instanceof Error && cause.name === "AbortError") return;
        setError(cause instanceof Error ? cause.message : "Unable to read API liveness.");
        setData(null);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadLiveness();
    return () => controller.abort();
  }, []);

  const checkedDate = data?.timestamp ? new Date(data.timestamp) : null;
  const checkedAt =
    checkedDate && Number.isFinite(checkedDate.getTime())
      ? new Intl.DateTimeFormat("en-KE", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Africa/Nairobi",
        }).format(checkedDate)
      : null;

  return (
    <div className="space-y-6">
      <Header title="System Health" description="Read the backend's actual process-liveness response. This endpoint does not prove database readiness or the health of every dependent service." />
      <section className="rounded-3xl bg-white p-6 ring-1 ring-black/[0.06]">
        {loading ? (
          <p className="text-sm text-black/55">Checking API liveness…</p>
        ) : error ? (
          <div>
            <p className="text-xs font-black uppercase tracking-[0.14em] text-red-700">Liveness check unavailable</p>
            <p className="mt-2 text-sm leading-6 text-black/65">{error}</p>
          </div>
        ) : data ? (
          <div className="space-y-3">
            <p className="text-xs font-black uppercase tracking-[0.14em] text-emerald-700">API process responding</p>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-black/45">Service</dt>
                <dd className="mt-1 text-sm font-bold text-[#0B2633]">{data.service ?? "KUHRSA API"}</dd>
              </div>
              <div>
                <dt className="text-xs text-black/45">Environment</dt>
                <dd className="mt-1 text-sm font-bold text-[#0B2633]">{data.environment ?? "Not reported"}</dd>
              </div>
              <div>
                <dt className="text-xs text-black/45">Status</dt>
                <dd className="mt-1 text-sm font-bold text-[#0B2633]">{data.status}</dd>
              </div>
              <div>
                <dt className="text-xs text-black/45">Last checked</dt>
                <dd className="mt-1 text-sm font-bold text-[#0B2633]">{checkedAt ?? "Timestamp unavailable"}</dd>
              </div>
            </dl>
          </div>
        ) : null}
      </section>
      <p className="text-xs leading-5 text-black/45">
        A successful liveness response means the API process answered this request only. Database readiness, migrations, backups, email/SMS providers and other dependencies require separate verified health checks.
      </p>
    </div>
  );
}

export default function AdministrationSystemWorkspace({
  view,
}: Props) {
  switch (view) {
    case "super-administrators":
      return <SuperAdministratorsView />;
    case "administrators":
      return <AdministratorsView />;
    case "configuration":
      return <ConfigurationView />;
    case "security":
      return <SecurityView />;
    case "database":
      return <DatabaseView />;
    case "maintenance":
      return <MaintenanceView />;
    case "audit":
      return <AuditView />;
    case "settings":
      return <SettingsView />;
    case "health":
      return <HealthView />;
    case "dashboard":
    default:
      return <DashboardView />;
  }
}
