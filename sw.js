/* Service worker de "Casa": primer la xarxa (així les actualitzacions arriben de seguida) i, si no n'hi ha, la còpia guardada. */
const V = "casa-v1";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(V).then(c => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  // les dades de Firestore van sempre directes, sense tocar-les
  if (u.hostname === "firestore.googleapis.com" || u.hostname.endsWith(".googleapis.com") && !u.hostname.startsWith("fonts")) return;
  e.respondWith(
    fetch(r)
      .then(res => {
        if (res && (res.status === 200 || res.type === "opaque")) {
          const copia = res.clone();
          caches.open(V).then(c => c.put(r, copia)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(r).then(m => m || caches.match("index.html")))
  );
});
