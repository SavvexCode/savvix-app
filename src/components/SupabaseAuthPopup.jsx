// SupabaseAuthPopup.jsx
import React, { useState } from "react";
import { supabase } from "../lib/supabaseClient";

export default function SupabaseAuthPopup({ onDone }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleContinue = async () => {
    setError("");

    if (!email || !password) {
      setError("Please fill in all fields.");
      return;
    }

    setLoading(true);

    // 🔥 Try login first
    const { error: loginError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (!loginError) {
      setLoading(false);
      onDone();
      return;
    }

    // 🔥 If login failed because user doesn't exist → sign up
    if (
      loginError.message.toLowerCase().includes("invalid login") ||
      loginError.message.toLowerCase().includes("not found")
    ) {
      const { error: signupError } = await supabase.auth.signUp({
        email,
        password,
      });

      setLoading(false);

      if (signupError) {
        setError(signupError.message);
        return;
      }

      onDone();
      return;
    }

    // 🔥 Other login errors
    setLoading(false);
    setError(loginError.message);
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "transparent",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
      }}
    >
      <div
        style={{
          width: "90%",
          maxWidth: "350px",
          background: "rgba(0,0,0,0.8",
          borderRadius: "10px",
          padding: "25px",
          boxShadow: "0 4px 14px rgba(0,0,0,0.3)",
          textAlign: "center",
          border: "1px solid black",
        }}
      >
        <h3 style={{ marginBottom: "10px" }}>Verify Your Savvix Account</h3>
        <p style={{ fontSize: "14px", marginBottom: "20px", color: "#10c9e9ff" }}>
          Enter your email and password.  
          This is required once unless you logout.<br></br><span style={{ color: "red"}}>We are sorry to inform you that your data in profiles has been lost please refill the info and enjoy new features in community.Thank you!.</span><br/><span style={{ color: "green", fontFamily: "Exo 2",}}>The Community is still in development so please report any bugs and be patient.<i/></span>
        </p>

        {/* Email */}
        <label style={{ display: "block", textAlign: "left", marginBottom: "5px" }}>
          Email
        </label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{
            width: "100%",
            padding: "12px",
            border: "1px solid #4d4b52ff",
            borderRadius: "6px",
            fontSize: "15px",
            marginBottom: "15px",
          }}
        />

        {/* Password */}
        <label style={{ display: "block", textAlign: "left", marginBottom: "5px" }}>
          Password
        </label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{
            width: "100%",
            padding: "12px",
            border: "1px solid #6e6a6aff",
            borderRadius: "6px",
            fontSize: "15px",
            marginBottom: "15px",
          }}
        />

        {error && (
          <p style={{ color: "red", fontSize: "14px", marginBottom: "15px" }}>
            {error}
          </p>
        )}

        <button
          disabled={loading}
          onClick={handleContinue}
          style={{
            width: "100%",
            padding: "12px",
            background: "#111",
            color: "#fff",
            border: "none",
            borderRadius: "6px",
            fontSize: "16px",
            cursor: "pointer",
            opacity: loading ? 0.6 : 1,
          }}
        >
          {loading ? "Please wait..." : "Continue"}
        </button>
      </div>
    </div>
  );
}