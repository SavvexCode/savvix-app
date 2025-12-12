// Home.jsx
import React, { useEffect, useState } from "react";
import "./Home.css";
import { Link, useNavigate } from "react-router-dom";
import { auth } from "../firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { supabase } from "../lib/supabaseClient";
import SupabaseAuthPopup from "../components/SupabaseAuthPopup";

export default function Home() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [showSupabaseVerify, setShowSupabaseVerify] = useState(false);
  const [userEmail, setUserEmail] = useState("");

  // 🔥 1️⃣ FIREBASE USER CHECK (guest / normal login)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      const isGuest = localStorage.getItem("savvixGuest");

      // No Firebase user and not a guest → go to landing
      if (!user && !isGuest) {
        navigate("/");
        return;
      }

      // Guest → skip supabase
      if (isGuest === "true") {
        setLoading(false);
        return;
      }

      // Firebase user → store email for popup login
      if (user?.email) {
        setUserEmail(user.email);
      }

      setLoading(false);
    });

    return () => unsub();
  }, []);

  // 🔥 2️⃣ SUPABASE SESSION CHECK (should always run on page load)
  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();

      // If Supabase session missing → show popup
      if (!session) {
        setShowSupabaseVerify(true);
      }
    };

    checkSession();
  }, []);

  // 🔥 3️⃣ After popup successfully verifies supabase login
  const handleVerified = () => {
    localStorage.setItem("supabaseVerified", "true");
    setShowSupabaseVerify(false);
  };

  // 🔥 4️⃣ Logout clears everything
  const handleLogout = async () => {
    try {
      await signOut(auth);
      localStorage.clear();
      sessionStorage.clear();
      navigate("/");
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  if (loading) return <p>Loading...</p>;

  return (
    <div className="home-container">

      {/* 🔥 SUPABASE AUTH POPUP */}
      {showSupabaseVerify && (
        <SupabaseAuthPopup email={userEmail} onDone={handleVerified} />
      )}

      <div className="overlay"></div>

      {/* Navbar */}
      <header className="navbar">
        <h1 className="logo">SAVVIX</h1>
        <nav className="nav-buttons">
          <Link to="/ai" className="nav-btn">AI MODE</Link>
          <Link to="/community" className="nav-btn">COMMUNITY</Link>
          <Link to="/Settings" className="nav-btn">PROFILE</Link>
          <Link to="/contact" className="nav-btn">CONTACT</Link>
        </nav>
      </header>

      {/* Main Content */}
      <main className="home-content">
        <h2>Welcome to <span>Savvix</span></h2>
        <p><i>Your AI-powered campus companion — fast, discreet and ready to help.</i></p>
        <Link to="/ai" className="launch-btn">⚡ Launch AI Mode</Link>
      </main>
    </div>
  );
}