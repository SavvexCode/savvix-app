//landing.jsx
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./Landing.css";
import { auth } from "../firebase";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from "firebase/auth";

export default function Landing() {
  const navigate = useNavigate();

  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Remember Me
  const [remember, setRemember] = useState(false);

  // Auto redirect if remembered
  useEffect(() => {
    const saved = localStorage.getItem("savvixRemember");
    const signedOut = localStorage.getItem("savvixSignedOut");

    if (saved === "true" && signedOut !== "true"){
      navigate("/home")
    } 
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await signInWithEmailAndPassword(auth, email, password);

      if (remember) {
        localStorage.setItem("savvixRemember", "true");
      }
      localStorage.removeItem("savvixSignedOut");

      navigate("/home");
    } catch (err) {
      setError("Login failed. Check your email or password.");
    } finally {
      setLoading(false);
    }
  };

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
      navigate("/home");
    } catch (err) {
      setError("Registration failed. Try another email.");
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = () => {
    localStorage.setItem("savvixGuest", "true");
    navigate("/home");
  };

  return (
    <div className="landing-container">
      <div className={`glass-card ${isLogin ? "show-login" : "show-signup"}`}>
        {/* LOGIN FORM */}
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

          {/* Remember Me — under login */}
          <label
            className="savvix-remember">
            <input
              type="checkbox"
              checked={remember}
              onChange={() => setRemember(!remember)}
            />
            <span className="checkmark"></span>
            <p className={remember ? "spark-text" : ""}>Remember Me</p>
          </label>

          <p className="switch-text">
            Don't have an account?{" "}
            <span onClick={() => setIsLogin(false)}>Sign up</span>
          </p>

          <p className="guest-link" onClick={handleContinue}>
            Continue as Guest
          </p>
        </form>

        {/* SIGN UP FORM */}
        <form className="form signup-form" onSubmit={handleRegister}>
          <h2>Create Account</h2>
          <p className="subtitle">
            Join the future of digital campus innovation
          </p>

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