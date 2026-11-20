import React, { useEffect, useState, useRef } from "react";
import { supabase } from "../../lib/supabaseClient";
import { getPosts, createPost, uploadMedia, deletePost } from "../../lib/Community/posts";
import { loadUserPreferences } from "../../lib/userPreferences";
import CommentsPanel from "./CommentsPanel";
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
  const [isLoadingPosts, setIsLoadingPosts] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [content, setContent] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState(null);
  const [mediaType, setMediaType] = useState(null);

  const [viewer, setViewer] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(null);

  const fileInputRef = useRef(null);
  const [deletingPostId, setDeletingPostId] = useState(null);
  const [discussionPost, setDiscussionPost] = useState(null);
  const [showPostSuggestions, setShowPostSuggestions] = useState(true);
  const [likingPostIds, setLikingPostIds] = useState([]);
  const [feedNotice, setFeedNotice] = useState("");

  async function handleDeletePost(post) {
    if (post.user_id !== currentUserId) return;
    const postId = post.id ?? post.post_id ?? post.postId;
    if (postId == null || postId === "") {
      console.error("Cannot delete post: no identifier found on record", post);
      alert("This post is missing its database ID. Refresh the feed and try again.");
      return;
    }
    const confirmed = window.confirm("Delete this post? This action cannot be undone.");
    if (!confirmed) return;

    setDeletingPostId(postId);
    try {
      await deletePost(post);
      setPosts((previous) => previous.filter((item) => (item.id ?? item.post_id ?? item.postId) !== postId));
    } catch (error) {
      console.error("Post deletion failed:", error);
      alert(error?.message || "Could not delete this post. Please try again.");
    } finally {
      setDeletingPostId(null);
    }
  }

  useEffect(() => {
    let mounted = true;
    loadUserPreferences().then(({ preferences }) => {
      if (mounted) setShowPostSuggestions(preferences.community.suggestions);
    }).catch((error) => console.warn("Could not load community preferences:", error));
    supabase.auth.getUser().then(({ data, error }) => {
      if (!mounted) return;
      if (error) console.warn("Could not restore community session:", error);
      setCurrentUserId(data?.user?.id || null);
      loadPosts();
    }).catch((error) => {
      console.error("Community session check failed:", error);
      if (mounted) setIsLoadingPosts(false);
    });
    return () => { mounted = false; };
  }, []);


  async function loadPosts() {
    setIsLoadingPosts(true);
    try {
      const raw = await getPosts();
      setPosts(raw || []);
    } catch (error) {
      console.error("Community feed load failed:", error);
      setFeedNotice("We couldn't load the feed. Please try again.");
    } finally {
      setIsLoadingPosts(false);
    }
  }

  async function handleLike(post) {
    if (!currentUserId || likingPostIds.includes(post.id)) return;
    const wasLiked = Boolean(post.liked_by_me);
    setLikingPostIds((ids) => [...ids, post.id]);
    setPosts((items) => items.map((item) => item.id === post.id ? { ...item, liked_by_me: !wasLiked, like_count: Math.max(0, Number(item.like_count || 0) + (wasLiked ? -1 : 1)) } : item));
    try {
      const request = wasLiked
        ? supabase.from("community_post_likes").delete().eq("post_id", post.id).eq("user_id", currentUserId)
        : supabase.from("community_post_likes").insert({ post_id: post.id, user_id: currentUserId });
      const { error } = await request;
      if (error) throw error;
    } catch (error) {
      setPosts((items) => items.map((item) => item.id === post.id ? { ...item, liked_by_me: wasLiked, like_count: Math.max(0, Number(item.like_count || 0) + (wasLiked ? 1 : -1)) } : item));
      setFeedNotice(error.message || "Could not update your like. Try again.");
    } finally {
      setLikingPostIds((ids) => ids.filter((id) => id !== post.id));
    }
  }

  async function handleShare(post) {
    const shareData = { title: "Savvix Community", text: post.content || "Check out this post on Savvix", url: window.location.origin + "/community" };
    try {
      if (navigator.share) await navigator.share(shareData);
      else { await navigator.clipboard.writeText(shareData.url); setFeedNotice("Community link copied."); }
    } catch (error) { if (error?.name !== "AbortError") setFeedNotice("Could not share this post."); }
  }
  async function handlePost() {
    if (!content.trim() && !selectedFile) return;
    try {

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

    setPosts((prev) => [newPost, ...prev]);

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
        {feedNotice && <div className="community-feed-notice" role="status">{feedNotice}<button type="button" aria-label="Dismiss message" onClick={() => setFeedNotice("")}>×</button></div>}
        {isLoadingPosts ? (
          <div className="community-feed-skeleton" role="status" aria-label="Loading community posts">
            {[0, 1, 2].map((item) => (
              <article className="community-skeleton-post" key={item} aria-hidden="true">
                <div className="community-skeleton-author"><span className="community-skeleton-avatar" /><span className="community-skeleton-lines"><i /><i /></span></div>
                <span className="community-skeleton-line wide" /><span className="community-skeleton-line medium" />
                {item === 1 && <span className="community-skeleton-media" />}
                <span className="community-skeleton-actions" />
              </article>
            ))}
          </div>
        ) : posts.length === 0 ? (
          <section className="community-empty-state" aria-live="polite">
            <div className="community-empty-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l-2 2v-9.5A7.5 7.5 0 0 1 10.5 4H12a8 8 0 0 1 8 7.5Z" />
                <path d="M8 11h8M8 14h5" />
              </svg>
            </div>
            <h2>Your community starts here</h2>
            <p>Share a question, an idea, or something you’ve learned. Your posts will appear here.</p>
            <button type="button" className="empty-state-action" onClick={() => setModalOpen(true)}>Create the first post</button>
          </section>
        ) : posts.map((p) => (
          <div className="post" key={p.id ?? p.post_id ?? p.postId}>

            <div className="post-header">
              <div className="avatar" aria-label={`${p.username || "User"} profile picture`}>
                {p.avatar ? (
                  <img
                    src={p.avatar}
                    alt={`${p.username || "User"} profile`}
                    loading="lazy"
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                ) : null}
                <span aria-hidden="true">{(p.username || "S").trim().charAt(0).toUpperCase()}</span>
              </div>
              <div className="post-author-meta">
                <div className="user">{p.username}</div>
                <div className="time">{formatTimeAgo(p.created_at)}</div>
              </div>
              {p.user_id === currentUserId && (
                <button
                  type="button"
                  className="icon delete-post-action"
                  title="Delete your post"
                  aria-label="Delete your post"
                  disabled={deletingPostId === p.id}
                  onClick={() => handleDeletePost(p)}
                >
                  {deletingPostId === p.id ? (
                    <span className="delete-post-loading">…</span>
                  ) : (
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3" />
                    </svg>
                  )}
                </button>
              )}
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

            <div className="actions" aria-label="Post actions">
              <div className="post-action-group">
                <button type="button" className={"post-action like-action" + (p.liked_by_me ? " is-liked" : "")} title={p.liked_by_me ? "Unlike post" : "Like post"} aria-label={p.liked_by_me ? "Unlike post" : "Like post"} aria-pressed={Boolean(p.liked_by_me)} disabled={likingPostIds.includes(p.id) || !currentUserId} onClick={() => handleLike(p)}>
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill={p.liked_by_me ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M7 10v11H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3Zm0 0 4-8a3 3 0 0 1 2 3v3h5a3 3 0 0 1 3 3l-1.5 7a3 3 0 0 1-3 3H7" /></svg>
                  <span>{Number(p.like_count || 0)}</span>
                </button>
                <span className="post-action-divider" />
                <button type="button" className="post-action comment-action" title="Open comments" aria-label={Number(p.comment_count || 0) + " comments"} onClick={() => setDiscussionPost(p)}>
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20.5 11.5a8 8 0 0 1-8 8H5l-2 2v-9.5a8 8 0 0 1 8-8h1.5a8 8 0 0 1 8 7.5Z" /></svg>
                  <span>{Number(p.comment_count || 0)}</span>
                </button>
              </div>
              <button type="button" className="post-action share-action" title="Share post" aria-label="Share post" onClick={() => handleShare(p)}>
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 16V3m-4 4 4-4 4 4" /><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg>
              </button>
            </div>

          </div>
        ))}
      </div>

      {discussionPost && (
        <CommentsPanel post={discussionPost} currentUserId={currentUserId} onClose={() => { setDiscussionPost(null); loadPosts(); }} />
      )}

      {viewer && (
        <div className="viewer" onClick={() => setViewer(null)}>
          <img src={viewer} />
        </div>
      )}

      {modalOpen && (
        <div className="modal" onClick={resetModal}>
          <div className="modal-box glass" onClick={(e) => e.stopPropagation()}>

            {showPostSuggestions && (
              <div className="community-post-starters">
                <span>Quick starters</span>
                <button type="button" onClick={() => setContent("I have a question about ")}>Ask a question</button>
                <button type="button" onClick={() => setContent("One thing I learned recently is ")}>Share a lesson</button>
                <button type="button" onClick={() => setContent("What do you think about ")}>Start a discussion</button>
              </div>
            )}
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