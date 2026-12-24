// ONLANG Vereins-App – Service Worker.
//
// 1) Installation als App (Samsung Internet verlangt ein fetch-Ereignis).
//    Er speichert NICHTS zwischen und beantwortet keine Anfrage selbst: ohne
//    respondWith() laeuft jede Anfrage ganz normal ueber das Netz.
// 2) Push-Benachrichtigungen anzeigen und beim Antippen die App oeffnen.
//
// Abschalten: diese Datei durch eine Fassung ersetzen, die sich selbst
// abmeldet (self.registration.unregister()), oder die Anmeldung in
// src/index.tsx entfernen.

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', () => {
  // absichtlich leer: Browser holt alles wie ohne Service Worker
});

// Jede Push-Nachricht MUSS angezeigt werden (iPhone meldet das Geraet sonst ab).
self.addEventListener('push', (event) => {
  let n = {};
  try {
    n = (event.data && event.data.json()) || {};
  } catch (e) {
    n = {};
  }
  event.waitUntil(
    self.registration.showNotification(n.titel || 'ONLANG', {
      body: n.text || '',
      icon: n.icon || '/logo.png',
      tag: n.tag || undefined,
      data: { url: n.url || '/' },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  // Nur Adressen der eigenen App
  let ziel = new URL('/', self.location.origin);
  try {
    const u = new URL((event.notification.data && event.notification.data.url) || '/', self.location.origin);
    if (u.origin === self.location.origin) ziel = u;
  } catch (e) { /* Startseite */ }
  const verein = ziel.searchParams.get('kunde');
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((fenster) => {
      const offen = fenster.find((f) => {
        const adresse = new URL(f.url);
        return !verein || adresse.searchParams.get('kunde') === verein;
      });
      if (!offen) return self.clients.openWindow(ziel.href);
      // schon offene App: die Liste neu laden lassen
      offen.postMessage({ art: 'push-geoeffnet' });
      return offen.focus();
    })
  );
});
