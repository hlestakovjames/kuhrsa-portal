"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const sections = [
  { label: "Overview", items: [
    { label: "Dashboard", href: "/administration/content" },
    { label: "Publishing calendar", href: "/administration/content/calendar" },
    { label: "Editorial workflow", href: "/administration/content/workflow" },
  ]},
  { label: "Content", items: [
    { label: "All content", href: "/administration/content/all" },
    { label: "Portal content", href: "/administration/content/portal" },
    { label: "Shared publishing", href: "/administration/content/shared" },
    { label: "Announcements", href: "/administration/content/announcements" },
    { label: "News", href: "/administration/content/news" },
    { label: "Articles & blog", href: "/administration/content/articles" },
    { label: "Website pages", href: "/administration/content/pages" },
    { label: "Homepage sections", href: "/administration/content/homepage" },
  ]},
  { label: "Presentation", items: [
    { label: "Media library", href: "/administration/content/media" },
    { label: "Galleries", href: "/administration/content/gallery" },
    { label: "Banners", href: "/administration/content/banners" },
    { label: "Social content", href: "/administration/content/social" },
  ]},
  { label: "Governance", items: [
    { label: "Templates", href: "/administration/content/templates" },
    { label: "Analytics", href: "/administration/content/analytics" },
    { label: "Website settings", href: "/administration/content/settings" },
  ]},
];

export default function ContentNavigation() {
  const pathname = usePathname();

  return (
    <nav aria-label="Content management" className="rounded-2xl border border-black/[0.06] bg-white p-4 shadow-[0_4px_18px_rgba(11,38,51,0.03)]">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {sections.map(group => (
          <section key={group.label} aria-label={group.label}>
            <h2 className="mb-2 px-2 text-[10px] font-black uppercase tracking-widest text-black/35">{group.label}</h2>
            <div className="space-y-1">
              {group.items.map(item => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={"block rounded-lg px-3 py-2 text-xs font-bold transition " + (active ? "bg-[#CE26A4]/10 text-[#A91D87]" : "text-black/55 hover:bg-black/[0.04] hover:text-[#0B2633]")}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </nav>
  );
}
