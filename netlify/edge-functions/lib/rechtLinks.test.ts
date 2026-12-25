// Links im Fuss der App. Aufruf: deno test --no-lock netlify/edge-functions/lib/rechtLinks.test.ts
import { rechtLinksAus } from "./supabaseBranding.ts";

const SEITE = "https://app.onlang.de/verein-recht.html?kunde=V999&seite=";

function gleich(ist: unknown, soll: unknown) {
  if (JSON.stringify(ist) !== JSON.stringify(soll)) throw new Error(`${JSON.stringify(ist)} statt ${JSON.stringify(soll)}`);
}

Deno.test("ohne Text und Link: nur Datenschutz (Standardtext)", () => {
  gleich(rechtLinksAus("V999", undefined), { Datenschutz_Link: SEITE + "datenschutz" });
  gleich(rechtLinksAus("V999", { datenschutz_text: "[[offen]]" }), { Datenschutz_Link: SEITE + "datenschutz" });
});

Deno.test("eigener Link und eigener Text gehen vor", () => {
  gleich(rechtLinksAus("V999", { datenschutz_url: "https://verein.test/ds" }), { Datenschutz_Link: "https://verein.test/ds" });
  gleich(rechtLinksAus("V999", { datenschutz_url: "https://verein.test/ds", datenschutz_text: "Eigener Text" }), { Datenschutz_Link: SEITE + "datenschutz" });
});
