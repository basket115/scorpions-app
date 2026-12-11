// Menüpunkt „Newsletter“ (11.12.2026, Merkliste Nr. 35): ist der Verein im
// automatischen Newsletter-Mittwochslauf (newsletter_einstellungen.automatisch,
// SQL 071)? Dann zeigt die App einen Knopf zur aktuellen Ausgabe.
//
// newsletter_einstellungen ist nur mit dem GEHEIMEN Schlüssel lesbar (RLS
// ohne Policy). Gefragt wird nur ja/nein – an den Browser geht nur true/false.
// Wirft nie: bei jedem Fehler false (dann eben kein Knopf).

import { getSecretCredentials } from "./supabaseSecret.ts";

type Abruf = (url: string, init: RequestInit) => Promise<Response>;

const KUNDEN_ID_MUSTER = /^[A-Z]{1,4}[0-9]{1,4}$/;
const ZEITLIMIT_MS = 4000;

export async function fetchNewsletterAktiv(kundenId: string, abruf: Abruf = fetch): Promise<boolean> {
  if (!KUNDEN_ID_MUSTER.test(kundenId)) return false;
  const creds = getSecretCredentials("[Newsletter-Knopf]");
  if (!creds) return false;
  try {
    const antwort = await abruf(
      `${creds.supabaseUrl}/rest/v1/newsletter_einstellungen?kunden_id=eq.${encodeURIComponent(kundenId)}` +
        `&automatisch=eq.true&select=kunden_id&limit=1`,
      {
        headers: { apikey: creds.secretKey, Authorization: `Bearer ${creds.secretKey}` },
        signal: AbortSignal.timeout(ZEITLIMIT_MS),
      }
    );
    if (!antwort.ok) {
      console.warn("[Newsletter-Knopf] Status", antwort.status);
      return false;
    }
    const zeilen = await antwort.json();
    return Array.isArray(zeilen) && zeilen.length > 0;
  } catch (fehler) {
    console.warn("[Newsletter-Knopf] Abfrage fehlgeschlagen", fehler);
    return false;
  }
}
