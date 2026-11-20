// AI.jsx
import React, { useState, useEffect, useRef } from "react";
import "./AI.css";
import { supabase } from "../../lib/supabaseClient";
import { apiUrl } from "../../lib/api";
import { DEFAULT_USER_PREFERENCES, loadUserPreferences } from "../../lib/userPreferences";
import { createPost } from "../../lib/Community/posts";
import { useNavigate } from "react-router-dom";

const WELCOME_MESSAGE = {
  sender: "bot",
  text: "Welcome to Savvix AI — ask me anything.",
  id: "m-start",
};

function localTimestamp(message) {
  const parsed = Number(String(message?.id || "").split("-")[0]);
  return Number.isFinite(parsed) && parsed > 0 ? new Date(parsed).toISOString() : new Date().toISOString();
}

export default function AI() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);
  const [uid, setUid] = useState(null);
  const [preferences, setPreferences] = useState(DEFAULT_USER_PREFERENCES);
  const [sharingMessageId, setSharingMessageId] = useState(null);
  const [sharedMessageIds, setSharedMessageIds] = useState([]);
  const [shareNotice, setShareNotice] = useState("");

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, isTyping]);

  useEffect(() => {
    let active = true;

    let loadSequence = 0;
    const loadMessagesForUser = async (userId) => {
      if (!userId || !active) return;
      const currentLoad = ++loadSequence;
      setIsLoadingHistory(true);
      setMessages([WELCOME_MESSAGE]);

      let loadedPreferences = DEFAULT_USER_PREFERENCES;
      try {
        const result = await loadUserPreferences();
        loadedPreferences = result.preferences;
        if (active && currentLoad === loadSequence) setPreferences(loadedPreferences);
      } catch (preferenceError) {
        console.warn("Could not load AI preferences; disabling history for this session:", preferenceError);
        loadedPreferences = {
          ...DEFAULT_USER_PREFERENCES,
          ai: { ...DEFAULT_USER_PREFERENCES.ai, memoryOn: false },
          community: { ...DEFAULT_USER_PREFERENCES.community },
          privacy: { ...DEFAULT_USER_PREFERENCES.privacy, privacyMode: true, personalization: false, tracking: false, forgetAfterSession: true },
        };
        if (active && currentLoad === loadSequence) setPreferences(loadedPreferences);
      }

      const privacy = loadedPreferences.privacy || {};
      const noHistory = !privacy.tracking || privacy.privacyMode || privacy.forgetAfterSession;
      if (noHistory) {
        if (active && currentLoad === loadSequence) setMessages([WELCOME_MESSAGE]);
        if (active && currentLoad === loadSequence) setIsLoadingHistory(false);
        return;
      }

      const storageKey = "savvix_ai_messages_" + userId;
      let localMessages = [];
      try {
        const stored = JSON.parse(localStorage.getItem(storageKey) || "[]");
        if (Array.isArray(stored)) {
          localMessages = stored.filter((item) =>
            item && (item.sender === "user" || item.sender === "bot") &&
            typeof item.text === "string" && item.text.trim()
          ).slice(-200);
        }
      } catch (error) {
        console.warn("Could not read local AI history:", error);
      }

      try {
        const { data, error } = await supabase.from("ai_chat_messages")
          .select("client_message_id, sender, content, created_at")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(200);

        if (error) throw error;

        // Fetch the most recent 200 rows, then restore chronological display order.
        const databaseMessages = (data || []).map((item) => ({
          id: item.client_message_id,
          sender: item.sender,
          text: item.content,
          created_at: item.created_at,
        })).reverse();

        const knownIds = new Set(databaseMessages.map((item) => item.id));
        const localOnly = localMessages.filter((item) => !knownIds.has(String(item.id)));
        if (localOnly.length) {
          const imports = localOnly.map((item) => ({
            user_id: userId,
            client_message_id: String(item.id),
            sender: item.sender,
            content: item.text,
            created_at: localTimestamp(item),
          }));
          const { error: importError } = await supabase.from("ai_chat_messages").insert(imports);
          if (importError) {
            console.warn("Legacy AI history import was not completed:", importError);
          }
        }

        const merged = databaseMessages.concat(localOnly.map((item) => ({
          ...item,
          id: String(item.id),
          created_at: localTimestamp(item),
        })));
        const unique = Array.from(new Map(merged.map((item) => [item.id, item])).values())
          .sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0))
          .slice(-200)
          .map(({ id, sender, text }) => ({ id, sender, text }));

        if (active && currentLoad === loadSequence) {
          setMessages(unique.length ? unique : [WELCOME_MESSAGE]);
          localStorage.setItem(storageKey, JSON.stringify(unique));
        }
      } catch (error) {
        console.error("Failed to load shared AI history:", error);
        if (active && currentLoad === loadSequence && localMessages.length) setMessages(localMessages);
        else if (active && currentLoad === loadSequence) setMessages([WELCOME_MESSAGE]);
      } finally {
        if (active && currentLoad === loadSequence) setIsLoadingHistory(false);
      }
    };

    let loadedUserId = null;

    const applySession = (session) => {
      const nextUid = session?.user?.id || null;
      setUid(nextUid);

      if (nextUid) {
        if (loadedUserId === nextUid) return;
        loadedUserId = nextUid;
        loadMessagesForUser(nextUid);
      } else {
        loadedUserId = null;
        loadSequence += 1;
        setMessages([WELCOME_MESSAGE]);
        setIsLoadingHistory(false);
      }
    };

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      // Defer Supabase queries until after the auth callback releases its internal lock.
      Promise.resolve().then(() => {
        if (active) applySession(session);
      });
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) console.warn("Could not restore AI chat session:", error);
      if (active) applySession(data?.session || null);
    });

    return () => {
      active = false;
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const saveMessage = async (userId, message) => {
    if (!userId || !message?.id) return;
    const storageKey = "savvix_ai_messages_" + userId;
    const privacy = preferences.privacy || {};
    if (!privacy.tracking || privacy.privacyMode || privacy.forgetAfterSession) return;

    try {
      const current = JSON.parse(localStorage.getItem(storageKey) || "[]");
      const next = current.filter((item) => String(item.id) !== String(message.id));
      next.push(message);
      localStorage.setItem(storageKey, JSON.stringify(next.slice(-200)));
    } catch (error) {
      console.warn("Local AI history backup failed:", error);
    }

    try {
      const { error } = await supabase.from("ai_chat_messages").insert({
        user_id: userId,
        client_message_id: String(message.id),
        sender: message.sender,
        content: message.text,
      });
      if (error && error.code !== "23505") {
        console.error("Could not save AI message to shared history:", error);
      }
    } catch (error) {
      console.error("Could not save AI message to shared history:", error);
    }
  };

  const addMessage = async (sender, text) => {
    const newMsg = { sender, text, id: Date.now() + "-" + Math.random().toString(36).slice(2) };
    setMessages((previous) => [...previous, newMsg]);
    if (uid) await saveMessage(uid, newMsg);
    return newMsg;
  };

  const adjustTextareaHeight = () => {
    const element = inputRef.current;
    if (!element) return;
    element.style.height = "auto";
    const newHeight = Math.min(element.scrollHeight, 160);
    element.style.height = newHeight + "px";
    element.style.overflowY = element.scrollHeight > 160 ? "auto" : "hidden";
  };

  const convoSnippet = () => messages.slice(-5).map((message) =>
    message.sender + ": " + message.text
  ).join("\n");

  const getAIResponse = async (text) => {
    setIsTyping(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        return "Please sign in to your Savvix account before using AI chat.";
      }

      const response = await fetch(apiUrl("/api/ask"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + session.access_token,
        },
        body: JSON.stringify({ prompt: text, convo: preferences.privacy.personalization && !preferences.privacy.privacyMode ? convoSnippet() : "" }),
      });

      let payload = {};
      try {
        payload = await response.json();
      } catch {
        payload = {};
      }

      if (!response.ok) {
        console.warn("AI request failed:", response.status, payload);
        if (payload.code === "AI_PROVIDER_QUOTA") {
          return "Savvix AI has temporarily reached its provider limit. Please try again later.";
        }
        if (payload.code === "AI_RATE_LIMIT" || response.status === 429) {
          return "You're sending messages too quickly. Wait a moment and try again.";
        }
        if (response.status === 401) {
          return "Your session has expired. Sign out and sign back in, then try again.";
        }
        return payload.error || "Savvix AI couldn't complete that request. Please try again.";
      }

      return payload?.text || "Savvix AI returned an empty response. Please try again.";
    } catch (error) {
      console.error("AI fetch error:", error);
      return "I couldn't reach Savvix AI. Check your connection and try again.";
    } finally {
      setIsTyping(false);
    }
  };

  const handleShareToCommunity = async (message) => {
    if (!uid || !message?.text || !preferences.community.aiGeneratedSync) return;
    setSharingMessageId(message.id);
    setShareNotice("");
    try {
      await createPost({ content: message.text });
      setSharedMessageIds((current) => [...current, message.id]);
      setShareNotice("AI response shared with the Community.");
    } catch (error) {
      setShareNotice(error.message || "Could not share this response.");
    } finally {
      setSharingMessageId(null);
    }
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text || isTyping || isLoadingHistory) return;

    setInput("");
    if (inputRef.current) {
      inputRef.current.style.height = "auto";
      inputRef.current.style.overflowY = "hidden";
    }

    await addMessage("user", text);
    const reply = await getAIResponse(text);
    await addMessage("bot", reply);
  };

  const onKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  const handleInputChange = (event) => {
    setInput(event.target.value);
    requestAnimationFrame(adjustTextareaHeight);
  };

  const comingSoon = () => {
    alert("🚧 coming soon-waiting for savestar.");
  };

  return (
    <div className="ai-fullscreen">
      <header className="ai-header-bar">
        <button className="back-btnz" onClick={() => navigate(-1)}>←</button>
        <div className="ai-header-title">Savvix AI Mode</div>
      </header>

      <div className="ai-chat-area">
        {shareNotice && <div className="ai-share-notice" role="status" aria-live="polite">{shareNotice}</div>}
        {isLoadingHistory && (
          <div className="ai-history-skeleton" role="status" aria-label="Restoring your chat">
            <span className="ai-history-skeleton-bubble bot" /><span className="ai-history-skeleton-bubble user" /><span className="ai-history-skeleton-bubble bot" />
          </div>
        )}
        {messages.map((message) => (
          <div key={message.id} className={"ai-msg " + (message.sender === "bot" ? "ai-bot" : "ai-user")}>
            <div className="bubble">{message.text}</div>
            {message.sender === "bot" && message.id !== WELCOME_MESSAGE.id && preferences.community.aiGeneratedSync && (
              <button type="button" className="ai-share-community" onClick={() => handleShareToCommunity(message)} disabled={sharingMessageId === message.id || sharedMessageIds.includes(message.id)}>
                {sharingMessageId === message.id ? "Sharing..." : sharedMessageIds.includes(message.id) ? "Shared to Community" : "Share to Community"}
              </button>
            )}
          </div>
        ))}

        {isTyping && (
          <div className="ai-msg ai-bot typing-row">
            <div className="bubble bubble-typing">
              <div className="typing-dots"><span></span><span></span><span></span></div>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      <div className={"ai-bottom-bar " + (input ? "typing" : "")}>
        <button className="attach-btn" onClick={comingSoon}>📎</button>
        <textarea
          ref={inputRef}
          className="ai-input"
          placeholder={isLoadingHistory ? "Restoring chat..." : "Type a message..."}
          value={input}
          onChange={handleInputChange}
          onKeyDown={onKeyDown}
          rows="1"
          disabled={isLoadingHistory || !uid}
        />
        <button className="mic-btn" onClick={comingSoon} aria-label="Mic">
          <svg width="28" height="28" viewBox="0 0 80 40">
            <polyline points="0,20 10,10 20,30 30,15 40,25 50,5 60,30 70,18 80,20" fill="none" stroke="#00ffd1" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button className="send-icon-btn" onClick={handleSend} aria-label="Send" disabled={!uid || isLoadingHistory || isTyping || !input.trim()}>
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22">
            <path d="M2 21l21-9L2 3v7l15 2-15 2v7z" fill="#00ffc4" />
          </svg>
        </button>
      </div>
    </div>
  );
}
