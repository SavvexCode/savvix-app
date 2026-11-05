import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Landing.css";
import { supabase } from "../lib/supabaseClient";

export default function Landing() {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("savvixRemember");
    const signedOut = localStorage.getItem("savvixSignedOut");
    if (saved === "true" && signedOut !== "true") navigate("/home");
  }, [navigate]);

  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
      if (authError) throw authError;
      if (remember) localStorage.setItem("savvixRemember", "true");
      else localStorage.removeItem("savvixRemember");
      localStorage.removeItem("savvixSignedOut");
      navigate("/home");
    } catch {
      setError("Login failed. Check your email or password.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const { error: authError } = await supabase.auth.signUp({ email, password });
      if (authError) throw authError;
      navigate("/home");
    } catch {
      setError("Registration failed. Try another email.");
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = () => {
    localStorage.setItem("savvixGuest", "true");
    navigate("/home");
  };

  const switchMode = (loginMode) => {
    setIsLogin(loginMode);
    setError("");
  };

  return (
    <main className="landing-page">
      <section className="landing-story" aria-label="About Savvix">
        <a className="landing-brand" href="/" aria-label="Savvix home"><span>.</span></a>
        <div className="story-content">
          <div className="story-wordmark" aria-label="Savvix">savvix<span>.</span></div>
          <p className="story-eyebrow">A PLACE TO LEARN, SHARE & MOVE FORWARD</p>
          <h1>Learning gets better<br />when we <span>do it together.</span></h1>
          <p className="story-description">
            Savvix brings students, educators and working professionals into one space
            to exchange knowledge, find guidance and make the next step feel a little less distant.
          </p>
          <div className="story-highlights">
            <span>Learn from each other</span>
            <span>Find your people</span>
            <span>Explore what comes next</span>
          </div>
        </div>
        <p className="story-footer">More than a platform. A community in progress.</p>
      </section>

      <section className="landing-auth" aria-label={isLogin ? "Sign in" : "Create an account"}>
        <a className="auth-mobile-brand" href="/" aria-label="Savvix home">savvix<span>.</span></a>
        <div className="auth-panel">
          <div className="auth-heading">
            <h2>{isLogin ? "Welcome back" : "Join Savvix"}</h2>
            <p>{isLogin ? "Sign in to continue to your learning space." : "Create an account and find your community."}</p>
          </div>

          <div className="auth-switch" role="tablist" aria-label="Account access">
            <button type="button" role="tab" aria-selected={isLogin} className={isLogin ? "active" : ""} onClick={() => switchMode(true)}>Sign in</button>
            <button type="button" role="tab" aria-selected={!isLogin} className={!isLogin ? "active" : ""} onClick={() => switchMode(false)}>Sign up</button>
          </div>

          <form className="auth-form" onSubmit={isLogin ? handleLogin : handleRegister}>
            <label htmlFor="savvix-email">Email</label>
            <input id="savvix-email" type="email" autoComplete="email" placeholder="Email address" value={email} onChange={(event) => setEmail(event.target.value)} required />

            <label htmlFor="savvix-password">Password</label>
            <div className="password-input-wrap">
              <input id="savvix-password" type={showPassword ? "text" : "password"} autoComplete={isLogin ? "current-password" : "new-password"} placeholder="Password" value={password} onChange={(event) => setPassword(event.target.value)} required />
              <button className="password-visibility-toggle" type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>
                {showPassword ? (
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.2A10.8 10.8 0 0112 5c5.2 0 8.8 4.5 10 7-.4.9-1.2 2.1-2.4 3.2M6.2 6.2C3.9 7.7 2.5 10 2 12c1.2 2.5 4.8 7 10 7 1.3 0 2.5-.3 3.6-.8" /></svg>
                ) : (
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
                )}
              </button>
            </div>

            {!isLogin && <>
              <label htmlFor="savvix-confirm-password">Confirm password</label>
              <div className="password-input-wrap">
                <input id="savvix-confirm-password" type={showConfirmPassword ? "text" : "password"} autoComplete="new-password" placeholder="Confirm password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
                <button className="password-visibility-toggle" type="button" onClick={() => setShowConfirmPassword((visible) => !visible)} aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"} aria-pressed={showConfirmPassword}>
                  {showConfirmPassword ? (
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.2A10.8 10.8 0 0112 5c5.2 0 8.8 4.5 10 7-.4.9-1.2 2.1-2.4 3.2M6.2 6.2C3.9 7.7 2.5 10 2 12c1.2 2.5 4.8 7 10 7 1.3 0 2.5-.3 3.6-.8" /></svg>
                  ) : (
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
                  )}
                </button>
              </div>
            </>}

            {error && <p className="auth-error" role="alert">{error}</p>}

            {isLogin && <label className="remember-row">
              <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
              <span className="remember-box" aria-hidden="true" />
              <span>Remember me</span>
            </label>}

            <button className="auth-submit" type="submit" disabled={loading}>
              {loading ? (isLogin ? "Signing in..." : "Creating account...") : (isLogin ? "SIGN IN" : "CREATE ACCOUNT")}
            </button>
          </form>

          <div className="auth-bottom">
            <span>{isLogin ? "New to Savvix?" : "Already have an account?"}</span>
            <button type="button" onClick={() => switchMode(!isLogin)}>{isLogin ? "Create account" : "Sign in"}</button>
          </div>
          {isLogin && <button type="button" className="guest-button" onClick={handleContinue}>Continue as guest</button>}
        </div>
      </section>
    </main>
  );
}
