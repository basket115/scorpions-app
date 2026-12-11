// Tests fuer den Menuepunkt „Newsletter“ (11.12.2026). Ohne Datenbank:
// der Abruf ist eine Attrappe. Aufruf: deno test --no-lock -A tests/test-newsletter-aktiv.ts

import { fetchNewsletterAktiv } from "../netlify/edge-functions/lib/newsletterAktiv.ts";

function gleich(ist: unknown, soll: unknown, was: string) {
  if (JSON.stringify(ist) !== JSON.stringify(soll)) {
    throw new Error(`${was}: erwartet ${JSON.stringify(soll)}, bekommen ${JSON.stringify(ist)}`);
  }
}

Deno.env.set("SUPABASE_URL", "https://beispiel.supabase.co");
Deno.env.set("SUPABASE_SECRET_KEY", "geheim");

Deno.test("Newsletter-Knopf: an, aus, Fehler = aus, falsche Kunden-ID ohne Abfrage", async () => {
  const urls: string[] = [];
  const antwort = (status: number, daten: unknown) => (url: string) => {
    urls.push(url);
    return Promise.resolve(new Response(JSON.stringify(daten), { status }));
  };
  const warn = console.warn;
  console.warn = () => {};
  try {
    gleich(await fetchNewsletterAktiv("V002", antwort(200, [{ kunden_id: "V002" }])), true, "an");
    gleich(urls[0].includes("newsletter_einstellungen?kunden_id=eq.V002&automatisch=eq.true"), true, "Abfrage");
    gleich(await fetchNewsletterAktiv("V002", antwort(200, [])), false, "aus");
    gleich(await fetchNewsletterAktiv("V002", antwort(500, {})), false, "Fehler");
    gleich(await fetchNewsletterAktiv("V002", () => Promise.reject(new Error("weg"))), false, "Netz weg");
    const vorher = urls.length;
    gleich(await fetchNewsletterAktiv("../x", antwort(200, [{}])), false, "Kunden-ID");
    gleich(urls.length, vorher, "keine Abfrage");
  } finally {
    console.warn = warn;
  }
});
