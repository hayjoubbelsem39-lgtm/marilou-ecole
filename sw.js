// Service worker : garde une copie de l'appli sur le téléphone pour
// qu'elle s'ouvre vite, même avec une connexion faible.
// Stratégie : internet d'abord (pour avoir la dernière version),
// sinon la copie enregistrée.
// Seuls les fichiers de l'appli sont concernés : les données (Supabase)
// passent toujours directement par internet.

const CACHE = "marilou-v27";
const FICHIERS = [
  "./", "index.html", "styles.css", "config.js", "lib/supabase.js",
  "donnees.js", "donnees-vocab.js", "illustrations.js", "photos-vocab.js", "donnees-contenu.js", "app.js", "parties.js", "vocabulaire.js", "fete.js", "enfant.js",
  "polices/amiri-arabe.woff2", "polices/amiri-arabe-gras.woff2",
  "manifest.json", "icones/icone-192.png", "icones/icone-512.png",
  "icones/icone-512-maskable.png", "icones/apple-touch-icon.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(cles.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  e.respondWith(
    // "no-cache" : on redemande toujours au serveur s'il y a du nouveau
    // (sinon le téléphone peut garder l'ancienne version une dizaine de minutes)
    fetch(e.request, { cache: "no-cache" })
      .then((rep) => {
        if (rep.ok) {
          const copie = rep.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copie));
        }
        return rep;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match("index.html")))
  );
});
