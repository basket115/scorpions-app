// Push-Benachrichtigungen (eigener Web-Push über die Supabase-Funktion
// "push-geraet"). Die Knopf-Logik steht in components/PushKnopf.tsx.
import { anleitungFuer, istInstalliert } from './pwa';

const PUSH_URL =
  process.env.REACT_APP_PUSH_URL || 'https://ccwlglszhwvbhzhdtxtl.supabase.co/functions/v1/push-geraet';

// 'ok' = geht hier; 'ios' = erst installieren; 'inapp' = erst im Browser
// öffnen; 'nicht' = dieser Browser kann es nicht.
export type PushArt = 'ok' | 'ios' | 'inapp' | 'nicht';

export function pushArt(): PushArt {
  const art = anleitungFuer(navigator.userAgent, navigator.maxTouchPoints || 0);
  if (art === 'inapp') return 'inapp';
  if ('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window) return 'ok';
  return art === 'ios' && !istInstalliert() ? 'ios' : 'nicht';
}

export class PushFehler extends Error {
  constructor(public grund: string) {
    super(grund);
  }
}

async function ruf(aktion: string, kunde: string, mehr: Record<string, unknown> = {}): Promise<any> {
  const res = await fetch(PUSH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ aktion, kunde, ...mehr }),
  });
  const daten = await res.json().catch(() => null);
  if (!res.ok || !daten?.ok) throw new PushFehler(daten?.fehler || 'server');
  return daten;
}

// Öffentlicher Schlüssel, wenn der Verein Push nutzt. '' = der Verein nutzt es
// nicht (mehr): angemeldete Geräte dürfen nur noch abmelden. null = unbekannt.
export async function pushSchluessel(kunde: string): Promise<string | null> {
  try {
    const d = await ruf('status', kunde);
    return d.aktiv ? d.schluessel : '';
  } catch {
    return null;
  }
}

// Verschickt der Verein Meldungen zu neuen Beiträgen? (Häkchen im Formular)
export async function pushMeldetBeitraege(kunde: string): Promise<boolean> {
  try {
    return (await ruf('status', kunde)).beitraege === true;
  } catch {
    return false;
  }
}

const merkName = (kunde: string) => `push_${kunde}`;
function merke(kunde: string, an: boolean) {
  try {
    if (an) localStorage.setItem(merkName(kunde), '1');
    else localStorage.removeItem(merkName(kunde));
  } catch { /* privates Fenster */ }
}

export function schluesselBytes(wert: string): Uint8Array {
  const roh = atob((wert + '='.repeat((4 - (wert.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(roh, (z) => z.charCodeAt(0));
}

async function vorhandenesAbo(): Promise<PushSubscription | null> {
  const reg = await navigator.serviceWorker.getRegistration();
  return reg ? reg.pushManager.getSubscription() : null;
}

// Ist dieses Gerät für diesen Verein angemeldet?
export async function istAn(kunde: string): Promise<boolean> {
  try {
    if (pushArt() !== 'ok' || Notification.permission !== 'granted') return false;
    if (localStorage.getItem(merkName(kunde)) !== '1') return false;
    return !!(await vorhandenesAbo());
  } catch {
    return false;
  }
}

// Stille Auffrischung beim Start: Adresse und Sprache auf dem Server aktuell halten.
export async function auffrischen(kunde: string, sprache: string): Promise<void> {
  try {
    const abo = await vorhandenesAbo();
    if (abo) await ruf('anmelden', kunde, { abo: abo.toJSON(), sprache });
  } catch { /* beim nächsten Start wieder */ }
}

// Muss direkt aus einem Antippen heraus aufgerufen werden (iPhone).
export async function einschalten(kunde: string, schluessel: string, sprache: string): Promise<void> {
  const erlaubnis = await Notification.requestPermission();
  if (erlaubnis !== 'granted') throw new PushFehler(erlaubnis === 'denied' ? 'gesperrt' : 'abgebrochen');
  const reg = await navigator.serviceWorker.ready;
  const optionen = { userVisibleOnly: true, applicationServerKey: schluesselBytes(schluessel) };
  let abo: PushSubscription;
  try {
    abo = await reg.pushManager.subscribe(optionen);
  } catch (e) {
    // Altes Abo mit anderem Schlüssel: einmal abmelden und neu
    const alt = await reg.pushManager.getSubscription();
    if (!alt) throw e;
    await alt.unsubscribe();
    abo = await reg.pushManager.subscribe(optionen);
  }
  await ruf('anmelden', kunde, { abo: abo.toJSON(), sprache });
  merke(kunde, true);
}

export async function ausschalten(kunde: string): Promise<void> {
  const abo = await vorhandenesAbo();
  if (abo) {
    const d = await ruf('abmelden', kunde, { abo: abo.toJSON() });
    // Dasselbe Abo gilt für alle Vereine unter dieser Adresse
    if (!d.weitere) await abo.unsubscribe();
  }
  merke(kunde, false);
}

export async function testen(kunde: string): Promise<void> {
  const abo = await vorhandenesAbo();
  if (!abo) throw new PushFehler('unbekannt');
  try {
    await ruf('test', kunde, { abo: abo.toJSON() });
  } catch (e) {
    const grund = e instanceof PushFehler ? e.grund : '';
    if (grund === 'abgelaufen' || grund === 'unbekannt') {
      await abo.unsubscribe().catch(() => undefined);
      merke(kunde, false);
    }
    throw e;
  }
}
