// Teilen-Link eines Beitrags (08.12.2026).
//
// Geteilt wird immer die Website-Adresse des Vereins mit ?beitrag=<id>:
// eigene Domain aus kunden.website_adresse (branding.Website_Adresse), sonst
// die Standard-Adresse https://web.onlang.de/?kunde=<id>. Für genau diese
// Adresse liefert die Website (onlang-web seite-kopf.ts) die Vorschau-Karte
// mit Bild, Überschrift und Text – es gibt nur EINE Vorschau für Website und App.

export const STANDARD_WEBSITE = 'https://web.onlang.de/';
const WEBSITE_ADRESSE_MUSTER = /^https:\/\/[a-z0-9.-]+\/$/i;
const BEITRAG_ID_MUSTER = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// '' = kein Link möglich (unbekannte id oder Verein).
export function beitragsLink(websiteAdresse: unknown, kundenId: unknown, beitragId: unknown): string {
  const id = String(beitragId || '').trim().toLowerCase();
  if (!BEITRAG_ID_MUSTER.test(id)) return '';
  const adresse = String(websiteAdresse || '').trim();
  if (WEBSITE_ADRESSE_MUSTER.test(adresse)) return adresse + '?beitrag=' + id;
  const kunde = String(kundenId || '').trim().toUpperCase();
  if (!/^[A-Z0-9-]{1,20}$/.test(kunde)) return '';
  return STANDARD_WEBSITE + '?kunde=' + encodeURIComponent(kunde) + '&beitrag=' + id;
}

// Weg A: Teilen nur bei Beiträgen, die auch auf der Website stehen.
export function istTeilbar(beitrag: { Auf_Website?: unknown } | null | undefined): boolean {
  return !!beitrag && beitrag.Auf_Website === true;
}

export function whatsappLink(titel: string, link: string): string {
  return 'https://wa.me/?text=' + encodeURIComponent((titel ? titel + ' ' : '') + link);
}

export function facebookLink(link: string): string {
  return 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(link);
}

// Handy/Tablet (Finger statt Maus) mit Teilen-Menü des Geräts.
export function geraeteTeilen(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function' &&
    typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
}
