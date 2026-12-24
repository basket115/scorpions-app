// Tests ohne Netz für /api/proxy?action=bildSignatur.
// Ausfuehren: deno test --no-lock --allow-env --allow-import netlify/edge-functions/lib/bildSignatur.test.ts
import proxy from "../proxy.ts";

Deno.env.set("SUPABASE_URL", "https://beispiel.supabase.co");
Deno.env.set("SUPABASE_SECRET_KEY", "sb_secret_test");

function gleich(ist: unknown, soll: unknown, was: string) {
  if (JSON.stringify(ist) !== JSON.stringify(soll)) {
    throw new Error(`${was}: erwartet ${JSON.stringify(soll)}, bekommen ${JSON.stringify(ist)}`);
  }
}

const UPLOAD = { url: "https://api.cloudinary.com/v1_1/dhn90jugp/image/upload", felder: { folder: "studio/T001", signature: "abc" } };
let anfragen: { url: string; body: string }[] = [];
const echtesFetch = globalThis.fetch;

async function rufe(zeilen: unknown[], body: Record<string, unknown>, methode = "POST") {
  anfragen = [];
  globalThis.fetch = ((eingabe: string | URL | Request, init?: RequestInit) => {
    const url = String(eingabe);
    anfragen.push({ url, body: String(init?.body ?? "") });
    const d = url.includes("team_zugaenge") ? zeilen
      : url.includes("bild-signatur") ? { ok: true, upload: UPLOAD } : [];
    return Promise.resolve(new Response(JSON.stringify(d)));
  }) as typeof fetch;
  try {
    const r = await proxy(
      new Request("https://app.example/api/proxy?action=bildSignatur", {
        method: methode,
        body: methode === "POST" ? JSON.stringify(body) : undefined,
      }),
      {} as never,
    );
    return { status: r.status, daten: await r.json() };
  } finally {
    globalThis.fetch = echtesFetch;
  }
}

const zeile = (rolle: string, mannschaft = "") => ({ team_id: "T1", kunden_id: "T001", passwort: "geheim-pw-1", rolle, mannschaft, aktiv: true });
const login = { kundenId: "T001", teamId: "T1", passwort: "geheim-pw-1", folder: "studio/V002" };
const signatur = () => anfragen.find((a) => a.url.includes("bild-signatur"));

Deno.test("Hauptadmin und Unteradmin: Unterschrift fuer den eigenen Verein", async () => {
  for (const z of [zeile("admin"), zeile("team", "U14")]) {
    const r = await rufe([z], login);
    gleich(r.daten, { success: true, upload: UPLOAD }, "Antwort");
    gleich(JSON.parse(signatur()!.body), { kundenId: "T001" }, "an die Funktion");
  }
});

Deno.test("falsches Passwort, ohne Zugang, Unteradmin ohne Mannschaft, GET: nichts", async () => {
  for (const [zeilen, body] of [
    [[zeile("admin")], { ...login, passwort: "falsch" }],
    [[], login],
    [[zeile("team")], login],
  ] as [unknown[], Record<string, unknown>][]) {
    const r = await rufe(zeilen, body);
    gleich([r.daten.success, signatur()], [false, undefined], "abgelehnt");
  }
  gleich((await rufe([zeile("admin")], {}, "GET")).status, 405, "GET");
});
