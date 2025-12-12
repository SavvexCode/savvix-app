// settingslayout.jsx
import React, { useState, useEffect } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import "./SettingsLayout.css";
import { supabase } from "../../lib/supabaseClient";

export default function SettingsLayout() {
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(null);
  const navigate = useNavigate();

  // Listen for auth changes (Supabase)
  useEffect(() => {
    const current = supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession);
      }
    );

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const DEV_MODE = false;

  // Not signed in
  if (!session && !DEV_MODE) {
    return (
      <div
        style={{
          padding: "40px",
          textAlign: "center",
          color: "#fff",
          background: "#000",
          height: "100vh",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <h2>Please sign in to access this feature.</h2>

        <div style={{ marginTop: "20px", display: "flex", gap: "12px" }}>
          <button
            style={{
              padding: "10px 18px",
              background: "#16a34a",
              borderRadius: "6px",
              border: "none",
              color: "#fff",
              cursor: "pointer",
            }}
            onClick={() => navigate("/")}
          >
            Sign In
          </button>

          <button
            style={{
              padding: "10px 18px",
              background: "#333",
              borderRadius: "6px",
              border: "none",
              color: "#fff",
              cursor: "pointer",
            }}
            onClick={() => navigate("/home")}
          >
            Continue as Guest
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="settings-layout">
      {/* TOP BAR */}
      <div className="topbar">
        <button className="topbar-btn" onClick={() => setOpen(!open)}>
          ☰
        </button>

        <button className="sav" onClick={() => navigate("/home")}>
          ←
        </button>

        <div className="topbar-title">
          <h2>savvix</h2>
        </div>
      </div>

      {/* SIDEBAR */}
      <Sidebar open={open} onSelect={() => setOpen(false)} />

      {/* MAIN CONTENT */}
      <main className="settings-content">
        <Outlet />
      </main>
    </div>
  );
}