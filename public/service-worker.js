self.addEventListener("install", (event) => {
  // Activate the updated Savvix worker as soon as it has installed.
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  // Correctly claim open tabs so the active worker controls the app scope.
  event.waitUntil(self.clients.claim());
});
