// Teilen-Knopf an einem Beitrag (08.12.2026).
// Handy/Tablet: Teilen-Menü des Geräts. Sonst ein kleines Menü mit
// WhatsApp, Facebook und „Link kopieren“. Geteilt wird der Website-Link des
// Beitrags (utils/teilen.ts) – die Vorschau-Karte kommt von der Website.
import React, { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { facebookLink, geraeteTeilen, whatsappLink } from '../utils/teilen';

type Props = { link: string; titel: string };

const menuePunkt: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '11px 14px',
  background: 'white', border: 'none', borderTop: '1px solid #eee', color: '#111',
  fontSize: 14, textDecoration: 'none', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit',
};

const TeilenKnopf: React.FC<Props> = ({ link, titel }) => {
  const { t } = useLanguage();
  const [offen, setOffen] = useState(false);
  const [kopiert, setKopiert] = useState(false);
  const bereich = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!offen) return;
    const zu = (e: MouseEvent) => { if (bereich.current && !bereich.current.contains(e.target as Node)) setOffen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOffen(false); };
    document.addEventListener('click', zu);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('click', zu); document.removeEventListener('keydown', esc); };
  }, [offen]);

  if (!link) return null;

  const klick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (geraeteTeilen()) {
      navigator.share({ title: titel, url: link }).catch(() => {});
      return;
    }
    setKopiert(false);
    setOffen(o => !o);
  };

  const kopieren = async () => {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      // Ohne Zwischenablage-Zugriff: Link zum Kopieren anzeigen.
      window.prompt(t('teilen_kopieren', 'Link kopieren'), link);
      setOffen(false);
      return;
    }
    setKopiert(true);
    setTimeout(() => setOffen(false), 1200);
  };

  return (
    <div ref={bereich} style={{ position: 'relative', marginLeft: 'auto', flex: 'none' }}>
      <button type="button" onClick={klick} aria-haspopup="true" aria-expanded={offen}
        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'white', border: '1px solid #ddd', borderRadius: 999, color: '#333', fontSize: 12, fontWeight: 700, padding: '5px 12px', cursor: 'pointer', fontFamily: 'inherit' }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
        </svg>
        {t('teilen', 'Teilen')}
      </button>
      {offen && (
        <div role="menu" style={{ position: 'absolute', right: 0, top: 'calc(100% + 6px)', minWidth: 200, background: 'white', border: '1px solid #ddd', borderRadius: 10, boxShadow: '0 8px 24px rgba(0,0,0,0.15)', overflow: 'hidden', zIndex: 50 }}>
          <a role="menuitem" href={whatsappLink(titel, link)} target="_blank" rel="noopener noreferrer" onClick={() => setOffen(false)} style={{ ...menuePunkt, borderTop: 'none' }}>💬 {t('teilen_whatsapp', 'WhatsApp')}</a>
          <a role="menuitem" href={facebookLink(link)} target="_blank" rel="noopener noreferrer" onClick={() => setOffen(false)} style={menuePunkt}>📘 {t('teilen_facebook', 'Facebook')}</a>
          <button role="menuitem" type="button" onClick={kopieren} style={menuePunkt}>🔗 {kopiert ? '✓ ' + t('teilen_kopiert', 'Link kopiert') : t('teilen_kopieren', 'Link kopieren')}</button>
        </div>
      )}
    </div>
  );
};

export default TeilenKnopf;
