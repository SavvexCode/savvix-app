import React, { useEffect, useRef, useState } from "react";
import "./AiSettings.css";
import { apiUrl } from "../../../lib/api";
import { DEFAULT_USER_PREFERENCES, loadUserPreferences, saveUserPreferences } from "../../../lib/userPreferences";

function Chevron() {
  return <svg className="chev" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function AccordionSection({ title, subtitle, icon, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);
  const contentRef = useRef(null);
  const [height, setHeight] = useState("0px");
  useEffect(() => {
    if (!contentRef.current) return;
    const frame = requestAnimationFrame(() => setHeight(open ? `${contentRef.current?.scrollHeight || 0}px` : "0px"));
    return () => cancelAnimationFrame(frame);
  }, [open, children]);
  useEffect(() => {
    const observer = new ResizeObserver(() => {
      if (open && contentRef.current) setHeight(`${contentRef.current.scrollHeight}px`);
    });
    if (contentRef.current) observer.observe(contentRef.current);
    return () => observer.disconnect();
  }, [open]);

  return (
    <section className={`svx-accordion ${open ? "open" : ""}`}>
      <button type="button" className="svx-acc-head" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
        <span className="svx-acc-left">
          {icon && <span className="svx-icon" aria-hidden="true">{icon}</span>}
          <span className="svx-acc-titles"><span className="svx-title">{title}</span><span className="svx-sub">{subtitle}</span></span>
        </span>
        <span className="svx-acc-right"><Chevron /></span>
      </button>
      <div className="svx-acc-body" style={{ height }} aria-hidden={!open}>
        <div ref={contentRef} className="svx-body-inner">{children}</div>
      </div>
    </section>
  );
}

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

async function getMemoryRequest(method = "GET") {
  const { data: { session } } = await (await import("../../../lib/supabaseClient")).supabase.auth.getSession();
  if (!session?.access_token) throw new Error("Please sign in again.");
  const response = await fetch(apiUrl("/api/me/memory"), {
    method,
    headers: { Authorization: `Bearer ${session.access_token}` },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "Memory request failed.");
  return payload;
}

export default function AiSettings() {
  const [settings, setSettings] = useState(DEFAULT_USER_PREFERENCES);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [memory, setMemory] = useState(null);
  const [showMemory, setShowMemory] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([loadUserPreferences(), getMemoryRequest().catch(() => null)])
      .then(([result, memoryResult]) => {
        if (!active) return;
        setSettings(result.preferences);
        setMemory(memoryResult);
      })
      .catch((error) => { if (active) setNotice(error.message || "Couldn't load your settings."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const update = (section, key, value) => setSettings((current) => ({
    ...current,
    [section]: { ...current[section], [key]: value },
  }));

  const updateModule = (key, value) => setSettings((current) => ({
    ...current,
    ai: { ...current.ai, modules: { ...current.ai.modules, [key]: value } },
  }));

  async function save(section = null) {
    setSaving(true);
    setNotice("");
    try {
      const updates = section ? { [section]: settings[section] } : settings;
      const saved = await saveUserPreferences(updates);
      setSettings(saved);
      setNotice(section ? `${section === "ai" ? "AI" : section === "community" ? "Community" : "Privacy"} settings saved.` : "All settings saved.");
    } catch (error) {
      setNotice(error.message || "Settings could not be saved. Try again.");
    } finally {
      setSaving(false);
    }
  }

  async function resetAll() {
    if (!window.confirm("Reset AI, community and privacy preferences to their defaults?")) return;
    setSettings(DEFAULT_USER_PREFERENCES);
    setSaving(true);
    try {
      await saveUserPreferences(DEFAULT_USER_PREFERENCES);
      setNotice("Settings restored to defaults.");
    } catch (error) {
      setNotice(error.message || "Couldn't reset settings.");
    } finally { setSaving(false); }
  }

  async function exportMemory() {
    try {
      const result = await getMemoryRequest();
      downloadJson("savvix-ai-memory.json", result);
      setNotice("Your AI memory export is ready.");
    } catch (error) { setNotice(error.message); }
  }

  async function clearMemory() {
    if (!window.confirm("Permanently clear the AI memory Savvix has stored for your account? Your chat history will not be deleted.")) return;
    try {
      await getMemoryRequest("DELETE");
      setMemory({ preview: [], conversationCount: 0 });
      setNotice("AI memory cleared.");
    } catch (error) { setNotice(error.message); }
  }

  async function exportHistory() {
    try {
      const { supabase } = await import("../../../lib/supabaseClient");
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

  async function clearHistory() {
    if (!window.confirm("Delete your saved AI chat history from this account and this device? This cannot be undone.")) return;
    try {
      const { supabase } = await import("../../../lib/supabaseClient");
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Please sign in again.");
      const { error } = await supabase.from("ai_chat_messages").delete().eq("user_id", user.id);
      if (error) throw error;
      localStorage.removeItem(`savvix_ai_messages_${user.id}`);
      setNotice("Saved AI chat history deleted.");
    } catch (error) { setNotice(error.message || "History could not be deleted."); }
  }

  const ai = settings.ai;
  const community = settings.community;
  const privacy = settings.privacy;
  const percent = (value) => Math.round(value * 100);

  return (
    <div className="svx-ai-page">
      <div className="svx-ai-wrap">
        <header className="svx-top">
          <div><h1>AI Mode & Community</h1><p className="muted">Tune how Savvix responds, remembers and interacts with the community.</p></div>
          <div className="svx-top-actions">
            <button type="button" className="svx-btn ghost" onClick={resetAll} disabled={loading || saving}>Reset defaults</button>
            <button type="button" className="svx-btn primary" onClick={() => save()} disabled={loading || saving}>{saving ? "Saving…" : "Save all"}</button>
          </div>
        </header>

        {loading ? <div className="settings-loading-skeleton" role="status" aria-label="Loading AI preferences"><span /><span /><span /><span /></div> : null}
        {notice ? <div className="svx-status" role="status" aria-live="polite">{notice}</div> : null}

        <main className="svx-grid">
          <AccordionSection title="AI Personality" subtitle="Tone, creativity and response style" defaultOpen icon="✦">
            <div className="svx-row">
              <div className="svx-field"><label htmlFor="svx-tone">Response tone</label><select id="svx-tone" value={ai.tone} onChange={(e) => update("ai", "tone", e.target.value)}><option value="balanced">Balanced</option><option value="formal">Formal</option><option value="casual">Casual</option><option value="funny">Funny</option></select></div>
              <div className="svx-field"><label htmlFor="svx-creativity">Creativity · {percent(ai.creativity)}%</label><input id="svx-creativity" className="svx-range" type="range" min="0" max="1" step="0.01" value={ai.creativity} onChange={(e) => update("ai", "creativity", Number(e.target.value))} /></div>
              <div className="svx-field"><label htmlFor="svx-length">Response detail · {percent(ai.length)}%</label><input id="svx-length" className="svx-range" type="range" min="0" max="1" step="0.01" value={ai.length} onChange={(e) => update("ai", "length", Number(e.target.value))} /></div>
            </div>
            <div className="svx-row svx-compact">
              <label className="svx-switch">Use humor<input type="checkbox" checked={ai.humor} onChange={(e) => update("ai", "humor", e.target.checked)} /><span className="svx-slider" /></label>
              <label className="svx-switch">More expressive tone<input type="checkbox" checked={ai.emotion} onChange={(e) => update("ai", "emotion", e.target.checked)} /><span className="svx-slider" /></label>
              <div className="svx-cta"><button className="svx-btn primary" onClick={() => save("ai")} disabled={saving || loading}>Save AI style</button></div>
            </div>
          </AccordionSection>

          <AccordionSection title="Memory Control" subtitle="Choose what Savvix remembers about your conversations" icon="◈">
            <div className="svx-row col">
              <label className="svx-switch">Enable AI memory<input type="checkbox" checked={ai.memoryOn} onChange={(e) => update("ai", "memoryOn", e.target.checked)} /><span className="svx-slider" /></label>
              <p className="svx-note">When enabled, Savvix can use its private account memory to make future replies more relevant. This is separate from your saved chat history.</p>
              <div className="svx-memory"><div><strong>Memory snapshot</strong><div className="svx-preview">{memory ? `${memory.conversationCount || 0} stored conversation notes` : "Memory preview unavailable until the server is reachable."}</div></div><button className="svx-btn ghost" onClick={() => setShowMemory((value) => !value)} disabled={!memory}>{showMemory ? "Hide preview" : "Reveal preview"}</button></div>
              {showMemory && <div className="svx-memory-preview">{memory?.preview?.length ? memory.preview.map((line, index) => <p key={`${index}-${line}`}>{line}</p>) : <em>No saved memory notes.</em>}</div>}
              <div className="svx-row svx-memory-actions"><button className="svx-btn" onClick={exportMemory}>Export memory</button><button className="svx-btn danger" onClick={clearMemory}>Clear memory</button></div>
              <div className="svx-cta"><button className="svx-btn primary" onClick={() => save("ai")} disabled={saving || loading}>Save memory settings</button></div>
            </div>
          </AccordionSection>

          <AccordionSection title="System Modes" subtitle="Choose how Savvix balances speed, depth and data use" icon="⌘">
            <div className="svx-row col">
              <label className="svx-switch">Fast mode · limit online response length<input type="checkbox" checked={ai.fastMode} onChange={(e) => setSettings((current) => ({ ...current, ai: { ...current.ai, fastMode: e.target.checked, accurateMode: e.target.checked ? false : current.ai.accurateMode, batterySaver: e.target.checked ? false : current.ai.batterySaver } }))} /><span className="svx-slider" /></label>
              <label className="svx-switch">Accurate mode · prioritize the full AI model<input type="checkbox" checked={ai.accurateMode} onChange={(e) => setSettings((current) => ({ ...current, ai: { ...current.ai, accurateMode: e.target.checked, fastMode: e.target.checked ? false : current.ai.fastMode, batterySaver: e.target.checked ? false : current.ai.batterySaver } }))} /><span className="svx-slider" /></label>
              <label className="svx-switch">Battery saver · avoid cloud model requests<input type="checkbox" checked={ai.batterySaver} onChange={(e) => setSettings((current) => ({ ...current, ai: { ...current.ai, batterySaver: e.target.checked, fastMode: e.target.checked ? false : current.ai.fastMode, accurateMode: e.target.checked ? false : current.ai.accurateMode } }))} /><span className="svx-slider" /></label>
              <p className="svx-note">Choose one mode at a time. Custom tone, creativity and specialist modules use the online model. Battery Saver uses local replies only and may not apply those custom styles.</p>
              <div className="svx-cta"><button className="svx-btn primary" onClick={() => save("ai")} disabled={saving || loading}>Save modes</button></div>
            </div>
          </AccordionSection>

          <AccordionSection title="AI Modules" subtitle="Tell Savvix which specialist styles to emphasize" icon="▦">
            <div className="svx-modules">{Object.entries(ai.modules).map(([key, enabled]) => <label className="svx-module" key={key}><span className="mod-name">{key.charAt(0).toUpperCase() + key.slice(1)}</span><input type="checkbox" checked={enabled} onChange={(e) => updateModule(key, e.target.checked)} /></label>)}</div>
            <p className="svx-note">These preferences guide the response style; they do not unlock external tools or services by themselves.</p>
            <div className="svx-cta"><button className="svx-btn primary" onClick={() => save("ai")} disabled={saving || loading}>Save modules</button></div>
          </AccordionSection>

          <AccordionSection title="Community Behavior" subtitle="Control how your profile and posts appear in shared spaces" icon="◎">
            <div className="svx-row col">
              <label className="svx-switch">Show my profile in the community directory<input type="checkbox" checked={community.publicVisibility} onChange={(e) => update("community", "publicVisibility", e.target.checked)} /><span className="svx-slider" /></label>
              <label className="svx-switch">Post anonymously by default<input type="checkbox" checked={community.anonymousMode} onChange={(e) => update("community", "anonymousMode", e.target.checked)} /><span className="svx-slider" /></label>
              <label className="svx-switch">Allow AI-generated content sharing<input type="checkbox" checked={community.aiGeneratedSync} onChange={(e) => update("community", "aiGeneratedSync", e.target.checked)} /><span className="svx-slider" /></label>
              <label className="svx-switch">Show community post suggestions<input type="checkbox" checked={community.suggestions} onChange={(e) => update("community", "suggestions", e.target.checked)} /><span className="svx-slider" /></label>
              <p className="svx-note">Anonymous mode hides your name and avatar in the public feed. Savvix keeps the ownership link so you can manage or delete your posts. Hiding your profile also removes it from the directory and anonymizes older posts. AI sharing adds a Share to Community action to replies; nothing is posted automatically.</p>
              <div className="svx-cta"><button className="svx-btn primary" onClick={() => save("community")} disabled={saving || loading}>Save community settings</button></div>
            </div>
          </AccordionSection>

          <AccordionSection title="Data & Privacy" subtitle="Manage session privacy and your saved AI data" icon="⌑">
            <div className="svx-row col">
              <label className="svx-switch">Forget this AI session when I leave<input type="checkbox" checked={privacy.forgetAfterSession} onChange={(e) => update("privacy", "forgetAfterSession", e.target.checked)} /><span className="svx-slider" /></label>
              <p className="svx-note">When enabled, AI messages from this session are not written to chat history or saved in this browser. This does not delete history already saved.</p>
              <div className="svx-row svx-memory-actions"><button className="svx-btn" onClick={exportHistory}>Export chat history</button><button className="svx-btn danger" onClick={clearHistory}>Delete chat history</button></div>
              <div className="svx-cta"><button className="svx-btn primary" onClick={() => save("privacy")} disabled={saving || loading}>Save privacy settings</button></div>
            </div>
          </AccordionSection>

          <AccordionSection title="Developer Settings" subtitle="Advanced model generation parameters" icon="⌁">
            <div className="svx-row">
              <div className="svx-field"><label htmlFor="svx-temperature">Temperature · {ai.temperature.toFixed(2)}</label><input id="svx-temperature" className="svx-range" type="range" min="0" max="1" step="0.01" value={ai.temperature} onChange={(e) => update("ai", "temperature", Number(e.target.value))} /></div>
              <div className="svx-field"><label htmlFor="svx-top-p">Top-P · {ai.topP.toFixed(2)}</label><input id="svx-top-p" className="svx-range" type="range" min="0.05" max="1" step="0.01" value={ai.topP} onChange={(e) => update("ai", "topP", Number(e.target.value))} /></div>
            </div>
            <p className="svx-note">These values are sent to the online model when it is used. They do not affect local quick replies.</p>
            <div className="svx-cta"><button className="svx-btn primary" onClick={() => save("ai")} disabled={saving || loading}>Save advanced settings</button></div>
          </AccordionSection>
        </main>
        <footer className="svx-footer">Your preferences are saved to your Savvix account and follow you across signed-in devices.</footer>
      </div>
    </div>
  );
}
