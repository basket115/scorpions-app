// Fehler an die zentrale Meldestelle (Edge Function fehler-eingang).
// Gesendet werden nur Fehlertext, Stelle und Kunden-ID; die Meldestelle
// entfernt Persönliches vor dem Speichern. Stört die App nie.
import { resolveCustomerId } from './customer';

const ZIEL = 'https://ccwlglszhwvbhzhdtxtl.supabase.co/functions/v1/fehler-eingang';
const MAX_JE_SEITE = 5;
const FREMD = /(chrome|moz|safari|safari-web|ms-browser)-extension:/i;
const EGAL = /Failed to fetch|NetworkError|Load failed|AbortError|aborted|ResizeObserver loop|^Script error\.?$|cancelled|The network connection was lost|Loading chunk \d+ failed/i;

export function starteFehlerMelder(w: Window & typeof globalThis = window): void {
  const holen = w.fetch;
  if (!holen) return;
  const gesehen = new Set<string>();
  const eigene = (t: string) => t.indexOf(w.location.origin) >= 0;

  const melde = (meldung: string, detail: string) => {
    try {
      const m = meldung.trim().slice(0, 500);
      if (!m || EGAL.test(m) || FREMD.test(m + ' ' + detail) || gesehen.has(m) || gesehen.size >= MAX_JE_SEITE) return;
      gesehen.add(m);
      const k = resolveCustomerId();
      holen.call(w, ZIEL, {
        method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({ bereich: 'app', meldung: m, kunden_id: k, detail: detail.slice(0, 500) }),
      }).catch(() => {});
    } catch { /* die App darf nie an der Fehlermeldung scheitern */ }
  };

  w.addEventListener('error', (e: ErrorEvent) => {
    if (!e.message || !eigene(e.filename || '')) return;
    melde(e.message, `${e.filename}:${e.lineno}:${e.colno}`);
  });

  w.addEventListener('unhandledrejection', (e: PromiseRejectionEvent) => {
    const r: any = e.reason;
    if (!r) return;
    if (typeof r === 'string') { melde(r, w.location.pathname); return; }
    if (!r.message) return;
    const stapel = String(r.stack || '');
    if (stapel && !eigene(stapel)) return;
    melde((r.name ? r.name + ': ' : '') + r.message, (stapel.split('\n').filter(eigene)[0] || w.location.pathname).trim());
  });

  // Antwortet unser Server mit 500 oder höher, zählt das auch.
  w.fetch = function (this: unknown, eingabe: RequestInfo, init?: RequestInit) {
    return holen.call(w, eingabe, init).then((res: Response) => {
      const u = String((eingabe as Request)?.url || eingabe);
      if (res.status >= 500 && (u.indexOf('/api/') === 0 || u.indexOf(w.location.origin + '/api/') === 0)) {
        melde(`Anfrage an ${u.split('?')[0].replace(w.location.origin, '')} antwortet mit ${res.status}`, w.location.pathname);
      }
      return res;
    });
  } as typeof w.fetch;
}
