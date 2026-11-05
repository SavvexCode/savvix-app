// src/pages/Profile/Profile.jsx
import React, { useEffect, useState, useRef } from "react";
import "./Profile.css";
import { calculateAge, compressImage } from "./profileUtils";
import AvatarViewer from "./AvatarViewer";

import { supabase } from "../../../lib/supabaseClient";

export default function Profile() {
  const [loading, setLoading] = useState(false);
  const [avatarURL, setAvatarURL] = useState(null);
  const [showViewer, setShowViewer] = useState(false);

  const [form, setForm] = useState({
    displayName: "",
    username: "",
    email: "",
    dob: "",
    gender: "",
    country: "",
    city: "",
    bio: "",
  });

  const fileRef = useRef(null);
  const [sbUser, setSbUser] = useState(null);

  const BUCKET = "avatars";

  // Load current supabase user & subscribe to auth changes
  useEffect(() => {
    let mounted = true;

    async function init() {
      try {
        const { data } = await supabase.auth.getUser();
        const user = data?.user || null;
        if (!mounted) return;
        setSbUser(user);
        if (user) {
          await ensureProfileRow(user);
          await loadProfile(user);
        }
      } catch (err) {
        console.error("Failed to get supabase user:", err);
      }
    }

    init();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user || null;
      setSbUser(user);
      if (user) {
        ensureProfileRow(user).then(() => loadProfile(user));
      }
    });

    return () => {
      mounted = false;
      if (listener?.subscription) listener.subscription.unsubscribe();
    };
  }, []);

  // Ensure profile row exists for the logged-in user
  async function ensureProfileRow(user) {
    if (!user) return;

    try{
      //check if row already exists
      const { data, error } = await supabase
      .from("profiles")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

      if (error) {
        console.warn("ensureProfileRow select error:", error.message);
        return;
      }
      //if norow create minimal row once
      if (!data) (
        await supabase.from("profiles").insert({
          user_id: user.id,
          email: user.email,
        })
      )
    } catch (err) {
      console.error("ensureProfileRow fatal:", err);
    }
  }

  // Load profile for the given supabase user
  async function loadProfile(user) {
    if (!user) return;
    try {
      // use maybeSingle so that if no row exists we get null instead of an error
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) {
        console.warn("loadProfile error:", error.message);
        return;
      }

      if (!data) {
        // no profile row (maybe not created) — ensureProfileRow already tried but bail gracefully
        setForm(prev => ({ ...prev, email: user.email || prev.email }));
        setAvatarURL(null);
        return;
      }

      setForm({
        displayName: data.display_name || "",
        username: data.username || "",
        email: data.email || user.email || "",
        dob: data.dob || "",
        gender: data.gender || "",
        country: data.country || "",
        city: data.city || "",
        bio: data.bio || "",
      });

      if (data.avatar_url) setAvatarURL(data.avatar_url);
      else setAvatarURL(null);
    } catch (err) {
      console.error("Failed to load profile:", err);
    }
  }

  // Helper: handle input changes
  function handleChange(e) {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  }

  // Upload an avatar, then persist its public URL on the user's profile row.
  async function handleUpload(file) {
    if (!sbUser) {
      alert("Please sign in before changing your profile picture.");
      return;
    }
    if (!file) return;
    if (!file.type?.startsWith("image/")) {
      alert("Please choose an image file.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      alert("Please choose an image smaller than 10 MB.");
      return;
    }

    setLoading(true);
    try {
      const compressed = await compressImage(file, 1200, 0.82);
      const filename = `${sbUser.id}-${Date.now()}.jpg`;
      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(filename, compressed, {
          cacheControl: "3600",
          contentType: "image/jpeg",
          upsert: false,
        });
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from(BUCKET).getPublicUrl(filename);
      const publicUrl = urlData?.publicUrl;
      if (!publicUrl) throw new Error("The image uploaded, but its public URL could not be created.");

      const { data: updatedProfile, error: profileError } = await supabase
        .from("profiles")
        .update({ avatar_url: publicUrl, updated_at: new Date().toISOString() })
        .eq("user_id", sbUser.id)
        .select("user_id")
        .maybeSingle();

      if (profileError) throw profileError;
      if (!updatedProfile) {
        const { error: insertError } = await supabase.from("profiles").upsert({
          user_id: sbUser.id,
          email: sbUser.email || null,
          avatar_url: publicUrl,
          updated_at: new Date().toISOString(),
        }, { onConflict: "user_id" });
        if (insertError) throw insertError;
      }

      setAvatarURL(publicUrl);
      alert("Profile picture updated.");
    } catch (err) {
      console.error("Avatar upload failed:", err);
      alert("Couldn't update your profile picture: " + (err?.message || "Please try again."));
    } finally {
      setLoading(false);
    }
  }

  function onFileSelect(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) handleUpload(file);
  }

  // Remove avatar
  async function handleRemovePhoto() {
    if (!sbUser) return;
    if (!confirm("Remove profile photo?")) return;
    setLoading(true);
    try {
      const { error } = await supabase.from("profiles").update({ avatar_url: null }).eq("user_id", sbUser.id);
      if (error) throw error;
      setAvatarURL(null);
      alert("Photo removed");
    } catch (err) {
      console.error("remove photo error:", err);
      alert("Failed to remove photo");
    } finally {
      setLoading(false);
    }
  }

  // Save profile (update by user_id). Uses update first; if that fails, try upsert minimal.
  async function handleSave() {
    if (!sbUser) return alert("Not logged in (Supabase).");
    setLoading(true);
    try {
      const payload = {
        display_name: form.displayName || null,
        username: form.username || null,
        dob: form.dob || null,
        gender: form.gender || null,
        country: form.country || null,
        city: form.city || null,
        bio: form.bio || null,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase.from("profiles").update(payload).eq("user_id", sbUser.id);

      if (error) {
        console.warn("profile update error:", error.message);
        // fallback: try upsert minimal so the values persist if DB was missing row
        const upsertPayload = { user_id: sbUser.id, ...payload, email: form.email || sbUser.email || null };
        const { error: e } = await supabase.from("profiles").upsert(upsertPayload, { returning: "minimal" });
        if (e) throw e;
      }

      alert("Profile saved!");
    } catch (err) {
      console.error("save profile error:", err);
      alert("Save failed: " + (err.message || err));
    } finally {
      setLoading(false);
    }
  }

  // Reset form from DB
  async function handleReset() {
    if (!sbUser) return;
    try {
      const { data, error } = await supabase.from("profiles").select("*").eq("user_id", sbUser.id).maybeSingle();
      if (error) {
        console.warn("reset load error:", error.message);
        return;
      }
      if (!data) {
        // no row — reset to defaults with email from auth
        setForm(prev => ({ ...prev, displayName: "", username: "", email: sbUser.email || "", dob: "", gender: "", country: "", city: "", bio: "" }));
        setAvatarURL(null);
        return;
      }

      setForm({
        displayName: data.display_name || "",
        username: data.username || "",
        email: data.email || sbUser.email || "",
        dob: data.dob || "",
        gender: data.gender || "",
        country: data.country || "",
        city: data.city || "",
        bio: data.bio || "",
      });

      if (data.avatar_url) setAvatarURL(data.avatar_url);
    } catch (err) {
      console.error("reset error:", err);
    }
  }

  // Logout (clear both sessions + storages + redirect safely)
  async function handleLogout() {
    try{
      //destroy session on supabase + clear memory
      await supabase.auth.signOut({ scope: "global" });

      //force in memory reset
      supabase.auth.onAuthStateChange(() => {});
      //remove all keys from storage
  Object.keys(localStorage).forEach((key) => {
    if (key.startsWith("sb-")) {
      localStorage.removeItem(key);
    }
  });
  localStorage.clear();
  sessionStorage.clear();
  //clear indexDB as well
  const dbs = await indexedDB.databases();
  dbs.forEach(db => indexedDB.deleteDatabase(db.name));
  //hard reload
  window.location.replace("/");
    } catch (err) {
      console.error("logout error:", err);
    }
  };

  const age = calculateAge(form.dob);

  return (
    <div className="profile-page">
      <div className="profile-card">
        {/* LEFT SIDE */}
        <div className="profile-left">
          <button
            type="button"
            className="avatar-hex"
            aria-label="View profile photo"
            onClick={() => setShowViewer(true)}
          >
            <div className="avatar-inner">
              {avatarURL ? (
                <img src={avatarURL} alt="avatar" />
              ) : (
                <div className="avatar-placeholder ph">
                  <svg width="68" height="68" viewBox="0 0 24 24" fill="none">
                    <path d="M12 12c2.2 0 4-1.8 4-4s-1.8-4-4-4s-4 1.8-4 4s1.8 4 4 4z" fill="#7c7c7c" />
                    <path d="M4 20c0-3.3 4-6 8-6s8 2.7 8 6v1H4v-1z" fill="#7c7c7c" />
                  </svg>
                </div>
              )}
            </div>
          </button>

          <div className="avatar-actions">
            {!avatarURL ? (
              <label className="btn primary" style={{ cursor: "pointer" }}>
                Upload Profile Picture
                <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={onFileSelect} disabled={loading} />
              </label>
            ) : (
              <>
                <label className="btn ghost" style={{ cursor: "pointer" }}>
                  Change Photo
                  <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={onFileSelect} disabled={loading} />
                </label>
                <button className="btn" onClick={handleRemovePhoto} disabled={loading}>Remove Photo</button>
              </>
            )}
          </div>

          <div className="profile-basic">
            <div className="basic-title">Basic</div>
            <div className="basic-name">{form.displayName || "—"}</div>
            <div className="basic-email">{form.email || "—"}</div>
          </div>
        </div>

        {/* RIGHT SIDE */}
        <div className="profile-right">
          <div className="section">
            <h3>Profile Info</h3>

            <div className="field">
              <label>Full name(optional)</label>
              <input name="displayName" value={form.displayName} onChange={handleChange} />
            </div>

            <div className="field">
              <label>Username</label>
              <input name="username" value={form.username} onChange={handleChange} placeholder="username (public)" />
            </div>

            <div className="meta-row">
              <div className="field" style={{ flex: 1 }}>
                <label>Date of birth</label>
                <input name="dob" type="date" value={form.dob} onChange={handleChange} />
              </div>

              <div className="field" style={{ width: 120 }}>
                <label>Age</label>
                <input value={age || ""} readOnly />
              </div>
            </div>

            <div className="field" style={{ flex: 1, marginTop: "1rem" }}>
              <label>Gender</label>
              <select name="gender" value={form.gender} onChange={handleChange}>
                <option value="">Prefer not to say</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>
          </div>

          <div className="section">
            <h3>Location</h3>
            <div className="meta-row">
              <div className="field" style={{ flex: 1 }}>
                <label>Country</label>
                <input name="country" value={form.country} onChange={handleChange} />
              </div>

              <div className="field" style={{ flex: 1 }}>
                <label>City</label>
                <input name="city" value={form.city} onChange={handleChange} />
              </div>
            </div>
          </div>

          <div className="section">
            <h3>About</h3>
            <div className="field">
              <label>Bio</label>
              <textarea name="bio" value={form.bio} onChange={handleChange} placeholder="Short bio (public)" />
            </div>
          </div>

          <div className="actions">
            <button className="btn" onClick={handleReset} disabled={loading}>Reset</button>
            <button className="btn primary" onClick={handleSave} disabled={loading}>
              {loading ? "Saving..." : "Save Changes"}
            </button>
          </div>

          <button className="logout" onClick={handleLogout}>Sign Out</button>
        </div>
      </div>

      <AvatarViewer src={avatarURL} open={showViewer} onClose={() => setShowViewer(false)} />
    </div>
  );
}