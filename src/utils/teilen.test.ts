import { beitragsLink, facebookLink, istTeilbar, whatsappLink } from './teilen';

const ID = '27f6c08f-70d6-4668-be1a-e14cfaa8bbb2';

test('eigene Domain aus Website_Adresse', () => {
  expect(beitragsLink('https://www.scorpions-sggierath.de/', 'V002', ID))
    .toBe('https://www.scorpions-sggierath.de/?beitrag=' + ID);
  expect(beitragsLink('https://www.darazsak.hu/', 'HU001', ID.toUpperCase()))
    .toBe('https://www.darazsak.hu/?beitrag=' + ID);
});

test('ohne eigene Domain: web.onlang.de mit ?kunde=', () => {
  expect(beitragsLink('', 'd001', ID)).toBe('https://web.onlang.de/?kunde=D001&beitrag=' + ID);
  expect(beitragsLink('http://unsicher.de/', 'D001', ID)).toBe('https://web.onlang.de/?kunde=D001&beitrag=' + ID);
  expect(beitragsLink('https://x.de/"><script>', 'D001', ID)).toBe('https://web.onlang.de/?kunde=D001&beitrag=' + ID);
});

test('kein Link bei kaputter id oder ohne Verein', () => {
  expect(beitragsLink('https://www.darazsak.hu/', 'HU001', 'abc')).toBe('');
  expect(beitragsLink('', '', ID)).toBe('');
});

test('nur Beiträge mit Kanal Website sind teilbar (Weg A)', () => {
  expect(istTeilbar({ Auf_Website: true })).toBe(true);
  expect(istTeilbar({ Auf_Website: false })).toBe(false);
  expect(istTeilbar({})).toBe(false);
  expect(istTeilbar(null)).toBe(false);
});

test('WhatsApp und Facebook', () => {
  const link = 'https://www.darazsak.hu/?beitrag=' + ID;
  expect(whatsappLink('U14 LEÁNY', link)).toBe('https://wa.me/?text=' + encodeURIComponent('U14 LEÁNY ' + link));
  expect(facebookLink(link)).toBe('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(link));
});
