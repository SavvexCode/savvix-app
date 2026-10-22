import React, { useEffect, useState, useRef } from "react";
import { supabase } from "../../lib/supabaseClient";
import { getPosts, createPost, uploadMedia } from "../../lib/Community/posts";
import "./CommunityHome.css";

function formatTimeAgo(dateString) {
  if (!dateString) return "";
  const diff = (Date.now() - new Date(dateString)) / 1000;
  if (diff < 60) return "now";
  if (diff < 3600) return Math.floor(diff / 60) + "m";
  if (diff < 86400) return Math.floor(diff / 3600) + "h";
  return Math.floor(diff / 86400) + "d";
}

export default function CommunityHome() {
  const [posts, setPosts] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);

  const [content, setContent] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState(null);
  const [mediaType, setMediaType] = useState(null);

  const [viewer, setViewer] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(null);

  const fileInputRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!mounted) return;
      setCurrentUserId(data?.user?.id || null);
      loadPosts(data?.user?.id || null);
    });
    return () => { mounted = false; };
  }, []);


  async function loadPosts(userId = currentUserId) {
    const raw = await getPosts();
    if (!raw) return;

    const ids = [...new Set(raw.map((p) => p.user_id).filter(Boolean))];

    let profilesMap = {};
    if (ids.length) {
      const { data } = await supabase
        .from("profiles")
        .select("user_id, username, avatar_url")
        .in("user_id", ids);

      data?.forEach((p) => (profilesMap[p.user_id] = p));
    }

    setPosts(
      raw.map((p) => ({
        ...p,
        username: profilesMap[p.user_id]?.username || "user",
        avatar: profilesMap[p.user_id]?.avatar_url || null,
        upvotes: p.upvotes || 0,
        downvotes: p.downvotes || 0,
        voted: JSON.parse(localStorage.getItem(`savvix_votes_${userId || "guest"}`) || "{}")[p.id] || null,
      }))
    );
  }

  async function handlePost() {
    if (!content.trim() && !selectedFile) return;
    try {

    const { data } = await supabase.auth.getUser();
    const user = data?.user;

    let media_url = null;
    let media_kind = null;

    if (selectedFile) {
      const uploaded = await uploadMedia(selectedFile);
      media_url = uploaded.publicURL;
      media_kind = uploaded.kind;
    }

    const newPost = await createPost({
      content,
      media_url,
      media_type: media_kind,
    });

    const { data: profile } = await supabase
      .from("profiles")
      .select("username, avatar_url")
      .eq("user_id", user.id)
      .single();

    setPosts((prev) => [
      {
        ...newPost,
        username: profile?.username || "user",
        avatar: profile?.avatar_url || null,
        upvotes: 0,
        downvotes: 0,
        voted: null,
      },
      ...prev,
    ]);

    resetModal();
    } catch (error) {
      console.error("Post failed:", error);
      alert(error?.message || "Could not publish post. Please try again.");
    }
  }

  function resetModal() {
    if (mediaPreview) URL.revokeObjectURL(mediaPreview);
    setModalOpen(false);
    setContent("");
    setSelectedFile(null);
    setMediaPreview(null);
    setMediaType(null);
  }

  function handleVote(id, type) {
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;

        let up = p.upvotes;
        let down = p.downvotes;
        let voted = p.voted;

        if (type === "up") {
          if (voted === "up") {
            up--;
            voted = null;
          } else {
            up++;
            if (voted === "down") down--;
            voted = "up";
          }
        } else {
          if (voted === "down") {
            down--;
            voted = null;
          } else {
            down++;
            if (voted === "up") up--;
            voted = "down";
          }
        }

        return { ...p, upvotes: up, downvotes: down, voted };
      })
    );
    const key = `savvix_votes_${currentUserId || "guest"}`;
    const votes = JSON.parse(localStorage.getItem(key) || "{}");
    const post = posts.find((item) => item.id === id);
    if (post) {
      const next = post.voted === type ? null : type;
      if (next) votes[id] = next; else delete votes[id];
      localStorage.setItem(key, JSON.stringify(votes));
    }
  }

  function handleFileChange(e) {
    const f = e.target.files?.[0];
    if (!f) return;

    if (f.type.startsWith("image/")) setMediaType("image");
    else if (f.type.startsWith("video/")) setMediaType("video");
    else if (f.type.startsWith("audio/")) setMediaType("audio");

    if (mediaPreview) URL.revokeObjectURL(mediaPreview);
    setSelectedFile(f);
    setMediaPreview(URL.createObjectURL(f));
  }

  return (
    <div className="community">

      <button className="fab" onClick={() => setModalOpen(true)}>+</button>

      <input type="file" hidden ref={fileInputRef} onChange={handleFileChange} />

      <div className="feed">
        {posts.map((p) => (
          <div className="post" key={p.id}>

            <div className="post-header">
              <div
                className="avatar"
                style={{
                  backgroundImage: p.avatar
                    ? `url(${p.avatar})`
                    : "url(/default-avatar.png)",
                }}
              />
              <div>
                <div className="user">{p.username}</div>
                <div className="time">{formatTimeAgo(p.created_at)}</div>
              </div>
            </div>

            {p.content && <div className="text">{p.content}</div>}

            {p.media_url && (
              <div className="media">
                {p.media_type === "image" && (
                  <img src={p.media_url} onClick={() => setViewer(p.media_url)} />
                )}
                {p.media_type === "video" && <video src={p.media_url} controls />}
                {p.media_type === "audio" && <audio src={p.media_url} controls />}
              </div>
            )}

            <div className="actions">

              <button
                className={`vote fire ${p.voted === "up" ? "active" : ""}`}
                onClick={() => handleVote(p.id, "up")}
              >
                <svg viewBox="0 0 24 24">
                  <path d="M13 3s2 2 2 5-2 3-2 5 2 3 2 5a5 5 0 1 1-10 0c0-3 3-5 5-7s3-4 3-8z"/>
                </svg>
                <span>{p.upvotes}</span>
              </button>

              <button
                className={`vote ice ${p.voted === "down" ? "active" : ""}`}
                onClick={() => handleVote(p.id, "down")}
              >
                <svg viewBox="0 0 24 24">
                  <path d="M12 2v20M2 12h20M4 4l16 16M20 4L4 20"/>
                </svg>
                <span>{p.downvotes}</span>
              </button>

              <button className="icon" title="Comments" onClick={() => alert("Comments are coming soon.")}>💬</button>
              <button className="icon" title="Share" onClick={() => navigator.share ? navigator.share({ title: "Savvix post", text: p.content || "Check this out on Savvix" }).catch(() => {}) : navigator.clipboard?.writeText(window.location.origin + "/community")}>↗</button>

            </div>

          </div>
        ))}
      </div>

      {viewer && (
        <div className="viewer" onClick={() => setViewer(null)}>
          <img src={viewer} />
        </div>
      )}

      {modalOpen && (
        <div className="modal" onClick={resetModal}>
          <div className="modal-box glass" onClick={(e) => e.stopPropagation()}>

            <textarea
              placeholder="What's happening?"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />

            {mediaPreview && (
              <div className="preview">
                {mediaType === "image" && <img src={mediaPreview} />}
                {mediaType === "video" && <video src={mediaPreview} controls />}
                {mediaType === "audio" && <audio src={mediaPreview} controls />}
              </div>
            )}

            <div className="modal-actions">
              <button className="media-btn" onClick={() => fileInputRef.current.click()}>
                📎 Add Media
              </button>
              <button className="primary" onClick={handlePost}>
                Post
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}