/* sw.js — hybrid online+offline ship shell. Dec 23 2026.
   Public pages/assets only. NEVER cache gated Listen, Room 13, chat gate,
   login, passcode, or any private page. Versioned cache; update on activate. */
const VERSION = "ship-v20261223-agents500";
const PRECACHE = [
  "/", "/index.html", "/deck1.html", "/nav.html", "/locations.html",
  "/bridge.html", "/build-status.html", "/crew-org.html", "/offline.html",
  "/sites/", "/sites/index.html", "/sites/hub/", "/sites/hub/index.html",
  "/sites/groups/", "/sites/christmas-video/", "/sites/christmas/",
  "/sites/crew-operations/", "/sites/locations/",
  "/sites/agents/", "/sites/agents/index.html", "/sites/agents/agents.json",
  "/sites/mind-map/", "/sites/mind-map/index.html",
  "/sites/commands-wiki/", "/sites/commands-wiki/index.html", "/sites/commands-wiki/commands.json",
  "/sites/template/", "/sites/template/index.html",
  "/ship-menu.js", "/ship-hub.js", "/ship-design.css", "/ship-template.css", "/ship-template.js", "/manifest.webmanifest",
  "/images/eve-portrait.jpg"
];
const NEVER = [/listen/i, /room13/i, /tts/i, /gate\.js/i, /login/i, /chat\.html/i, /passcode/i, /private/i];
function neverCache(url){ return NEVER.some(re => re.test(url.pathname)); }
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.allSettled(PRECACHE.map(u => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin || neverCache(url)) return; // network only
  e.respondWith(
    fetch(e.request).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request, {ignoreSearch:true}).then(hit => hit || (e.request.mode === "navigate" ? caches.match("/offline.html") : Response.error())))
  );
});
