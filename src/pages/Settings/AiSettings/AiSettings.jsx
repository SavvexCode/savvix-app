// src/pages/AIMode/AiSettings.jsx
import React, { useRef, useState, useEffect } from "react";
import "./AiSettings.css";

/**
 * AiSettings (Premium Savvix)
 * - Same controls as before (tone, creativity, memory, modules, privacy, dev sliders)
 * - Better visuals, smooth accordion (measured height), keyboard accessible
 * - No backend - use handleSaveSection to wire persistence later
 */

function Chevron({ open }) {
  return (
    <svg className="chev" width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

function AccordionSection({ title, subtitle, icon, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);
  const contentRef = useRef(null);
  const [height, setHeight] = useState("0px");

  useEffect(() => {
    if (!contentRef.current) return;
    // small timeout so transition works even on immediate mount
    requestAnimationFrame(() => {
      setHeight(open ? `${contentRef.current.scrollHeight}px` : "0px");
    });
  }, [open]);

  useEffect(() => {
    function onResize() {
      if (!contentRef.current) return;
      if (open) setHeight(`${contentRef.current.scrollHeight}px`);
    }
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [open]);

  return (
    <div className={`svx-accordion ${open ? "open" : ""}`}>
      <button
        className="svx-acc-head"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <div className="svx-acc-left">
          {icon && <div className="svx-icon" aria-hidden dangerouslySetInnerHTML={{__html: icon}} />}
          <div className="svx-acc-titles">
            <div className="svx-title">{title}</div>
            {subtitle && <div className="svx-sub">{subtitle}</div>}
          </div>
        </div>
        <div className="svx-acc-right">
          <Chevron open={open} />
        </div>
      </button>

      <div
        className="svx-acc-body"
        style={{ height }}
        aria-hidden={!open}
      >
        <div ref={contentRef} className="svx-body-inner">
          {children}
        </div>
      </div>
    </div>
  );
}

export default function AiSettings() {
  const [tone, setTone] = useState("balanced");
  const [creativity, setCreativity] = useState(0.5);
  const [length, setLength] = useState(0.5);
  const [humor, setHumor] = useState(false);
  const [emotion, setEmotion] = useState(false);

  const [memoryOn, setMemoryOn] = useState(false);
  const [memoryPreview, setMemoryPreview] = useState("Short preview of saved memory — hidden for privacy.");
  const [fastMode, setFastMode] = useState(false);
  const [accurateMode, setAccurateMode] = useState(false);
  const [batterySaver, setBatterySaver] = useState(false);
  const [modules, setModules] = useState({
    coding: true,
    cyber: false,
    writer: true,
    translator: false,
    math: false,
  });
  const [communitySync, setCommunitySync] = useState(false);
  const [privacyMode, setPrivacyMode] = useState(false);
  const [temperature, setTemperature] = useState(0.7);
  const [topP, setTopP] = useState(0.9);

  const pct = (v) => Math.round(v * 100);

  function handleSaveSection(name) {
    // hook to persist later (e.g., POST /api/user/{uid}/aiSettings)
    console.log("Save section:", name, {
      tone,
      creativity,
      length,
      humor,
      emotion,
      memoryOn,
      fastMode,
      accurateMode,
      batterySaver,
      modules,
      communitySync,
      privacyMode,
      temperature,
      topP,
    });
    // lightweight friendly toast
    alert(`${name} saved (UI only).`);
  }

  function handleClearMemory() {
    if (!confirm("Clear local memory? This removes stored interactions locally.")) return;
    setMemoryOn(false);
    setMemoryPreview("");
    alert("Memory cleared (UI only).");
  }

  function handleExportMemory() {
    alert("Export requested (UI only).");
  }

  function toggleModule(key) {
    setModules((m) => ({ ...m, [key]: !m[key] }));
  }

  return (
    <div className="svx-ai-page">
      <div className="svx-ai-wrap">
        <header className="svx-top">
          <div>
            <h1>AI Settings</h1>
            <p className="muted">Fine tune Savvix's behavior — concise, bold, and in your control.</p>
          </div>
          <div className="svx-top-actions">
            <button className="svx-btn ghost" onClick={() => { setTone("balanced"); setCreativity(0.5); setLength(0.5); }}>Reset UI</button>
            <button className="svx-btn primary" onClick={() => handleSaveSection("All Settings")}>Save All</button>
          </div>
        </header>

        <main className="svx-grid">
          <AccordionSection
            title="AI Personality"
            subtitle="Tone, creativity & length"
            defaultOpen
            icon={`<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 2v20" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M5 7h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`}
          >
            <div className="svx-row">
              <div className="svx-field">
                <label>Tone</label>
                <select value={tone} onChange={(e)=>setTone(e.target.value)}>
                  <option value="balanced">Balanced</option>
                  <option value="formal">Formal</option>
                  <option value="casual">Casual</option>
                  <option value="funny">Funny</option>
                </select>
              </div>

              <div className="svx-field">
                <label>Creativity — {pct(creativity)}%</label>
                <input className="svx-range" type="range" min={0} max={1} step={0.01} value={creativity} onChange={(e)=>setCreativity(Number(e.target.value))} />
              </div>

              <div className="svx-field">
                <label>Length — {pct(length)}%</label>
                <input className="svx-range" type="range" min={0} max={1} step={0.01} value={length} onChange={(e)=>setLength(Number(e.target.value))} />
              </div>
            </div>

            <div className="svx-row svx-compact">
              <label className="svx-switch">Humor
                <input type="checkbox" checked={humor} onChange={(e)=>setHumor(e.target.checked)} />
                <span className="svx-slider" />
              </label>

              <label className="svx-switch">Emotion
                <input type="checkbox" checked={emotion} onChange={(e)=>setEmotion(e.target.checked)} />
                <span className="svx-slider" />
              </label>

              <div className="svx-cta">
                <button className="svx-btn primary" onClick={()=>handleSaveSection("Personality")}>Save</button>
                <button className="svx-btn ghost" onClick={()=>{ setTone("balanced"); setCreativity(0.5); setLength(0.5); setHumor(false); setEmotion(false);}}>Reset</button>
              </div>
            </div>
          </AccordionSection>

          <AccordionSection
            title="Memory Control"
            subtitle="What Savvix remembers"
            icon={`<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M4 7h16v10H4z" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`}
          >
            <div className="svx-row col">
              <div className="svx-field">
                <label>Memory</label>
                <div className="svx-row">
                  <label className="svx-switch">
                    Enable memory
                    <input type="checkbox" checked={memoryOn} onChange={(e)=>setMemoryOn(e.target.checked)} />
                    <span className="svx-slider" />
                  </label>
                  <button className="svx-btn" onClick={handleClearMemory}>Clear</button>
                  <button className="svx-btn" onClick={handleExportMemory}>Export</button>
                </div>
              </div>

              <div className="svx-field">
                <label>Memory preview</label>
                <div className="svx-memory">
                  <div className="svx-preview">{memoryPreview || <em>No memory stored</em>}</div>
                  <div className="svx-preview-actions">
                    <button className="svx-btn ghost" onClick={()=>alert("Reveal preview (UI only).")}>Reveal</button>
                  </div>
                </div>
              </div>

              <div className="svx-cta">
                <button className="svx-btn primary" onClick={()=>handleSaveSection("Memory")}>Save</button>
              </div>
            </div>
          </AccordionSection>

          <AccordionSection
            title="System Modes"
            subtitle="Performance & behavior"
            icon={`<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 3v18" stroke="currentColor" stroke-width="1.6"/><path d="M3 12h18" stroke="currentColor" stroke-width="1.6"/></svg>`}
          >
            <div className="svx-row toggles">
              <label className="svx-switch">Fast Mode
                <input type="checkbox" checked={fastMode} onChange={(e)=>setFastMode(e.target.checked)} />
                <span className="svx-slider" />
              </label>

              <label className="svx-switch">Accurate Mode
                <input type="checkbox" checked={accurateMode} onChange={(e)=>setAccurateMode(e.target.checked)} />
                <span className="svx-slider" />
              </label>

              <label className="svx-switch">Battery Saver
                <input type="checkbox" checked={batterySaver} onChange={(e)=>setBatterySaver(e.target.checked)} />
                <span className="svx-slider" />
              </label>

              <div className="svx-cta">
                <button className="svx-btn primary" onClick={()=>handleSaveSection("Modes")}>Save</button>
              </div>
            </div>
          </AccordionSection>

          <AccordionSection
            title="AI Modules"
            subtitle="Enable capability modules"
            icon={`<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M4 7h16v10H4z" stroke="currentColor" stroke-width="1.6"/></svg>`}
          >
            <div className="svx-modules">
              {Object.keys(modules).map((k) => (
                <label className="svx-module" key={k}>
                  <div className="mod-name">{k}</div>
                  <input type="checkbox" checked={modules[k]} onChange={()=>toggleModule(k)} />
                </label>
              ))}
            </div>

            <div className="svx-cta">
              <button className="svx-btn primary" onClick={()=>handleSaveSection("Modules")}>Save Modules</button>
            </div>
          </AccordionSection>

          <AccordionSection
            title="Community Behavior"
            subtitle="How Savvix behaves in shared spaces"
            icon={`<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 2a5 5 0 015 5v1" stroke="currentColor" stroke-width="1.6"/></svg>`}
          >
            <div className="svx-row col">
              <label className="svx-switch">Auto-sync content
                <input type="checkbox" checked={communitySync} onChange={(e)=>setCommunitySync(e.target.checked)} />
                <span className="svx-slider" />
              </label>

              <label className="svx-switch">Public visibility
                <input type="checkbox" />
                <span className="svx-slider" />
              </label>

              <div className="svx-cta">
                <button className="svx-btn primary" onClick={()=>handleSaveSection("Community")}>Save</button>
              </div>
            </div>
          </AccordionSection>

          <AccordionSection
            title="Data & Privacy"
            subtitle="Export, delete, session options"
            icon={`<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" stroke="currentColor" stroke-width="1.6"/><path d="M7 10l5-5 5 5" stroke="currentColor" stroke-width="1.6"/></svg>`}
          >
            <div className="svx-field">
              <label>Privacy Mode</label>
              <label className="svx-switch">Forget after session
                <input type="checkbox" checked={privacyMode} onChange={(e)=>setPrivacyMode(e.target.checked)} />
                <span className="svx-slider" />
              </label>
            </div>

            <div className="svx-row">
              <button className="svx-btn" onClick={()=>alert("Export (UI only)")}>Export History</button>
              <button className="svx-btn ghost" onClick={handleClearMemory}>Delete History</button>
            </div>

            <div className="svx-cta">
              <button className="svx-btn primary" onClick={()=>handleSaveSection("Privacy")}>Save</button>
            </div>
          </AccordionSection>

          <AccordionSection
            title="Developer Settings"
            subtitle="Advanced (hidden) sliders"
            icon={`<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 6v12" stroke="currentColor" stroke-width="1.6"/></svg>`}
          >
            <div className="svx-row col">
              <div className="svx-field">
                <label>Temperature — {temperature.toFixed(2)}</label>
                <input className="svx-range" type="range" min={0} max={1} step={0.01} value={temperature} onChange={(e)=>setTemperature(Number(e.target.value))} />
              </div>
              <div className="svx-field">
                <label>Top-P — {topP.toFixed(2)}</label>
                <input className="svx-range" type="range" min={0} max={1} step={0.01} value={topP} onChange={(e)=>setTopP(Number(e.target.value))} />
              </div>

              <div className="svx-note muted">Dev sliders are UI-only placeholders — wire to model API to take effect.</div>

              <div className="svx-cta">
                <button className="svx-btn primary" onClick={()=>handleSaveSection("Developer")}>Save</button>
              </div>
            </div>
          </AccordionSection>

        <footer className="svx-footer">
            <div className="muted">Settings are stored locally for now. Wire persistence in <code>handleSaveSection</code>.Osagwira ngati simuzivetsa😁.thank you!</div>
          </footer>
        </main>
      </div>
    </div>
  );
}