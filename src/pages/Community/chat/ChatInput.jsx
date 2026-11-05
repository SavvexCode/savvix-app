import React, { useState } from "react";

export default function ChatInput({ onSend, onTyping }) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  function handleChange(event) {
    const value = event.target.value;
    setText(value);
    onTyping?.(value.trim().length > 0);
  }

  async function handleSend(event) {
    event?.preventDefault();
    const value = text.trim();
    if (!value || sending) return;
    setSending(true);
    try {
      await onSend(value);
      setText("");
      onTyping?.(false);
    } catch {
      // Keep the draft; the parent displays the send error.
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  }

  return (
    <form className="input-bar" onSubmit={handleSend}>
      <input value={text} onChange={handleChange} onKeyDown={handleKeyDown}
        placeholder="Message your study buddy…" aria-label="Write a message"
        autoComplete="off" maxLength={5000} disabled={sending} />
      <button type="submit" disabled={!text.trim() || sending} aria-label="Send message">
        {sending ? "Sending…" : "Send"}
      </button>
    </form>
  );
}
