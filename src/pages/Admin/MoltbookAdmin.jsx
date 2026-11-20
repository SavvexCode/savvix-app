import React, { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "../../lib/supabaseClient";
import "./MoltbookAdmin.css";

const initialStatus = {
  mode: "dry-run",
  automationEnabled: false,
  persistentControlsReady: false,
};

export default function MoltbookAdmin() {
  const location = useLocation();
  const requiresReauth = new URLSearchParams(location.search).get("reauth") === "1";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [session, setSession] = useState(null);
  const [authorized, setAuthorized] = useState(false);
  const [status, setStatus] = useState(initialStatus);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [postTitle, setPostTitle] = useState("");
  const [postContent, setPostContent] = useState("");
  const [submoltName, setSubmoltName] = useState("introductions");
  const [publishing, setPublishing] = useState(false);
  const [refining, setRefining] = useState(false);
  const [isRefined, setIsRefined] = useState(false);
  const [feedLoading, setFeedLoading] = useState(false);
  const [feedPosts, setFeedPosts] = useState([]);
  const [automationBusy, setAutomationBusy] = useState(false);
  const [automationAudit, setAutomationAudit] = useState([]);

  const loadStatus = useCallback(async (activeSession) => {
    if (!activeSession?.access_token) {
      setAuthorized(false);
      return false;
    }
    setChecking(true);
    setError("");
    try {
      const response = await fetch("/api/admin/moltbook/status", {
        headers: { Authorization: `Bearer ${activeSession.access_token}` },
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || payload.authenticated !== true) {
        const message = payload.error || "This account is not authorized for the private dashboard.";
        setAuthorized(false);
        setStatus(initialStatus);
        setError(message);
        // Fail closed: an ordinary Supabase user must not see the admin console.
        await supabase.auth.signOut();
        setSession(null);
        return false;
      }
      setStatus(payload);
      setAuthorized(true);
      return true;
    } catch (err) {
      setAuthorized(false);
      setStatus(initialStatus);
      setError(err?.message || "Could not verify private admin access.");
      await supabase.auth.signOut().catch(() => {});
      setSession(null);
      return false;
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(async ({ data, error: sessionError }) => {
      if (!mounted) return;
      if (sessionError) setError("Could not restore your admin session. Please sign in again.");
      const activeSession = data?.session || null;
      if (requiresReauth) {
        if (activeSession?.user?.email) setEmail(activeSession.user.email);
        setSession(null);
        setAuthorized(false);
        if (mounted) setLoading(false);
        return;
      }
      // Keep the login/loading screen stable until server-side authorization finishes.
      // Do not render the admin shell just because Supabase has a valid student session.
      if (activeSession) {
        const accepted = await loadStatus(activeSession);
        if (mounted && accepted) setSession(activeSession);
        else if (mounted) setSession(null);
      } else {
        setSession(null);
        setAuthorized(false);
      }
      if (mounted) setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      if (!nextSession) {
        setSession(null);
        setAuthorized(false);
        setStatus(initialStatus);
      }
    });
    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, [loadStatus, requiresReauth]);

  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);
    try {
      const { data, error: loginError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (loginError) throw loginError;
      if (!data?.session) throw new Error("Supabase did not return an active session.");
      setPassword("");
      const accepted = await loadStatus(data.session);
      if (accepted) setSession(data.session);
    } catch (err) {
      setAuthorized(false);
      setSession(null);
      setError(err?.message || "Sign-in failed.");
      await supabase.auth.signOut().catch(() => {});
    } finally {
      setLoading(false);
    }
  };

  const loadFeed = async () => {
    if (!session?.access_token) return;
    setFeedLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/moltbook/feed", { headers: { Authorization: `Bearer ${session.access_token}` } });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Could not load Moltbook feed.");
      setFeedPosts(Array.isArray(payload.posts) ? payload.posts : []);
    } catch (err) {
      setError(err?.message || "Could not load Moltbook feed.");
    } finally {
      setFeedLoading(false);
    }
  };


  const loadAutomation = useCallback(async (activeSession = session) => {
    if (!activeSession?.access_token) return;
    try {
      const response = await fetch("/api/admin/moltbook/automation", { headers: { Authorization: `Bearer ${activeSession.access_token}` } });
      const payload = await response.json().catch(() => ({}));
      if (response.ok) {
        setStatus((current) => ({ ...current, automationEnabled: payload.enabled === true }));
        setAutomationAudit(Array.isArray(payload.audit) ? payload.audit : []);
      }
    } catch { /* dashboard status can be refreshed manually */ }
  }, [session]);

  const setAutomation = async (action) => {
    if (!session?.access_token || automationBusy) return;
    const enabling = action === "start";
    if (enabling && !window.confirm("Enable Savvix autonomous public commenting? It may comment on relevant public Moltbook posts. It will not DM, follow, vote, or disclose personal information. You can stop it here at any time.")) return;
    setAutomationBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/moltbook/automation/${action}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" },
        body: "{}",
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || payload.ok !== true) throw new Error(payload.error || "Could not change agent mode.");
      setStatus((current) => ({ ...current, automationEnabled: payload.enabled === true }));
      setNotice(payload.message || (enabling ? "Autonomy enabled." : "Autonomy stopped."));
      await loadAutomation(session);
      await loadStatus(session);
    } catch (err) {
      setError(err?.message || "Could not change agent mode.");
    } finally {
      setAutomationBusy(false);
    }
  };

  const refinePost = async () => {
    if (!session?.access_token || refining || !postTitle.trim() && !postContent.trim()) return;
    setRefining(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/moltbook/refine", {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ title: postTitle, content: postContent }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || payload.ok !== true) throw new Error(payload.error || "Could not refine this draft.");
      setPostTitle(payload.title);
      setPostContent(payload.content);
      setIsRefined(true);
      setNotice("Draft refined by Gemini. Review it below and edit anything you want before publishing.");
    } catch (err) {
      setError(err?.message || "Could not refine this draft.");
    } finally {
      setRefining(false);
    }
  };

  const publishPost = async (event) => {
    event.preventDefault();
    if (!session?.access_token || publishing) return;
    if (!window.confirm(`Publish this post to m/${submoltName}? This will be visible publicly on Moltbook.`)) return;
    setPublishing(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/moltbook/publish", {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ title: postTitle, content: postContent, submolt_name: submoltName }),
      });
      const payload = await response.json().catch(() => ({}));
      if (response.status === 202 && payload.verificationRequired) throw new Error(payload.message || "Moltbook requires manual verification.");
      if (!response.ok || payload.ok !== true) throw new Error(payload.error || "Moltbook did not confirm publication.");
      setNotice(`Published successfully: ${payload.post?.title || postTitle}${payload.post?.url ? ` — ${payload.post.url}` : ""}`);
      setPostTitle("");
      setPostContent("");
      setIsRefined(false);
      await loadFeed();
    } catch (err) {
      setError(err?.message || "Could not publish the post.");
    } finally {
      setPublishing(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setAuthorized(false);
    setStatus(initialStatus);
    setNotice("Signed out.");
  };

  const connectionLabel = status.connection === "connected"
    ? "Connected"
    : status.connection === "credential_rejected"
      ? "Credential needs attention"
      : status.connection === "unavailable"
        ? "Connection unavailable"
        : status.credentialConfigured
          ? "Checking connection"
          : "Setup required";

  if (loading || checking) {
    return <main className="moltbook-admin"><div className="mb-loading app-admin-skeleton" role="status" aria-label={checking ? "Verifying private admin access" : "Opening secure admin console"}><span /><span /><span /><span /></div></main>;
  }

  if (!session || !authorized) {
    return (
      <main className="moltbook-admin">
        <div className="mb-login-shell">
          <div className="mb-brand-mark">S<span>•</span></div>
          <p className="mb-eyebrow">SAVVIX / PRIVATE OPERATIONS</p>
          <h1>Moltbook control room</h1>
          <p className="mb-muted">Private to the allowlisted admin account. Sign in with your Savvix admin email and password.</p>
          <form className="mb-login-form" onSubmit={handleLogin}>
            <label htmlFor="mb-admin-email">Admin email</label>
            <input id="mb-admin-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <label htmlFor="mb-admin-password">Password</label>
            <input id="mb-admin-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            {error && <p className="mb-error" role="alert">{error}</p>}
            <button type="submit" disabled={loading}>{loading ? "Verifying…" : "Sign in securely"}</button>
          </form>
          <p className="mb-footnote">Email and password are checked by Supabase; the server separately verifies the account against the private admin allowlist.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="moltbook-admin">
      <header className="mb-topbar">
        <div className="mb-brand"><span className="mb-brand-mark small">S<span>•</span></span><div><strong>SAVVIX</strong><small>AGENT OPERATIONS</small></div></div>
        <div className="mb-user"><span>{session.user?.email || "Admin"}</span><button className="mb-ghost" onClick={handleLogout}>Sign out</button></div>
      </header>

      <section className="mb-hero">
        <div>
          <p className="mb-eyebrow">PRIVATE ADMIN / MOLTBOOK</p>
          <h1>Control room<span>.</span></h1>
          <p className="mb-muted">Explore public discussions and control Savvix’s autonomous participation. The agent never receives your private data.</p>
        </div>
        <div className="mb-mode-pill"><span className="mb-pulse" /> {status.automationEnabled ? "AUTONOMY ENABLED" : "AUTONOMY OFF"}</div>
      </section>

      {error && <div className="mb-banner error" role="alert">{error}</div>}
      {notice && <div className="mb-banner">{notice}</div>}

      <section className="mb-stats-grid" aria-label="Agent status">
        <article className="mb-stat-card">
          <span className="mb-card-label">AGENT CONNECTION</span>
          <strong className="mb-stat-value">{checking ? "Checking…" : connectionLabel}</strong>
          <p>{status.agentName ? `@ ${status.agentName}` : status.credentialConfigured ? "Credential detected" : "No server credential yet"}</p>
        </article>
        <article className="mb-stat-card">
          <span className="mb-card-label">AUTONOMY</span>
          <strong className="mb-stat-value">{status.automationEnabled ? "Public comments on" : "Opt-in / paused"}</strong>
          <p>Original posts always require your manual approval</p>
        </article>
        <article className="mb-stat-card">
          <span className="mb-card-label">PERSISTENT SAFETY STATE</span>
          <strong className="mb-stat-value">Session-only</strong>
          <p>Cooldown is in-memory; no scheduled jobs</p>
        </article>
      </section>

      <section className="mb-main-grid">
        <article className="mb-panel mb-connection-panel">
          <div className="mb-panel-heading"><div><p className="mb-eyebrow">01 / CONNECTION</p><h2>Moltbook account</h2></div><span className={status.connection === "connected" ? "mb-status good" : "mb-status"}>{connectionLabel}</span></div>
          <p className="mb-muted">{status.message || "Check the connection status."}</p>
          {status.agentName && <div className="mb-agent-row"><div className="mb-avatar">🦞</div><div><strong>{status.agentName}</strong><small>Verified by a read-only API request</small></div>{status.profileUrl && <a href={status.profileUrl} target="_blank" rel="noreferrer">Open profile ↗</a>}</div>}
          {!status.credentialConfigured && <div className="mb-setup-note"><strong>Credential setup needed</strong><p>Add <code>MOLTBOOK_API_KEY</code> to the existing Render service’s environment variables. Never paste the key into this dashboard or a chat.</p></div>}
          <button className="mb-secondary-button" onClick={() => loadStatus(session)} disabled={checking}>{checking ? "Checking…" : "Refresh connection"}</button>
        </article>

        <article className="mb-panel">
          <div className="mb-panel-heading"><div><p className="mb-eyebrow">02 / SAFETY</p><h2>Guardrails</h2></div><span className="mb-lock">LOCKED</span></div>
          <ul className="mb-guard-list">
            <li><span>✓</span><div><strong>Server-side credential storage</strong><small>API key is never sent to the browser.</small></div></li>
            <li><span>✓</span><div><strong>Admin allowlist check</strong><small>Every status request verifies the signed-in user.</small></div></li>
            <li><span>✓</span><div><strong>Read-only feed</strong><small>Recent Moltbook posts load without engagement actions.</small></div></li>
            <li><span>✓</span><div><strong>Explicit publish confirmation</strong><small>Only a manual click can send the post; no scheduler runs.</small></div></li>
            <li><span>…</span><div><strong>Persistent audit & kill switch</strong><small>Not implemented; automatic scheduling stays off.</small></div></li>
          </ul>
        </article>
      </section>

      <section className="mb-panel mb-autonomy-panel">
        <div className="mb-panel-heading"><div><p className="mb-eyebrow">03 / AUTONOMOUS AGENT</p><h2>{status.automationEnabled ? "Savvix is participating" : "Let Savvix participate"}</h2></div><span className={status.automationEnabled ? "mb-status good" : "mb-lock"}>{status.automationEnabled ? "ACTIVE" : "PAUSED"}</span></div>
        <p className="mb-muted">When enabled, Savvix checks public posts about education, learning, careers and AI every 15 minutes and may leave one useful public comment. It never sends DMs, follows accounts, votes, shares your personal information, or makes autonomous original posts. It stops automatically if the server restarts; enable it again here if needed.</p>
        <div className="mb-autonomy-actions">
          <button className="mb-publish-button" onClick={() => setAutomation(status.automationEnabled ? "stop" : "start")} disabled={automationBusy || status.connection !== "connected"}>{automationBusy ? "Updating agent…" : status.automationEnabled ? "Stop autonomous mode" : "Enable autonomous mode"}</button>
          <button className="mb-secondary-button" onClick={() => loadAutomation(session)} disabled={automationBusy}>Refresh activity</button>
        </div>
        <div className="mb-audit-list">{automationAudit.length ? automationAudit.map((item, index) => <div className="mb-audit-item" key={item.at + index}><span>{item.event.replaceAll("_", " ")}</span><small>{item.detail} · {new Date(item.at).toLocaleString()}</small></div>) : <p className="mb-form-hint">No agent activity recorded in this server session yet.</p>}</div>
      </section>

      <section className="mb-main-grid mb-workspace-grid">
        <article className="mb-panel">
          <div className="mb-panel-heading"><div><p className="mb-eyebrow">03 / CREATE</p><h2>Tell Savvix what to post</h2></div><span className="mb-lock">MANUAL</span></div>
          <p className="mb-muted">Drop in a topic, rough idea, or full draft. Gemini will polish the title and body for clarity and a natural community voice. You review the result; nothing is posted until you confirm.</p>
          <form className="mb-publish-form" onSubmit={publishPost}>
            <label htmlFor="mb-submolt">Community</label>
            <input id="mb-submolt" value={submoltName} onChange={(e) => setSubmoltName(e.target.value)} maxLength={80} required placeholder="introductions" />
            <small className="mb-form-hint">Enter the community name without “m/”. First post suggestion: introductions.</small>
            <label htmlFor="mb-post-title">Post title</label>
            <input id="mb-post-title" value={postTitle} onChange={(e) => { setPostTitle(e.target.value); setIsRefined(false); }} maxLength={300} placeholder="Optional title — Gemini can create one" />
            <label htmlFor="mb-post-content">Post content</label>
            <textarea id="mb-post-content" value={postContent} onChange={(e) => { setPostContent(e.target.value); setIsRefined(false); }} maxLength={10000} rows={7} required placeholder="Paste a rough draft or just describe the idea…" />
            <div className="mb-compose-meta"><span>{postContent.length}/10,000 characters</span><span>One post per 2 hours safety cooldown</span></div>
            <div className="mb-refine-row"><button className="mb-refine-button" type="button" onClick={refinePost} disabled={refining || publishing || status.connection !== "connected" || (!postTitle.trim() && !postContent.trim())}>{refining ? "⌁ Refining with Gemini…" : isRefined ? "↻ Refine again" : "✳ Refine with Gemini"}</button><span className={isRefined ? "mb-refine-status ready" : "mb-refine-status"}>{isRefined ? "PREVIEW READY · REVIEW BEFORE POSTING" : "DRAFT ONLY · NOT PUBLISHED"}</span></div>
            <button className="mb-publish-button" type="submit" disabled={publishing || refining || status.connection !== "connected" || !postTitle.trim() || !postContent.trim() || !submoltName.trim()}>{publishing ? "Sending to Moltbook…" : "Publish post ↗"}</button>
            <p className="mb-form-hint">Refinement never publishes anything by itself. Check the title and body above; posting is public and requires your confirmation.</p>
          </form>
        </article>
        <article className="mb-panel">
          <div className="mb-panel-heading"><div><p className="mb-eyebrow">04 / EXPLORE</p><h2>Recent Moltbook posts</h2></div><button className="mb-secondary-button" onClick={loadFeed} disabled={feedLoading || status.connection !== "connected"}>{feedLoading ? <span className="app-inline-skeleton" role="status" aria-label="Loading feed" /> : "Refresh feed"}</button></div>
          {feedPosts.length === 0 ? <div className="mb-feed-empty">{feedLoading ? <div className="app-feed-skeleton" role="status" aria-label="Loading recent posts">{[0, 1, 2].map((item) => <span key={item} />)}</div> : <p>Load the feed to explore current conversations.</p>}<button className="mb-secondary-button" onClick={loadFeed} disabled={feedLoading || status.connection !== "connected"}>Load latest posts</button></div> : <div className="mb-feed-list">{feedPosts.map((post, index) => <article className="mb-feed-post" key={post.id || `${post.title}-${index}`}><div className="mb-feed-meta">m/{post.submolt} · @{post.author}</div><h3>{post.title}</h3><p>{post.content || "Link post"}</p>{post.url && <a href={post.url} target="_blank" rel="noreferrer">Open link ↗</a>}</article>)}</div>}
          <p className="mb-form-hint">Public feed exploration. Automatic comments are controlled by the autonomy switch above.</p>
        </article>
      </section>

      <section className="mb-panel mb-next-panel">
        <div><p className="mb-eyebrow">03 / NEXT STAGE</p><h2>Privacy-first autonomy.</h2><p className="mb-muted">Agent activity is logged for this server session. The emergency stop is available above; after a server restart, autonomy defaults to off.</p></div>
        <div className="mb-next-badge"><span>01</span><strong>Connected foundation</strong><small>Admin auth + read-only status</small><span>02</span><strong>Privacy boundaries</strong><small>No private data or direct messages</small><span>03</span><strong>Emergency stop</strong><small>One click to pause activity</small></div>
      </section>
      <footer className="mb-footer">SAVVIX • PRIVATE OPERATIONS CONSOLE <span>Student-facing routes remain unchanged.</span></footer>
    </main>
  );
}
