import React from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useState } from "react";
import Sidebar from "./Sidebar";
import "./SettingsLayout.css";
import { auth } from "../../firebase";
import { db } from "../../firebase";
import { onAuthStateChanged } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";


onAuthStateChanged(auth, user => {
  if (!user) return;
  const udoc = doc(db, "users", user.uid);
  const unsub = onSnapshot(udoc, snap => {
    const data = snap.data();
    if (!data || !data.sessionRevokedAt) return;
    // If sessionRevokedAt exists, sign out (this is how we "force" sign-out)
    // Optional: check timestamps vs a sessionStart saved locally
    auth.signOut();
  });
  // keep unsub to call later
});




export default function SettingsLayout() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const DEV_MODE = false;

    if (!auth.currentUser && !DEV_MODE) {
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
          alignItems: "center"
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
              cursor: "pointer"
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
              cursor: "pointer"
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

      {/* TOP BAR (always visible) */}
      <div className="topbar">
        <button className="topbar-btn" onClick={() => setOpen(!open)}>
          ☰
        </button>

        <button className="sav" onClick={() => navigate("/home")}>
          ←
        </button>

        < div className="topbar-title">
          <h2>savvix</h2>
        
        </div>

        {/* optional icons later */}
        {/* <button className="topbar-btn">🌗</button> */}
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


