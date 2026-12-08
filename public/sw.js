// Does nothing but take control of the page. A hard reload (Ctrl+Shift+R) bypasses it, which is
// how the intro knows to play again (see introSeen in src/components/Preloader.tsx). No fetch
// handler: it never touches a request, caches nothing and sends nothing.
self.addEventListener("install", () => self.skipWaiting())
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()))
