import React, { useCallback, useEffect, useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import "./InstallAppPrompt.css";

const APK_DOWNLOAD_URL = "/downloads/savvix-android.apk";
const DISMISS_KEY = "savvixInstallPromptDismissedUntil";
const DISMISS_DURATION = 7 * 24 * 60 * 60 * 1000;

export default function InstallAppPrompt() {
  const [visible, setVisible] = useState(false);
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);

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

  const dismiss = useCallback(() => {
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now() + DISMISS_DURATION));
    } catch {
      // Dismiss for this render even when browser storage is unavailable.
    }
    setVisible(false);
  }, []);

  useEffect(() => {
    if (!visible) return undefined;

    const previouslyFocused = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        dismiss();
        return;
      }

      if (event.key !== "Tab") return;
      const focusable = dialogRef.current?.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable?.length) {
        event.preventDefault();
        dialogRef.current?.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, [visible, dismiss]);

  if (!visible) return null;

  return (
    <div className="savvix-install-backdrop" role="presentation">
      <section
        ref={dialogRef}
        className="savvix-install-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="savvix-install-title"
        aria-describedby="savvix-install-description"
        tabIndex={-1}
      >
        <button
          ref={closeButtonRef}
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
