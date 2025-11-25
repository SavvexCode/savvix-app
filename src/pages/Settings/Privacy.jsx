import React, { useState } from "react";
import "./Privacy.css";

export default function Privacy() {
  const [privacyMode, setPrivacyMode] = useState(false);
  const [personalization, setPersonalization] = useState(true);
  const [tracking, setTracking] = useState(true);
  const [onlineStatus, setOnlineStatus] = useState(true);

  const [communityVisible, setCommunityVisible] = useState(true);
  const [aiSync, setAiSync] = useState(false);
  const [suggestions, setSuggestions] = useState(true);

  function handleExport(type) {
    alert(`${type} export started (UI only).`);
  }

  function handleClear(type) {
    if (window.confirm(`Are you sure you want to clear ${type}?`)) {
      alert(`${type} cleared (UI only).`);
    }
  }

  function handleSave(section) {
    alert(`${section} preferences saved.`);
  }

  return (
    <div className="privacy-page">
      <div className="privacy-container">
        <h2 className="privacy-title">Privacy Settings</h2>

        {/* ----------- PRIVACY CONTROLS ----------- */}
        <div className="privacy-card">
          <h3>Privacy Controls</h3>

          <label className="switch-row">
            <span>Privacy Mode</span>
            <label className="switch">
              <input
                type="checkbox"
                checked={privacyMode}
                onChange={(e) => setPrivacyMode(e.target.checked)}
              />
              <span className="slider" />
            </label>
          </label>

          <label className="switch-row">
            <span>Disable Personalization</span>
            <label className="switch">
              <input
                type="checkbox"
                checked={!personalization}
                onChange={(e) => setPersonalization(!e.target.checked)}
              />
              <span className="slider" />
            </label>
          </label>

          <label className="switch-row">
            <span>Disable Activity Tracking</span>
            <label className="switch">
              <input
                type="checkbox"
                checked={!tracking}
                onChange={(e) => setTracking(!e.target.checked)}
              />
              <span className="slider" />
            </label>
          </label>

          <label className="switch-row">
            <span>Hide Online Status</span>
            <label className="switch">
              <input
                type="checkbox"
                checked={!onlineStatus}
                onChange={(e) => setOnlineStatus(!e.target.checked)}
              />
              <span className="slider" />
            </label>
          </label>

          <button
            className="btn primary"
            onClick={() => handleSave("Privacy Controls")}
          >
            Save Changes
          </button>
        </div>

        {/* ----------- DATA MANAGEMENT ----------- */}
        <div className="privacy-card">
          <h3>Data Management</h3>

          <div className="data-actions">
            <button
              className="btn"
              onClick={() => handleExport("Interaction History")}
            >
              Export Interaction History
            </button>
            <button
              className="btn"
              onClick={() => handleExport("Profile Data")}
            >
              Export Profile Data
            </button>
            <button
              className="btn"
              onClick={() => handleExport("AI Memory")}
            >
              Export AI Memory
            </button>
          </div>

          <div className="data-actions">
            <button
              className="btn ghost"
              onClick={() => handleClear("Interaction History")}
            >
              Clear Interaction History
            </button>
            <button
              className="btn ghost"
              onClick={() => handleClear("AI Memory")}
            >
              Clear AI Memory
            </button>
          </div>

          <button
            className="btn primary"
            onClick={() => handleSave("Data Management")}
          >
            Save Data Preferences
          </button>
        </div>

        {/* ----------- COMMUNITY VISIBILITY ----------- */}
        <div className="privacy-card">
          <h3>Community Visibility</h3>

          <label className="switch-row">
            <span>Hide Profile from Community</span>
            <label className="switch">
              <input
                type="checkbox"
                checked={!communityVisible}
                onChange={(e) => setCommunityVisible(!e.target.checked)}
              />
              <span className="slider" />
            </label>
          </label>

          <label className="switch-row">
            <span>Disable AI-generated Sync</span>
            <label className="switch">
              <input
                type="checkbox"
                checked={aiSync}
                onChange={(e) => setAiSync(e.target.checked)}
              />
              <span className="slider" />
            </label>
          </label>

          <label className="switch-row">
            <span>Disable Suggestions</span>
            <label className="switch">
              <input
                type="checkbox"
                checked={!suggestions}
                onChange={(e) => setSuggestions(!e.target.checked)}
              />
              <span className="slider" />
            </label>
          </label>

          <button
            className="btn primary"
            onClick={() => handleSave("Community Visibility")}
          >
            Save Community Settings
          </button>
        </div>

        <div className="note muted">
          These settings control how your data and activity interact with Savvix
          services. Future updates will sync this securely with your cloud
          account.
        </div>
      </div>
    </div>
  );
}


