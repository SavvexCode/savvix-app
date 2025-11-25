// src/pages/Profile/AvatarViewer.jsx
import React from "react";
import "./AvatarViewer.css";

export default function AvatarViewer({ src, open, onClose }) {
  if (!open) return null;
  return (
    <div className="avatar-viewer-overlay" onClick={onClose}>
      <div className="avatar-viewer-inner" onClick={(e) => e.stopPropagation()}>
        {src ? (
          <img src={src} alt="avatar full" className="avatar-full" />
        ) : (
          <div className="avatar-full placeholder">No image</div>
        )}
      </div>
    </div>
  );
}