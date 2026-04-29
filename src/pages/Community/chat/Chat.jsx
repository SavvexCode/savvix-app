import React, { useState, useEffect } from "react";
import "./Chat.css";

import ChatHeader from "./ChatHeader";
import ChatMessages from "./ChatMessages";
import ChatInput from "./ChatInput";

import { supabase } from "../../../lib/supabaseClient";

export default function Chat({ setIsChatOpen }) {
  const [activeChat, setActiveChat] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);

  // 🔥 FIXED: properly update parent (no undefined var)
  useEffect(() => {
    if (setIsChatOpen) {
      setIsChatOpen(!!activeChat);
    }
  }, [activeChat, setIsChatOpen]);

  // ================= FETCH USERS =================
  useEffect(() => {
    fetchUsers();
  }, []);

  async function fetchUsers() {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("profiles")
        .select("user_id, username, display_name, avatar_url")
        .neq("user_id", user.id);

      if (error) throw error;

      setConversations(data || []);
    } catch (err) {
      console.error("fetch users error:", err);
    }
  }

  // ================= OPEN CHAT =================
  async function openChat(otherUser) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: existing, error } = await supabase
        .from("conversations")
        .select("*")
        .or(
          `and(user1_id.eq.${user.id},user2_id.eq.${otherUser.user_id}),and(user1_id.eq.${otherUser.user_id},user2_id.eq.${user.id})`
        )
        .maybeSingle();

      if (error) throw error;

      let convo = existing;

      if (!convo) {
        const { data: newConvo, error: createError } = await supabase
          .from("conversations")
          .insert({
            user1_id: user.id,
            user2_id: otherUser.user_id,
          })
          .select()
          .single();

        if (createError) throw createError;

        convo = newConvo;
      }

      setActiveChat({
        ...otherUser,
        conversation_id: convo?.id,
      });

    } catch (err) {
      console.error("openChat error:", err);
    }
  }

  // ================= FETCH MESSAGES =================
  useEffect(() => {
    if (!activeChat?.conversation_id) return;
    fetchMessages(activeChat.conversation_id);
  }, [activeChat]);

  async function fetchMessages(convoId) {
    try {
      const { data, error } = await supabase
        .from("message")
        .select("*")
        .eq("conversation_id", convoId)
        .order("created_at", { ascending: true });

      if (error) throw error;

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const formatted = (data || []).map((msg) => ({
        id: msg.id,
        text: msg.content || "",
        sender: msg.sender_id === user.id ? "me" : "them",
      }));

      setMessages(formatted);

    } catch (err) {
      console.error("fetchMessages error:", err);
    }
  }

  // ================= SEND MESSAGE =================
  async function handleSendMessage(text) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !activeChat?.conversation_id) return;

      // 🔥 instant UI update
      const newMsg = {
        id: Date.now(),
        text,
        sender: "me",
      };

      setMessages((prev) => [...prev, newMsg]);

      // 🔥 save to DB
      const { error } = await supabase
        .from("message")
        .insert({
          conversation_id: activeChat.conversation_id,
          sender_id: user.id,
          content: text,
        });

      if (error) {
        console.error("Insert error:", error);
      }

    } catch (err) {
      console.error("send message error:", err);
    }
  }

  // ================= UI =================
  return (
    <div className={`chat-page ${activeChat ? "chat-open" : ""}`}>

      {/* SIDEBAR */}
      <aside className={`sidebar ${activeChat ? "hide-mobile" : ""}`}>
        <div className="sidebar-header">Chats</div>

        <div className="chat-list">
          {conversations.map((c) => (
            <div
              key={c.user_id}
              className="chat-item"
              onClick={() => openChat(c)}
            >
              {c.avatar_url ? (
                <img src={c.avatar_url} className="avatar" alt="" />
              ) : (
                <div className="avatar" />
              )}

              <div className="chat-info">
                <div className="name">
                  {c.display_name || c.username || "Unknown"}
                </div>
                <div className="preview">Tap to open</div>
              </div>
            </div>
          ))}
        </div>
      </aside>

      {/* CHAT AREA */}
      <section className={`chat-area ${!activeChat ? "hide-mobile" : ""}`}>
        {activeChat ? (
          <>
            <ChatHeader
              chat={activeChat}
              onBack={() => setActiveChat(null)}
            />

            <ChatMessages messages={messages} />

            <ChatInput
              conversationId={activeChat.conversation_id}
              onSend={handleSendMessage}
            />
          </>
        ) : (
          <div className="empty">Select a chat</div>
        )}
      </section>
    </div>
  );
}