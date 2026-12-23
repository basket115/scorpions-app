// Mannschafts-Archiv in der App (08.12.2026): bei gewählter Mannschaft
// Monats-Zwischenzeilen in der Beitragsliste („Dezember 2026“ / „2026. december“).

type Sprache = 'de' | 'hu' | 'en';

// Datum eines Beitrags: „30.08.2026“ oder Zeitpunkt aus Supabase (ISO).
function leseDatum(datum: unknown): Date | null {
  const roh = String(datum ?? '').trim();
  if (!roh) return null;
  const m = roh.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  if (m) return new Date(Date.UTC(+m[3], +m[2] - 1, +m[1], 12));
  if (!/^\d{4}-\d{2}-\d{2}/.test(roh)) return null;
  const d = new Date(roh.replace(' ', 'T'));
  return isNaN(d.getTime()) ? null : d;
}

export function monatsName(datum: unknown, sprache: Sprache): string {
  const d = leseDatum(datum);
  if (!d) return '';
  const ort = { de: 'de-DE', hu: 'hu-HU', en: 'en-GB' }[sprache] || 'de-DE';
  const text = new Intl.DateTimeFormat(ort, { month: 'long', year: 'numeric', timeZone: 'Europe/Berlin' }).format(d);
  return sprache === 'hu' ? text : text.charAt(0).toUpperCase() + text.slice(1);
}

// Für jeden Beitrag: Monats-Zeile davor oder ''. Angeheftete Beiträge stehen
// oben außerhalb der Reihenfolge und bekommen keine Zeile.
export function monatsZeilen(beitraege: Array<{ Datum?: unknown; Angeheftet_Am?: unknown }>, sprache: Sprache): string[] {
  let zuletzt = '';
  return beitraege.map(b => {
    if (b.Angeheftet_Am) return '';
    const m = monatsName(b.Datum, sprache);
    if (!m || m === zuletzt) return '';
    zuletzt = m;
    return m;
  });
}

export function anzahlText(n: number, t: (k: string, f?: string) => string): string {
  if (n === 1) return t('anzahl_beitrag_eins', '1 Beitrag');
  return t('anzahl_beitraege', '{n} Beiträge').replace('{n}', String(n));
}
