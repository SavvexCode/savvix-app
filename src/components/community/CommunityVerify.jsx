// src/components/Community/CommunityVerify.jsx
import React, { useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import { saveSupabaseTokenForFirebaseUser } from "../../lib/authBridge";
import { getAuth } from "firebase/auth";

export default function CommunityVerify({ onSuccess, onCancel }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e?.preventDefault();
    setError(null);
    setBusy(true);

    try {
      // Try sign in with password (Supabase v2)
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        // If sign-in fails because user doesn't exist, attempt signUp
        if (error?.message?.toLowerCase().includes("invalid login") || error?.status === 400) {
          // attempt to sign up
          const res = await supabase.auth.signUp({
            email,
            password,
          });
          if (res.error) {
            setError(res.error.message || "Signup failed");
            setBusy(false);
            return;
          }
          // After signUp, you might need to signIn to get session (if email confirmation not required, signUp may return session)
          if (res.data?.session) {
            await saveTokenAndNotify(res.data.session);
            return;
          }
          setError("Please check your email to confirm account (if required) then try again.");
          setBusy(false);
          return;
        } else {
          setError(error.message || "Sign in failed");
          setBusy(false);
          return;
        }
      }

      if (data?.session) {
        await saveTokenAndNotify(data.session);
        return;
      }

      setError("Could not get Supabase session. Try again.");
    } catch (e) {
      console.error(e);
      setError(String(e?.message ?? e));
    } finally {
      setBusy(false);
    }
  }

  async function saveTokenAndNotify(session) {
    // Save refresh token in Firestore under firebase uid
    const auth = getAuth();
    const fbUser = auth.currentUser;
    if (!fbUser) {
      setError("Firebase user not signed in.");
      return;
    }
    await saveSupabaseTokenForFirebaseUser(fbUser.uid, session);
    window.location.href = "/community"
  }

  return (
    <div className="svx-modal-backdrop">
      <div className="svx-modal dark">
        <button className="close" onClick={ ()=> window.location.href = "/home"}>✕</button>
        <h2>Community access</h2>
        <p className="muted">We only ask once — this links your account to our community so only real users can post.</p>

        <form onSubmit={handleSubmit}>
          <label>Email</label>
          <input value={email} onChange={(e)=>setEmail(e.target.value)} placeholder="you@example.com" type="email" required />
          <label>Password</label>
          <input value={password} onChange={(e)=>setPassword(e.target.value)} placeholder="Your password" type="password" required />
          {error && <div className="error">{error}</div>}
          <div className="actions">
            <button type="button" onClick={ () => window.location.href = "/home"} disabled={busy}>Cancel</button>
            <button type="submit" className="primary" disabled={busy}>{busy ? "Working…" : "Verify once"}</button>
          </div>
        </form>
      </div>
      <style jsx>{`
        .svx-modal-backdrop { position:fixed; inset:0; display:flex; align-items:center; justify-content:center; background:rgba(0,0,0,.6); }
        .svx-modal.dark { background:#0b0b0c; color:#dfe; padding:20px; border-radius:12px; width:360px; box-shadow:0 10px 40px rgba(0,0,0,.7); }
        .svx-modal .close { position:absolute; right:10px; top:10px; border:none;background:transparent;color:#fff;font-size:18px; }
        input { width:100%; padding:10px; margin:6px 0 12px; background:#111; color:#fff; border:1px solid #222; border-radius:6px; }
        .muted { color:#9aa; font-size:13px; margin-bottom:8px; }
        .error { color:#ff6b6b; margin-bottom:8px; }
        .actions { display:flex; gap:8px; justify-content:flex-end; }
        button.primary { background:#09c37b; color:#041010; padding:8px 14px; border-radius:8px; border:none; }
        button[disabled] { opacity:.6 }
      `}</style>
    </div>
  );
}