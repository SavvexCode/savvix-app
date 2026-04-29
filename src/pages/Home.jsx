// Home.jsx
import React, { useEffect, useState } from "react";
import "./Home.css";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { auth } from "../firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { supabase } from "../lib/supabaseClient";
import SupabaseAuthPopup from "../components/SupabaseAuthPopup";

export default function Home() {
  const navigate = useNavigate();
  const location = useLocation(); // 🔥 THIS is the key

  const [loading, setLoading] = useState(true);
  const [showSupabaseVerify, setShowSupabaseVerify] = useState(false);
  const [userEmail, setUserEmail] = useState("");

  // 🔥 Detect if we're inside chat route
  const isChatPage = location.pathname.includes("/community/chat");

  // ================= FIREBASE CHECK =================
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      const isGuest = localStorage.getItem("savvixGuest");

      if (!user && !isGuest) {
        navigate("/");
        return;
      }

      if (isGuest === "true") {
        setLoading(false);
        return;
      }

      if (user?.email) {
        setUserEmail(user.email);
      }

      setLoading(false);
    });

    return () => unsub();
  }, []);

  // ================= SUPABASE CHECK =================
  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        setShowSupabaseVerify(true);
      }
    };

    checkSession();
  }, []);

  const handleVerified = () => {
    localStorage.setItem("supabaseVerified", "true");
    setShowSupabaseVerify(false);
  };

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

      {showSupabaseVerify && (
        <SupabaseAuthPopup email={userEmail} onDone={handleVerified} />
      )}

      <div className="overlay"></div>

      {/* 🔥 NAVBAR ONLY SHOWS IF NOT IN CHAT */}
      {!isChatPage && (
        <header className="navbar">
          <h1 className="logo">SAVVIX</h1>
          <nav className="nav-buttons">
            <Link to="/ai" className="nav-btn">AI MODE</Link>
            <Link to="/community" className="nav-btn">COMMUNITY</Link>
            <Link to="/Settings" className="nav-btn">PROFILE</Link>
            <Link to="/contact" className="nav-btn">CONTACT</Link>
          </nav>
        </header>
      )}

      <main className="home-content">
        <h2>Welcome to <span>Savvix</span></h2>
        <p><i>Your AI-powered campus companion — fast, discreet and ready to help.</i></p>
        <Link to="/ai" className="launch-btn">⚡ Launch AI Mode</Link>
      </main>
    </div>
  );
}