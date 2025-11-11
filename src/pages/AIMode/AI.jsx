import React, { useState, useEffect, useRef } from "react";
import "./AI.css";
import { auth, db } from "../../firebase";
import {
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  where,
} from "firebase/firestore";

const LOCAL_REPLIES = {
  hi: "Hey there 👋, Savvix here! How can I help?",
  hello: "Hello! How's your day going so far?",
  thanks: "Anytime 👍",
  "who made you": "I was created by Savestar — your campus AI.",
  savvix: "Yep, that's me 😎",
  bye: "Catch you later 👋",
};

export default function AI() {
  const [messages, setMessages] = useState([
    { sender: "bot", text: "Welcome to Savvix AI — ask me anything.", id: "m-start" },
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);

  // 🌀 Scroll down when messages update
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, isTyping]);

  // 🧠 Load user-specific chat history
  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const loadMessages = async () => {
      try {
        const q = query(
          collection(db, "messages", user.uid, "userMessages"),
          orderBy("timestamp", "asc")
        );
        const snapshot = await getDocs(q);
        const loaded = snapshot.docs.map((doc) => doc.data());
        if (loaded.length) setMessages(loaded);
      } catch (err) {
        console.error("Failed to load messages:", err);
      }
    };

    loadMessages();
  }, []);

  // 💾 Save each message (user-based)
  const saveMessage = async (msg) => {
    const user = auth.currentUser;
    if (!user) return; // guest → skip
    try {
      await addDoc(collection(db, "messages", user.uid, "userMessages"), {
        sender: msg.sender,
        text: msg.text,
        timestamp: new Date(),
      });
    } catch (err) {
      console.error("Error saving message:", err);
    }
  };

  const addMessage = (sender, text) => {
    const newMsg = { sender, text, id: `${Date.now()}-${Math.random()}` };
    setMessages((prev) => [...prev, newMsg]);
    saveMessage(newMsg);
  };

  const adjustTextareaHeight = () => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    const newHeight = Math.min(el.scrollHeight, 160);
    el.style.height = `${newHeight}px`;
    el.style.overflowY = el.scrollHeight > 160 ? "auto" : "hidden";
  };

  const localReply = (userText) => {
    if (!userText) return null;
    const key = userText.trim().toLowerCase();
    if (LOCAL_REPLIES[key]) return LOCAL_REPLIES[key];
    for (const k of Object.keys(LOCAL_REPLIES)) {
      if (key.includes(k)) return LOCAL_REPLIES[k];
    }
    return null;
  };

  const getAIResponse = async (text) => {
    const local = localReply(text);
    if (local) return local;
    try {
      setIsTyping(true);
      const res = await fetch("http://localhost:5000/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: text }),
      });
      const data = await res.json();
      return data.text || "⚠️ No response from AI. Check your connection.";
    } catch (err) {
      console.error("AI fetch error:", err);
      return "Hmm... I couldn't reach the AI service.";
    } finally {
      setIsTyping(false);
    }
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text) return;

    addMessage("user", text);
    setInput("");
    if (inputRef.current) {
      inputRef.current.style.height = "auto";
      inputRef.current.style.overflowY = "hidden";
    }

    setIsTyping(true);
    const reply = await getAIResponse(text);
    setIsTyping(false);
    addMessage("bot", reply);
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInputChange = (e) => {
    setInput(e.target.value);
    requestAnimationFrame(adjustTextareaHeight);
  };

  return (
    <div className="ai-page-shell">
      <div className="ai-top-glow" />

      <div className="ai-container">
        <header className="ai-header">
          <div className="savvix-title">Savvix AI Mode</div>
        </header>

        <div className="ai-chat-box">
          <div className="ai-messages">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`ai-msg ${msg.sender === "bot" ? "ai-bot" : "ai-user"}`}
              >
                <div className="bubble">{msg.text}</div>
              </div>
            ))}

            {isTyping && (
              <div className="ai-msg ai-bot typing-row">
                <div className="bubble bubble-typing">
                  <div className="typing-dots">
                    <span></span><span></span><span></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>
        </div>

        {/* Chat input */}
        <div className={`ai-input-row ${input ? "typing" : ""}`}>
          <textarea
            ref={inputRef}
            className="ai-input"
            placeholder="Type a message..."
            value={input}
            onChange={handleInputChange}
            onKeyDown={onKeyDown}
            rows="1"
          />
          <button className="send-icon-btn" onClick={handleSend} aria-label="Send">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22">
              <path d="M2 21l21-9L2 3v7l15 2-15 2v7z" fill="#00ffc4" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}