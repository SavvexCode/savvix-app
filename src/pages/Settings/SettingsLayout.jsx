// settingslayout.jsx
import React, { useState, useEffect } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import "./SettingsLayout.css";
import { supabase } from "../../lib/supabaseClient";

export default function SettingsLayout() {
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  // Close the mobile menu after navigating, and prevent the page behind it from scrolling.
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;

    const isMobile = window.matchMedia("(max-width: 768px)").matches;
    const previousOverflow = document.body.style.overflow;
    if (isMobile) document.body.style.overflow = "hidden";

    function handleKeyDown(event) {
      if (event.key === "Escape") setOpen(false);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      if (isMobile) document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  // Listen for auth changes (Supabase)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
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
        <button
          className="topbar-btn"
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-label={open ? "Close settings menu" : "Open settings menu"}
          aria-expanded={open}
          aria-controls="settings-sidebar"
        >
          {open ? "×" : "☰"}
        </button>

        <button className="sav" type="button" aria-label="Back to home" onClick={() => navigate("/home")}>
          ←
        </button>

        <div className="topbar-title">
          <h2>savvix</h2>
        </div>
      </div>

      {/* Mobile drawer backdrop and settings navigation */}
      {open && (
        <button
          className="settings-scrim"
          type="button"
          aria-label="Close settings menu"
          onClick={() => setOpen(false)}
        />
      )}
      <div id="settings-sidebar" className={open ? "settings-sidebar-shell open" : "settings-sidebar-shell"}>
        <Sidebar open={open} onSelect={() => setOpen(false)} />
      </div>

      {/* MAIN CONTENT */}
      <main className="settings-content">
        <Outlet />
      </main>
    </div>
  );
}