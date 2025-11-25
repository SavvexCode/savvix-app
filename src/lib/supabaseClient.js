
// src/lib/supabaseClient.js
import { createClient } from "@supabase/supabase-js";

/**
 * Uses Vite env variables:
 * VITE_SUPABASE_URL
 * VITE_SUPABASE_ANON_KEY
 *
 * Make sure to restart the dev server after adding envs.
 */
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.warn(
    "Supabase env vars missing. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env"
  );
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);