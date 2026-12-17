"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { getToken } from "@/lib/auth";
import MediaAssetPicker from "@/components/media/MediaAssetPicker";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
const PUBLIC_SITE_URL = process.env.NEXT_PUBLIC_PUBLIC_SITE_URL ?? "https://kuhrsa.nexushubgroup.co.ke";
type Status = "DRAFT" | "IN_REVIEW" | "CHANGES_REQUESTED" | "APPROVED" | "PUBLISHED" | "ARCHIVED";
type TaxonomyType = "CATEGORY" | "TOPIC" | "SERIES" | "CONTRIBUTOR" | "TAG";
type Taxonomy = { id: string; type: TaxonomyType; name: string; slug: string; description?: string | null };
type Block = { type: "PARAGRAPH" | "HEADING" | "QUOTE" | "LIST" | "IMAGE"; heading: string; body: string; mediaRef: string; caption: string; altText: string };
type Article = {
  id: string; slug: string; title: string; subtitle: string | null; excerpt: string | null; introduction: string | null;
  body: Block[]; coverImageUrl: string | null; coverImageAlt: string | null; authorName: string; readingTime: string | null;
  featured: boolean; editorPick: boolean; seoTitle: string | null; seoDescription: string | null; status: Status;
  publishedAt: string | null; updatedAt: string; taxonomies: { taxonomy: Taxonomy }[];
};
type MediaAsset = { id: string; fileName: string; kind?: "IMAGE" | "VIDEO" | string; status: string; publicUrl: string | null; altText: string | null };
const emptyBlock = (): Block => ({ type: "PARAGRAPH", heading: "", body: "", mediaRef: "", caption: "", altText: "" });
const emptyForm = () => ({
  title: "", slug: "", subtitle: "", excerpt: "", introduction: "", authorName: "KUHRSA Editorial Team",
  readingTime: "5 min read", coverImageUrl: "", coverImageAlt: "", seoTitle: "", seoDescription: "",
  featured: false, editorPick: false, body: [emptyBlock()], taxonomyIds: [] as string[],
});

const statusLabel: Record<Status, string> = {
  DRAFT: "Draft", IN_REVIEW: "In review", CHANGES_REQUESTED: "Changes requested",
  APPROVED: "Approved", PUBLISHED: "Published", ARCHIVED: "Archived",
};
const taxonomyLabels: Record<TaxonomyType, string> = {
  CATEGORY: "Category", TOPIC: "Topic", SERIES: "Series", CONTRIBUTOR: "Contributor", TAG: "Tag",
};

export default function CmsArticlesWorkspace() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [taxonomies, setTaxonomies] = useState<Taxonomy[]>([]);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [previewLink, setPreviewLink] = useState<string | null>(null);
  const [previewDetails, setPreviewDetails] = useState<{ revisionNumber: number; expiresAt: string } | null>(null);
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [reviewNotes, setReviewNotes] = useState("");
  const [taxonomyType, setTaxonomyType] = useState<TaxonomyType>("CATEGORY");
  const [taxonomyName, setTaxonomyName] = useState("");
  const [taxonomySlug, setTaxonomySlug] = useState("");
  const [taxonomySaving, setTaxonomySaving] = useState(false);

  const request = useCallback(async (path: string, init: RequestInit = {}) => {
    const token = getToken();
    if (!token) throw new Error("Your session has expired. Sign in again to continue.");
    const response = await fetch(API_URL + path, {
      ...init,
      headers: { ...(init.body ? { "Content-Type": "application/json" } : {}), Authorization: "Bearer " + token, ...init.headers },
      cache: "no-store",
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) throw new Error(Array.isArray(data?.message) ? data.message.join(", ") : data?.message || "The request could not be completed.");
    return data;
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [articleRows, taxonomyRows, mediaRows] = await Promise.all([
        request("/cms/articles"), request("/cms/articles/taxonomies"), request("/cms/media?status=PUBLISHED&kind=IMAGE&page=1&pageSize=60"),
      ]);
      setArticles(Array.isArray(articleRows) ? articleRows : []);
      setTaxonomies(Array.isArray(taxonomyRows) ? taxonomyRows : []);
      const mediaItems = Array.isArray(mediaRows) ? mediaRows : Array.isArray(mediaRows?.items) ? mediaRows.items : [];
      setMedia(mediaItems.filter((asset: MediaAsset) => asset.status === "PUBLISHED" && (asset.kind === undefined || asset.kind === "IMAGE") && !!asset.publicUrl));
      setNotice("");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to load editorial content.");
    } finally { setLoading(false); }
  }, [request]);

  useEffect(() => { void refresh(); }, [refresh]);

  const startNew = () => {
    setForm(emptyForm()); setEditingId(null); setEditing(true); setNotice("");
  };

  const editArticle = async (id: string) => {
    try {
      const article = await request("/cms/articles/" + id) as Article;
      setForm({
        title: article.title, slug: article.slug, subtitle: article.subtitle || "", excerpt: article.excerpt || "",
        introduction: article.introduction || "", authorName: article.authorName, readingTime: article.readingTime || "",
        coverImageUrl: article.coverImageUrl || "", coverImageAlt: article.coverImageAlt || "",
        seoTitle: article.seoTitle || "", seoDescription: article.seoDescription || "",
        featured: article.featured, editorPick: article.editorPick,
        body: Array.isArray(article.body) && article.body.length ? article.body.map(block => ({ ...emptyBlock(), ...block })) : [emptyBlock()],
        taxonomyIds: article.taxonomies.map(item => item.taxonomy.id),
      });
      setEditingId(id); setEditing(true); setNotice("");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Unable to open this article."); }
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.title.trim() || !form.slug.trim() || !form.authorName.trim()) return;
    setSaving(true); setNotice("");
    try {
      const payload = { ...form, slug: form.slug.trim().toLowerCase(), title: form.title.trim(), authorName: form.authorName.trim(), body: form.body.filter(block => block.body.trim() || block.heading.trim() || block.mediaRef.trim()) };
      await request(editingId ? "/cms/articles/" + editingId : "/cms/articles", {
        method: editingId ? "PATCH" : "POST", body: JSON.stringify(payload),
      });
      setEditing(false); setEditingId(null); setForm(emptyForm());
      setNotice(editingId ? "Article changes saved as a new draft revision." : "Article draft created.");
      await refresh();
    } catch (error) { setNotice(error instanceof Error ? error.message : "Unable to save the article."); }
    finally { setSaving(false); }
  };

  const createPreview = async (id: string) => {
    setPreviewingId(id);
    setPreviewLink(null);
    setPreviewDetails(null);
    setNotice("");
    try {
      const grant = await request("/cms/articles/" + id + "/preview-grants", { method: "POST" }) as {
        token: string;
        revisionNumber: number;
        expiresAt: string;
      };
      if (!grant?.token || typeof grant.revisionNumber !== "number" || !grant.expiresAt) {
        throw new Error("The preview service returned an incomplete grant.");
      }
      setPreviewLink(PUBLIC_SITE_URL.replace(/\/+$/, "") + "/preview/" + encodeURIComponent(grant.token));
      setPreviewDetails({ revisionNumber: grant.revisionNumber, expiresAt: grant.expiresAt });
      setNotice("Private preview generated for the latest saved article revision.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to generate the article preview.");
    } finally {
      setPreviewingId(null);
    }
  };

  const workflow = async (id: string, action: "submit-review" | "publish" | "archive" | "review", decision?: "APPROVED" | "CHANGES_REQUESTED") => {
    try {
      await request("/cms/articles/" + id + "/" + action, {
        method: "POST",
        ...(action === "review" ? { body: JSON.stringify({ decision, notes: reviewNotes }) } : {}),
      });
      setReviewNotes("");
      setNotice(action === "submit-review" ? "Article submitted for editorial review." : action === "publish" ? "Approved article published." : action === "archive" ? "Article archived." : decision === "APPROVED" ? "Article approved." : "Changes requested from the author.");
      await refresh();
    } catch (error) { setNotice(error instanceof Error ? error.message : "The editorial action could not be completed."); }
  };

  const createTaxonomy = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!taxonomyName.trim() || !taxonomySlug.trim()) return;
    setTaxonomySaving(true);
    try {
      await request("/cms/articles/taxonomies", { method: "POST", body: JSON.stringify({ type: taxonomyType, name: taxonomyName.trim(), slug: taxonomySlug.trim().toLowerCase() }) });
      setTaxonomyName(""); setTaxonomySlug(""); setNotice(taxonomyLabels[taxonomyType] + " added.");
      await refresh();
    } catch (error) { setNotice(error instanceof Error ? error.message : "Unable to create taxonomy item."); }
    finally { setTaxonomySaving(false); }
  };

  const editTaxonomy = async (item: Taxonomy) => {
    const name = window.prompt("Taxonomy name", item.name);
    if (name === null || !name.trim()) return;
    const slug = window.prompt("Taxonomy slug", item.slug);
    if (slug === null || !slug.trim()) return;
    try {
      await request("/cms/articles/taxonomies/" + item.id, { method: "PATCH", body: JSON.stringify({ name: name.trim(), slug: slug.trim().toLowerCase() }) });
      setNotice("Taxonomy item updated.");
      await refresh();
    } catch (error) { setNotice(error instanceof Error ? error.message : "Unable to update taxonomy item."); }
  };

  const removeTaxonomy = async (item: Taxonomy) => {
    if (!window.confirm("Delete the taxonomy item \"" + item.name + "\"? Items assigned to articles cannot be deleted.")) return;
    try {
      await request("/cms/articles/taxonomies/" + item.id + "/delete", { method: "POST" });
      setNotice("Taxonomy item deleted.");
      await refresh();
    } catch (error) { setNotice(error instanceof Error ? error.message : "Unable to delete taxonomy item."); }
  };

  const filtered = articles.filter(article =>
    (filter === "ALL" || article.status === filter) &&
    (article.title + " " + article.slug + " " + article.authorName + " " + article.excerpt).toLowerCase().includes(query.toLowerCase()),
  );

  const field = "w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#CE26A4]";
  const label = "mb-1.5 block text-xs font-bold text-black/60";
  const button = "rounded-xl px-4 py-2.5 text-xs font-black transition disabled:opacity-40";
  const publicBaseUrl = PUBLIC_SITE_URL.replace(/\/+$/, "");
  const publicDestination = form.slug.trim()
    ? publicBaseUrl + "/blog/" + encodeURIComponent(form.slug.trim().toLowerCase())
    : null;

  return <div className="space-y-6">
    <section className="rounded-3xl bg-white p-6 ring-1 ring-black/[0.06] sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div><p className="text-xs font-black uppercase tracking-[0.17em] text-[#CE26A4]">Editorial & Publications</p><h1 className="mt-2 text-3xl font-black tracking-tight text-[#0B2633]">Articles & Blog</h1><p className="mt-3 max-w-3xl text-sm leading-6 text-black/50">Create structured stories, organize editorial taxonomies and manage each publication through review and approval.</p></div>
        <button type="button" onClick={startNew} className="rounded-xl bg-[#0B2633] px-5 py-3 text-sm font-black text-white">+ New article</button>
      </div>
    </section>

    {notice && <div role="status" className="rounded-xl border border-black/10 bg-white px-4 py-3 text-sm text-[#0B2633]">{notice}{previewLink && previewDetails && <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"><p className="text-xs text-black/50">Saved revision {previewDetails.revisionNumber} · Expires {new Date(previewDetails.expiresAt).toLocaleString()}</p><a href={previewLink} target="_blank" rel="noopener noreferrer" className="inline-flex w-fit rounded-lg bg-[#0B2633] px-4 py-2 text-xs font-bold text-white">Open private website preview ↗</a></div>}</div>}

    {editing && <form onSubmit={save} className="space-y-5 rounded-3xl bg-white p-5 ring-1 ring-black/[0.06] sm:p-7">
      <div className="flex items-center justify-between gap-3"><div><h2 className="text-xl font-black text-[#0B2633]">{editingId ? "Edit article" : "Create article"}</h2><p className="mt-1 text-xs text-black/45">Save creates a draft revision. Publication requires editorial approval.</p></div><button type="button" onClick={() => setEditing(false)} className={button + " border border-black/10"}>Close</button></div>
      <div className="grid gap-4 md:grid-cols-2">
        <label className="md:col-span-2"><span className={label}>Article title</span><input required className={field} value={form.title} onChange={e=>setForm(v=>({...v,title:e.target.value}))}/></label>
        <label><span className={label}>URL slug</span><input required pattern="[a-z0-9]+(-[a-z0-9]+)*" className={field} value={form.slug} onChange={e=>setForm(v=>({...v,slug:e.target.value}))} placeholder="student-leadership-story"/></label>
        <label><span className={label}>Subtitle</span><input className={field} value={form.subtitle} onChange={e=>setForm(v=>({...v,subtitle:e.target.value}))}/></label>
        <label className="md:col-span-2"><span className={label}>Excerpt</span><textarea rows={2} className={field} value={form.excerpt} onChange={e=>setForm(v=>({...v,excerpt:e.target.value}))}/></label>
        <label className="md:col-span-2"><span className={label}>Introduction</span><textarea rows={3} className={field} value={form.introduction} onChange={e=>setForm(v=>({...v,introduction:e.target.value}))}/></label>
        <label><span className={label}>Author / contributor name</span><input required className={field} value={form.authorName} onChange={e=>setForm(v=>({...v,authorName:e.target.value}))}/></label>
        <label><span className={label}>Reading time</span><input className={field} value={form.readingTime} onChange={e=>setForm(v=>({...v,readingTime:e.target.value}))} placeholder="5 min read"/></label>
        <div className="md:col-span-2"><MediaAssetPicker assets={media} value={form.coverImageUrl} onChange={url=>setForm(v=>({...v,coverImageUrl:url,coverImageAlt:media.find(asset=>asset.publicUrl===url)?.altText || v.coverImageAlt}))} label="Cover image" placeholder="Choose a published image"/></div>
        <label><span className={label}>Cover image alternative text</span><input className={field} value={form.coverImageAlt} onChange={e=>setForm(v=>({...v,coverImageAlt:e.target.value}))}/></label>
        <div className="flex flex-wrap items-end gap-5"><label className="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={form.featured} onChange={e=>setForm(v=>({...v,featured:e.target.checked}))}/> Featured story</label><label className="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={form.editorPick} onChange={e=>setForm(v=>({...v,editorPick:e.target.checked}))}/> Editor’s pick</label></div>
      </div>

      <section className="rounded-2xl border border-[#168DB8]/20 bg-[#F4FAFC] p-4">
        <p className="text-xs font-black uppercase tracking-wider text-[#168DB8]">Public destination · KUHRSA Blog</p>
        {publicDestination ? <p className="mt-2 break-all font-mono text-sm font-semibold text-[#0B2633]">{publicDestination}</p> : <p className="mt-2 text-sm text-black/50">Enter a URL slug to calculate the public article address.</p>}
        <p className="mt-2 text-xs leading-5 text-black/50">This is the article’s public URL. It becomes available after the approved revision is published. The private Live Preview link is separate.</p>
      </section>

      <section className="space-y-3 rounded-2xl border border-black/[0.06] p-4">
        <div className="flex items-center justify-between gap-3"><div><h3 className="font-black text-[#0B2633]">Article body</h3><p className="mt-1 text-xs text-black/45">Build the story from ordered content blocks.</p></div><button type="button" onClick={()=>setForm(v=>({...v,body:[...v.body,emptyBlock()]}))} className="text-xs font-black text-[#CE26A4]">+ Add block</button></div>
        {form.body.map((block,index)=><div key={index} className="grid gap-2 rounded-xl bg-[#F8FBFC] p-3">
          <div className="flex items-center justify-between"><span className="text-[10px] font-black uppercase tracking-wider text-black/40">Block {index+1}</span><button type="button" disabled={form.body.length===1} onClick={()=>setForm(v=>({...v,body:v.body.filter((_,i)=>i!==index)}))} className="text-[10px] font-bold text-rose-600">Remove</button></div>
          <select className={field} value={block.type} onChange={e=>setForm(v=>({...v,body:v.body.map((b,i)=>i===index?{...b,type:e.target.value as Block["type"]}:b)}))}><option value="PARAGRAPH">Paragraph</option><option value="HEADING">Heading</option><option value="QUOTE">Quote</option><option value="LIST">List</option><option value="IMAGE">Image</option></select>
          <input className={field} value={block.heading} onChange={e=>setForm(v=>({...v,body:v.body.map((b,i)=>i===index?{...b,heading:e.target.value}:b)}))} placeholder="Optional heading"/>
          <textarea rows={block.type==="PARAGRAPH"?4:2} className={field} value={block.body} onChange={e=>setForm(v=>({...v,body:v.body.map((b,i)=>i===index?{...b,body:e.target.value}:b)}))} placeholder={block.type==="LIST"?"One list item per line":"Write this content block"}/>
          {block.type==="IMAGE" && <div className="grid gap-2 sm:grid-cols-2"><MediaAssetPicker assets={media} value={block.mediaRef} onChange={url=>setForm(v=>({...v,body:v.body.map((b,i)=>i===index?{...b,mediaRef:url}:b)}))} label="Image"/><input className={field} value={block.altText} onChange={e=>setForm(v=>({...v,body:v.body.map((b,i)=>i===index?{...b,altText:e.target.value}:b)}))} placeholder="Image alternative text"/><input className={field+" sm:col-span-2"} value={block.caption} onChange={e=>setForm(v=>({...v,body:v.body.map((b,i)=>i===index?{...b,caption:e.target.value}:b)}))} placeholder="Caption / credit"/></div>}
        </div>)}
      </section>

      <section className="space-y-3 rounded-2xl border border-black/[0.06] p-4">
        <div><h3 className="font-black text-[#0B2633]">Editorial taxonomies</h3><p className="mt-1 text-xs text-black/45">Assign categories, topics, series, contributors and tags.</p></div>
        <div className="grid gap-3 sm:grid-cols-2">
          {(["CATEGORY","TOPIC","SERIES","CONTRIBUTOR","TAG"] as TaxonomyType[]).map(type=><div key={type}><p className="mb-2 text-[10px] font-black uppercase tracking-wider text-black/45">{taxonomyLabels[type]}</p><div className="max-h-36 space-y-2 overflow-y-auto rounded-xl border border-black/10 p-3">{taxonomies.filter(item=>item.type===type).map(item=><div key={item.id} className="flex items-center gap-2 text-xs"><label className="flex min-w-0 flex-1 items-center gap-2"><input type="checkbox" checked={form.taxonomyIds.includes(item.id)} onChange={e=>setForm(v=>({...v,taxonomyIds:e.target.checked?[...v.taxonomyIds,item.id]:v.taxonomyIds.filter(id=>id!==item.id)}))}/><span className="truncate">{item.name}</span></label><button type="button" onClick={()=>void editTaxonomy(item)} className="text-[10px] font-bold text-[#168DB8]">Edit</button><button type="button" onClick={()=>void removeTaxonomy(item)} className="text-[10px] font-bold text-rose-600">Delete</button></div>)}{taxonomies.every(item=>item.type!==type)&&<p className="text-xs text-black/35">No {taxonomyLabels[type].toLowerCase()} entries yet.</p>}</div></div>)}
        </div>
      </section>

      <section className="grid gap-3 rounded-2xl border border-black/[0.06] p-4 sm:grid-cols-2">
        <h3 className="sm:col-span-2 font-black text-[#0B2633]">Search and sharing metadata</h3>
        <label><span className={label}>SEO title</span><input className={field} value={form.seoTitle} onChange={e=>setForm(v=>({...v,seoTitle:e.target.value}))}/></label>
        <label><span className={label}>SEO description</span><textarea rows={2} className={field} value={form.seoDescription} onChange={e=>setForm(v=>({...v,seoDescription:e.target.value}))}/></label>
      </section>
      <div className="flex flex-wrap justify-end gap-2">{editingId && <button type="button" onClick={()=>void createPreview(editingId)} disabled={previewingId===editingId || saving} className={button+" border border-[#168DB8] text-[#168DB8]"}>{previewingId===editingId?"Preparing preview…":"Preview saved revision"}</button>}<button type="button" onClick={()=>setEditing(false)} className={button+" border border-black/10"}>Cancel</button><button type="submit" disabled={saving} className={button+" bg-[#0B2633] text-white"}>{saving?"Saving…":"Save draft"}</button></div>
    </form>}

    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.8fr)]">
      <section className="rounded-3xl bg-white p-5 ring-1 ring-black/[0.06] sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-lg font-black text-[#0B2633]">Publication register</h2><p className="mt-1 text-xs text-black/45">{articles.length} editorial records</p></div><button type="button" onClick={()=>void refresh()} className={button+" border border-black/10"}>Refresh</button></div>
        <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_180px]"><input className={field} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search title, slug or author"/><select className={field} value={filter} onChange={e=>setFilter(e.target.value)}><option value="ALL">All statuses</option>{Object.entries(statusLabel).map(([value,labelText])=><option key={value} value={value}>{labelText}</option>)}</select></div>
        <label className="mt-3 block"><span className={label}>Reviewer notes (used when approving or requesting changes)</span><input className={field} value={reviewNotes} onChange={e=>setReviewNotes(e.target.value)} placeholder="Optional editorial feedback"/></label>
        {loading ? <p className="py-10 text-center text-sm text-black/40">Loading publications…</p> : filtered.length===0 ? <div className="py-12 text-center"><p className="font-bold text-[#0B2633]">No articles found</p><p className="mt-1 text-xs text-black/40">Create a new article or adjust your search.</p></div> : <div className="mt-4 divide-y divide-black/[0.06]">{filtered.map(article=><article key={article.id} className="py-4 first:pt-1"><div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-black text-[#0B2633]">{article.title}</h3><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold">{statusLabel[article.status]}</span></div><p className="mt-1 text-xs text-black/45">/{article.slug} · {article.authorName} · Updated {new Date(article.updatedAt).toLocaleDateString()}</p>
            <p className="mt-1 break-all text-[11px] text-[#168DB8]">Public destination: {publicBaseUrl + "/blog/" + encodeURIComponent(article.slug)}</p><p className="mt-2 line-clamp-2 text-sm leading-6 text-black/55">{article.excerpt || article.introduction || "No summary added."}</p><div className="mt-2 flex flex-wrap gap-1">{article.taxonomies.map(item=><span key={item.taxonomy.id} className="rounded-full bg-[#F4FAFC] px-2 py-1 text-[10px] text-[#168DB8]">{item.taxonomy.name}</span>)}</div></div><div className="flex shrink-0 flex-wrap gap-2"><button type="button" onClick={()=>void editArticle(article.id)} className={button+" border border-black/10"}>Edit</button>{article.status!=="ARCHIVED"?<button type="button" onClick={()=>void createPreview(article.id)} disabled={previewingId===article.id} className={button+" border border-[#168DB8] text-[#168DB8]"}>{previewingId===article.id?"Preparing…":"Preview"}</button>:null}{article.status==="DRAFT"||article.status==="CHANGES_REQUESTED"?<button type="button" onClick={()=>void workflow(article.id,"submit-review")} className={button+" bg-[#0B2633] text-white"}>Submit</button>:null}{article.status==="IN_REVIEW"?<><button type="button" onClick={()=>void workflow(article.id,"review","APPROVED")} className={button+" bg-emerald-600 text-white"}>Approve</button><button type="button" onClick={()=>void workflow(article.id,"review","CHANGES_REQUESTED")} className={button+" bg-amber-100 text-amber-900"}>Request changes</button></>:null}{article.status==="APPROVED"?<button type="button" onClick={()=>void workflow(article.id,"publish")} className={button+" bg-[#CE26A4] text-white"}>Publish</button>:null}{article.status!=="ARCHIVED"?<button type="button" onClick={()=>void workflow(article.id,"archive")} className={button+" border border-rose-200 text-rose-700"}>Archive</button>:null}</div></div></article>)}</div>}
      </section>

      <aside className="space-y-5">
        <section className="rounded-3xl bg-white p-5 ring-1 ring-black/[0.06]"><h2 className="font-black text-[#0B2633]">Taxonomy manager</h2><p className="mt-1 text-xs leading-5 text-black/45">Maintain reusable editorial categories and discovery terms.</p><form onSubmit={createTaxonomy} className="mt-4 space-y-3"><label className="block"><span className={label}>Type</span><select className={field} value={taxonomyType} onChange={e=>setTaxonomyType(e.target.value as TaxonomyType)}>{Object.entries(taxonomyLabels).map(([value,name])=><option key={value} value={value}>{name}</option>)}</select></label><label className="block"><span className={label}>Name</span><input required className={field} value={taxonomyName} onChange={e=>setTaxonomyName(e.target.value)} placeholder="e.g. Student Perspectives"/></label><label className="block"><span className={label}>Slug</span><input required pattern="[a-z0-9]+(-[a-z0-9]+)*" className={field} value={taxonomySlug} onChange={e=>setTaxonomySlug(e.target.value)} placeholder="student-perspectives"/></label><button type="submit" disabled={taxonomySaving} className={button+" w-full bg-[#0B2633] text-white"}>{taxonomySaving?"Adding…":"Add taxonomy"}</button></form><div className="mt-4 space-y-2 border-t border-black/[0.06] pt-4">{Object.entries(taxonomyLabels).map(([type,name])=><div key={type} className="flex items-center justify-between text-xs"><span className="text-black/55">{name}</span><strong>{taxonomies.filter(item=>item.type===type).length}</strong></div>)}</div></section>
        <section className="rounded-3xl bg-[#F4FAFC] p-5"><h3 className="font-black text-[#0B2633]">Editorial flow</h3><ol className="mt-3 space-y-2 text-xs leading-5 text-black/55"><li>1. Draft the article and structure its content.</li><li>2. Assign categories, topics, series, contributors and tags.</li><li>3. Submit the latest revision for editorial review.</li><li>4. Reviewer approves or requests changes.</li><li>5. Publish only the approved revision.</li></ol></section>
      </aside>
    </div>
  </div>;
}
