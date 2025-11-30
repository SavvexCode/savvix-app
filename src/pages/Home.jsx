import React, { useState } from "react";
import "./Home.css";
import { Link, useNavigate } from "react-router-dom";
import { auth } from "../firebase"; 
import { signOut } from "firebase/auth";

export default function Home() {
  const navigate = useNavigate();

  // handle logout (still available if you ever trigger it manually)
  const handleLogout = async () => {
    try {
      await signOut(auth);
      localStorage.clear();
      sessionStorage.clear();
      navigate("/");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <div className="home-container">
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

      {/* Main content */}
      <main className="home-content">
        <h2>Welcome to <span>Savvix</span></h2>
        <p><i>Your AI-powered campus companion — fast, discreet and ready to help.</i></p>
        <Link to="/ai" className="launch-btn">⚡ Launch AI Mode</Link>
      </main>

      {/* ❌ Removed the floating sign-out button completely */}
    </div>
  );
}
