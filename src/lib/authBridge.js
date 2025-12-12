// src/lib/authBridge.js
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../firebase"; // adapt to your firebase export
import { supabase } from "./supabaseClient";

/**
 * Save supabase refresh token for the firebase user
 * uid: firebase uid
 * session: supabase session object returned from signIn
 */
export async function saveSupabaseTokenForFirebaseUser(uid, session) {
  if (!uid || !session?.refresh_token) return;
  const r = {
    supabaseRefreshToken: session.refresh_token,
    supabaseUserId: session.user?.id ?? null,
    updatedAt: new Date().toISOString(),
  };
  await setDoc(doc(db, "user_meta", uid), r, { merge: true });
}

/**
 * Get stored supabase refresh token for firebase user
 */
export async function getSupabaseTokenForFirebaseUser(uid) {
  if (!uid) return null;
  const snap = await getDoc(doc(db, "user_meta", uid));
  if (!snap.exists()) return null;
  return snap.data()?.supabaseRefreshToken ?? null;
}

/**
 * Try restore supabase session by refresh token
 * returns session or null
 */
export async function restoreSupabaseSessionFromToken(refreshToken) {
  if (!refreshToken) return null;
  try {
    const { data, error } = await supabase.auth.setSession({
      refresh_token: refreshToken,
    });
    if (error) {
      console.warn("restoreSupabaseSessionFromToken error", error);
      return null;
    }
    return data; // contains session and user
  } catch (e) {
    console.error("restoreSupabaseSessionFromToken failed", e);
    return null;
  }
}


