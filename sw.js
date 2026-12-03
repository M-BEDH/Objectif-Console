// Garde le jeu dans le téléphone pour pouvoir jouer sans Internet.
// Avec Internet : on prend toujours la dernière version (et on la garde).
// Sans Internet : on utilise la copie gardée.
const CACHE = "objectif-console";
const FICHIERS = [
  "./",
  "index.html",
  "css/style.css",
  "js/jeu.js",
  "js/three.min.js",
  "manifest.json",
  "icons/icon-180.png",
  "icons/icon-192.png",
  "icons/icon-512.png"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request)
      .then(rep => {
        const copie = rep.clone();
        caches.open(CACHE).then(c => c.put(e.request, copie));
        return rep;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
