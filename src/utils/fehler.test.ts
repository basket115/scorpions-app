import { starteFehlerMelder } from './fehler';

function fenster(status = 200) {
  const lauscher: Record<string, (e: any) => void> = {};
  const gesendet: any[] = [];
  const w: any = {
    location: { origin: 'https://app.test', pathname: '/' },
    addEventListener: (n: string, f: (e: any) => void) => { lauscher[n] = f; },
    fetch: (u: string, o?: any) => {
      if (u.includes('fehler-eingang')) gesendet.push(JSON.parse(o.body));
      return Promise.resolve({ status });
    },
  };
  starteFehlerMelder(w);
  return { w, lauscher, gesendet };
}

test('meldet nur eigene Fehler, jeden einmal, höchstens fünf', () => {
  const f = fenster();
  const err = (message: string, filename = 'https://app.test/static/js/main.js') => f.lauscher.error({ message, filename, lineno: 1, colno: 2 });
  err('kaputt');
  err('kaputt');
  err('fremd', 'https://cdn.test/x.js');
  err('TypeError: Failed to fetch');
  expect(f.gesendet).toHaveLength(1);
  expect(f.gesendet[0].bereich).toBe('app');
  for (let i = 0; i < 9; i++) err('neu ' + i);
  expect(f.gesendet).toHaveLength(5);
});

test('Server-Antwort ab 500 wird gemeldet, die Antwort bleibt', async () => {
  const f = fenster(502);
  const res = await f.w.fetch('/api/proxy?x=1');
  expect(res.status).toBe(502);
  expect(f.gesendet[0].meldung).toBe('Anfrage an /api/proxy antwortet mit 502');
});
