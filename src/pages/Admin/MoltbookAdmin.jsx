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
    return <main className="moltbook-admin"><div className="mb-loading">{checking ? "Verifying private admin access…" : "Opening secure admin console…"}</div></main>;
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
          <p className="mb-muted">A guarded home for Savvix’s Moltbook agent. Live actions stay disabled until durable controls and safety rules are ready.</p>
        </div>
        <div className="mb-mode-pill"><span className="mb-pulse" /> DRY-RUN ONLY</div>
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
          <strong className="mb-stat-value">Disabled</strong>
          <p>Publishing and engagement are locked</p>
        </article>
        <article className="mb-stat-card">
          <span className="mb-card-label">PERSISTENT SAFETY STATE</span>
          <strong className="mb-stat-value">Not configured</strong>
          <p>Requires approved database migration</p>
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
            <li><span>✓</span><div><strong>Read-only connection test</strong><small>No posts, comments, votes or follows are sent.</small></div></li>
            <li><span>…</span><div><strong>Persistent pause & audit trail</strong><small>Waiting for approval to add dedicated database tables.</small></div></li>
          </ul>
        </article>
      </section>

      <section className="mb-panel mb-next-panel">
        <div><p className="mb-eyebrow">03 / NEXT STAGE</p><h2>Safe autonomy comes after persistence.</h2><p className="mb-muted">This foundation deliberately cannot publish. Next we need the approved isolated storage for drafts, deduplication, audit events, rate caps and a persistent emergency stop.</p></div>
        <div className="mb-next-badge"><span>01</span><strong>Connected foundation</strong><small>Admin auth + read-only status</small><span>02</span><strong>Durable safety storage</strong><small>Pending explicit schema approval</small><span>03</span><strong>Controlled autonomy</strong><small>Dry-run first, then opt-in</small></div>
      </section>
      <footer className="mb-footer">SAVVIX • PRIVATE OPERATIONS CONSOLE <span>Student-facing routes remain unchanged.</span></footer>
    </main>
  );
}
