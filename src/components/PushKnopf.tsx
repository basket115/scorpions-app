// src/components/PushKnopf.tsx
// Knopf mit Glocke ueber den Beitraegen: Benachrichtigungen ein-/ausschalten
// (Logik in utils/push.ts). Nicht im Kopf: dort verdraengt er am Handy den
// Vereinsnamen.
// Sichtbar nur, wenn der Verein Push nutzt. Nutzt er es nicht mehr (Basic,
// gesperrt), bleibt der Knopf nur auf angemeldeten Geräten: nur Ausschalten. Nach der Erlaubnis fragt erst der
// Knopf im Fenster - nie die App von selbst.
import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom';
import { IonIcon } from '@ionic/react';
import { notifications, notificationsOutline } from 'ionicons/icons';
import { useLanguage } from '../i18n/LanguageContext';
import { pushArt, pushSchluessel, istAn, auffrischen, einschalten, ausschalten, testen, PushFehler } from '../utils/push';
import { AkzentFarben } from '../utils/akzentfarbe';

const s: Record<string, React.CSSProperties> = {
  knopf: { width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 11, marginBottom: 12, borderRadius: 10, border: '1px solid #ddd', background: 'white', fontFamily: 'inherit', fontSize: 14, fontWeight: 700, cursor: 'pointer' },
  huelle: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 },
  karte: { background: 'white', color: '#222', borderRadius: 16, padding: 24, maxWidth: 420, width: '100%', maxHeight: '100%', overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.3)' },
  kopf: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  titel: { margin: 0, fontSize: 18, fontWeight: 700 },
  zu: { background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: '#999' },
  text: { margin: 0, fontSize: 15, lineHeight: 1.5 },
  klein: { margin: '12px 0 0', fontSize: 12, lineHeight: 1.4, color: '#777' },
  meldung: { margin: '12px 0 0', fontSize: 14, fontWeight: 600 },
  haupt: { width: '100%', marginTop: 16, padding: 12, borderRadius: 10, border: 'none', fontWeight: 700, fontSize: 15, cursor: 'pointer' },
  neben: { width: '100%', marginTop: 8, padding: 12, borderRadius: 10, border: '1px solid #ccc', background: 'white', color: '#444', fontSize: 15, cursor: 'pointer' },
};

const PushKnopf: React.FC<{ kundenId: string; themaFarbe?: string; akzent?: AkzentFarben }> = ({ kundenId, themaFarbe, akzent }) => {
  const { t, lang } = useLanguage();
  const [art] = useState(() => pushArt());
  const [schluessel, setSchluessel] = useState<string | null>(null);
  const [an, setAn] = useState(false);
  const [offen, setOffen] = useState(false);
  const [laeuft, setLaeuft] = useState(false);
  const [meldung, setMeldung] = useState('');

  useEffect(() => {
    let weg = false;
    if (!kundenId || art === 'nicht') return;
    pushSchluessel(kundenId).then((k) => { if (!weg) setSchluessel(k); });
    return () => { weg = true; };
  }, [kundenId, art]);

  useEffect(() => {
    let weg = false;
    if (schluessel === null) return;
    istAn(kundenId).then((ja) => {
      if (weg) return;
      setAn(ja);
      if (ja && schluessel) auffrischen(kundenId, lang);
    });
    return () => { weg = true; };
  }, [schluessel, kundenId, lang]);

  // offen: die Meldung „ausgeschaltet“ bleibt stehen, bis man das Fenster schließt
  if (schluessel === null || (!schluessel && !an && !offen)) return null;

  const titel = t('push_titel', 'Benachrichtigungen');
  const fehlerText = (e: unknown) => {
    const grund = e instanceof PushFehler ? e.grund : '';
    if (grund === 'gesperrt') return t('push_gesperrt', 'Benachrichtigungen sind gesperrt. Bitte in den Einstellungen des Geräts bzw. Browsers erlauben.');
    if (grund === 'abgebrochen') return '';
    if (grund === 'warten') return t('push_warten', 'Bitte kurz warten und dann noch einmal versuchen.');
    return t('push_fehler', 'Das hat nicht geklappt. Bitte später noch einmal versuchen.');
  };
  const tu = async (aktion: () => Promise<void>, danach: string) => {
    setLaeuft(true);
    setMeldung('');
    try {
      await aktion();
      setMeldung(danach);
    } catch (e) {
      console.warn('[Push]', e);
      setMeldung(fehlerText(e));
    } finally {
      setAn(await istAn(kundenId));
      setLaeuft(false);
    }
  };
  const schliessen = () => { setOffen(false); setMeldung(''); };
  const haupt = { ...s.haupt, background: akzent?.flaeche || themaFarbe || '#111111', color: akzent?.schrift || 'white', opacity: laeuft ? 0.6 : 1 };

  return (
    <>
      <button type="button" data-push onClick={() => setOffen(true)} style={{ ...s.knopf, color: akzent?.hell ? '#222' : themaFarbe || '#111111' }}>
        <IonIcon icon={an ? notifications : notificationsOutline} style={{ fontSize: 18 }} />
        {titel}{an ? ' ✓' : ''}
      </button>
      {offen && ReactDOM.createPortal(
        <div style={s.huelle} onClick={schliessen}>
          <div style={s.karte} role="dialog" aria-label={titel} onClick={(e) => e.stopPropagation()}>
            <div style={s.kopf}>
              <h3 style={s.titel}>{titel}</h3>
              <button onClick={schliessen} style={s.zu} aria-label="×">×</button>
            </div>
            {art === 'ios' && (
              <p style={s.text}>{t('push_ios', 'Auf dem iPhone gehen Benachrichtigungen nur in der installierten App: Tippen Sie auf das Teilen-Symbol, dann auf „Zum Home-Bildschirm“, und öffnen Sie die App von dort.')}</p>
            )}
            {art === 'inapp' && (
              <p style={s.text}>{t('push_inapp', 'Hier gehen keine Benachrichtigungen. Öffnen Sie diese Seite in Safari bzw. Chrome.')}</p>
            )}
            {art === 'ok' && !schluessel && (
              <>
                <p style={s.text}>{t('push_pausiert', 'Ihr Verein sendet zurzeit keine Benachrichtigungen.')}</p>
                {an && (
                  <button type="button" disabled={laeuft} style={s.neben}
                    onClick={() => tu(() => ausschalten(kundenId), t('push_aus_ok', 'Benachrichtigungen sind ausgeschaltet.'))}>
                    {t('push_btn_aus', 'Ausschalten')}
                  </button>
                )}
              </>
            )}
            {art === 'ok' && schluessel && (
              <>
                <p style={s.text}>
                  {an
                    ? t('push_an', 'Benachrichtigungen sind auf diesem Gerät eingeschaltet.')
                    : t('push_erklaerung', 'Erhalten Sie Neuigkeiten Ihres Vereins direkt auf dieses Gerät.')}
                </p>
                {an ? (
                  <>
                    <button type="button" disabled={laeuft} style={haupt}
                      onClick={() => tu(() => testen(kundenId), t('push_test_gesendet', 'Test-Nachricht gesendet.'))}>
                      {t('push_btn_test', 'Test-Nachricht senden')}
                    </button>
                    <button type="button" disabled={laeuft} style={s.neben}
                      onClick={() => tu(() => ausschalten(kundenId), t('push_aus_ok', 'Benachrichtigungen sind ausgeschaltet.'))}>
                      {t('push_btn_aus', 'Ausschalten')}
                    </button>
                  </>
                ) : (
                  <button type="button" disabled={laeuft} style={haupt}
                    onClick={() => tu(() => einschalten(kundenId, schluessel, lang), '')}>
                    {t('push_btn_ein', 'Benachrichtigungen einschalten')}
                  </button>
                )}
                <p style={s.klein}>{t('push_datenschutz', 'Dafür speichern wir eine technische Kennung dieses Geräts. Die Nachrichten laufen über den Dienst Ihres Browsers (z. B. Google oder Apple). Sie können jederzeit wieder ausschalten.')}</p>
              </>
            )}
            {laeuft && <p style={s.meldung} role="status">{t('push_moment', 'Einen Moment …')}</p>}
            {meldung && <p style={s.meldung} role="status">{meldung}</p>}
          </div>
        </div>,
        document.body
      )}
    </>
  );
};

export default PushKnopf;
