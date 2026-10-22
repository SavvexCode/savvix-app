import React, { useEffect, useRef } from "react";
import "./AvatarViewer.css";

export default function AvatarViewer({ src, open, onClose }) {
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape") onClose?.();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="avatar-viewer-overlay"
      role="presentation"
      onClick={onClose}
    >
      <section
        className="avatar-viewer-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Profile photo preview"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          ref={closeButtonRef}
          className="avatar-viewer-close"
          type="button"
          aria-label="Close photo preview"
          onClick={onClose}
        >
          ×
        </button>
        {src ? (
          <img src={src} alt="Profile photo enlarged" className="avatar-full" />
        ) : (
          <div className="avatar-full placeholder">No profile photo</div>
        )}
      </section>
    </div>
  );
}
