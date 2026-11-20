import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabaseClient";
import "./CommunityHome.css";
import "./community-sections.css";

export default function CommunityPlaceholder({ section = "Community" }) {
  const navigate = useNavigate();
  const isGroups = section === "Groups";
  const [user, setUser] = useState(null);
  const [items, setItems] = useState([]);
  const [memberships, setMemberships] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("All subjects");

  const subjects = ["All subjects", ...new Set(items.map((item) => item.subject || "General"))].sort((a, b) => a === "All subjects" ? -1 : b === "All subjects" ? 1 : a.localeCompare(b));
  const visibleItems = items.filter((item) => {
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || [item.title, item.description, item.subject, item.url].some((value) => String(value || "").toLowerCase().includes(query));
    return matchesSearch && (subjectFilter === "All subjects" || (item.subject || "General") === subjectFilter);
  });
  const [form, setForm] = useState({ name: "", title: "", description: "", subject: "", url: "" });

  const load = useCallback(async (userId) => {
    setLoading(true);
    setError("");
    const table = isGroups ? "community_groups" : "community_resources";
    const { data, error: queryError } = await supabase.from(table).select("*").order("created_at", { ascending: false });
    if (queryError) {
      console.error("Community section load failed:", queryError);
      setError("We couldn't load this section. Please refresh and try again.");
    } else setItems(data || []);

    if (isGroups && userId) {
      const { data: joined, error: membershipError } = await supabase
        .from("community_group_members").select("group_id").eq("user_id", userId);
      if (!membershipError) setMemberships(new Set((joined || []).map((row) => row.group_id)));
    }
    setLoading(false);
  }, [isGroups]);

  useEffect(() => {
    let alive = true;
    supabase.auth.getUser().then(({ data, error: authError }) => {
      if (!alive) return;
      if (authError || !data?.user) {
        setError("Sign in to use Savvix Community.");
        setLoading(false);
        return;
      }
      setUser(data.user);
      load(data.user.id);
    });
    return () => { alive = false; };
  }, [load]);

  function change(field, value) { setForm((old) => ({ ...old, [field]: value })); }

  async function submit(event) {
    event.preventDefault();
    if (!user || busy) return;
    setBusy(true); setError(""); setNotice("");
    const payload = isGroups
      ? { name: form.name.trim(), description: form.description.trim(), subject: form.subject.trim() || "General", created_by: user.id }
      : { title: form.title.trim(), description: form.description.trim(), subject: form.subject.trim() || "General", url: form.url.trim(), created_by: user.id };
    const { data, error: insertError } = await supabase.from(isGroups ? "community_groups" : "community_resources").insert(payload).select("*").single();
    if (insertError) {
      console.error("Community item create failed:", insertError);
      setError(insertError.message?.includes("row-level security") ? "Your session needs refreshing. Sign in again and retry." : "Couldn't publish that yet. Check the details and try again.");
    } else {
      setItems((old) => [data, ...old]);
      if (isGroups) {
        const { error: membershipError } = await supabase.from("community_group_members").insert({ group_id: data.id, user_id: user.id });
        if (membershipError) console.warn("Group created but creator membership failed:", membershipError);
        else setMemberships((old) => new Set([...old, data.id]));
      }
      setForm({ name: "", title: "", description: "", subject: "", url: "" });
      setShowForm(false);
      setNotice(isGroups ? "Your study group is live." : "Resource shared with the community.");
    }
    setBusy(false);
  }

  async function toggleMembership(groupId) {
    if (!user || busy) return;
    setBusy(true); setError(""); setNotice("");
    const joined = memberships.has(groupId);
    const result = joined
      ? await supabase.from("community_group_members").delete().eq("group_id", groupId).eq("user_id", user.id)
      : await supabase.from("community_group_members").insert({ group_id: groupId, user_id: user.id });
    if (result.error) setError("Couldn't update your membership. Please try again.");
    else {
      setMemberships((old) => { const next = new Set(old); joined ? next.delete(groupId) : next.add(groupId); return next; });
      setNotice(joined ? "You left the group." : "You're in! Welcome to the group.");
    }
    setBusy(false);
  }

  return (
    <main className={`community community-section-page ${isGroups ? "groups-page" : ""}`}>
      <header className="community-section-heading">
        <div>
          <span className="section-eyebrow">SAVVIX Â· {section.toUpperCase()}</span>
          <h1>{isGroups ? "Learn better, together." : "Good resources travel."}</h1>
          <p>{isGroups ? "Find your study people, join a group, and keep each other moving." : "Share useful study guides, lectures, tools and career links with other students."}</p>
        </div>
        <button type="button" className="section-create-button" onClick={() => { setShowForm((value) => !value); setError(""); }}>
          {showForm ? "Cancel" : isGroups ? "+ Create group" : "+ Share resource"}
        </button>
      </header>

      {notice && <p className="section-notice" role="status">{notice}</p>}
      {error && <p className="section-error" role="alert">{error}</p>}

      {!loading && items.length > 0 && (
        <div className={`resource-tools ${isGroups ? "groups-tools" : ""}`} aria-label={isGroups ? "Find a study group" : "Filter resources"}>
          <label className="resource-search">
            <span>{isGroups ? "Find a group" : "Search resources"}</span>
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={isGroups ? "Search by group name, subject or focus…" : "Search notes, tutorials, links…"} />
          </label>
          <label className="resource-filter">
            <span>Subject</span>
            <select value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)}>
              {subjects.map((subject) => <option key={subject} value={subject}>{subject}</option>)}
            </select>
          </label>
          <span className="resource-count">{visibleItems.length} of {items.length} {isGroups ? "groups" : "resources"}</span>
        </div>
      )}

      {showForm && (
        <form className="section-form" onSubmit={submit}>
          <h2>{isGroups ? "Start a study group" : "Share a resource"}</h2>
          {isGroups ? (
            <input required minLength={3} maxLength={80} value={form.name} onChange={(e) => change("name", e.target.value)} placeholder="Group name (e.g. First-year Biology)" />
          ) : (
            <>
              <input required minLength={3} maxLength={120} value={form.title} onChange={(e) => change("title", e.target.value)} placeholder="Resource title" />
              <input required type="url" value={form.url} onChange={(e) => change("url", e.target.value)} placeholder="https://link-to-resource.com" />
            </>
          )}
          <input maxLength={80} value={form.subject} onChange={(e) => change("subject", e.target.value)} placeholder="Subject or topic (optional)" />
          <textarea maxLength={isGroups ? 1000 : 1500} rows={3} value={form.description} onChange={(e) => change("description", e.target.value)} placeholder={isGroups ? "What will your group focus on?" : "What makes this useful?"} />
          <button type="submit" className="section-create-button" disabled={busy}>{busy ? "Publishingâ€¦" : isGroups ? "Create group" : "Share resource"}</button>
        </form>
      )}

      {loading ? (
        <section className="community-section-grid community-section-skeleton" role="status" aria-label={"Loading " + section.toLowerCase()}>
          {[0, 1, 2, 3].map((item) => <article className="community-section-card community-section-skeleton-card" key={item} aria-hidden="true"><span className="community-skeleton-line short" /><span className="community-skeleton-line wide" /><span className="community-skeleton-line medium" /><span className="community-skeleton-line wide" /></article>)}
        </section>
      ) :
        items.length === 0 ? (
          <section className="community-empty-state section-empty-state">
            <div className="community-empty-icon" aria-hidden="true">{isGroups ? "âœ³" : "â†—"}</div>
            <h2>{isGroups ? "Your next study circle starts here." : "Be the first to share something useful."}</h2>
            <p>{isGroups ? "Create a group for your course, exam prep or shared interests." : "Post a trusted link to notes, tutorials, research or career advice."}</p>
            <button type="button" className="empty-state-action" onClick={() => setShowForm(true)}>{isGroups ? "Create the first group" : "Share the first resource"}</button>
          </section>
        ) : (
          <section className="community-section-grid">
            {visibleItems.length === 0 ? <p className="resource-no-results">No {isGroups ? "groups" : "resources"} match those filters. Try another search or subject.</p> : visibleItems.map((item) => (
              <article className={`community-section-card ${isGroups ? "study-group-card" : ""}`} key={item.id}>
                <div className="community-section-card-top">
                  <span className="community-section-tag">{item.subject || "General"}</span>
                  <time>{new Date(item.created_at).toLocaleDateString()}</time>
                </div>
                {isGroups && <div className="study-group-symbol" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg></div>}
                <h2>{isGroups ? item.name : item.title}</h2>
                {item.description && <p>{item.description}</p>}
                {isGroups ? (
                  <div className="community-section-card-footer">
                    <span className="study-group-caption">A place to learn together</span>
                    <div className="study-group-actions">
                      <button type="button" className="open-group-button" onClick={() => navigate("/community/groups/" + item.id)}>Enter group <span aria-hidden="true">?</span></button>
                      <button type="button" className={`group-join-button ${memberships.has(item.id) ? "joined" : ""}`} onClick={() => toggleMembership(item.id)} disabled={busy}>
                        {memberships.has(item.id) ? "? Joined" : "+ Join"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <a className="community-resource-link" href={item.url} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Open resource <span aria-hidden="true">?</span></a>
                )}
              </article>
            ))}
          </section>
        )
      }
      <button type="button" className="section-back-link" onClick={() => navigate("/community")}>â† Back to Community</button>
    </main>
  );
}
