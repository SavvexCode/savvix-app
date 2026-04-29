import React from "react";

export default function ChatHeader({ chat, onBack }) {
  if (!chat) return null;

  return (
    <div className="chat-header">
      <button className="back-btn" onClick={onBack}>
        ←
      </button>

      {chat.avatar_url ? (
        <img src={chat.avatar_url} className="avatar" alt="" />
      ) : (
        <div className="avatar" />
      )}

      <div className="chat-title">
        {chat.display_name || chat.username || "Unknown"}
      </div>
    </div>
  );
}