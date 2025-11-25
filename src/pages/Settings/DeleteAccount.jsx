import React, { useState } from "react";
import "./DeleteAccount.css";

export default function DeleteAccount() {
  const [confirmStage, setConfirmStage] = useState(0);
  const [input, setInput] = useState("");

  function handleDelete() {
    if (confirmStage === 0) {
      setConfirmStage(1);
      return;
    }

    if (confirmStage === 1) {
      if (input !== "DELETE") {
        alert("Type DELETE exactly to continue.");
        return;
      }
      setConfirmStage(2);
      return;
    }

    if (confirmStage === 2) {
      // Here you will add real backend delete logic
      alert("Account deletion requested (UI only).");
    }
  }

  function reset() {
    setConfirmStage(0);
    setInput("");
  }

  return (
    <div className="delete-page">
      <div className="delete-container">

        <h2 className="danger-title">Delete Account</h2>
        <p className="muted">
          This action is permanent. All your data, settings, and AI preferences will be removed.
        </p>

        <div className="delete-card">
          {confirmStage === 0 && (
            <div className="step">
              <h3>Are you sure?</h3>
              <p>This will permanently delete your Savvix account.</p>

              <button className="btn danger" onClick={handleDelete}>
                Yes, continue
              </button>
            </div>
          )}

          {confirmStage === 1 && (
            <div className="step">
              <h3>Confirm your identity</h3>
              <p>Type <strong>DELETE</strong> to confirm.</p>

              <input
                type="text"
                className="danger-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type DELETE to continue..."
              />

              <div className="row">
                <button className="btn danger" onClick={handleDelete}>
                  Proceed
                </button>
                <button className="btn ghost" onClick={reset}>
                  Cancel
                </button>
              </div>
            </div>
          )}

          {confirmStage === 2 && (
            <div className="step">
              <h3>Final Warning</h3>
              <p>
                This will permanently delete your account and all associated data.
                This action <strong>cannot</strong> be undone.
              </p>

              <div className="row">
                <button className="btn danger final" onClick={handleDelete}>
                  Delete My Account
                </button>
                <button className="btn ghost" onClick={reset}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        <p className="note muted">
          For safety, the delete request will still require backend confirmation when integrated.
        </p>
      </div>
    </div>
  );
}