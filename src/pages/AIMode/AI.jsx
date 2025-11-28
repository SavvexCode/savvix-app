// AI.jsx
// UI unchanged. Logic updated to:
// - remove frontend-local replies (all local replies are server/localBrain authoritative)
// - send userId + convo snippet to server for per-user memory
// - robust auth listener and message load/save
// - no UI / CSS changes (kept exactly)

import React, { useState, useEffect, useRef } from "react";
import "./AI.css";
import { auth, db } from "../../firebase";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
} from "firebase/firestore";
import { useNavigate } from "react-router-dom";


export default function AI() {

  const navigate = useNavigate();

  function handleBack() {
    navigate(-1);
  }
  const [messages, setMessages] = useState([
    { sender: "bot", text: "Welcome to Savvix AI — ask me anything.", id: "m-start" },
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);

  // track current signed-in user id
  const [uid, setUid] = useState(null);

  // API root - set REACT_APP_API_URL in your env for production, otherwise empty => same origin
  const API_ROOT = import.meta.env.REACT_APP_API_URL ||"";

  // scroll to bottom when messages change
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, isTyping]);

  // auth listener - load messages for user when they sign in
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      const newUid = user?.uid || null;
      setUid(newUid);
      if (newUid) loadMessagesForUser(newUid);
      else {
        // keep welcome message if logged out
        setMessages((prev) => {
          if (!prev || prev.length === 0) {
            return [{ sender: "bot", text: "Welcome to Savvix AI — ask me anything.", id: "m-start" }];
          }
          return prev;
        });
      }
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // load messages from Firestore for signed-in user
  const loadMessagesForUser = async (userId) => {
    if (!userId) return;
    try {
      const q = query(collection(db, "messages", userId, "userMessages"), orderBy("timestamp", "asc"));
      const snapshot = await getDocs(q);
      const loaded = snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          sender: data.sender || "bot",
          text: data.text || "",
          id: data.id || doc.id || `${Date.now()}-${Math.random()}`,
          timestamp: data.timestamp || null,
        };
      });
      if (loaded.length) setMessages(loaded);
    } catch (err) {
      console.error("Failed to load messages:", err);
    }
  };

  // save message to Firestore per-user
  const saveMessage = async (msg) => {
    const user = auth.currentUser;
    const userId = user?.uid;
    if (!userId) return; // guest -> skip persisting in Firestore
    try {
      await addDoc(collection(db, "messages", userId, "userMessages"), {
        sender: msg.sender,
        text: msg.text,
        timestamp: new Date(),
      });
    } catch (err) {
      console.error("Error saving message:", err);
    }
  };

  // add message locally and persist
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

  // Build a short convo snippet for server (last 5 messages)
  const convoSnippet = () => {
    try {
      return messages.slice(-5).map((m) => `${m.sender}: ${m.text}`).join("\n");
    } catch {
      return "";
    }
  };

  // Query backend for an AI response (server handles local replies vs Gemini)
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
        try {
          errBody = await res.json();
        } catch {}
        console.warn("AI fetch non-ok:", res.status, errBody);
        return "⚠️ AI backend error. Try again later.";
      }

      const data = await res.json();
      return data?.text || "⚠️ No response from AI. Check your connection.";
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

    // add user's message
    addMessage("user", text);
    setInput("");
    if (inputRef.current) {
      inputRef.current.style.height = "auto";
      inputRef.current.style.overflowY = "hidden";
    }

    // get reply (server decides local vs remote)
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
          <button onClick={handleBack} style={{
            background: "#111",
            color: "#fff",
            padding: "10px 16px",
            border: "1px solid #333",
            borderRadius: "8px",
            cursor: "pointer",
            marginBotton: "15px",

            position: "absolute",
            top: "10px",
            left: "10px",
            zIndex: 99
          }}>
            ←
          </button>
        </div>
      </div>
    </div>
  );
}