import React, { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import "./InstallAppPrompt.css";

const APK_DOWNLOAD_URL = "/downloads/savvix-android.apk";
const DISMISS_KEY = "savvixInstallPromptDismissedUntil";
const DISMISS_DURATION = 7 * 24 * 60 * 60 * 1000;

export default function InstallAppPrompt() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (Capacitor.isNativePlatform()) return;

    const userAgent = window.navigator.userAgent || "";
    const isIOS = /iPad|iPhone|iPod/i.test(userAgent)
      || (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);
    const isStandalone = window.matchMedia?.("(display-mode: standalone)").matches
      || window.navigator.standalone === true;

    // The downloadable package is Android-only. Do not advertise an APK to iPhone/iPad users
    // or to people who already installed Savvix as an app.
    if (isIOS || isStandalone) return;

    try {
      const dismissedUntil = Number(window.localStorage.getItem(DISMISS_KEY) || 0);
      if (dismissedUntil > Date.now()) return;
    } catch {
      // Storage can be unavailable in private browsing; the prompt can still be shown.
    }

    const timer = window.setTimeout(() => setVisible(true), 6500);
    return () => window.clearTimeout(timer);
  }, []);

  const dismiss = () => {
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now() + DISMISS_DURATION));
    } catch {
      // Dismiss for this render even when browser storage is unavailable.
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="savvix-install-backdrop" role="presentation">
      <section
        className="savvix-install-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="savvix-install-title"
        aria-describedby="savvix-install-description"
      >
        <button
          className="savvix-install-close"
          type="button"
          onClick={dismiss}
          aria-label="Close install message"
        >
          <span aria-hidden="true">×</span>
        </button>

        <div className="savvix-install-icon" aria-hidden="true">
          <span>s<span>.</span></span>
        </div>

        <p className="savvix-install-eyebrow">TAKE SAVVIX WITH YOU</p>
        <h2 id="savvix-install-title">Get the Savvix app</h2>
        <p id="savvix-install-description">
          Install Savvix on your Android device for a smoother, app-like experience.
        </p>

        <a
          className="savvix-install-download"
          href={APK_DOWNLOAD_URL}
          download="Savvix-Android.apk"
          onClick={dismiss}
        >
          Download for Android
          <span aria-hidden="true">↓</span>
        </a>

        <button className="savvix-install-later" type="button" onClick={dismiss}>
          Maybe later
        </button>
        <p className="savvix-install-note">Android app · APK download</p>
      </section>
    </div>
  );
}
