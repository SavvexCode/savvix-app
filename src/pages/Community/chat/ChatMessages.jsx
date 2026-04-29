import React, { useEffect, useRef } from "react";

export default function ChatMessages({ messages }) {
  const bottomRef = useRef();

  // auto scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (!messages || messages.length === 0) {
    return (
      <div className="messages">
        <div style={{ color: "#888", textAlign: "center" }}>
          No messages yet
        </div>
      </div>
    );
  }

  return (
    <div className="messages">
      {messages.map((msg) => (
        <div
          key={msg.id}
          className={`bubble ${msg.sender === "me" ? "me" : "them"}`}
        >
          {msg.text}
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  );
}