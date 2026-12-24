import React from 'react';
import ReactDOM from 'react-dom';
import { act } from 'react-dom/test-utils';
import PushKnopf from './PushKnopf';
import * as push from '../utils/push';

jest.mock('@ionic/react', () => ({ IonIcon: () => null }));
jest.mock('../i18n/LanguageContext', () => ({ useLanguage: () => ({ t: (_: string, s: string) => s, lang: 'de' }) }));
jest.mock('../utils/push');
const p = push as jest.Mocked<typeof push>;

let d: HTMLDivElement;
const warte = () => act(async () => { await new Promise((f) => setTimeout(f, 10)); });
const knoepfe = () => Array.from(document.querySelectorAll('button')).map((b) => (b.textContent || '').trim());
const tippe = async (text: string) => {
  const b = Array.from(document.querySelectorAll('button')).find((x) => (x.textContent || '').includes(text))!;
  await act(async () => { b.click(); });
  await warte();
};
async function zeige(schluessel: string | null, angemeldet: boolean) {
  p.pushSchluessel.mockResolvedValue(schluessel);
  p.istAn.mockResolvedValue(angemeldet);
  await act(async () => { ReactDOM.render(<PushKnopf kundenId="T001" />, d); });
  await warte();
}

beforeEach(() => {
  jest.resetAllMocks();
  p.pushArt.mockReturnValue('ok');
  p.auffrischen.mockResolvedValue(undefined);
  p.ausschalten.mockResolvedValue(undefined);
  d = document.createElement('div');
  document.body.appendChild(d);
});
afterEach(() => { ReactDOM.unmountComponentAtNode(d); d.remove(); });

it('Basic/gesperrt, angemeldetes Gerät: nur Ausschalten, kein Anmelden', async () => {
  await zeige('', true);
  await tippe('Benachrichtigungen');
  expect(knoepfe()).toContain('Ausschalten');
  expect(knoepfe()).not.toContain('Benachrichtigungen einschalten');
  expect(knoepfe()).not.toContain('Test-Nachricht senden');
  expect(p.auffrischen).not.toHaveBeenCalled();
  p.istAn.mockResolvedValue(false);
  await tippe('Ausschalten');
  expect(p.ausschalten).toHaveBeenCalledWith('T001');
  expect(document.body.textContent).toContain('Benachrichtigungen sind ausgeschaltet.');
  expect(knoepfe()).not.toContain('Benachrichtigungen einschalten');
  await tippe('×');
  expect(knoepfe()).toEqual([]);
});

it('Basic/gesperrt, nicht angemeldet: keine Glocke', async () => {
  await zeige('', false);
  expect(knoepfe()).toEqual([]);
});

it('Status nicht abrufbar: keine Glocke', async () => {
  await zeige(null, true);
  expect(knoepfe()).toEqual([]);
});

it('Verein nutzt Push: Einschalten wie bisher', async () => {
  await zeige('schluessel', false);
  await tippe('Benachrichtigungen');
  expect(knoepfe()).toContain('Benachrichtigungen einschalten');
});
