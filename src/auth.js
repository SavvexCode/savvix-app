import { supabase } from "./lib/supabaseClient";

function persistUid(user) {
  if (user?.id) {
    localStorage.setItem("savvix_uid", user.id);
  }
}

export async function registerUser(email, password) {
  try {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
    persistUid(data.user);
    return data.user;
  } catch (error) {
    console.error("Registration failed:", error);
    throw error;
  }
}

export async function loginUser(email, password) {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    persistUid(data.user);
    return data.user;
  } catch (error) {
    console.error("Login failed:", error);
    throw error;
  }
}

export function clearStoredUid() {
  localStorage.removeItem("savvix_uid");
}
