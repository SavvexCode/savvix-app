import React, { useEffect, useState, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./Chat.css";
import "./chat-polish.css";

import ChatHeader from "./ChatHeader";
import ChatMessages from "./ChatMessages";
import ChatInput from "./ChatInput";
import { supabase } from "../../../lib/supabaseClient";
import { loadUserPreferences } from "../../../lib/userPreferences";

export default function Chat() {
  const navigate = useNavigate();
  const { id: chatId } = useParams();

  const [currentUser, setCurrentUser] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [error, setError] = useState("");
  const [remoteTyping, setRemoteTyping] = useState(false);
  const [showTypingStatus, setShowTypingStatus] = useState(false);
  const realtimeChannelRef = useRef(null);
  const typingTimerRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    loadUserPreferences().then(({ preferences }) => {
      if (mounted) setShowTypingStatus(preferences.privacy.onlineStatus);
    }).catch((error) => { console.warn("Could not load chat privacy settings:", error); if (mounted) setShowTypingStatus(false); });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    let mounted = true;
    async function init() {
      try {
        const { data, error: authError } = await supabase.auth.getUser();
        if (authError || !data?.user) {
          if (mounted) {
            setError("You need to be signed in to use chat.");
            setLoadingUsers(false);
          }
          return;
        }
        if (mounted) setCurrentUser(data.user);
      } catch (err) {
        console.error("Chat authentication failed:", err);
        if (mounted) {
          setError("Chat could not verify your session. Refresh and try again.");
          setLoadingUsers(false);
        }
      }
    }
    init();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    fetchUsers();
  }, [currentUser]);

  async function fetchUsers() {
    setLoadingUsers(true);
    setError("");
    const { data, error: fetchError } = await supabase
      .from("public_profiles")
      .select("user_id, username, display_name, avatar_url")
      .neq("user_id", currentUser.id)
      .order("display_name", { ascending: true });

    if (fetchError) {
      console.error("fetch users error:", fetchError);
      setError("Could not load people to chat with.");
      setConversations([]);
    } else {
      setConversations(data || []);
    }
    setLoadingUsers(false);
  }

  useEffect(() => {
    if (!chatId || !currentUser || !conversations.length) {
      if (!chatId) {
        setActiveChat(null);
        setMessages([]);
      }
      return;
    }

    const otherUser = conversations.find((user) => user.user_id === chatId);
    if (!otherUser) return;

    let cancelled = false;
    async function loadConversation() {
      try {
        const conversation = await getOrCreateConversation(otherUser.user_id);
        if (!cancelled) {
          setActiveChat({ ...otherUser, conversation_id: conversation.id });
        }
      } catch (err) {
        console.error("openChat error:", err);
        if (!cancelled) setError("Could not open this conversation.");
      }
    }
    loadConversation();

    return () => { cancelled = true; };
  }, [chatId, currentUser, conversations]);

  async function getOrCreateConversation(otherUserId) {
    const pair =
      "and(user1_id.eq." + currentUser.id + ",user2_id.eq." + otherUserId +
      "),and(user1_id.eq." + otherUserId + ",user2_id.eq." + currentUser.id + ")";

    const { data: existing, error: findError } = await supabase
      .from("conversations")
      .select("*")
      .or(pair)
      .maybeSingle();

    if (findError) throw findError;
    if (existing) return existing;

    const { data: created, error: createError } = await supabase
      .from("conversations")
      .insert({ user1_id: currentUser.id, user2_id: otherUserId })
      .select()
      .single();

    if (createError) throw createError;
    return created;
  }

  async function openChat(otherUser) {
    setError("");
    navigate("/community/chat/" + otherUser.user_id);
  }

  useEffect(() => {
    if (!activeChat?.conversation_id || !currentUser) return;

    let cancelled = false;
    let channel = null;
    const conversationId = activeChat.conversation_id;

    async function loadMessages() {
      const { data, error: fetchError } = await supabase
        .from("message")
        .select("*")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });

      if (fetchError) {
        console.error("fetchMessages error:", fetchError);
        if (!cancelled) setError("Could not load messages.");
        return;
      }
      if (!cancelled) setMessages((data || []).map(formatMessage));
    }

    async function subscribeToConversation() {
      try {
        await supabase.realtime.setAuth();
        if (cancelled) return;

        channel = supabase
          .channel("conversation:" + conversationId, { config: { private: true, broadcast: { self: false } } })
          .on("broadcast", { event: "typing" }, ({ payload }) => {
            if (!payload || payload.senderId === currentUser.id) return;
            setRemoteTyping(Boolean(payload.typing));
            if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
            if (payload.typing) {
              typingTimerRef.current = setTimeout(() => setRemoteTyping(false), 2200);
            }
          })
          .on(
            "postgres_changes",
            {
              event: "INSERT",
              schema: "public",
              table: "message",
              filter: "conversation_id=eq." + conversationId,
            },
            (payload) => {
              const message = formatMessage(payload.new);
              setMessages((prev) => prev.some((item) => item.id === message.id) ? prev : [...prev, message]);
            }
          )
          .subscribe((status) => {
            if (status === "SUBSCRIBED") realtimeChannelRef.current = channel;
            if (status !== "SUBSCRIBED") console.warn("Chat realtime status:", status);
          });
      } catch (subscribeError) {
        console.error("Chat realtime setup failed:", subscribeError);
        if (!cancelled) setError("Live chat updates could not connect. Refresh and try again.");
      }
    }

    loadMessages();
    setRemoteTyping(false);
    subscribeToConversation();

    return () => {
      cancelled = true;
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      realtimeChannelRef.current = null;
      if (channel) supabase.removeChannel(channel);
    };
  }, [activeChat?.conversation_id, currentUser]);

  function formatMessage(msg) {
    return {
      id: msg.id,
      text: msg.content || "",
      sender: msg.sender_id === currentUser?.id ? "me" : "them",
      created_at: msg.created_at,
    };
  }

  function handleTyping(value) {
    if (!showTypingStatus || !activeChat || !currentUser || !realtimeChannelRef.current) return;
    realtimeChannelRef.current.send({
      type: "broadcast", event: "typing",
      payload: { senderId: currentUser.id, typing: Boolean(value) },
    });
  }

  async function handleSendMessage(text) {
    handleTyping(false);
    setError("");
    const content = text.trim();
    if (!content || !activeChat?.conversation_id || !currentUser) return;

    const { data, error: sendError } = await supabase
      .from("message")
      .insert({
        conversation_id: activeChat.conversation_id,
        sender_id: currentUser.id,
        content,
      })
      .select()
      .single();

    if (sendError) {
      console.error("send message error:", sendError);
      setError("Message failed to send. Check your connection and try again.");
      throw sendError;
    }

    if (data) {
      const message = formatMessage(data);
      setMessages((prev) =>
        prev.some((item) => item.id === message.id)
          ? prev
          : [...prev, message]
      );
    }
  }

  function closeChat() {
    navigate("/community/chat");
  }

  return (
    <div className="chat-page">
      <aside className={"sidebar " + (activeChat ? "hide-mobile" : "")}>
        <div className="sidebar-header">Chats</div>

        {error && <div className="chat-error">{error}</div>}

        <div className="chat-list">
          {loadingUsers ? (
            <div className="chat-people-skeleton" role="status" aria-label="Loading people">{[0, 1, 2, 3, 4].map((item) => <div className="chat-person-skeleton" key={item}><span /><div><i /><i /></div></div>)}</div>
          ) : conversations.length === 0 ? (
            <div className="chat-empty-state">
              <div className="chat-empty-icon" aria-hidden="true">âœ‰</div>
              <strong>No conversations yet</strong>
              <span>When other students join Savvix, youâ€™ll be able to find them here and start a conversation.</span>
            </div>
          ) : (
            conversations.map((user) => (
              <button
                key={user.user_id}
                type="button"
                className="chat-item"
                onClick={() => openChat(user)}
              >
                {user.avatar_url ? (
                  <img src={user.avatar_url} className="avatar" alt="" />
                ) : (
                  <div className="avatar" aria-hidden="true" />
                )}
                <span className="chat-info">
                  <span className="name">
                    {user.display_name || user.username || "Unknown"}
                  </span>
                  <span className="preview">Open conversation</span>
                </span>
              </button>
            ))
          )}
        </div>
      </aside>

      <section className={"chat-area " + (!activeChat ? "hide-mobile" : "")}>
        {activeChat ? (
          <>
            <ChatHeader chat={activeChat} onBack={closeChat} />
            <ChatMessages messages={messages} />
            {remoteTyping && <div className="typing-indicator" role="status" aria-live="polite"><span className="typing-dots"><i /><i /><i /></span><span>{activeChat.display_name || activeChat.username || "Student"} is typing</span></div>}
            <ChatInput onSend={handleSendMessage} onTyping={handleTyping} />
          </>
        ) : (
          <div className="empty">
            <strong>Select a chat</strong>
            <span>Choose someone from the list to start messaging.</span>
          </div>
        )}
      </section>
    </div>
  );
}
