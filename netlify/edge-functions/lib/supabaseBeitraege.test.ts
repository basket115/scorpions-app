// Tests fuer supabaseBeitraege.ts (SQL 064 „Oben anheften“, 03.12.2026).
// Aufruf: deno test --no-lock -A netlify/edge-functions/lib/supabaseBeitraege.test.ts
import { fetchSupabaseBeitraege } from "./supabaseBeitraege.ts";

function gleich(ist: unknown, soll: unknown, was: string) {
  if (JSON.stringify(ist) !== JSON.stringify(soll)) {
    throw new Error(`${was}: erwartet ${JSON.stringify(soll)}, bekommen ${JSON.stringify(ist)}`);
  }
}

Deno.test("Beitraege: angehefteter Beitrag ganz oben, Rest nach Datum, Feld Angeheftet_Am", async () => {
  Deno.env.set("SUPABASE_URL", "https://beispiel.supabase.co");
  Deno.env.set("SUPABASE_ANON_KEY", "a".repeat(40));
  const echt = globalThis.fetch;
  globalThis.fetch = (() => Promise.resolve(new Response(JSON.stringify([
    { id: "neu", titel: "Neu", datum: "2026-12-03T10:00:00Z" },
    { id: "alt", titel: "Alt", datum: "2026-11-01T10:00:00Z", angeheftet_am: "2026-12-03T11:00:00Z" },
    { id: "mitte", titel: "Mitte", datum: "2026-11-20T10:00:00Z", angeheftet_am: null },
  ]), { status: 200 }))) as typeof fetch;
  try {
    const r = await fetchSupabaseBeitraege("V002");
    gleich(r?.map((b) => b.id), ["alt", "neu", "mitte"], "Reihenfolge");
    gleich(r?.[0].Angeheftet_Am, "2026-12-03T11:00:00Z", "Feld fuer die App");
    gleich("Angeheftet_Am" in (r?.[1] ?? {}), false, "nicht angeheftet: kein Feld");
  } finally {
    globalThis.fetch = echt;
  }
});

Deno.test("Beitraege: Auf_Website nur mit Kanal website (Teilen-Knopf, Weg A)", async () => {
  Deno.env.set("SUPABASE_URL", "https://beispiel.supabase.co");
  Deno.env.set("SUPABASE_ANON_KEY", "a".repeat(40));
  const echt = globalThis.fetch;
  globalThis.fetch = (() => Promise.resolve(new Response(JSON.stringify([
    { id: "beide", titel: "A", datum: "2026-12-03T10:00:00Z", kanaele: ["website", "app"] },
    { id: "nurapp", titel: "B", datum: "2026-12-02T10:00:00Z", kanaele: ["app", "facebook"] },
    { id: "ohne", titel: "C", datum: "2026-12-01T10:00:00Z" },
  ]), { status: 200 }))) as typeof fetch;
  try {
    const r = await fetchSupabaseBeitraege("V002");
    gleich(r?.map((b) => [b.id, b.Auf_Website]), [["beide", true], ["nurapp", false], ["ohne", false]], "Auf_Website");
  } finally {
    globalThis.fetch = echt;
  }
});
