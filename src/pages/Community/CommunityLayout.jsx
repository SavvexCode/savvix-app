// CommunityLayout.jsx
import React from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import "./CommunityLayout.css";

export default function CommunityLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  // Helper to check if a page is active (for icon stroke highlight)
  const isActive = (path) => path === "/community/chat" ? location.pathname.startsWith(path) : location.pathname === path;
  const isChatPage = location.pathname.startsWith("/community/chat");

  return (
    <div className="community-wrapper">

      {/* 🔥 DESKTOP LEFT SIDEBAR */}
      <div className="desktop-nav">
        {/* Back button */}
        <button onClick={() => navigate("/home")} className={isActive("/home") ? "active" : ""}>
          <svg viewBox="0 0 24 24" strokeWidth="1.7" stroke="currentColor" fill="none">
            <path d="M15 6 L8 12 L15 18" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {/* Home */}
        <button
          onClick={() => navigate("/community")}
          className={isActive("/community") ? "active" : ""}
        >
          <svg viewBox="0 0 24 24" strokeWidth="1.7" stroke="currentColor" fill="none">
            <path d="M3 11 L12 4 L21 11" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M5 10 V20 H19 V10" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {/* Chat */}
        <button
          onClick={() => navigate("/community/chat")}
          className={isActive("/community/chat") ? "active" : ""}
        >
          <svg viewBox="0 0 24 24" strokeWidth="1.7" stroke="currentColor" fill="none">
            <path d="M4 5 H20 V15 H8 L4 18 V5 Z" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {/* Groups */}
        <button
          onClick={() => navigate("/community/groups")}
          className={isActive("/community/groups") ? "active" : ""}
        >
          <svg viewBox="0 0 24 24" strokeWidth="1.7" stroke="currentColor" fill="none">
            <circle cx="7" cy="10" r="3" />
            <circle cx="17" cy="10" r="3" />
            <path d="M3 20 C3 16 6 14 7 14 C8 14 11 16 11 20" />
            <path d="M13 20 C13 16 16 14 17 14 C18 14 21 16 21 20" />
          </svg>
        </button>

        {/* Resources */}
        <button
          onClick={() => navigate("/community/resources")}
          className={isActive("/community/resources") ? "active" : ""}
        >
          <svg viewBox="0 0 24 24" strokeWidth="1.7" stroke="currentColor" fill="none">
            <path d="M6 4 H18 V20 H6 Z" />
            <path d="M6 8 H18" />
          </svg>
        </button>
      </div>

      {/* 🔥 MAIN CONTENT */}
      <div className="community-content">
        <Outlet />
      </div>

      {/* 🔥 MOBILE BOTTOM NAVIGATION */}
      {!isChatPage && <nav className="mobile-nav">
        <button id="q" onClick={() => navigate("/home")}> &larr; </button>
        <button
          className={`nav-item ${isActive("/community") ? "active" : ""}`}
          onClick={() => navigate("/community")}
        >
          <svg viewBox="0 0 24 24" strokeWidth="1.7" stroke="currentColor" fill="none">
            <path d="M3 11 L12 4 L21 11" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M5 10 V20 H19 V10" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <button
          className={`nav-item ${isActive("/community/chat") ? "active" : ""}`}
          onClick={() => navigate("/community/chat")}
        >
          <svg viewBox="0 0 24 24" strokeWidth="1.7" stroke="currentColor" fill="none">
            <path d="M4 5 H20 V15 H8 L4 18 V5 Z" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <button
          className={`nav-item ${isActive("/community/groups") ? "active" : ""}`}
          onClick={() => navigate("/community/groups")}
        >
          <svg viewBox="0 0 24 24" strokeWidth="1.7" stroke="currentColor" fill="none">
            <circle cx="7" cy="10" r="3" />
            <circle cx="17" cy="10" r="3" />
            <path d="M3 20 C3 16 6 14 7 14 C8 14 11 16 11 20" />
            <path d="M13 20 C13 16 16 14 17 14 C18 14 21 16 21 20" />
          </svg>
        </button>

        <button
          className={`nav-item ${isActive("/community/resources") ? "active" : ""}`}
          onClick={() => navigate("/community/resources")}
        >
          <svg viewBox="0 0 24 24" strokeWidth="1.7" stroke="currentColor" fill="none">
            <path d="M6 4 H18 V20 H6 Z" />
            <path d="M6 8 H18" />
          </svg>
        </button>
      </nav>}
    </div>
  );
}