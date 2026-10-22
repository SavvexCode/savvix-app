import React, { useState } from "react";

export default function ChatInput({ onSend, onTyping }) {
  const [text, setText] = useState("");

  function handleChange(event) {
    const value = event.target.value;
    setText(value);
    onTyping?.(value.trim().length > 0);
  }

  function handleSend() {
    const value = text.trim();
    if (!value) return;
    onSend(value);
    setText("");
    onTyping?.(false);
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  }

  return (
    <form className="input-bar" onSubmit={(event) => { event.preventDefault(); handleSend(); }}>
      <input
        value={text}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder="Message your study buddy…"
        aria-label="Write a message"
        autoComplete="off"
      />
      <button type="submit" disabled={!text.trim()} aria-label="Send message">Send <span aria-hidden="true">↗</span></button>
    </form>
  );
}
