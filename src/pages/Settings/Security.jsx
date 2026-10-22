// src/pages/Settings/Security.jsx
import React, { useEffect, useState } from "react";
import "./Security.css";
import { supabase } from "../../lib/supabaseClient";

export default function Security() {
  const [user, setUser] = useState(null);

  const [info, setInfo] = useState({
    email: "",
    uid: "",
    createdAt: "",
    lastLogin: "",
    emailVerified: false,
  });

  const [newEmail, setNewEmail] = useState("");
  const [oldPass, setOldPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");

  const [loading, setLoading] = useState(false);
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data?.user || null));
  }, []);

  useEffect(() => {
    if (!user) return;
    setInfo({
      email: user.email || "",
      uid: user.id || "",
      createdAt: user.created_at ? new Date(user.created_at).toLocaleString() : "",
      lastLogin: user.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleString() : "",
      emailVerified: !!user.email_confirmed_at,
    });
  }, [user]);

  // ---------------------------
  // COPY UID
  // ---------------------------
  function handleCopyUid() {
    navigator.clipboard.writeText(info.uid);
    alert("UID copied to clipboard");
  }

  // ---------------------------
  // CHANGE EMAIL
  // ---------------------------
  async function handleEmailUpdate() {
    if (!newEmail.trim()) return alert("Enter a new email.");

    try {
      setLoading(true);

      const { error: verifyError } = await supabase.auth.signInWithPassword({ email: info.email, password: oldPass || prompt("Enter your current password to confirm:") || "" });
      if (verifyError) throw verifyError;
      const { error } = await supabase.auth.updateUser({ email: newEmail.trim() });
      if (error) throw error;
      alert("Email updated.");
      setInfo((i) => ({ ...i, email: newEmail }));
      setNewEmail("");
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  }

  // ---------------------------
  // CHANGE PASSWORD
  // ---------------------------
  async function handlePasswordUpdate() {
    if (!oldPass.trim()) return alert("Enter old password.");
    if (!newPass.trim()) return alert("Enter new password.");
    if (newPass !== confirmPass) return alert("Passwords don't match.");

    try {
      setLoading(true);
      const { error: verifyError } = await supabase.auth.signInWithPassword({ email: info.email, password: oldPass });
      if (verifyError) throw verifyError;
      const { error } = await supabase.auth.updateUser({ password: newPass });
      if (error) throw error;
      alert("Password updated.");
      setOldPass("");
      setNewPass("");
      setConfirmPass("");
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  }

  // ---------------------------
  // EMAIL VERIFICATION
  // ---------------------------
  async function handleVerifyEmail() {
    try {
      const { error } = await supabase.auth.resend({ type: "signup", email: user?.email });
      if (error) throw error;
      alert("Verification email sent. Check your inbox.");
    } catch (err) {
      alert(err.message);
    }
  }

  // ---------------------------
  // SIGN OUT
  // ---------------------------
  async function handleSignoutDevice() {
    await supabase.auth.signOut();
    localStorage.clear();
    sessionStorage.clear();
    window.location.href = "/";
  }

  async function handleSignoutEverywhere() {
    await supabase.auth.signOut({ scope: "global" });
    window.location.href = "/";
  }

  return (
    <div className="security-page">
      <div className="security-container">

        {/* ---------------- ACCOUNT INFO ---------------- */}
        <div className="sec-card">
          <h2>Account Info</h2>

          <div className="info-row">
            <label>Email</label>
            <div className="value">{info.email}</div>
          </div>

          <div className="info-row uid-row">
            <label>UID</label>
            <div className="uid-box">
              <span className="value uid">{info.uid}</span>
              <button className="copy-btn" onClick={handleCopyUid}>Copy</button>
            </div>
          </div>

          <div className="info-row">
            <label>Account Created</label>
            <div className="value">{info.createdAt}</div>
          </div>

          <div className="info-row">
            <label>Last Login</label>
            <div className="value">{info.lastLogin}</div>
          </div>

          <div className="info-row">
            <label>Email Verified</label>
            <div className={info.emailVerified ? "verified" : "not-verified"}>
              {info.emailVerified ? "Verified ✔" : "Not Verified ✖"}
            </div>
          </div>

          {!info.emailVerified && (
            <button className="btn verify" onClick={handleVerifyEmail}>
              Verify Email Now
            </button>
          )}
        </div>

        {/* ---------------- CHANGE EMAIL ---------------- */}
        <div className="sec-card">
          <h2>Change Email</h2>

          <div className="field">
            <label>New Email</label>
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="Enter new email"
            />
          </div>

          <button className="btn primary" onClick={handleEmailUpdate} disabled={loading}>
            Update Email
          </button>
        </div>

        {/* ---------------- CHANGE PASSWORD ---------------- */}
        <div className="sec-card">
          <h2>Change Password</h2>

          <div className="field pass-field">
            <label>Old Password</label>
            <input
              type={showOld ? "text" : "password"}
              value={oldPass}
              onChange={(e) => setOldPass(e.target.value)}
            />
            <span className="eye" onClick={() => setShowOld(!showOld)}>
              {showOld ? "👁️" : "👁️‍🗨️"}
            </span>
          </div>

          <div className="field pass-field">
            <label>New Password</label>
            <input
              type={showNew ? "text" : "password"}
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
            />
            <span className="eye" onClick={() => setShowNew(!showNew)}>
              {showNew ? "👁️" : "👁️‍🗨️"}
            </span>
          </div>

          <div className="field pass-field">
            <label>Confirm New Password</label>
            <input
              type={showConfirm ? "text" : "password"}
              value={confirmPass}
              onChange={(e) => setConfirmPass(e.target.value)}
            />
            <span className="eye" onClick={() => setShowConfirm(!showConfirm)}>
              {showConfirm ? "👁️" : "👁️‍🗨️"}
            </span>
          </div>

          <button className="btn primary" onClick={handlePasswordUpdate} disabled={loading}>
            Update Password
          </button>
        </div>

        {/* ---------------- SIGN OUT ---------------- */}
        <div className="sec-card danger-zone">
          <h2>Sign Out</h2>

          <button className="btn red" onClick={handleSignoutDevice}>
            Sign Out (This Device)
          </button>

          <button className="btn red-outline" onClick={handleSignoutEverywhere}>
            Sign Out Everywhere
          </button>

          <p className="security-notes">
            • Signing out everywhere may require browser refresh  
            • Use a strong password  
            • Never share login credentials  
          </p>
        </div>

      </div>
    </div>
  );
}
