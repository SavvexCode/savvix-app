import { supabase } from "../supabaseClient";

async function getSBUser() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  return user;
}

export async function uploadMedia(file, onProgress = () => {}) {
  if (!file) throw new Error("No file provided");
  const user = await getSBUser();
  const kind = file.type.startsWith("image/") ? "image" : file.type.startsWith("video/") ? "video" : file.type.startsWith("audio/") ? "audio" : null;
  if (!kind) throw new Error("Unsupported media type");
  const ext = (file.name.match(/\.[^.]+$/) || [".bin"])[0];
  const filename = `${user.id}/${Date.now()}${ext}`;
  const { error: uploadError } = await supabase.storage.from("community_media").upload(filename, file, { cacheControl: "3600", upsert: false });
  if (uploadError) throw uploadError;
  const publicURL = supabase.storage.from("community_media").getPublicUrl(filename)?.data?.publicUrl;
  if (!publicURL) throw new Error("Failed to get public URL");
  onProgress(1);
  return { publicURL, kind };
}

export async function createPost({ content = null, media_url = null, media_type = null }) {
  const user = await getSBUser();
  const { data: profile, error: profileError } = await supabase.from("profiles")
    .select("username, avatar_url, preferences").eq("user_id", user.id).maybeSingle();
  if (profileError) console.warn("Could not read community profile preferences:", profileError.message);
  const communitySettings = profile?.preferences?.community || {};
  const anonymous = communitySettings.anonymousMode === true || communitySettings.publicVisibility === false;
  const username = anonymous ? "Anonymous" : (profile?.username || "user");
  const avatar = anonymous ? null : (profile?.avatar_url || null);

  // Only request non-identifying return fields. The feed RPC controls author visibility.
  const { data, error } = await supabase.from("community_posts").insert({
    user_id: user.id, username, content, media_url, media_type,
  }).select("id, created_at").single();
  if (error) {
    console.error("createPost error:", error);
    throw error;
  }
  return { id: data.id, user_id: user.id, username, avatar, content, media_url, media_type, created_at: data.created_at };
}

export async function getPosts() {
  const { data, error } = await supabase.rpc("get_community_posts");
  if (error) {
    console.error("getPosts error:", error);
    throw error;
  }
  return data || [];
}

export async function deletePost(post) {
  const postId = typeof post === "object" && post !== null ? (post.id ?? post.post_id ?? post.postId) : post;
  if (postId == null || postId === "") throw new Error("Missing post ID");
  const idColumn = typeof post === "object" && post !== null && post.id == null && post.post_id != null ? "post_id" : "id";
  // The database DELETE policy enforces ownership; no author ID is exposed in the request.
  const { data, error } = await supabase.from("community_posts").delete().eq(idColumn, postId).select(idColumn).maybeSingle();
  if (error) {
    console.error("deletePost error:", error);
    throw error;
  }
  if (!data) throw new Error("This post could not be deleted. It may not belong to your account.");
  return data;
}
