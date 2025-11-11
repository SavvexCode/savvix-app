
// src/pages/AIMode/AIMode.jsx
import React from "react";
import AI from "./AI";
import "./AI.css";

export default function AIMode() {
  return (
    <div className="ai-page">
      <div className="glow-top" />
      <div className="ai-inner">
        <AI />
      </div>
    </div>
  );
}