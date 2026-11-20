import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "../../lib/supabaseClient";
import "./group-detail.css";

const MAX_FILE_SIZE = 2 * 1024 * 1024;

async function resolveMessageMedia(message) {
  if (!message.media_url) return message;
  const { data, error } = await supabase.storage.from("community_group_files").createSignedUrl(message.media_url, 60 * 60);
  if (error) { console.warn("Group attachment preview unavailable:", error); return { ...message, media_url: null }; }
  return { ...message, media_url: data.signedUrl };
}

function initials(value) {
  return (value || "S").trim().replace(/^@/, "").slice(0, 1).toUpperCase() || "S";
}

function formatTime(value) {
  return new Date(value).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default function GroupDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const fileInput = useRef(null);
  const bottomRef = useRef(null);
  const [user, setUser] = useState(null);
  const [group, setGroup] = useState(null);
  const [isMember, setIsMember] = useState(false);
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(true);
  const [profiles, setProfiles] = useState({});
  const [draft, setDraft] = useState("");
  const [attachment, setAttachment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const loadMessages = useCallback(async () => {
    if (!id || !user) return;
    setMessagesLoading(true);
    const { data, error: messageError } = await supabase
      .from("community_group_messages")
      .select("id, group_id, user_id, content, media_url, media_name, media_type, created_at")
      .eq("group_id", id)
      .order("created_at", { ascending: true });
    if (messageError) {
      console.error("Group messages load failed:", messageError);
      setError("Couldn't load group messages. Please refresh.");
      setMessagesLoading(false);
      return;
    }
    const rows = await Promise.all((data || []).map(resolveMessageMedia));
    setMessages(rows);
    const ids = [...new Set(rows.map((row) => row.user_id).filter(Boolean))];
    if (ids.length) {
      const { data: people, error: peopleError } = await supabase
        .from("public_profiles")
        .select("user_id, username, avatar_url")
        .in("user_id", ids);
      if (peopleError) console.warn("Group member profiles unavailable:", peopleError);
      const map = {};
      (people || []).forEach((person) => { map[person.user_id] = person; });
      setProfiles((old) => ({ ...old, ...map }));
      if (ids.includes(user.id) && !map[user.id]) {
        const { data: own } = await supabase.from("profiles").select("username, avatar_url, photo_url").eq("user_id", user.id).maybeSingle();
        if (own) setProfiles((old) => ({ ...old, [user.id]: { username: own.username, avatar_url: own.avatar_url || own.photo_url } }));
      }
    }
    setMessagesLoading(false);
  }, [id, user]);

  useEffect(() => {
    let active = true;
    async function initialise() {
      setLoading(true);
      setError("");
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError || !auth?.user) {
        if (active) { setError("Sign in to open this group."); setLoading(false); }
        return;
      }
      if (!active) return;
      setUser(auth.user);
      const [{ data: groupData, error: groupError }, { data: membership, error: membershipError }] = await Promise.all([
        supabase.from("community_groups").select("*").eq("id", id).maybeSingle(),
        supabase.from("community_group_members").select("group_id").eq("group_id", id).eq("user_id", auth.user.id).maybeSingle(),
      ]);
      if (!active) return;
      if (groupError || !groupData) setError("This group couldn't be found.");
      else setGroup(groupData);
      if (membershipError) console.warn("Group membership check failed:", membershipError);
      setIsMember(Boolean(membership));
      setLoading(false);
    }
    initialise();
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    if (!user || !isMember) return undefined;
    loadMessages();
    const channel = supabase.channel("group-messages:" + id)
      .on("postgres_changes", { event: "*", schema: "public", table: "community_group_messages", filter: "group_id=eq." + id }, async (payload) => {
        if (payload.eventType === "INSERT") {
          const resolved = await resolveMessageMedia(payload.new);
          setMessages((old) => old.some((row) => row.id === resolved.id) ? old : [...old, resolved]);
          const senderId = payload.new.user_id;
          if (senderId) {
            supabase.from("public_profiles").select("user_id, username, avatar_url").eq("user_id", senderId).maybeSingle()
              .then(({ data }) => { if (data) setProfiles((old) => ({ ...old, [senderId]: data })); });
          }
        } else if (payload.eventType === "DELETE") {
          setMessages((old) => old.filter((row) => row.id !== payload.old.id));
        }
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [id, user, isMember, loadMessages]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages.length]);

  async function joinGroup() {
    if (!user) return;
    setError("");
    const { error: joinError } = await supabase.from("community_group_members").insert({ group_id: id, user_id: user.id });
    if (joinError && joinError.code !== "23505") {
      console.error("Join group failed:", joinError);
      setError("Couldn't join this group. Please try again.");
      return;
    }
    setIsMember(true);
  }

  function chooseFile(file) {
    if (!file) return;
    if (file.size > MAX_FILE_SIZE) {
      setError("Files must be 2 MB or smaller.");
      return;
    }
    setError("");
    setAttachment(file);
  }

  function handlePaste(event) {
    const pastedFile = Array.from(event.clipboardData?.items || [])
      .find((item) => item.kind === "file" && item.type.startsWith("image/"))?.getAsFile();
    if (pastedFile) {
      event.preventDefault();
      chooseFile(pastedFile);
    }
  }

  async function sendMessage(event) {
    event.preventDefault();
    if (!user || !isMember || sending || (!draft.trim() && !attachment)) return;
    setSending(true);
    setError("");
    let media = {};
    try {
      if (attachment) {
        const safeName = attachment.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const path = id + "/" + user.id + "/" + crypto.randomUUID() + "-" + safeName;
        const { error: uploadError } = await supabase.storage.from("community_group_files").upload(path, attachment, { contentType: attachment.type || "application/octet-stream", upsert: false });
        if (uploadError) throw uploadError;
        media = { media_url: path, media_name: attachment.name, media_type: attachment.type || "application/octet-stream" };
      }
      const { data, error: insertError } = await supabase.from("community_group_messages").insert({
        group_id: id, user_id: user.id, content: draft.trim(), ...media,
      }).select("id, group_id, user_id, content, media_url, media_name, media_type, created_at").single();
      if (insertError) throw insertError;
      const resolved = await resolveMessageMedia(data);
      setMessages((old) => old.some((row) => row.id === resolved.id) ? old : [...old, resolved]);
      setDraft("");
      setAttachment(null);
      if (fileInput.current) fileInput.current.value = "";
    } catch (sendError) {
      console.error("Group message send failed:", sendError);
      setError(sendError.message?.includes("row-level security") ? "Only group members can send messages here." : "Message failed to send. Check the file size and connection, then try again.");
    } finally {
      setSending(false);
    }
  }

  async function deleteMessage(message) {
    if (message.user_id !== user?.id || !window.confirm("Delete this message?")) return;
    const { error: deleteError } = await supabase.from("community_group_messages").delete().eq("id", message.id).eq("user_id", user.id);
    if (deleteError) setError("Couldn't delete that message.");
    else setMessages((old) => old.filter((row) => row.id !== message.id));
  }

  if (loading) return (
    <main className="group-detail-page group-detail-loading" role="status" aria-label="Opening group">
      <span className="group-skeleton-back" />
      <section className="group-detail-header"><span className="group-skeleton-mark" /><div className="group-skeleton-heading"><i /><i /><i /></div></section>
      <section className="group-chat-panel"><div className="group-chat-top"><span className="group-skeleton-line" /><span className="group-skeleton-pill" /></div><div className="group-message-list"><span className="group-skeleton-message" /><span className="group-skeleton-message short" /><span className="group-skeleton-message own" /></div></section>
    </main>
  );

  return (
    <main className="group-detail-page">
      <button type="button" className="group-back" onClick={() => navigate("/community/groups")}>← All groups</button>
      {error && <p className="group-detail-error" role="alert">{error}</p>}
      {group && <>
        <header className="group-detail-header">
          <div className="group-detail-mark" aria-hidden="true">✳</div>
          <div className="group-detail-heading">
            <span className="group-detail-subject">{group.subject || "General"}</span>
            <h1>{group.name}</h1>
            {group.description && <p>{group.description}</p>}
          </div>
        </header>
        {!isMember ? (
          <section className="group-join-panel">
            <h2>Join the conversation</h2>
            <p>Become a member to read messages, share notes and chat with this group.</p>
            <button type="button" className="group-send-button" onClick={joinGroup}>Join group</button>
          </section>
        ) : (
          <section className="group-chat-panel" aria-label="Group discussion">
            <div className="group-chat-top"><div><strong>Group discussion</strong><span>{messages.length} {messages.length === 1 ? "message" : "messages"}</span></div><span className="group-member-badge">Member</span></div>
            <div className="group-message-list" aria-live="polite">
              {messagesLoading ? <div className="group-message-skeletons" role="status" aria-label="Loading messages"><span className="group-skeleton-message" /><span className="group-skeleton-message short" /><span className="group-skeleton-message own" /></div> : messages.length === 0 ? <div className="group-chat-empty"><span>✧</span><strong>Start the conversation</strong><p>Ask a question, share notes or drop a useful resource.</p></div> :
                messages.map((message) => {
                  const own = message.user_id === user?.id;
                  const profile = profiles[message.user_id];
                  const username = profile?.username?.trim() || (own ? user?.user_metadata?.username : "") || "Savvix student";
                  return <article className={"group-message " + (own ? "own" : "")} key={message.id}>
                    <div className="group-message-avatar">{profile?.avatar_url ? <img src={profile.avatar_url} alt="" /> : <span>{initials(username)}</span>}</div>
                    <div className="group-message-content">
                      <div className="group-message-meta"><strong>@{username.replace(/^@/, "")}</strong><time>{formatTime(message.created_at)}</time></div>
                      {message.content && <p>{message.content}</p>}
                      {message.media_url && (message.media_type?.startsWith("image/") ?
                        <a className="group-message-image" href={message.media_url} target="_blank" rel="noreferrer"><img src={message.media_url} alt={message.media_name || "Shared image"} loading="lazy" /></a> :
                        <a className="group-message-file" href={message.media_url} target="_blank" rel="noreferrer" download={message.media_name}><span>↗</span>{message.media_name || "Open attachment"}</a>)}
                      {own && <button type="button" className="group-message-delete" onClick={() => deleteMessage(message)}>Delete</button>}
                    </div>
                  </article>;
                })}
              <div ref={bottomRef} />
            </div>
            <form className="group-composer" onSubmit={sendMessage}>
              {attachment && <div className="group-attachment-preview"><span>📎 {attachment.name}</span><button type="button" onClick={() => { setAttachment(null); if (fileInput.current) fileInput.current.value = ""; }} aria-label="Remove attachment">×</button></div>}
              <div className="group-composer-row">
                <button type="button" className="group-attach-button" onClick={() => fileInput.current?.click()} aria-label="Attach a file" title="Attach image or file">＋</button>
                <textarea value={draft} onChange={(event) => setDraft(event.target.value)} onPaste={handlePaste} rows={2} maxLength={10000} placeholder="Message the group… paste text or an image here" />
                <button type="submit" className="group-send-button" disabled={sending || (!draft.trim() && !attachment)}>{sending ? "Sending…" : "Send"}</button>
              </div>
              <input ref={fileInput} className="group-file-input" type="file" accept="image/*,.pdf,.txt,.doc,.docx,.ppt,.pptx,.xls,.xlsx" onChange={(event) => chooseFile(event.target.files?.[0])} />
              <small>Images and documents up to 2 MB. Messages are visible to group members.</small>
            </form>
          </section>
        )}
      </>}
    </main>
  );
}
