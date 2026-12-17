"use client";

import { useEffect, useState, type FormEvent } from "react";
import { getToken } from "@/lib/auth";
import MediaAssetPicker from "@/components/media/MediaAssetPicker";
import CmsGalleryWorkspace from "@/components/administration/CmsGalleryWorkspace";

type StudioView = "homepage" | "pages" | "media" | "gallery" | "banners" | "social" | "events" | "activities";
type Item = { id: string | number; title: string; detail: string; status: string; slug?: string };
type CmsPageSummary = { id: string; slug: string; title: string; introduction: string | null; status: "DRAFT" | "IN_REVIEW" | "CHANGES_REQUESTED" | "APPROVED" | "PUBLISHED" | "ARCHIVED"; updatedAt: string };
type CmsPageDetail = CmsPageSummary & { sections: Record<string, unknown>[]; seoTitle: string | null; seoDescription: string | null; heroImageUrl: string | null; heroImageAlt: string | null };
type CmsMediaAsset = { id: string; fileName: string; kind?: "IMAGE" | "VIDEO" | string; status: string; publicUrl: string | null; altText: string | null };
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
const PUBLIC_SITE_URL = process.env.NEXT_PUBLIC_PUBLIC_SITE_URL ?? "https://kuhrsa.nexushubgroup.co.ke";

const initial: Record<StudioView, Item[]> = {
  homepage: [
    { id: 1, title: "Hero and introduction", detail: "Primary welcome message and call to action", status: "Active draft" },
    { id: 2, title: "Featured announcements", detail: "Selected public notices and member updates", status: "Active draft" },
    { id: 3, title: "Latest news and articles", detail: "Recent editorial publications", status: "Active draft" },
    { id: 4, title: "Featured events and activities", detail: "Publicity linked to Events & Activities records", status: "Active draft" },
  ],
  pages: [
    { id: 11, title: "About KUHRSA", detail: "Existing route family: /about, history, governance, core values, mission and vision, objectives, leadership profiles and organizational structure", status: "Existing route family" },
    { id: 12, title: "Academic", detail: "Existing route family: /academic, academic updates, opportunities, resources, calendar, categories and detail routes", status: "Existing route family" },
    { id: 13, title: "Activities", detail: "Existing route family: /activities, current, featured, past, calendar, categories and activity detail routes; operational data remains in Events & Activities", status: "Existing route family" },
    { id: 14, title: "Announcements", detail: "Existing route family: /announcements, latest, important, archive, search, categories and individual notice routes", status: "Existing route family" },
    { id: 15, title: "Blog and editorial", detail: "Existing route family: /blog, article detail, archive, latest, featured, editor picks, categories, contributors, topics, series and search", status: "Existing route family" },
    { id: 16, title: "Contact", detail: "Existing route: /contact, contact details and contact information sections", status: "Existing page" },
    { id: 17, title: "Departments", detail: "Existing route family: /departments, directory, functions, contacts and individual department profiles", status: "Existing route family" },
    { id: 18, title: "Events", detail: "Existing route family: /events, upcoming, past, featured, calendar, categories and event detail routes; operational data remains in Events & Activities", status: "Existing route family" },
    { id: 19, title: "Gallery", detail: "Existing route family: /gallery, community, events, activities, categories and individual gallery collections", status: "Existing route family" },
    { id: 20, title: "Membership", detail: "Existing route family: /membership, benefits, categories, fees, renewal, requirements, support and why join", status: "Existing route family" },
    { id: 21, title: "News", detail: "Existing route family: /news, latest, featured, archive, search, categories and individual news detail routes", status: "Existing route family" },
    { id: 22, title: "Programs", detail: "Existing route family: /programs, academic, career, community, leadership and mentorship", status: "Existing route family" },
    { id: 23, title: "Resources", detail: "Existing route family: /resources, academic, guides, members, downloads, categories and search; official resource records remain owned by Resources & Documents", status: "Existing route family" },
  ],
  media: [
    { id: 21, title: "KUHRSA logo", detail: "Image · reusable identity asset · verify usage rights", status: "Illustrative asset" },
    { id: 22, title: "Association activity photograph", detail: "Image · activity coverage · add photographer credit", status: "Illustrative asset" },
  ],
  gallery: [
    { id: 31, title: "KUHRSA community", detail: "Curated community and association photographs", status: "Draft collection" },
    { id: 32, title: "Events and activities", detail: "Event-linked gallery collection", status: "Draft collection" },
  ],
  banners: [
    { id: 41, title: "Public website hero", detail: "Public website · Homepage · schedule not set", status: "Draft banner" },
    { id: 42, title: "Member Portal highlight", detail: "Member Portal · Dashboard · schedule not set", status: "Draft banner" },
  ],
  social: [
    { id: 51, title: "KUHRSA social awareness", detail: "Channel-specific campaign copy and approved creative assets", status: "Draft campaign" },
  ],
  events: [
    { id: 61, title: "Annual General Meeting publicity", detail: "Linked to an existing Events & Activities record", status: "Draft publicity" },
  ],
  activities: [
    { id: 71, title: "Community outreach publicity", detail: "Linked to an existing Events & Activities record", status: "Draft publicity" },
  ],
};

const config: Record<StudioView, { title: string; helper: string; field: string; placeholder: string; detailLabel: string; detailPlaceholder: string }> = {
  homepage: { title: "Homepage section editor", helper: "Arrange content blocks that populate the existing public homepage. This changes content order only, not the established page design.", field: "Section name", placeholder: "e.g. Featured student opportunities", detailLabel: "Section purpose / content source", detailPlaceholder: "Describe the block, its content source and any call to action." },
  pages: { title: "Website page editor", helper: "Create a structured content outline for an existing public route. The public frontend keeps its current route, layout and components.", field: "Page title", placeholder: "e.g. Our departments", detailLabel: "Page introduction", detailPlaceholder: "Write the page introduction or editorial summary." },
  media: { title: "Media asset register", helper: "Manage reusable image assets in the dedicated Media Library. Upload, metadata, publication and archival are handled by the shared media service.", field: "Asset name", placeholder: "e.g. KUHRSA leadership group photo", detailLabel: "Media reference / URL", detailPlaceholder: "Paste a stable asset reference or approved URL." },
  gallery: { title: "Gallery collection editor", helper: "Curate collections from approved media assets. Do not upload or duplicate event records here.", field: "Gallery title", placeholder: "e.g. Student engagement activities", detailLabel: "Description and media references", detailPlaceholder: "Describe the collection and list approved asset references." },
  banners: { title: "Banner and campaign editor", helper: "Prepare banner copy and destination-specific display details. Scheduling and publication are not active until the backend workflow is connected.", field: "Banner title", placeholder: "e.g. Annual General Meeting", detailLabel: "Message / call to action", detailPlaceholder: "Enter the banner message and optional call-to-action text." },
  social: { title: "Social content planner", helper: "Prepare channel-specific copy and campaign assets. This workspace does not publish to or send content through external social networks.", field: "Campaign / post title", placeholder: "e.g. KUHRSA membership awareness", detailLabel: "Post copy / campaign brief", detailPlaceholder: "Write the core message to adapt for selected social channels." },
  events: { title: "Event publicity editor", helper: "Create publicity that references an existing Events & Activities record. Event dates, registration, venue and operational status remain owned by that module.", field: "Publicity title", placeholder: "e.g. Annual General Meeting", detailLabel: "Public summary / promotional copy", detailPlaceholder: "Write the public-facing event description." },
  activities: { title: "Activity publicity editor", helper: "Create publicity that references an existing Events & Activities record. Do not create a duplicate activity or attendance record here.", field: "Publicity title", placeholder: "e.g. Community outreach programme", detailLabel: "Public summary / promotional copy", detailPlaceholder: "Write the public-facing activity description." },
};

export default function ContentManagementStudio({ view }: { view: StudioView }) {
  const [items, setItems] = useState<Item[]>(initial[view]);
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [extra, setExtra] = useState("");
  const [secondary, setSecondary] = useState("");
  const [assetType, setAssetType] = useState("Image");
  const [credit, setCredit] = useState("");
  const [rights, setRights] = useState("Permission to be confirmed");
  const [placement, setPlacement] = useState("Homepage");
  const [ctaLabel, setCtaLabel] = useState("");
  const [ctaUrl, setCtaUrl] = useState("");
  const [pageSections, setPageSections] = useState([{ heading: "", body: "", imageUrl: "", imageAlt: "" }]);
  const [heroImageUrl, setHeroImageUrl] = useState("");
  const [heroImageAlt, setHeroImageAlt] = useState("");
  const [mediaAssets, setMediaAssets] = useState<CmsMediaAsset[]>([]);
  const [linkedRecord, setLinkedRecord] = useState("");
  const [channel, setChannel] = useState("Facebook");
  const [hashtags, setHashtags] = useState("");
  const [priority, setPriority] = useState("Normal");
  const [destination, setDestination] = useState(view === "banners" ? "Public website" : "Public website");
  const [audience, setAudience] = useState("Public");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [slug, setSlug] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [notice, setNotice] = useState("");
  const [loadingPages, setLoadingPages] = useState(false);
  const [savingPage, setSavingPage] = useState(false);
  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  const [archivingPageId, setArchivingPageId] = useState<string | null>(null);
  const [previewLink, setPreviewLink] = useState<string | null>(null);
  const [previewingPageId, setPreviewingPageId] = useState<string | null>(null);
  const meta = config[view];
  if (view === "gallery") return <CmsGalleryWorkspace />;

  useEffect(() => {
    if (view !== "pages") return;
    let active = true;
    const token = getToken();
    if (!token) {
      setItems([]);
      setNotice("Your session is unavailable. Sign in again to manage website pages.");
      return () => { active = false; };
    }
    setItems([]);
    setLoadingPages(true);
    setNotice("");
    fetch(`${API_URL}/cms/pages`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    })
      .then(async response => {
        const data = await response.json().catch(() => null);
        if (!response.ok) throw new Error(data?.message || "Unable to load website pages.");
        if (!Array.isArray(data)) throw new Error("The CMS returned an unexpected page-list response.");
        return data as CmsPageSummary[];
      })
      .then(pages => {
        if (active) setItems(pages.map(page => ({
          id: page.id,
          title: page.title,
          detail: `${page.introduction || "No introduction yet"} · Route: /${page.slug}`,
          status: page.status,
          slug: page.slug,
        })));
      })
      .catch(error => {
        if (active) {
          setItems([]);
          setNotice(error instanceof Error ? error.message : "Unable to load website pages.");
        }
      })
      .finally(() => { if (active) setLoadingPages(false); });
    return () => { active = false; };
  }, [view]);

  useEffect(() => {
    if (!["pages", "banners", "social", "events", "activities"].includes(view)) return;
    const token = getToken();
    if (!token) return;
    let active = true;
    fetch(API_URL + "/cms/media?status=PUBLISHED&kind=IMAGE&page=1&pageSize=60", { headers: { Authorization: "Bearer " + token }, cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error("Unable to load published media assets.");
        const data = await response.json();
        const rows = Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : null;
        if (!rows) throw new Error("The media service returned an unexpected response.");
        return rows as CmsMediaAsset[];
      })
      .then(data => { if (active) setMediaAssets(data.filter(asset => asset.status === "PUBLISHED" && (asset.kind === undefined || asset.kind === "IMAGE") && !!asset.publicUrl)); })
      .catch(() => { if (active) setMediaAssets([]); });
    return () => { active = false; };
  }, [view]);

  const addItem = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim() || !detail.trim()) return;
    if (view === "pages") {
      const token = getToken();
      if (!token) {
        setNotice("Your session is unavailable. Sign in again before saving.");
        return;
      }
      const normalizedSlug = slug.trim().replace(/^\/+|\/+$/g, "").toLowerCase();
      if (!normalizedSlug) {
        setNotice("Enter the existing page route as a lowercase slug.");
        return;
      }
      const sections = pageSections
        .filter(section => section.heading.trim() || section.body.trim() || section.imageUrl)
        .map(section => ({
          type: "section",
          heading: section.heading.trim(),
          body: section.body.trim(),
          ...(section.imageUrl ? { imageUrl: section.imageUrl, imageAlt: section.imageAlt.trim() } : {}),
        }));
      setSavingPage(true);
      setNotice("");
      try {
        const response = await fetch(editingPageId ? `${API_URL}/cms/pages/${editingPageId}` : `${API_URL}/cms/pages`, {
          method: editingPageId ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            slug: normalizedSlug,
            title: title.trim(),
            introduction: detail.trim(),
            sections,
            seoTitle: seoTitle.trim() || undefined,
            seoDescription: seoDescription.trim() || undefined,
            heroImageUrl: heroImageUrl || undefined,
            heroImageAlt: heroImageAlt.trim() || undefined,
            ...(editingPageId ? { changeNote: "Updated from Content Management Studio" } : {}),
          }),
        });
        const data = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(Array.isArray(data?.message) ? data.message.join(", ") : data?.message || "Unable to save the page draft.");
        }
        const page = data as CmsPageSummary;
        const savedItem: Item = {
          id: page.id,
          title: page.title,
          detail: `${page.introduction || "No introduction yet"} · Route: /${page.slug}`,
          status: page.status,
          slug: page.slug,
        };
        setItems(current => editingPageId
          ? current.map(item => item.id === page.id ? savedItem : item)
          : [savedItem, ...current]);
        setTitle("");
        setDetail("");
        setSlug("");
        setSeoTitle("");
        setSeoDescription("");
        setPageSections([{ heading: "", body: "", imageUrl: "", imageAlt: "" }]);
        setHeroImageUrl(""); setHeroImageAlt("");
        setEditingPageId(null);
        setNotice(editingPageId ? "Page changes saved. The page remains unpublished." : "Page draft saved. It is not published.");
      } catch (error) {
        setNotice(error instanceof Error ? error.message : "Unable to save the page draft.");
      } finally {
        setSavingPage(false);
      }
      return;
    }
    let description = detail.trim();
    if (view === "media") description += ` · Type: ${assetType} · Alt text: ${extra.trim() || "not set"} · Credit: ${credit.trim() || "not set"} · Rights: ${rights}`;
    if (view === "gallery") description += ` · Assets: ${extra.trim() || "not selected"} · Cover: ${secondary.trim() || "not selected"}`;
    if (view === "banners") description += ` · ${destination} · ${audience} · Placement: ${placement} · CTA: ${ctaLabel.trim() || "none"} (${ctaUrl.trim() || "no URL"}) · Media: ${secondary.trim() || "not selected"} · ${start || "no start"} to ${end || "no end"}`;
    if (view === "social") description += ` · Channel: ${channel} · Hashtags: ${hashtags.trim() || "none"} · Asset: ${secondary.trim() || "not selected"} · Planned date: ${start || "not set"}`;
    if (view === "events" || view === "activities") description += ` · Linked operational record: ${linkedRecord.trim()} · Destination: ${destination} · Audience: ${audience} · Priority: ${priority} · Media: ${secondary.trim() || "not selected"}`;
    setItems(current => [{ id: Date.now(), title: title.trim(), detail: description, status: "Local draft" }, ...current]);
    setTitle(""); setDetail(""); setExtra(""); setSecondary(""); setSlug(""); setSeoTitle(""); setSeoDescription(""); setStart(""); setEnd(""); setCredit(""); setCtaLabel(""); setCtaUrl(""); setPageSections([{ heading: "", body: "", imageUrl: "", imageAlt: "" }]); setHeroImageUrl(""); setHeroImageAlt(""); setLinkedRecord(""); setHashtags("");
    setNotice("Added to this temporary preview only. Nothing has been saved to the KUHRSA backend.");
  };

  const editPage = async (id: string) => {
    const token = getToken();
    if (!token) { setNotice("Your session is unavailable. Sign in again to edit pages."); return; }
    setNotice("");
    try {
      const response = await fetch(`${API_URL}/cms/pages/${id}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.message || "Unable to load the selected page.");
      const page = data as CmsPageDetail;
      setEditingPageId(page.id);
      setTitle(page.title);
      setDetail(page.introduction || "");
      setSlug(page.slug);
      setSeoTitle(page.seoTitle || "");
      setSeoDescription(page.seoDescription || "");
      setHeroImageUrl(page.heroImageUrl || "");
      setHeroImageAlt(page.heroImageAlt || "");
      const sections = Array.isArray(page.sections) ? page.sections.map(section => ({
        heading: typeof section.heading === "string" ? section.heading : "",
        body: typeof section.body === "string" ? section.body : "",
        imageUrl: typeof section.imageUrl === "string" ? section.imageUrl : "",
        imageAlt: typeof section.imageAlt === "string" ? section.imageAlt : "",
      })) : [];
      setPageSections(sections.length ? sections : [{ heading: "", body: "", imageUrl: "", imageAlt: "" }]);
      setNotice(`Editing /${page.slug}. Save changes to create a new revision.`);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to load the selected page.");
    }
  };

  const archivePage = async (id: string) => {
    if (!window.confirm("Archive this page? It will remain in the register but cannot be edited.")) return;
    const token = getToken();
    if (!token) { setNotice("Your session is unavailable. Sign in again to archive pages."); return; }
    setArchivingPageId(id);
    setNotice("");
    try {
      const response = await fetch(`${API_URL}/cms/pages/${id}/archive`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.message || "Unable to archive the page.");
      setItems(current => current.map(item => item.id === id ? { ...item, status: "ARCHIVED" } : item));
      if (editingPageId === id) {
        setEditingPageId(null); setTitle(""); setDetail(""); setSlug("");
        setSeoTitle(""); setSeoDescription(""); setHeroImageUrl(""); setHeroImageAlt(""); setPageSections([{ heading: "", body: "", imageUrl: "", imageAlt: "" }]);
      }
      setNotice("Page archived in the KUHRSA backend and removed from public page delivery.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to archive the page.");
    } finally {
      setArchivingPageId(null);
    }
  };

  const runPageAction = async (id: string, action: "submit-review" | "preview-grants" | "review" | "publish", decision?: "APPROVED" | "CHANGES_REQUESTED") => {
    const token = getToken();
    if (!token) { setNotice("Your session is unavailable. Sign in again to continue."); return; }
    let body: string | undefined;
    if (action === "review") {
      const notes = window.prompt(decision === "APPROVED" ? "Optional approval note:" : "Explain the changes required:");
      if (notes === null) return;
      if (decision === "CHANGES_REQUESTED" && !notes.trim()) { setNotice("A reason is required when requesting changes."); return; }
      body = JSON.stringify({ decision, notes });
    }
    if (action === "publish" && !window.confirm("Publish the currently approved page revision?")) return;
    setNotice("");
    if (action === "preview-grants") setPreviewLink(null);
    if (action === "preview-grants") setPreviewingPageId(id);
    try {
      const response = await fetch(`${API_URL}/cms/pages/${id}/${action}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
        ...(body ? { body } : {}),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.message || "The page workflow action could not be completed.");
      if (action === "preview-grants") {
        const url = `${PUBLIC_SITE_URL}/preview/${data.token}`;
        setPreviewLink(url);
        setNotice(`Preview generated for revision ${data.revisionNumber}. It expires at ${new Date(data.expiresAt).toLocaleString()}.`);
      } else {
        setNotice(action === "submit-review" ? "Page submitted for editorial review." : action === "review" ? decision === "APPROVED" ? "Revision approved. Publishing remains a separate action." : "Changes requested. The editor must update the page and submit a new revision." : "Page published.");
      }
      const refresh = await fetch(`${API_URL}/cms/pages`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      if (refresh.ok) {
        const pages = await refresh.json() as CmsPageSummary[];
        setItems(pages.map(page => ({ id: page.id, title: page.title, detail: `${page.introduction || "No introduction yet"} · Route: /${page.slug}`, status: page.status, slug: page.slug })));
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The page workflow action failed.");
    } finally {
      if (action === "preview-grants") setPreviewingPageId(null);
    }
  };

  const cancelPageEdit = () => {
    setEditingPageId(null); setTitle(""); setDetail(""); setSlug("");
    setSeoTitle(""); setSeoDescription(""); setPageSections([{ heading: "", body: "", imageUrl: "", imageAlt: "" }]); setHeroImageUrl(""); setHeroImageAlt("");
    setNotice("Page editing cancelled.");
  };

  const move = (id: string | number, direction: -1 | 1) => setItems(current => {
    const index = current.findIndex(item => item.id === id);
    const next = index + direction;
    if (index < 0 || next < 0 || next >= current.length) return current;
    const copy = [...current]; [copy[index], copy[next]] = [copy[next], copy[index]]; return copy;
  });

  return <div className="space-y-5">
    <section className="rounded-3xl bg-white p-5 ring-1 ring-black/[0.06] sm:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"><div><h2 className="text-lg font-black text-[#0B2633]">{meta.title}</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-black/50">{meta.helper}</p></div><span className={`w-fit rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-wider ${view === "pages" ? "bg-blue-50 text-blue-800" : "bg-amber-50 text-amber-800"}`}>{view === "pages" ? "Backend-managed" : "Preview workspace"}</span></div>
      <form onSubmit={addItem} className="mt-5 grid gap-3 rounded-2xl bg-[#F8FBFC] p-4 sm:grid-cols-2">
        <label className="sm:col-span-2"><span className="mb-1 block text-xs font-bold text-black/60">{meta.field}</span><input required value={title} onChange={e=>setTitle(e.target.value)} placeholder={meta.placeholder} className="w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm outline-none focus:border-[#CE26A4]"/></label>
        <label className="sm:col-span-2"><span className="mb-1 block text-xs font-bold text-black/60">{meta.detailLabel}</span><textarea required value={detail} onChange={e=>setDetail(e.target.value)} rows={3} placeholder={meta.detailPlaceholder} className="w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm outline-none focus:border-[#CE26A4]"/></label>
        {view === "pages" && <>
          <label><span className="mb-1 block text-xs font-bold text-black/60">Existing route / slug</span><input value={slug} onChange={e=>setSlug(e.target.value)} placeholder="about-kuhrsa" required className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"/></label>
          {slug.trim() && <div className="sm:col-span-2 rounded-xl border border-[#168DB8]/20 bg-[#F4FAFC] p-3"><p className="text-[10px] font-black uppercase tracking-wider text-[#168DB8]">Public destination · Website page</p><p className="mt-2 break-all font-mono text-sm font-semibold text-[#0B2633]">{PUBLIC_SITE_URL.replace(/\/+$/, "") + "/" + encodeURIComponent(slug.trim())}</p><p className="mt-1 text-xs text-black/50">This route becomes publicly available after the page is approved and published.</p></div>}
          <label><span className="mb-1 block text-xs font-bold text-black/60">SEO title</span><input value={seoTitle} onChange={e=>setSeoTitle(e.target.value)} className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"/></label>
          <label className="sm:col-span-2"><span className="mb-1 block text-xs font-bold text-black/60">SEO description</span><textarea value={seoDescription} onChange={e=>setSeoDescription(e.target.value)} rows={2} className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"/></label>
          <MediaAssetPicker assets={mediaAssets} value={heroImageUrl} onChange={url=>{setHeroImageUrl(url);setHeroImageAlt(mediaAssets.find(asset=>asset.publicUrl===url)?.altText || "");}} label="Hero image" placeholder="Use the existing default hero image"/>
          <label><span className="mb-1 block text-xs font-bold text-black/60">Hero image alternative text</span><input value={heroImageAlt} onChange={e=>setHeroImageAlt(e.target.value)} placeholder="Describe the hero image" className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"/></label>
          <div className="sm:col-span-2 rounded-xl border bg-white p-3"><div className="mb-3 flex items-center justify-between"><span className="text-xs font-black">Structured page sections</span><button type="button" onClick={()=>setPageSections(current=>[...current,{heading:"",body:"",imageUrl:"",imageAlt:""}])} className="text-xs font-black text-[#CE26A4]">+ Add section</button></div><div className="space-y-3">{pageSections.map((section,index)=><div key={index} className="rounded-lg bg-[#F8FBFC] p-3"><div className="mb-2 flex items-center justify-between"><span className="text-[10px] font-bold uppercase text-black/40">Section {index+1}</span>{pageSections.length>1 && <button type="button" onClick={()=>setPageSections(current=>current.filter((_,i)=>i!==index))} className="text-[10px] font-bold text-rose-600">Remove</button>}</div><input value={section.heading} onChange={e=>setPageSections(current=>current.map((item,i)=>i===index?{...item,heading:e.target.value}:item))} placeholder="Section heading" className="mb-2 w-full rounded-lg border px-3 py-2 text-sm"/><textarea value={section.body} onChange={e=>setPageSections(current=>current.map((item,i)=>i===index?{...item,body:e.target.value}:item))} rows={3} placeholder="Section content" className="mb-2 w-full rounded-lg border px-3 py-2 text-sm"/><MediaAssetPicker assets={mediaAssets} value={section.imageUrl} onChange={url=>setPageSections(current=>current.map((item,i)=>i===index?{...item,imageUrl:url,imageAlt:url?(mediaAssets.find(asset=>asset.publicUrl===url)?.altText || item.imageAlt):""}:item))} label="Section image" placeholder="No section image"/>{section.imageUrl && <input value={section.imageAlt} onChange={e=>setPageSections(current=>current.map((item,i)=>i===index?{...item,imageAlt:e.target.value}:item))} placeholder="Image alternative text" className="w-full rounded-lg border px-3 py-2 text-sm"/>}</div>)}</div><p className="mt-2 text-[11px] text-black/40">Only published media assets are selectable. Upload and publish images in the Media Library first.</p></div>
        </>}
        {view === "media" && <>
          <label><span className="mb-1 block text-xs font-bold text-black/60">Asset type</span><select value={assetType} onChange={e=>setAssetType(e.target.value)} className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"><option>Image</option><option>Video</option><option>Audio</option><option>Document</option><option>Graphic</option></select></label>
          <label><span className="mb-1 block text-xs font-bold text-black/60">Photographer / source credit</span><input value={credit} onChange={e=>setCredit(e.target.value)} className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"/></label>
          <label><span className="mb-1 block text-xs font-bold text-black/60">Usage rights</span><select value={rights} onChange={e=>setRights(e.target.value)} className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"><option>Permission to be confirmed</option><option>KUHRSA-owned</option><option>Licensed for publication</option><option>Creative Commons - verify terms</option><option>Restricted / internal only</option></select></label>
          <label><span className="mb-1 block text-xs font-bold text-black/60">Alternative text</span><input value={extra} onChange={e=>setExtra(e.target.value)} placeholder="Describe the image for accessibility" className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"/></label>
        </>}
        {view === "gallery" && <>
          <MediaAssetPicker assets={mediaAssets} value={extra} onChange={setExtra} label="Featured gallery image" placeholder="Select a published gallery image"/>
          <MediaAssetPicker assets={mediaAssets} value={secondary} onChange={setSecondary} label="Gallery cover image" placeholder="Select a published cover image"/>
        </>}
        {view === "social" && <>
          <label><span className="mb-1 block text-xs font-bold text-black/60">Primary channel</span><select value={channel} onChange={e=>setChannel(e.target.value)} className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"><option>Facebook</option><option>Instagram</option><option>LinkedIn</option><option>X</option><option>TikTok</option><option>YouTube</option><option>WhatsApp Channel</option></select></label>
          <label><span className="mb-1 block text-xs font-bold text-black/60">Hashtags</span><input value={hashtags} onChange={e=>setHashtags(e.target.value)} placeholder="#KUHRSA #StudentCommunity" className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"/></label>
          <MediaAssetPicker assets={mediaAssets} value={secondary} onChange={setSecondary} label="Creative image" placeholder="Select a published creative asset"/>
          <label><span className="mb-1 block text-xs font-bold text-black/60">Planned publication date</span><input type="datetime-local" value={start} onChange={e=>setStart(e.target.value)} className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"/></label>
        </>}
        {(view === "events" || view === "activities") && <>
          <label className="sm:col-span-2"><span className="mb-1 block text-xs font-bold text-black/60">Existing Events & Activities record ID</span><input required value={linkedRecord} onChange={e=>setLinkedRecord(e.target.value)} placeholder="Paste the operational record reference" className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"/></label>
          <label><span className="mb-1 block text-xs font-bold text-black/60">Publishing destination</span><select value={destination} onChange={e=>setDestination(e.target.value)} className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"><option>Public website</option><option>Member Portal</option><option>Both destinations</option></select></label>
          <label><span className="mb-1 block text-xs font-bold text-black/60">Audience</span><select value={audience} onChange={e=>setAudience(e.target.value)} className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"><option>Public</option><option>All members</option><option>Active members</option><option>Executive team</option></select></label>
          <label><span className="mb-1 block text-xs font-bold text-black/60">Publicity priority</span><select value={priority} onChange={e=>setPriority(e.target.value)} className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"><option>Normal</option><option>Featured</option><option>Urgent</option></select></label>
          <MediaAssetPicker assets={mediaAssets} value={secondary} onChange={setSecondary} label="Cover image" placeholder="Select a published cover image"/>
        </>}
        {view === "banners" && <>
          <label><span className="mb-1 block text-xs font-bold text-black/60">Destination</span><select value={destination} onChange={e=>setDestination(e.target.value)} className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"><option>Public website</option><option>Member Portal</option><option>Both destinations</option></select></label>
          <label><span className="mb-1 block text-xs font-bold text-black/60">Audience</span><select value={audience} onChange={e=>setAudience(e.target.value)} className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"><option>Public</option><option>All members</option><option>Active members</option><option>Executive team</option></select></label>
          <label><span className="mb-1 block text-xs font-bold text-black/60">Display placement</span><select value={placement} onChange={e=>setPlacement(e.target.value)} className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"><option>Homepage</option><option>Portal dashboard</option><option>Page section</option><option>News highlight</option></select></label>
          <MediaAssetPicker assets={mediaAssets} value={secondary} onChange={setSecondary} label="Banner image" placeholder="Select a published banner image"/>
          <label><span className="mb-1 block text-xs font-bold text-black/60">Call-to-action label</span><input value={ctaLabel} onChange={e=>setCtaLabel(e.target.value)} className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"/></label>
          <label><span className="mb-1 block text-xs font-bold text-black/60">Call-to-action URL</span><input value={ctaUrl} onChange={e=>setCtaUrl(e.target.value)} className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"/></label>
          <label><span className="mb-1 block text-xs font-bold text-black/60">Start date</span><input type="datetime-local" value={start} onChange={e=>setStart(e.target.value)} className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"/></label>
          <label><span className="mb-1 block text-xs font-bold text-black/60">End date</span><input type="datetime-local" value={end} onChange={e=>setEnd(e.target.value)} className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm"/></label>
        </>}
        <div className="sm:col-span-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"><p className="text-[11px] leading-5 text-black/40">{view === "pages" ? editingPageId ? "Preview uses the latest saved revision. Save changes first; unsaved editor changes are not included." : "Save this page first to create a revision that can be previewed." : "This action only adds a local preview record."}</p><div className="flex flex-wrap gap-2">{view === "pages" && editingPageId && <button type="button" onClick={()=>runPageAction(editingPageId,"preview-grants")} disabled={previewingPageId===editingPageId || savingPage} className="rounded-xl border border-[#168DB8] px-4 py-3 text-xs font-bold text-[#168DB8] disabled:opacity-40">{previewingPageId===editingPageId ? "Preparing preview…" : "Preview saved revision"}</button>}{view === "pages" && editingPageId && <button type="button" onClick={cancelPageEdit} className="rounded-xl border px-4 py-3 text-xs font-bold">Cancel edit</button>}<button type="submit" className="rounded-xl bg-[#0B2633] px-5 py-3 text-xs font-black text-white disabled:opacity-40" disabled={!title.trim() || !detail.trim() || savingPage}>{savingPage ? "Saving…" : view === "pages" ? editingPageId ? "Save changes" : "Save page draft" : "Add to preview"}</button></div></div>
      </form>
      {notice && <p role="status" className="mt-3 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">{notice}</p>}{previewLink && <a href={previewLink} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex rounded-xl bg-[#0B2633] px-4 py-2 text-xs font-bold text-white">Open secure public-site preview ↗</a>}
    </section>
    <section className="rounded-3xl bg-white p-5 ring-1 ring-black/[0.06] sm:p-6">
      <div className="flex items-center justify-between gap-3"><div><h2 className="text-lg font-black text-[#0B2633]">Current {view === "pages" ? "page register" : view === "homepage" ? "homepage sections" : view === "media" ? "media assets" : view === "gallery" ? "gallery collections" : view === "banners" ? "banners" : view === "social" ? "social drafts" : view === "events" ? "event publicity" : "activity publicity"}</h2><p className="mt-1 text-xs text-black/40">{view === "pages" ? "Saved page drafts from the KUHRSA backend." : "Illustrative starter entries and local additions."}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">{items.length} items</span></div>
      <div className="mt-4 space-y-3">{loadingPages ? <p className="rounded-xl bg-slate-50 p-4 text-sm text-black/50">Loading saved page drafts…</p> : view === "pages" && items.length === 0 ? <p className="rounded-xl bg-slate-50 p-4 text-sm text-black/50">No CMS-managed pages have been created yet. Existing public website pages remain unchanged.</p> : items.map((item,index)=><article key={item.id} className="flex flex-col gap-3 rounded-2xl border border-black/[0.06] p-4 sm:flex-row sm:items-start sm:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-black text-[#0B2633]">{item.title}</h3><span className="rounded-full bg-slate-100 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-slate-500">{item.status}</span></div><p className="mt-2 whitespace-pre-wrap break-words text-xs leading-5 text-black/50">{item.detail}</p></div><div className="flex shrink-0 flex-wrap items-center gap-2">{view === "pages" ? <><button type="button" onClick={()=>editPage(String(item.id))} disabled={item.status === "ARCHIVED" || archivingPageId === item.id} className="rounded-lg border px-3 py-2 text-xs font-bold disabled:opacity-40">Edit</button><button type="button" onClick={()=>runPageAction(String(item.id),"preview-grants")} disabled={item.status === "ARCHIVED" || previewingPageId===String(item.id)} className="rounded-lg border px-3 py-2 text-xs font-bold disabled:opacity-40">{previewingPageId===String(item.id) ? "Preparing…" : "Preview"}</button>{(item.status === "DRAFT" || item.status === "CHANGES_REQUESTED") && <button type="button" onClick={()=>runPageAction(String(item.id),"submit-review")} className="rounded-lg border px-3 py-2 text-xs font-bold">Submit for review</button>}{item.status === "IN_REVIEW" && <><button type="button" onClick={()=>runPageAction(String(item.id),"review","APPROVED")} className="rounded-lg border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-700">Approve</button><button type="button" onClick={()=>runPageAction(String(item.id),"review","CHANGES_REQUESTED")} className="rounded-lg border border-amber-200 px-3 py-2 text-xs font-bold text-amber-700">Request changes</button></>}{item.status === "APPROVED" && <button type="button" onClick={()=>runPageAction(String(item.id),"publish")} className="rounded-lg bg-[#168DB8] px-3 py-2 text-xs font-bold text-white">Publish</button>}<button type="button" onClick={()=>archivePage(String(item.id))} disabled={item.status === "ARCHIVED" || archivingPageId === item.id} className="rounded-lg border border-rose-100 px-3 py-2 text-xs font-bold text-rose-600 disabled:opacity-40">{archivingPageId === item.id ? "Archiving…" : item.status === "ARCHIVED" ? "Archived" : "Archive"}</button></> : <><button type="button" onClick={()=>move(item.id,-1)} disabled={index===0} aria-label={`Move ${item.title} up`} className="rounded-lg border px-3 py-2 text-xs font-bold disabled:opacity-30">↑</button><button type="button" onClick={()=>move(item.id,1)} disabled={index===items.length-1} aria-label={`Move ${item.title} down`} className="rounded-lg border px-3 py-2 text-xs font-bold disabled:opacity-30">↓</button><button type="button" onClick={()=>setItems(current=>current.filter(entry=>entry.id!==item.id))} aria-label={`Remove ${item.title} from preview`} className="rounded-lg border border-rose-100 px-3 py-2 text-xs font-bold text-rose-600">Remove</button></>}</div></article>)}</div>
    </section>
  </div>;
}
