// Unterschrift für EINEN Bild-Upload zu Cloudinary (Ordner studio/<Kunde>).
// Holt sie bei der Supabase-Funktion bild-signatur (wie auf der Website,
// onlang-web lib/bildSignatur.ts); der Cloudinary-Schlüssel liegt nur dort.
// kundenId kommt IMMER aus dem geprüften Zugang, nie aus dem Browser.

import { getSecretCredentials } from "./supabaseSecret.ts";

const LOG = "[Bild-Signatur]";
// Nur dorthin darf der Browser das Bild schicken.
const UPLOAD_ZIEL = "https://api.cloudinary.com/v1_1/dhn90jugp/image/upload";

export interface BildUpload {
  url: string;
  felder: Record<string, string>;
}

export async function holeBildSignatur(kundenId: string): Promise<BildUpload | null> {
  const creds = getSecretCredentials(LOG);
  if (!creds) return null;
  try {
    const response = await fetch(`${creds.supabaseUrl}/functions/v1/bild-signatur`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: creds.secretKey,
        "x-server-schluessel": creds.secretKey,
      },
      body: JSON.stringify({ kundenId }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      console.error(`${LOG} Status`, response.status);
      return null;
    }
    const upload = ((await response.json()) as { upload?: BildUpload }).upload;
    if (!upload || upload.url !== UPLOAD_ZIEL || !upload.felder?.signature) return null;
    return { url: upload.url, felder: upload.felder };
  } catch (error) {
    console.error(`${LOG} nicht erreichbar`, error);
    return null;
  }
}
