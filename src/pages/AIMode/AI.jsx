// AI.jsx
import React, { useState, useEffect, useRef } from "react";
import "./AI.css";
import { supabase } from "../../lib/supabaseClient";
import { useNavigate } from "react-router-dom";

export default function AI() {

  const navigate = useNavigate();
  function handleBack() { navigate(-1); }

  const [messages, setMessages] = useState([
    { sender: "bot", text: "Welcome to Savvix AI — ask me anything.", id: "m-start" },
  ]);

  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);
  const [uid, setUid] = useState(null);

  const API_ROOT = import.meta.env.REACT_APP_API_URL || "";

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, isTyping]);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const newUid = data?.user?.id || null;
      setUid(newUid);
      if (newUid) loadMessagesForUser(newUid);
    });
  }, []);

  const loadMessagesForUser = async (userId) => {
    if (!userId) return;
    try {
      const key = `savvix_ai_messages_${userId}`;
      const saved = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(saved) && saved.length) setMessages(saved);
    } catch (err) {
      console.error("Failed to load AI history:", err);
    }
  };

  const saveMessage = async (msg) => {
    if (!uid) return;
    try {
      const key = `savvix_ai_messages_${uid}`;
      const current = JSON.parse(localStorage.getItem(key) || "[]");
      localStorage.setItem(key, JSON.stringify([...current, msg].slice(-200)));
    } catch (err) {
      console.error("Error saving AI message:", err);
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

  const convoSnippet = () => {
    try {
      return messages.slice(-5).map((m) => `${m.sender}: ${m.text}`).join("\n");
    } catch {
      return "";
    }
  };

  const getAIResponse = async (text) => {
    setIsTyping(true);
    try {
      const body = {
        prompt: text,
        userId: uid || "guest",
        convo: convoSnippet(),
      };

      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        let errBody = "";
        try { errBody = await res.json(); } catch { errBody = ""; }
        console.warn("AI fetch non-ok:", res.status, errBody);
        return "⚠️ AI backend error. Try again later.";
      }

      const data = await res.json();
      return data?.text || "⚠️ No response from AI.";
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

    const reply = await getAIResponse(text);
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
  const comingSoon =() => {
    alert("🚧 coming soon-waiting for savestar.");
  };

  return (
    <div className="ai-fullscreen">

      {/* HEADER */}
      <header className="ai-header-bar">
        <button className="back-btnz" onClick={handleBack}>←</button>
        <div className="ai-header-title">Savvix AI Mode</div>
      </header>

      {/* MESSAGES */}
      <div className="ai-chat-area">
        {messages.map((msg) => (
          <div key={msg.id} className={`ai-msg ${msg.sender === "bot" ? "ai-bot" : "ai-user"}`}>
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

      {/* INPUT BAR */}
      <div className={`ai-bottom-bar ${input ? "typing" : ""}`}>
        
        {/* attach icon */}
        <button className="attach-btn" onClick={comingSoon}>
          📎
        </button>

        <textarea
          ref={inputRef}
          className="ai-input"
          placeholder="Type a message..."
          value={input}
          onChange={handleInputChange}
          onKeyDown={onKeyDown}
          rows="1"
        />

        {/* mic icon */}
        <button className="mic-btn" onClick={comingSoon} aria-label="Mic">
          <svg width="28" height="28" viewBox="0 0 80 40">
            <polyline 
            points="0,20 10,10 20,30 30,15 40,25 50,5 60,30 70,18 80,20"
            fill="none"
            stroke="#00ffd1"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round">
            </polyline>
          </svg>
          
        </button>

        {/* send */}
        <button className="send-icon-btn" onClick={handleSend} aria-label="Send">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22">
            <path d="M2 21l21-9L2 3v7l15 2-15 2v7z" fill="#00ffc4" />
          </svg>
        </button>

      </div>
    </div>
  );
}

