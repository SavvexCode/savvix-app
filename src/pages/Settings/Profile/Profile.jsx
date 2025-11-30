// src/pages/Profile/Profile.jsx
import React, { useEffect, useState, useRef } from "react";
import "./Profile.css";
import { calculateAge, compressImage } from "./profileUtils";
import AvatarViewer from "./AvatarViewer";
import { auth, db } from "../../../firebase";
import { doc, setDoc, getDoc } from "firebase/firestore";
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
  const [user, setUser] = useState(null);
  useEffect(() => {
    const unsub = auth.onAuthStateChanged((u) => setUser(u));
      return() => unsub();
  },[])

  const SUPABASE_BUCKET = "avatars"; // bucket is PUBLIC

  useEffect(() => {
    async function load() {
      if (!user) return;
      const uref = doc(db, "users", user.uid);
      const snap = await getDoc(uref);

      if (snap.exists()) {
        const data = snap.data();
        setForm((f) => ({
          ...f,
          displayName: data.displayName || user.displayName || "",
          username: data.username || "",
          email: user.email || "",
          dob: data.dob || "",
          gender: data.gender || "",
          country: data.country || "",
          city: data.city || "",
          bio: data.bio || "",
        }));
        if (data.photoURL) setAvatarURL(data.photoURL);
      } else {
        setForm((f) => ({
          ...f,
          displayName: user.displayName || "",
          email: user.email || "",
        }));
        if (user.photoURL) setAvatarURL(user.photoURL);
      }
    }
    load();
  }, [user]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

  // --------------------------------------------------
  // UPLOAD PROFILE PICTURE (NO RLS, PUBLIC BUCKET)
  // --------------------------------------------------
  async function handleUpload(file) {
    if (!user) {
      alert("Not signed in.");
      return;
    }

    setLoading(true);

    try {
      const compressed = await compressImage(file, 1200, 0.8);

      const uploadFile = compressed instanceof File
        ? compressed
        : new File([compressed], "avatar.jpg", { type: "image/jpeg" });

      const fileName = `${user.uid}-${Date.now()}.jpg`;

      // upload simple (no folders)
      const { error } = await supabase.storage
        .from(SUPABASE_BUCKET)
        .upload(fileName, uploadFile, { upsert: true });

      if (error) throw error;

      const { data: urlData } = supabase.storage
        .from(SUPABASE_BUCKET)
        .getPublicUrl(fileName);

      const url = urlData.publicUrl;

      await setDoc(
        doc(db, "users", user.uid),
        { photoURL: url },
        { merge: true }
      );

      setAvatarURL(url);
      alert("Profile picture uploaded!");
    } catch (err) {
      console.error(err);
      alert("Upload failed: " + err.message);
    }

    setLoading(false);
  }

  function onFileSelect(e) {
    const f = e.target.files[0];
    if (!f) return;
    handleUpload(f);
  }

  // --------------------------------------------------
  // REMOVE PROFILE PHOTO
  // --------------------------------------------------
  async function handleRemovePhoto() {
    if (!user) return;
    if (!confirm("Remove profile photo?")) return;

    setLoading(true);

    try {
      // Delete NOTHING from supabase — optional
      await setDoc(
        doc(db, "users", user.uid),
        { photoURL: null },
        { merge: true }
      );
      setAvatarURL(null);
      alert("Photo removed");
    } catch (err) {
      alert("Failed to remove photo");
    }

    setLoading(false);
  }

  async function handleSave() {
    if (!user) return;
    setLoading(true);

    try {
      const payload = {
        displayName: form.displayName,
        username: form.username,
        dob: form.dob,
        gender: form.gender,
        country: form.country,
        city: form.city,
        bio: form.bio,
      };

      await setDoc(doc(db, "users", user.uid), payload, { merge: true });

      if (user.updateProfile) {
        try {
          await user.updateProfile({
            displayName: form.displayName,
            photoURL: avatarURL,
          });
        } catch {}
      }

      alert("Profile saved");
    } catch (err) {
      alert("Save failed.");
    }

    setLoading(false);
  }

  function handleReset() {
    if (!user) return;
    (async () => {
      const snap = await getDoc(doc(db, "users", user.uid));
      if (snap.exists()) {
        const data = snap.data();
        setForm((f) => ({
          ...f,
          displayName: data.displayName || user.displayName || "",
          username: data.username || "",
          dob: data.dob || "",
          gender: data.gender || "",
          country: data.country || "",
          city: data.city || "",
          bio: data.bio || "",
        }));
      }
    })();
  }

  async function handleLogout() {
    //stop auto login
    localStorage.removeItem("savvixRemember");
    localStorage.setItem("savvixSignedOut", "true");

    await auth.signOut();
    window.location.href = "/";
  }

  const age = calculateAge(form.dob);

  return (
    <div className="profile-page">
      <div className="profile-card">

        {/* LEFT SIDE */}
        <div className="profile-left">
          <div className="avatar-hex" onClick={() => setShowViewer(true)}>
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
          </div>

          <div className="avatar-actions">
            {!avatarURL ? (
              <label className="btn primary" style={{ cursor: "pointer" }}>
                Upload Profile Picture
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={onFileSelect}
                />
              </label>
            ) : (
              <>
                <label className="btn ghost" style={{ cursor: "pointer" }}>
                  Change Photo
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    style={{ display: "none" }}
                    onChange={onFileSelect}
                  />
                </label>
                <button className="btn" onClick={handleRemovePhoto}>
                  Remove Photo
                </button>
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
                <option value="na">Prefer not to say</option>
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
            <button className="btn" onClick={handleReset}>Reset</button>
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