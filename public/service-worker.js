self.addEventListener("install", () => {
    //force new version activation
    self.skipWaiting();
});

self.addEventListener("activate", (event) => {
    //take control of all clients fast
    event.waituntil(client.claim());
});