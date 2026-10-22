// src/lib/Community/posts.js
import { supabase } from "../supabaseClient";

// Helper: get Supabase auth user
async function getSBUser() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  return user;
}

/**
 * uploadMedia(file, onProgress)
 */
export async function uploadMedia(file, onProgress = () => {}) {
  if (!file) throw new Error("No file provided");
  const user = await getSBUser();

  const kind = file.type.startsWith("image/")
    ? "image"
    : file.type.startsWith("video/")
    ? "video"
    : file.type.startsWith("audio/")
    ? "audio"
    : null;

  if (!kind) throw new Error("Unsupported media type");

  const timestamp = Date.now();
  const ext = (file.name.match(/\.[^.]+$/) || [".bin"])[0];
  const filename = `${user.id}/${timestamp}${ext}`;
  const bucket = "community_media";

  // upload
  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(filename, file, {
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadError) {
    console.error("Supabase upload error:", uploadError);
    throw uploadError;
  }

  // public URL
  const publicResp = await supabase.storage.from(bucket).getPublicUrl(filename);
  const publicURL = publicResp?.data?.publicUrl;
  if (!publicURL) throw new Error("Failed to get public URL");

  onProgress(1);

  return { publicURL, kind };
}

/**
 * createPost()
 */
export async function createPost({ content = null, media_url = null, media_type = null }) {
  const user = await getSBUser();

  // fetch username from profiles table
  let username = "user";
  try {
    const { data: profile } = await supabase
      .from("profiles")
      .select("username")
      .eq("user_id", user.id)
      .single();

    if (profile?.username) username = profile.username;
  } catch {}

  const insertObj = {
    user_id: user.id,          // FIXED → Using Supabase UID
    username,
    content,
    media_url,
    media_type,
  };

  const { data, error } = await supabase
    .from("community_posts")
    .insert(insertObj)
    .select()
    .single();

  if (error) {
    console.error("createPost error:", error);
    throw error;
  }

  return data;
}

/**
 * getPosts()
 */
export async function getPosts() {
  const { data, error } = await supabase
    .from("community_posts")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("getPosts error:", error);
    throw error;
  }

  return data || [];
}

/** Delete a post only when it belongs to the currently authenticated user. */
export async function deletePost(post) {
  const postId = typeof post === "object" && post !== null
    ? (post.id ?? post.post_id ?? post.postId)
    : post;
  if (postId == null || postId === "") throw new Error("Missing post ID");
  const user = await getSBUser();

  // Some versions of the community table use post_id instead of id.
  const idColumn = typeof post === "object" && post !== null && post.id == null && post.post_id != null
    ? "post_id"
    : "id";
  const { data, error } = await supabase
    .from("community_posts")
    .delete()
    .eq(idColumn, postId)
    .eq("user_id", user.id)
    .select(idColumn)
    .maybeSingle();

  if (error) {
    console.error("deletePost error:", error);
    throw error;
  }
  if (!data) {
    throw new Error("This post could not be deleted. Check that it belongs to you and that the Supabase DELETE policy allows auth.uid() = user_id.");
  }

  return data;
}