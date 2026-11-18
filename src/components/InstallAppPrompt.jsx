import React, { useCallback, useEffect, useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import "./InstallAppPrompt.css";

const DISMISS_KEY = "savvixPwaInstallPromptDismissedUntil";
const INSTALLED_KEY = "savvixPwaInstalled";
const DISMISS_DURATION = 7 * 24 * 60 * 60 * 1000;

function detectPlatform() {
  const userAgent = window.navigator.userAgent || "";
  const isIOS = /iPad|iPhone|iPod/i.test(userAgent)
    || (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(userAgent);
  return { isIOS, isAndroid };
}

function isStandalone() {
  return window.matchMedia?.("(display-mode: standalone)").matches
    || window.navigator.standalone === true;
}

export default function InstallAppPrompt() {
  const [visible, setVisible] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [canInstall, setCanInstall] = useState(false);
  const [platform, setPlatform] = useState({ isIOS: false, isAndroid: false });
  const deferredPromptRef = useRef(null);
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);

  const dismiss = useCallback(() => {
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now() + DISMISS_DURATION));
    } catch {
      // Keep the dialog dismissible even when browser storage is unavailable.
    }
    setVisible(false);
  }, []);

  useEffect(() => {
    if (Capacitor.isNativePlatform() || isStandalone()) return undefined;

    const detected = detectPlatform();
    setPlatform(detected);

    try {
      if (window.localStorage.getItem(INSTALLED_KEY) === "true") return undefined;
      const dismissedUntil = Number(window.localStorage.getItem(DISMISS_KEY) || 0);
      if (dismissedUntil > Date.now()) return undefined;
    } catch {
      // Continue without persisted install-prompt preferences.
    }

    const handleBeforeInstallPrompt = (event) => {
      event.preventDefault();
      deferredPromptRef.current = event;
      setCanInstall(true);
    };

    const handleAppInstalled = () => {
      try {
        window.localStorage.setItem(INSTALLED_KEY, "true");
      } catch {
        // The browser's standalone display mode remains the primary installed check.
      }
      setVisible(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    const timer = window.setTimeout(() => setVisible(true), 6500);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstall = useCallback(async () => {
    const installPrompt = deferredPromptRef.current;
    if (!installPrompt) {
      setShowInstructions(true);
      return;
    }

    deferredPromptRef.current = null;
    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice?.outcome === "accepted") {
        try {
          window.localStorage.setItem(DISMISS_KEY, String(Date.now() + DISMISS_DURATION));
        } catch {
          // appinstalled will hide the dialog when the browser confirms installation.
        }
        setVisible(false);
      }
    } catch (error) {
      console.warn("Savvix install prompt could not be opened:", error);
      setShowInstructions(true);
    }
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

  const instructions = platform.isIOS
    ? "On iPhone or iPad, tap the Share button in Safari, choose 'Add to Home Screen', then tap Add."
    : platform.isAndroid
      ? "If the install window does not open, open your browser menu (three dots) and choose 'Install app' or 'Add to Home screen'."
      : "Open your browser menu and choose 'Install Savvix' or 'Install app' to add Savvix to your device.";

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
          <span aria-hidden="true">x</span>
        </button>

        <div className="savvix-install-icon" aria-hidden="true">
          <span>s<span>.</span></span>
        </div>

        <p className="savvix-install-eyebrow">TAKE SAVVIX WITH YOU</p>
        <h2 id="savvix-install-title">Install Savvix</h2>
        <p id="savvix-install-description">
          {showInstructions
            ? instructions
            : "Get the full Savvix experience. Add the app to your home screen for quick, app-like access whenever you need it."}
        </p>

        <button
          className="savvix-install-download"
          type="button"
          onClick={showInstructions ? dismiss : handleInstall}
        >
          {showInstructions ? "Got it" : canInstall ? "Install Savvix" : "How to install"}
          {!showInstructions && <span aria-hidden="true">&gt;</span>}
        </button>

        <button className="savvix-install-later" type="button" onClick={dismiss}>
          Maybe later
        </button>
        <p className="savvix-install-note">Free Ãƒâ€šÃ‚Â· Works on mobile and desktop</p>
      </section>
    </div>
  );
}
