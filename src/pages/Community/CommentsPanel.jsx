import React, { useCallback, useEffect, useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import "./community-comments.css";

function getInitial(username) {
  return (username || "S").trim().replace(/^@/, "").charAt(0).toUpperCase() || "S";
}

export default function CommentsPanel({ post, currentUserId, onClose }) {
  const [comments, setComments] = useState([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const loadComments = useCallback(async () => {
    setLoading(true);
    setError("");
    const { data, error: queryError } = await supabase
      .from("community_post_comments")
      .select("id, post_id, user_id, content, created_at")
      .eq("post_id", post.id)
      .order("created_at", { ascending: true });

    if (queryError) {
      console.error("Loading comments failed:", queryError);
      setError("Comments couldn't load. Please try again.");
      setLoading(false);
      return;
    }

    const rows = data || [];
    const ids = [...new Set(rows.map((item) => item.user_id).filter(Boolean))];
    const profilesById = {};

    if (ids.length) {
      const { data: publicProfiles, error: publicProfileError } = await supabase
        .from("public_profiles")
        .select("user_id, username, avatar_url, photo_url")
        .in("user_id", ids);

      if (publicProfileError) console.warn("Could not load public commenter profiles:", publicProfileError);
      (publicProfiles || []).forEach((profile) => {
        profilesById[profile.user_id] = {
          username: profile.username,
          avatar_url: profile.avatar_url || profile.photo_url || null,
        };
      });
    }

    // The public-profile sync can lag. Only fall back to the signed-in user's own row.
    if (currentUserId && ids.includes(currentUserId) && !profilesById[currentUserId]) {
      const { data: ownProfile, error: ownProfileError } = await supabase
        .from("profiles")
        .select("username, avatar_url, photo_url")
        .eq("user_id", currentUserId)
        .maybeSingle();

      if (ownProfileError) console.warn("Could not load own commenter profile:", ownProfileError);
      else if (ownProfile) {
        profilesById[currentUserId] = {
          username: ownProfile.username,
          avatar_url: ownProfile.avatar_url || ownProfile.photo_url || null,
        };
      }
    }

    setComments(rows.map((item) => ({ ...item, profile: profilesById[item.user_id] || null })));
    setLoading(false);
  }, [post.id, currentUserId]);

  useEffect(() => { loadComments(); }, [loadComments]);

  async function submitComment(event) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || !currentUserId || sending) return;

    setSending(true);
    setError("");
    const { error: insertError } = await supabase
      .from("community_post_comments")
      .insert({ post_id: post.id, user_id: currentUserId, content });

    if (insertError) {
      console.error("Posting comment failed:", insertError);
      setError("Couldn't post your comment. Check your connection and try again.");
    } else {
      setDraft("");
      await loadComments();
    }
    setSending(false);
  }

  async function removeComment(comment) {
    if (comment.user_id !== currentUserId || !window.confirm("Delete this comment?")) return;
    const { error: deleteError } = await supabase
      .from("community_post_comments")
      .delete()
      .eq("id", comment.id)
      .eq("user_id", currentUserId);

    if (deleteError) {
      setError("Couldn't delete this comment.");
      return;
    }
    setComments((previous) => previous.filter((item) => item.id !== comment.id));
  }

  return (
    <div className="community-comments-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="community-comments" role="dialog" aria-modal="true" aria-label="Post comments">
        <header className="community-comments-header">
          <div><strong>Discussion</strong><span>{comments.length} {comments.length === 1 ? "comment" : "comments"}</span></div>
          <button type="button" onClick={onClose} aria-label="Close discussion">×</button>
        </header>
        <div className="community-comments-list" aria-live="polite">
          {loading ? <div className="comments-skeleton-list" role="status" aria-label="Loading comments">{[0, 1, 2].map((item) => <div className="comments-skeleton-row" key={item}><span className="comments-skeleton-avatar" /><div><i /><i className="short" /><i className="long" /></div></div>)}</div> :
            comments.length === 0 ? <p className="community-comments-state">No comments yet. Start the conversation.</p> :
            comments.map((comment) => {
              const username = comment.profile?.username?.trim() || "Savvix user";
              const avatarUrl = comment.profile?.avatar_url;
              return (
                <article className="community-comment" key={comment.id}>
                  <div className="community-comment-avatar">
                    {avatarUrl ? <img src={avatarUrl} alt="" loading="lazy" /> : <span>{getInitial(username)}</span>}
                  </div>
                  <div className="community-comment-body">
                    <div className="community-comment-meta">
                      <strong>@{username.replace(/^@/, "")}</strong>
                      <time>{new Date(comment.created_at).toLocaleString()}</time>
                    </div>
                    <p>{comment.content}</p>
                    {comment.user_id === currentUserId && <button className="community-comment-delete" type="button" onClick={() => removeComment(comment)}>Delete</button>}
                  </div>
                </article>
              );
            })
          }
        </div>
        {error && <p className="community-comments-error" role="alert">{error}</p>}
        <form className="community-comments-form" onSubmit={submitComment}>
          <textarea value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Add to the discussion…" maxLength={3000} rows={2} disabled={!currentUserId || sending} />
          <button type="submit" disabled={!draft.trim() || sending || !currentUserId}>{sending ? "Posting…" : "Comment"}</button>
        </form>
      </section>
    </div>
  );
}
