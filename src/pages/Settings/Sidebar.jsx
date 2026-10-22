import React from "react";
import "./Sidebar.css";
import { NavLink } from "react-router-dom";


export default function Sidebar({ open, onSelect }) {
  return (
    <div className={`sidebar ${open ? "open" : ""}`}>
      <h2 className="settings-title">Settings</h2>

      <nav className="settings-nav">
        <NavLink to="/settings/profile" className="nav-item" onClick={() => onSelect?.()}>Profile</NavLink>
        <NavLink to="/settings/security" className="nav-item" onClick={() => onSelect?.()}>Security & Login</NavLink>
        <NavLink to="/settings/ai" className="nav-item" onClick={() => onSelect?.()}>AI Mode & Community</NavLink>
        <NavLink to="/settings/privacy" className="nav-item" onClick={() => onSelect?.()}>Privacy</NavLink>
        <NavLink to="/settings/delete" className="nav-item danger" onClick={() => onSelect?.()}>Delete Account</NavLink>
      </nav>
    </div>
  );
}


