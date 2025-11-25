import React, { useState } from "react";
import "./Home.css";
import { Link, useNavigate } from "react-router-dom";
import { auth } from "../firebase"; // import firebase auth
import { signOut } from "firebase/auth";

export default function Home() {
  const [showLogout, setShowLogout] = useState(false);
  const navigate = useNavigate();

  // ✅ Handle logout from Firebase
  const handleLogout = async () => {
    try {
      await signOut(auth);
      localStorage.clear(); // clear any cached data
      sessionStorage.clear();
      navigate("/"); // back to landing page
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

      {/* Floating logout button */}
      <div
        //className={`logout-wrapper ${showLogout ? "show" : ""}`}
        //onMouseEnter={() => setShowLogout(true)}
        //onMouseLeave={() => setShowLogout(false)}
      >
        <button className="logout-toggle">
          <i className="logout-icon">⚙️</i>
        </button>
        <button className="logout-btn" onClick={handleLogout}>
          Sign Out
        </button>
      </div>
    </div>
  );
}


