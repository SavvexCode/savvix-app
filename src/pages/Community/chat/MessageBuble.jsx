import React from "react";

export default function MessageBubble({ message }) {
  return (
    <div className={`bubble ${message.sender === "me" ? "me" : "them"}`}>
      {message.text}
    </div>
  );
}