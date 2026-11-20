// Home.jsx
import React, { useEffect, useState } from "react";
import "./Home.css";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

export default function Home() {
  const navigate = useNavigate();
  const location = useLocation(); // 🔥 THIS is the key

  const [loading, setLoading] = useState(true);
  const [isMoltbookAdmin, setIsMoltbookAdmin] = useState(false);

  // Detect if we're inside chat route
  const isChatPage = location.pathname.includes("/community/chat");

  // ================= SUPABASE AUTH CHECK =================
  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setIsMoltbookAdmin(session?.user?.email?.trim().toLowerCase() === "cozmicksavvy@gmail.com");
      const isGuest = localStorage.getItem("savvixGuest");

      if (!session && isGuest !== "true") {
        navigate("/");
        return;
      }

      setLoading(false);
    };

    checkSession();
  }, [navigate]);

  if (loading) return (
    <main className="home-loading-skeleton" role="status" aria-label="Loading your Savvix home">
      <div className="home-skeleton-nav"><span /><span /><span /><span /></div>
      <section className="home-skeleton-welcome"><i /><b /><span /><span className="short" /><div /></section>
    </main>
  );

  return (
    <div className="home-container">

      <div className="overlay"></div>

      {/* 🔥 NAVBAR ONLY SHOWS IF NOT IN CHAT */}
      {!isChatPage && (
        <header className="navbar">
          <h1 className="logo">SAVVIX</h1>
          <nav className="nav-buttons">
            <Link to="/ai" className="nav-btn">AI MODE</Link>
            <Link to="/community" className="nav-btn">COMMUNITY</Link>
            <Link to="/settings/profile" className="nav-btn" onClick={() => navigate("/settings/profile")}>PROFILE</Link>
            <Link to="/contact" className="nav-btn">CONTACT</Link>
            {isMoltbookAdmin && <Link to="/admin/moltbook?reauth=1" className="nav-btn admin-access-btn">ADMIN ACCESS</Link>}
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