import { supabase } from "./supabaseClient";

export const DEFAULT_USER_PREFERENCES = {
  ai: {
    tone: "balanced", creativity: 0.5, length: 0.5, humor: false, emotion: false,
    memoryOn: true, fastMode: false, accurateMode: false, batterySaver: false,
    modules: { coding: false, cyber: false, writer: false, translator: false, math: false },
    temperature: 0.7, topP: 0.9,
  },
  community: { publicVisibility: true, anonymousMode: false, aiGeneratedSync: false, suggestions: true },
  privacy: { privacyMode: false, personalization: true, tracking: true, onlineStatus: true, forgetAfterSession: false },
};

export function mergePreferences(value = {}) {
  const input = value && typeof value === "object" ? value : {};
  return {
    ai: { ...DEFAULT_USER_PREFERENCES.ai, ...(input.ai || {}), modules: { ...DEFAULT_USER_PREFERENCES.ai.modules, ...(input.ai?.modules || {}) } },
    community: { ...DEFAULT_USER_PREFERENCES.community, ...(input.community || {}) },
    privacy: { ...DEFAULT_USER_PREFERENCES.privacy, ...(input.privacy || {}) },
  };
}

export async function loadUserPreferences() {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) throw new Error("Please sign in to manage your settings.");
  const { data, error } = await supabase.from("profiles").select("preferences").eq("user_id", user.id).maybeSingle();
  if (error) throw error;
  return { user, preferences: mergePreferences(data?.preferences) };
}

export async function saveUserPreferences(updates) {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) throw new Error("Please sign in to save your settings.");
  const { data: current, error: readError } = await supabase.from("profiles").select("preferences").eq("user_id", user.id).maybeSingle();
  if (readError) throw readError;

  const existing = mergePreferences(current?.preferences);
  const next = mergePreferences({
    ...existing,
    ...updates,
    ai: { ...existing.ai, ...(updates.ai || {}), modules: { ...existing.ai.modules, ...(updates.ai?.modules || {}) } },
    community: { ...existing.community, ...(updates.community || {}) },
    privacy: { ...existing.privacy, ...(updates.privacy || {}) },
  });
  const { error } = await supabase.from("profiles").upsert({
    user_id: user.id, email: user.email || null, preferences: next, updated_at: new Date().toISOString(),
  }, { onConflict: "user_id" });
  if (error) throw error;
  return next;
}
