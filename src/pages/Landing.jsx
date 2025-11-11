import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Landing.css";
import { auth } from "../firebase";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from "firebase/auth";

export default function Landing() {
  const navigate = useNavigate();

  // track whether user is on login or signup form
  const [isLogin, setIsLogin] = useState(true);

  // form input states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // ---- LOGIN HANDLER ----
  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      console.log("✅ Login success!");
      navigate("/home"); // redirect to home after successful login
    } catch (err) {
      console.error("❌ Login error:", err.message);
      setError("Login failed. Check your email or password.");
    } finally {
      setLoading(false);
    }
  };

  // ---- REGISTER HANDLER ----
  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await createUserWithEmailAndPassword(auth, email, password);
      console.log("✅ Registration success!");
      navigate("/home");
    } catch (err) {
      console.error("❌ Registration error:", err.message);
      setError("Registration failed. Try another email.");
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = () => {
    navigate("/home"); // guest navigation (unchanged)
  };

  return (
    <div className="landing-container">
      {/* Glass card wrapper */}
      <div className={`glass-card ${isLogin ? "show-login" : "show-signup"}`}>
        {/* ---------- LOGIN FORM ---------- */}
        <form className="form login-form" onSubmit={handleLogin}>
          <h3 id="logo">SAVVIX</h3>
          <h2>Welcome Back</h2>
          <p className="subtitle">Login to your Savvix account</p>

          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error && <p className="error-text">{error}</p>}

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>

          <p className="switch-text">
            Don't have an account?{" "}
            <span onClick={() => setIsLogin(false)}>Sign up</span>
          </p>

          <p className="guest-link" onClick={handleContinue}>
            Continue as Guest
          </p>
        </form>

        {/* ---------- SIGN-UP FORM ---------- */}
        <form className="form signup-form" onSubmit={handleRegister}>
          <h2>Create Account</h2>
          <p className="subtitle">Join the future of digital campus innovation</p>

          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Confirm Password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />

          {error && <p className="error-text">{error}</p>}

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? "Registering..." : "Register"}
          </button>

          <p className="switch-text">
            Already have an account?{" "}
            <span onClick={() => setIsLogin(true)}>Login</span>
          </p>
        </form>
      </div>
    </div>
  );
}