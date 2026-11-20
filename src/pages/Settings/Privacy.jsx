import React, { useEffect, useState } from "react";
import "./Privacy.css";
import { supabase } from "../../lib/supabaseClient";
import { apiUrl } from "../../lib/api";
import { DEFAULT_USER_PREFERENCES, loadUserPreferences, saveUserPreferences } from "../../lib/userPreferences";

function downloadJson(filename, value) {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Privacy() {
  const [preferences, setPreferences] = useState(DEFAULT_USER_PREFERENCES);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    loadUserPreferences().then(({ preferences: value }) => {
      if (active) setPreferences(value);
    }).catch((error) => {
      if (active) setNotice(error.message || "Couldn't load privacy settings.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const update = (section, key, value) => setPreferences((current) => ({
    ...current,
    [section]: { ...current[section], [key]: value },
  }));

  async function save() {
    setSaving(true);
    setNotice("");
    try {
      const saved = await saveUserPreferences({ privacy: preferences.privacy, community: preferences.community });
      setPreferences(saved);
      setNotice("Your privacy and community preferences have been saved to your account.");
    } catch (error) { setNotice(error.message || "Settings could not be saved."); }
    finally { setSaving(false); }
  }

  async function exportProfile() {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Please sign in again.");
      const { data, error } = await supabase.from("profiles").select("display_name, username, email, dob, gender, country, city, bio, avatar_url, preferences, created_at, updated_at").eq("user_id", user.id).maybeSingle();
      if (error) throw error;
      downloadJson("savvix-profile-data.json", data || {});
      setNotice("Your profile data export is ready.");
    } catch (error) { setNotice(error.message || "Profile export failed."); }
  }

  async function exportHistory() {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Please sign in again.");
      const { data, error } = await supabase.from("ai_chat_messages")
        .select("client_message_id, sender, content, created_at")
        .eq("user_id", user.id).order("created_at", { ascending: true });
      if (error) throw error;

      const history = new Map();
      (data || []).forEach((item, index) => {
        const id = String(item.client_message_id || ("db-" + index + "-" + item.created_at));
        history.set(id, { id, sender: item.sender, text: item.content, created_at: item.created_at });
      });
      const local = JSON.parse(localStorage.getItem("savvix_ai_messages_" + user.id) || "[]");
      (Array.isArray(local) ? local : []).forEach((item) => {
        if (!item?.id || !item?.text) return;
        const id = String(item.id);
        const stamp = Number(id.split("-")[0]);
        history.set(id, { id, sender: item.sender, text: item.text, created_at: item.created_at || (Number.isFinite(stamp) ? new Date(stamp).toISOString() : null) });
      });
      const exported = [...history.values()].sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0));
      downloadJson("savvix-ai-chat-history.json", exported);
      setNotice("Your AI chat history export is ready.");
    } catch (error) { setNotice(error.message || "History export failed."); }
  }

  async function exportMemory() {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Please sign in again.");
      const response = await fetch(apiUrl("/api/me/memory"), { headers: { Authorization: `Bearer ${session.access_token}` } });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Memory export failed.");
      downloadJson("savvix-ai-memory.json", payload);
      setNotice("Your AI memory export is ready.");
    } catch (error) { setNotice(error.message || "Memory export failed."); }
  }

  async function clearHistory() {
    if (!window.confirm("Delete all saved AI chat history from your account and this device? This cannot be undone.")) return;
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Please sign in again.");
      const { error } = await supabase.from("ai_chat_messages").delete().eq("user_id", user.id);
      if (error) throw error;
      localStorage.removeItem(`savvix_ai_messages_${user.id}`);
      setNotice("Your saved AI chat history has been deleted.");
    } catch (error) { setNotice(error.message || "History could not be deleted."); }
  }

  async function clearMemory() {
    if (!window.confirm("Permanently clear Savvix's private AI memory for your account?")) return;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Please sign in again.");
      const response = await fetch(apiUrl("/api/me/memory"), { method: "DELETE", headers: { Authorization: `Bearer ${session.access_token}` } });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Memory could not be cleared.");
      setNotice("Your private AI memory has been cleared.");
    } catch (error) { setNotice(error.message || "Memory could not be cleared."); }
  }

  const privacy = preferences.privacy;
  const community = preferences.community;

  return (
    <div className="privacy-page">
      <div className="privacy-container">
        <header className="privacy-header"><div><h2 className="privacy-title">Privacy & Data</h2><p>Choose what Savvix stores and what other community members can see.</p></div><button className="btn primary" onClick={save} disabled={loading || saving}>{saving ? "Saving…" : "Save all changes"}</button></header>
        {loading && <div className="settings-loading-skeleton" role="status" aria-label="Loading privacy preferences"><span /><span /><span /><span /></div>}
        {notice && <div className="privacy-notice" role="status" aria-live="polite">{notice}</div>}

        <section className="privacy-card">
          <h3>Privacy Controls</h3>
          <div className="switch-row"><span><strong>Privacy Mode</strong><small>Reduce personalization and keep AI activity out of saved history.</small></span><label className="switch"><input type="checkbox" checked={privacy.privacyMode} onChange={(e) => update("privacy", "privacyMode", e.target.checked)} /><span className="slider" /></label></div>
          <div className="switch-row"><span><strong>Disable Personalization</strong><small>Stop using saved personal context and conversation memory in replies. Your chosen AI response style still applies.</small></span><label className="switch"><input type="checkbox" checked={!privacy.personalization} onChange={(e) => update("privacy", "personalization", !e.target.checked)} /><span className="slider" /></label></div>
          <div className="switch-row"><span><strong>Disable Activity History</strong><small>Do not save new AI chat messages to your account or this browser.</small></span><label className="switch"><input type="checkbox" checked={!privacy.tracking} onChange={(e) => update("privacy", "tracking", !e.target.checked)} /><span className="slider" /></label></div>
          <div className="switch-row"><span><strong>Hide typing status</strong><small>Do not broadcast your typing indicator in community chats.</small></span><label className="switch"><input type="checkbox" checked={!privacy.onlineStatus} onChange={(e) => update("privacy", "onlineStatus", !e.target.checked)} /><span className="slider" /></label></div>
          <button className="btn primary" onClick={save} disabled={loading || saving}>Save privacy controls</button>
        </section>

        <section className="privacy-card">
          <h3>Data Management</h3>
          <p className="privacy-description">Download a copy of your data or permanently clear saved AI information.</p>
          <div className="data-actions"><button className="btn" onClick={exportHistory}>Export AI Chat History</button><button className="btn" onClick={exportProfile}>Export Profile Data</button><button className="btn" onClick={exportMemory}>Export AI Memory</button></div>
          <div className="data-actions"><button className="btn ghost" onClick={clearHistory}>Clear AI Chat History</button><button className="btn ghost" onClick={clearMemory}>Clear AI Memory</button></div>
        </section>

        <section className="privacy-card">
          <h3>Community Visibility</h3>
          <div className="switch-row"><span><strong>Hide Profile from Community</strong><small>Remove your profile from the public directory. Existing posts stay visible but are anonymized.</small></span><label className="switch"><input type="checkbox" checked={!community.publicVisibility} onChange={(e) => update("community", "publicVisibility", !e.target.checked)} /><span className="slider" /></label></div>
          <div className="switch-row"><span><strong>Disable AI-generated Sync</strong><small>Remove the Share to Community action from AI responses.</small></span><label className="switch"><input type="checkbox" checked={!community.aiGeneratedSync} onChange={(e) => update("community", "aiGeneratedSync", !e.target.checked)} /><span className="slider" /></label></div>
          <div className="switch-row"><span><strong>Disable Community Post Suggestions</strong><small>Turn off quick post starters in the community composer.</small></span><label className="switch"><input type="checkbox" checked={!community.suggestions} onChange={(e) => update("community", "suggestions", !e.target.checked)} /><span className="slider" /></label></div>
          <button className="btn primary" onClick={save} disabled={loading || saving}>Save community settings</button>
        </section>

        <p className="note muted">Settings are stored against your signed-in Savvix account. Turning off history or sync affects new activity; use the data controls above to delete information already saved.</p>
      </div>
    </div>
  );
}
