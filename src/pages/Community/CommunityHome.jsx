// src/pages/Community/CommunityHome.jsx
import React, { useEffect, useState, useRef } from "react";
import { supabase } from "../../lib/supabaseClient";
import { getPosts, createPost, uploadMedia } from "../../lib/Community/posts";
import "./CommunityHome.css";

/* -------------------------
   time formatting helper
------------------------- */
function formatTimeAgo(dateString) {
  if (!dateString) return "";
  const diff = (Date.now() - new Date(dateString)) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return Math.floor(diff / 60) + "m ago";
  if (diff < 86400) return Math.floor(diff / 3600) + "h ago";
  return Math.floor(diff / 86400) + "d ago";
}

export default function CommunityHome() {
  const [posts, setPosts] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);

  const [content, setContent] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState(null);
  const [mediaType, setMediaType] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");

  const fileInputRef = useRef(null);
  const longPressTimers = useRef({});

  const [imageViewerOpen, setImageViewerOpen] = useState(false);
  const [imageViewerSrc, setImageViewerSrc] = useState(null);
  const [imageScale, setImageScale] = useState(1);
  const imagePan = useRef({ x: 0, y: 0, lastX: 0, lastY: 0, dragging: false });

  useEffect(() => {
    const init = async () => {
      const { data } = await supabase.auth.getSession();
      const session = data.session;

      if (!session || !session.user) {
        await loadPosts();
        return;
      }

      const user = session.user;

      try {
        const { data: profile } = await supabase
          .from("profiles")
          .select("user_id")
          .eq("user_id", user.id)
          .single();

        if (!profile) {
          await supabase.from("profiles").insert({
            user_id: user.id,
            username: user.email.split("@")[0],
            avatar_url: null,
          });
        }
      } catch (err) {
        console.warn("profile ensure error:", err);
      }

      await loadPosts();
    };

    init();
  }, []);

  async function loadPosts() {
    try {
      const raw = await getPosts();
      if (!raw) return setPosts([]);

      const ids = [...new Set(raw.map((p) => p.user_id).filter(Boolean))];
      let profilesMap = {};

      if (ids.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, username, avatar_url")
          .in("user_id", ids);

        if (profiles) {
          for (const p of profiles) profilesMap[p.user_id] = p;
        }
      }

      const merged = raw.map((p) => {
        const prof = profilesMap[p.user_id];
        return {
          ...p,
          username: prof?.username || p.username || "user",
          avatar: prof?.avatar_url || null,
          upvotes: typeof p.upvotes === "number" ? p.upvotes : 0,
          downvotes: typeof p.downvotes === "number" ? p.downvotes : 0,
          shares: typeof p.shares === "number" ? p.shares : 0,
          voted: null,
          longPressed: null,
        };
      });

      setPosts(merged);
    } catch (err) {
      console.error("Failed to load posts:", err);
    }
  }
  function resetForm() {
    setContent("");
    setSelectedFile(null);
    setMediaPreview(null);
    setMediaType(null);
    setUploading(false);
    setProgress(0);
    setErrorMsg("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function openModal() {
    resetForm();
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    resetForm();
  }

  // -------------------------
  // FILE HANDLING
  // -------------------------
  async function handleFileChange(e) {
    const f = e.target.files?.[0];
    if (!f) return;

    setErrorMsg("");
    const type = f.type || "";

    try {
      if (type === "image/gif") {
        setSelectedFile(f);
        setMediaType("image");
        setMediaPreview(URL.createObjectURL(f));
      } else if (type.startsWith("image/")) {
        const compressed = await compressImageFile(f, 1000, 0.75);
        setSelectedFile(compressed);
        setMediaType("image");
        setMediaPreview(URL.createObjectURL(compressed));
      } else if (type.startsWith("video/")) {
        const url = URL.createObjectURL(f);
        const dur = await probeVideoDuration(url);
        URL.revokeObjectURL(url);

        if (dur === null) return setErrorMsg("Couldn't read video duration.");
        if (dur > 60) return setErrorMsg("Video too long — max 60s.");

        setSelectedFile(f);
        setMediaType("video");
        setMediaPreview(URL.createObjectURL(f));
      } else if (type.startsWith("audio/")) {
        if (f.size > 10 * 1024 * 1024)
          return setErrorMsg("Audio too large (max 10MB).");
        setSelectedFile(f);
        setMediaType("audio");
        setMediaPreview(URL.createObjectURL(f));
      } else {
        setErrorMsg("Unsupported file type.");
      }
    } catch (err) {
      console.error("handleFileChange error:", err);
      setErrorMsg("Failed to process file.");
    }
  }

  // -------------------------
  // CREATE POST
  // -------------------------
  async function handlePost() {
    setErrorMsg("");

    const { data: authData } = await supabase.auth.getUser();
    const user = authData?.user;

    if (!user) return setErrorMsg("You must be signed in to post.");
    if (!content.trim() && !selectedFile)
      return setErrorMsg("Write something or add media.");

    setUploading(true);
    setProgress(5);

    try {
      let media_url = null;
      let media_kind = null;

      if (selectedFile) {
        const onProg = (p) => setProgress(Math.max(5, Math.round(p * 90)));
        const uploaded = await uploadMedia(selectedFile, onProg);
        media_url = uploaded.publicURL;
        media_kind = uploaded.kind;
      }

      const added = await createPost({
        content: content.trim() || null,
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
          ...added,
          username: profile?.username || "user",
          avatar: profile?.avatar_url || null,
          upvotes: added.upvotes || 0,
          downvotes: added.downvotes || 0,
          shares: added.shares || 0,
          voted: null,
          longPressed: null,
        },
        ...prev,
      ]);

      setProgress(100);
      setTimeout(() => closeModal(), 250);
    } catch (err) {
      console.error("Failed to create post:", err);
      setErrorMsg(err?.message || "Failed to create post.");
    } finally {
      setUploading(false);
      setProgress(0);
    }
  }

  // -------------------------
  // VOTING LOGIC
  // -------------------------
  async function handleVote(postId, kind) {
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const next = { ...p };

        if (kind === "up") {
          if (next.voted === "up") {
            next.voted = null;
            next.upvotes = Math.max(0, next.upvotes - 1);
          } else {
            if (next.voted === "down") next.downvotes = Math.max(0, next.downvotes - 1);
            next.voted = "up";
            next.upvotes += 1;
          }
        } else {
          if (next.voted === "down") {
            next.voted = null;
            next.downvotes = Math.max(0, next.downvotes - 1);
          } else {
            if (next.voted === "up") next.upvotes = Math.max(0, next.upvotes - 1);
            next.voted = "down";
            next.downvotes += 1;
          }
        }

        return next;
      })
    );

    try {
      const { data: latest } = await supabase
        .from("posts")
        .select("upvotes, downvotes")
        .eq("id", postId)
        .single();

      const local = posts.find((x) => x.id === postId);

      await supabase
        .from("posts")
        .update({
          upvotes: local.upvotes,
          downvotes: local.downvotes,
          updated_at: new Date().toISOString(),
        })
        .eq("id", postId);
    } catch (err) {
      console.error("vote persist error:", err);
    }
  }

  function handleUpvote(p) {
    handleVote(p.id, "up");
  }
  function handleDownvote(p) {
    handleVote(p.id, "down");
  }

  // -------------------------
  // SHARE LOGIC
  // -------------------------
  async function handleSharePress(postId) {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, shares: p.shares + 1 } : p
      )
    );

    try {
      const { data: latest } = await supabase
        .from("posts")
        .select("shares")
        .eq("id", postId)
        .single();

      const local = posts.find((x) => x.id === postId);

      await supabase
        .from("posts")
        .update({
          shares: local.shares,
          updated_at: new Date().toISOString(),
        })
        .eq("id", postId);
    } catch (err) {
      console.error("share persist error:", err);
    }
  }
  // -------------------------
  // LONG PRESS (fire/cold) animations
  // -------------------------
  function startLongPress(postId, kind) {
    clearLongPress(postId);
    longPressTimers.current[postId] = setTimeout(() => {
      setPosts((prev) =>
        prev.map((pp) =>
          pp.id === postId ? { ...pp, longPressed: kind } : pp
        )
      );
      const post = posts.find((x) => x.id === postId);
      if (post) {
        if (kind === "up") handleUpvote(post);
        else handleDownvote(post);
      }
    }, 600);
  }

  function clearLongPress(postId) {
    if (longPressTimers.current[postId]) {
      clearTimeout(longPressTimers.current[postId]);
      delete longPressTimers.current[postId];
    }
    setPosts((prev) =>
      prev.map((pp) =>
        pp.id === postId ? { ...pp, longPressed: null } : pp
      )
    );
  }

  // -------------------------
  // Media picker trigger
  // -------------------------
  function triggerFile(type) {
    if (!fileInputRef.current) return;
    if (type === "image") fileInputRef.current.accept = "image/*";
    if (type === "video") fileInputRef.current.accept = "video/*";
    if (type === "audio") fileInputRef.current.accept = "audio/*";
    fileInputRef.current.click();
  }

  // -------------------------
  // IMAGE VIEWER (zoom + drag)
  // -------------------------
  function openImageViewer(src) {
    setImageViewerSrc(src);
    setImageScale(1);
    imagePan.current = { x: 0, y: 0, lastX: 0, lastY: 0, dragging: false };
    setImageViewerOpen(true);
    document.body.style.overflow = "hidden";
  }

  function closeImageViewer() {
    setImageViewerOpen(false);
    setImageViewerSrc(null);
    setImageScale(1);
    imagePan.current = { x: 0, y: 0, lastX: 0, lastY: 0, dragging: false };
    document.body.style.overflow = "";
  }

  function onWheelZoom(e) {
    if (!imageViewerOpen) return;
    e.preventDefault();
    const delta = e.deltaY;
    const step = delta > 0 ? -0.1 : 0.1;
    setImageScale((s) => Math.min(Math.max(0.6, s + step), 4));
  }

  function onPointerDown(e) {
    if (!imageViewerOpen) return;
    imagePan.current.dragging = true;
    imagePan.current.lastX = e.clientX;
    imagePan.current.lastY = e.clientY;
  }

  function onPointerMove(e) {
    if (!imageViewerOpen) return;
    if (!imagePan.current.dragging) return;

    const dx = e.clientX - imagePan.current.lastX;
    const dy = e.clientY - imagePan.current.lastY;

    imagePan.current.lastX = e.clientX;
    imagePan.current.lastY = e.clientY;

    imagePan.current.x += dx;
    imagePan.current.y += dy;

    setImageScale((s) => s); // force rerender
  }

  function onPointerUp() {
    if (!imageViewerOpen) return;
    imagePan.current.dragging = false;
  }

  function resetImageTransform() {
    imagePan.current = { x: 0, y: 0, lastX: 0, lastY: 0, dragging: false };
    setImageScale(1);
  }

  function imageTransformStyle() {
    const { x, y } = imagePan.current;
    return {
      transform: `translate(${x}px, ${y}px) scale(${imageScale})`,
      touchAction: "none",
      transition: imagePan.current.dragging ? "none" : "transform 160ms ease",
    };
  }

  /* -------------------------
     RENDER UI
  ------------------------- */
  return (
    <div className="community-home page-shell">
      {/* ADD POST BUTTON */}
      <button
        className="add-post-button"
        onClick={openModal}
        aria-label="Add post"
        title="Create post"
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M12 5v14M5 12h14" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {/* Hidden file input */}
      <input ref={fileInputRef} type="file" style={{ display: "none" }} onChange={handleFileChange} />

      {/* CREATE POST MODAL */}
      {modalOpen && (
        <div className="modal-overlay" onMouseDown={closeModal}>
          <div className="modal-card" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">New post</div>
              <button className="modal-close" onClick={closeModal}>✕</button>
            </div>

            <textarea
              className="post-textarea"
              placeholder="Write something (optional)"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={4}
            />

            {mediaPreview && (
              <div className="preview-box" style={{ marginTop: 12 }}>
                {mediaType === "image" && <img src={mediaPreview} alt="preview" />}
                {mediaType === "video" && <video src={mediaPreview} controls />}
                {mediaType === "audio" && <audio src={mediaPreview} controls />}
              </div>
            )}

            <div className="media-actions">
              <button className="media-btn" onClick={() => { fileInputRef.current.accept = "image/*"; fileInputRef.current.click(); }}>Add image / GIF</button>
              <button className="media-btn" onClick={() => { fileInputRef.current.accept = "video/*"; fileInputRef.current.click(); }}>Add video</button>
              <button className="media-btn" onClick={() => { fileInputRef.current.accept = "audio/*"; fileInputRef.current.click(); }}>Add audio</button>

              {selectedFile && (
                <button
                  className="media-btn remove"
                  onClick={() => {
                    setSelectedFile(null);
                    setMediaPreview(null);
                    setMediaType(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                >
                  Remove media
                </button>
              )}
            </div>

            {errorMsg && <div className="form-error">{errorMsg}</div>}

            <div className="modal-footer">
              {uploading && (
                <div className="progress-wrap">
                  <div className="progress-bar" style={{ width: `${progress}%` }} />
                </div>
              )}

              <div className="modal-actions">
                <button className="btn ghost" onClick={closeModal} disabled={uploading}>Cancel</button>
                <button className="btn primary" onClick={handlePost} disabled={uploading}>
                  {uploading ? "Posting..." : "Post"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* IMAGE VIEWER */}
      {imageViewerOpen && (
        <div
          className="modal-overlay"
          onMouseDown={closeImageViewer}
          onWheel={onWheelZoom}
        >
          <div
            className="modal-card"
            onMouseDown={(e) => e.stopPropagation()}
            style={{ maxWidth: "90vw", maxHeight: "90vh", padding: 8, background: "transparent", boxShadow: "none", border: "none" }}
          >
            <div
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              style={{
                width: "100%",
                height: "80vh",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
                borderRadius: 10,
                background: "rgba(0,0,0,0.85)",
                position: "relative",
              }}
            >
              <img
                src={imageViewerSrc}
                alt="expanded"
                style={{
                  maxWidth: "none",
                  maxHeight: "none",
                  width: "auto",
                  height: "auto",
                  cursor: imageScale > 1 ? "grab" : "auto",
                  ...imageTransformStyle(),
                }}
                draggable={false}
                onDoubleClick={() => {
                  if (imageScale > 1) resetImageTransform();
                  else setImageScale(2);
                }}
              />

              <button
                className="btn ghost"
                onClick={resetImageTransform}
                style={{ position: "absolute", left: 12, top: 12, zIndex: 60 }}
              >
                Reset
              </button>

              <button
                className="btn ghost"
                onClick={closeImageViewer}
                style={{ position: "absolute", right: 12, top: 12, zIndex: 60 }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="posts-scroll">
        {posts.length === 0 ? (
          <div className="no-posts">No updates yet.</div>
        ) : (
          posts.map((p) => (
            <article
              className={`post-card ${p.longPressed === "up" ? "long-fire" : ""} ${p.longPressed === "down" ? "long-cold" : ""}`}
              key={p.id}
            >
              <header className="post-row header-row">
                <div
                  className="hex-avatar"
                  style={{
                    backgroundImage: p.avatar ? `url(${p.avatar})` : "url(/default-avatar.png)",
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                  }}
                />

                <div className="post-meta">
                  <div className="post-user">{p.username}</div>
                  <div className="post-time">{formatTimeAgo(p.created_at)}</div>
                </div>
              </header>

              {p.content && <div className="post-text">{p.content}</div>}

              {p.media_url && (
                <div className="post-media">
                  {p.media_type === "image" && (
                    <img
                      src={p.media_url}
                      alt="media"
                      style={{ cursor: "zoom-in" }}
                      onClick={() => openImageViewer(p.media_url)}
                    />
                  )}
                  {p.media_type === "video" && (
                    <div className="video-wrap">
                      <video src={p.media_url} controls preload="metadata" />
                    </div>
                  )}
                  {p.media_type === "audio" && (
                    <div className="audio-wrap">
                      <audio src={p.media_url} controls preload="metadata" />
                    </div>
                  )}
                </div>
              )}

              {/* -----------------------
                  ACTIONS ROW (REDDIT + FACEBOOK STYLE)
                 ----------------------- */}
              <footer className="post-row actions-row">
                <div className="actions-left">
                  {/* UPVOTE */}
                  <button
                    className={`vote-btn up ${p.voted === "up" ? "active" : ""}`}
                    title="Upvote"
                    aria-label="Upvote"
                    onClick={() => handleUpvote(p)}
                    onMouseDown={() => startLongPress(p.id, "up")}
                    onMouseUp={() => clearLongPress(p.id)}
                    onMouseLeave={() => clearLongPress(p.id)}
                    onTouchStart={() => startLongPress(p.id, "up")}
                    onTouchEnd={() => clearLongPress(p.id)}
                  >
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 4l6 8H6z" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>

                  {/* DOWNVOTE */}
                  <button
                    className={`vote-btn down ${p.voted === "down" ? "active" : ""}`}
                    title="Downvote"
                    aria-label="Downvote"
                    onClick={() => handleDownvote(p)}
                    onMouseDown={() => startLongPress(p.id, "down")}
                    onMouseUp={() => clearLongPress(p.id)}
                    onMouseLeave={() => clearLongPress(p.id)}
                    onTouchStart={() => startLongPress(p.id, "down")}
                    onTouchEnd={() => clearLongPress(p.id)}
                  >
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 20l-6-8h12z" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </div>

                <div className="actions-right">
                  {/* Facebook-style share (no number) */}
                  <button
                    className="share-btn"
                    title="Share"
                    aria-label="Share"
                    onClick={() => handleSharePress(p.id)}
                  >
                    <svg  viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                      <path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.02-4.11A2.99 2.99 0 0 0 18 7.92a3 3 0 1 0-3-3c0 .24.04.47.09.7L8.07 9.73a3 3 0 1 0 0 4.53l7.02 4.11c-.05.22-0.9.7a3 3 0 1 0 3-3z"/>
                    </svg>
                  </button>
                </div>
              </footer>
            </article>
          ))
        )}
      </div>
    </div>
  );
}

/* ----------------------
   Helpers (image compression, loaders, etc.)
----------------------- */

async function compressImageFile(file, maxWidth = 1000, quality = 0.8) {
  if (!file.type.startsWith("image/")) return file;
  const img = await loadImageFromFile(file);

  const scale = Math.min(1, maxWidth / img.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);

  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) return reject("Compression failed");
        resolve(
          new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", {
            type: "image/jpeg",
          })
        );
      },
      "image/jpeg",
      quality
    );
  });
}

function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(e);
    };
    img.src = url;
  });
}

function probeVideoDuration(url) {
  return new Promise((resolve) => {
    const v = document.createElement("video");
    v.preload = "metadata";
    v.src = url;
    v.onloadedmetadata = () =>
      resolve(isFinite(v.duration) ? v.duration : null);
    v.onerror = () => resolve(null);
  });
}

