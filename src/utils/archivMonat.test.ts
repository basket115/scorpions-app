import { anzahlText, monatsName, monatsZeilen } from './archivMonat';

test('Monatsname DE/HU/EN aus beiden Datumsformen', () => {
  expect(monatsName('2026-12-02T08:13:22+00:00', 'de')).toBe('Dezember 2026');
  expect(monatsName('02.12.2026', 'hu')).toBe('2026. december');
  expect(monatsName('2026-09-20T12:00:00Z', 'en')).toBe('September 2026');
  expect(monatsName('', 'de')).toBe('');
  expect(monatsName('kaputt', 'de')).toBe('');
});

test('Monatswechsel: Zeile nur beim ersten Beitrag eines Monats, Angeheftete ohne Zeile', () => {
  const liste = [
    { Datum: '2026-10-01T10:00:00Z', Angeheftet_Am: '2026-12-01' },
    { Datum: '2026-12-03T10:00:00Z' },
    { Datum: '2026-12-01T10:00:00Z' },
    { Datum: '2026-11-30T10:00:00Z' },
    { Datum: '' },
    { Datum: '2026-10-01T10:00:00Z' },
  ];
  expect(monatsZeilen(liste, 'de')).toEqual(['', 'Dezember 2026', '', 'November 2026', '', 'Oktober 2026']);
});

test('Anzahl Einzahl/Mehrzahl', () => {
  const t = (k: string, f?: string) => ({ anzahl_beitraege: '{n} bejegyzés', anzahl_beitrag_eins: '1 bejegyzés' } as Record<string, string>)[k] || f || k;
  expect(anzahlText(16, t)).toBe('16 bejegyzés');
  expect(anzahlText(1, t)).toBe('1 bejegyzés');
  expect(anzahlText(0, t)).toBe('0 bejegyzés');
});
