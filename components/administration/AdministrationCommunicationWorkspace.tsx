"use client";

import OrganizationMessagesWorkspace from "@/components/administration/OrganizationMessagesWorkspace";
import OrganizationSupportWorkspace from "@/components/administration/OrganizationSupportWorkspace";
import OrganizationFeedbackWorkspace from "@/components/administration/OrganizationFeedbackWorkspace";
import LiveCommunicationDashboard from "@/components/administration/LiveCommunicationDashboard";
import NotificationsWorkspace from "@/components/notifications/NotificationsWorkspace";
import CommunicationActivityWorkspace from "@/components/administration/CommunicationActivityWorkspace";

import Link from "next/link";

type CommunicationView =
  | "dashboard"
  | "notifications"
  | "messages"
  | "support"
  | "feedback"
  | "members"
  | "email"
  | "sms"
  | "templates"
  | "campaigns"
  | "history";

type Props = {
  view: CommunicationView;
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

function DashboardView() {
  return <LiveCommunicationDashboard />;
}

function NotificationsView() {
  return <NotificationsWorkspace />;
}

function MessagesView() {
  return <OrganizationMessagesWorkspace />;
}

function SupportView() {
  return (
    <div className="space-y-6">
      <Header title="Support Cases" description="Review member requests, respond in context and track resolution across KUHRSA." />
      <OrganizationSupportWorkspace />
    </div>
  );
}

function FeedbackView() {
  return (
    <div className="space-y-6">
      <Header title="Member Feedback" description="Review member feedback, track its status and provide official responses." />
      <OrganizationFeedbackWorkspace />
    </div>
  );
}

function MembersView() {
  return <CommunicationActivityWorkspace channel={null} title="Member Communication Activity" description="Review actual member-facing notifications and delivery outcomes recorded by the central communication service. Campaign creation, audience targeting and scheduling are not yet available here." />;
}

function EmailView() {
  return <CommunicationActivityWorkspace channel="EMAIL" title="Email Delivery Activity" description="Review email notifications sent through the central email service, including recorded delivery outcomes and failures. This view does not create or send campaigns." />;
}

function SmsView() {
  return (
    <div className="space-y-4">
      <Header title="SMS" description="Review historical SMS notification records only. SMS sending remains deferred and no SMS will be dispatched from this workspace." />
      <CommunicationActivityWorkspace channel="SMS" title="Stored SMS Records" description="These are historical records already stored in KUHRSA. Their presence does not mean SMS sending is currently enabled." />
    </div>
  );
}

function TemplatesView() {
  return (
    <div className="space-y-6">
      <Header title="Templates" description="Communication templates are currently managed within the central notification service. A persistent, editable template catalogue is not yet implemented." />
      <section className="rounded-3xl border border-dashed border-black/15 bg-white p-6">
        <p className="text-sm font-black text-[#0B2633]">Template management is not yet available</p>
        <p className="mt-2 text-sm leading-6 text-black/50">Existing transactional email templates continue to be used by their respective workflows. This screen will become the controlled template catalogue once template records, versioning, preview and approval workflows are implemented.</p>
      </section>
    </div>
  );
}

function CampaignsView() {
  return (
    <div className="space-y-6">
      <Header title="Campaigns" description="Plan and coordinate approved member announcements and communications." />
      <section className="rounded-3xl border border-dashed border-black/15 bg-white p-6">
        <p className="text-sm font-black text-[#0B2633]">Campaign management is not yet available</p>
        <p className="mt-2 text-sm leading-6 text-black/50">No campaign records are currently stored. Audience selection, draft creation, approval, scheduling and campaign dispatch will be implemented as a dedicated workflow using the central notification service. No sample campaigns or fabricated performance figures are displayed.</p>
      </section>
    </div>
  );
}

function HistoryView() {
  return <CommunicationActivityWorkspace channel={null} title="Communication History" description="Search the persisted notification history across email, in-app and previously stored SMS records." />;
}

export default function AdministrationCommunicationWorkspace({
  view,
}: Props) {
  switch (view) {
    case "notifications":
      return <NotificationsView />;

    case "messages":
      return <MessagesView />;

    case "support":
      return <SupportView />;

    case "feedback":
      return <FeedbackView />;

    case "members":
      return <MembersView />;

    case "email":
      return <EmailView />;

    case "sms":
      return <SmsView />;

    case "templates":
      return <TemplatesView />;

    case "campaigns":
      return <CampaignsView />;

    case "history":
      return <HistoryView />;

    case "dashboard":
    default:
      return <DashboardView />;
  }
}
