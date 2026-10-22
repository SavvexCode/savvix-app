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