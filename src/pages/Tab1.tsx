// src/pages/Tab1.tsx v16 — Scorpions: Dropdown wie BBK
import React, { useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import AppHeader from '../components/AppHeader';
import PushKnopf from '../components/PushKnopf';
import { pushMeldetBeitraege } from '../utils/push';
import { useZiehenZumLaden, ZiehenAnzeige } from '../components/ZiehenZumLaden';
import { BrandingContext, fixGoogleDriveUrl } from '../App';
import { useLanguage } from '../i18n/LanguageContext';
import TeilenKnopf from '../components/TeilenKnopf';
import { beitragsLink, istTeilbar } from '../utils/teilen';
import { translateKategorie } from '../i18n/translations';
import { apiGet } from '../utils/api';
import { resolveCustomerId } from '../utils/customer';
import BeitragsText from '../components/BeitragsText';
import VideoVorschau from '../components/VideoVorschau';
import LazyBild from '../components/LazyBild';
import { cloudKlein, aufOriginal } from '../utils/bild';
import { youtubeId } from '../utils/textformat';
import { loginKopf } from '../utils/vereinsLogin';
import { akzentFarben, AkzentFarben } from '../utils/akzentfarbe';
import { anzahlText, monatsZeilen } from '../utils/archivMonat';

const API_EXEC_URL =
  '/api/proxy'

function getYouTubeEmbedUrl(url: string): string | null {
  if (!url) return null;
  const m = url.match(/(?:youtube(?:-nocookie)?\.com\/(?:(?:watch|attribution_link)?\?(?:.*&)?v=|(?:embed|shorts|live|v|e)\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? `https://www.youtube.com/embed/${m[1]}?rel=0` : null;
}

// Warnt im Formular, wenn ein Video-Link eingetragen ist, den die Anzeige
// nicht als YouTube-Video erkennt (sonst bleibt der Beitrag ohne Video).
const YouTubeHinweis: React.FC<{ url: string }> = ({ url }) => {
  const { t } = useLanguage();
  if (!url.trim() || getYouTubeEmbedUrl(url)) return null;
  return <div style={{ marginTop: 4, marginBottom: 8, fontSize: 13, color: '#c0392b' }}>{t('hinweis_youtube_nicht_erkannt', '⚠️ YouTube-Link nicht erkannt')}</div>;
};

function optimizeImageUrl(url: string): string {
  if (!url) return url;
  if (url.includes('cloudinary.com')) {
    return url.replace('/upload/', '/upload/c_fit,w_1200,q_auto,f_auto/');
  }
  return fixGoogleDriveUrl(url);
}

function stripHtmlText(value: any): string {
  const html = String(value || '');
  if (!html) return '';

  const doc = new DOMParser().parseFromString(html, 'text/html');
  return (doc.body.textContent || '').trim();
}

const CLOUDINARY_CLOUD = 'dhn90jugp';
const CLOUDINARY_PRESET = 'onlang_upload';

async function uploadToCloudinary(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_PRESET);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/image/upload`, { method: 'POST', body: formData });
  const data = await res.json();
  if (data.secure_url) return data.secure_url;
  throw new Error('Upload fehlgeschlagen');
}

const BildUploadButton: React.FC<{ onUploaded: (url: string) => void; themaFarbe: string }> = ({ onUploaded, themaFarbe }) => {
  const { t } = useLanguage();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const inputRef = React.useRef<HTMLInputElement>(null);
  const handleFile = async (e: any) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true); setError('');
    try { const url = await uploadToCloudinary(file); onUploaded(url); }
    catch { setError(t('error_upload_fehlgeschlagen', 'Upload fehlgeschlagen.')); }
    finally { setUploading(false); }
  };
  return (
    <div style={{ marginBottom: 8 }}>
      <input ref={inputRef} type="file" accept="image/*" onChange={handleFile} style={{ display: 'none' }} />
      <button onClick={() => inputRef.current?.click()} disabled={uploading}
        style={{ width: '100%', padding: '10px 14px', borderRadius: 8, border: `2px dashed #ccc`, background: uploading ? '#f5f5f5' : 'white', color: uploading ? '#aaa' : themaFarbe, fontWeight: 700, fontSize: 14, cursor: uploading ? 'default' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        {uploading ? t('status_wird_hochgeladen', '⏳ Bild wird hochgeladen...') : t('btn_bild_hochladen', '📁 Bild vom Computer hochladen')}
      </button>
      {error && <p style={{ color: 'red', fontSize: 13, margin: '4px 0 0' }}>{error}</p>}
    </div>
  );
};

// gross = Stufe "hervorgehoben" (alt: premium): zuerst und groesser (SQL 058).
type SponsorData = { logoUrl?: string; bannerText?: string; bannerBildUrl?: string; linkUrl?: string; gross?: boolean };
const sponsorCache: Record<string, SponsorData[]> = {};
const sponsorInflight: Record<string, Promise<SponsorData[]>> = {};

async function loadSponsorsForKunde(kundenId: string): Promise<any[]> {
  try {
    // kanonischer Proxy + Timeout (12s), kein Retry -> keine haengenden Pending-Requests
    const d = await apiGet('get_sponsors', { kundenId }, false, 12000, false);
    return d?.sponsors || [];
  } catch { return []; }
}

function isAktiv(val: any): boolean {
  return val === undefined || val === null || String(val).trim() === '' ? true : val === true || val === 'true' || String(val).toUpperCase() === 'TRUE';
}

// Nur http(s)-Adressen als Link (Website-Feld aus dem Admin).
function sichererLink(wert: unknown): string {
  const t = String(wert || '').trim();
  return /^https?:\/\//i.test(t) ? t : '';
}

// Alle aktiven Sponsoren des Kunden, in der gelieferten Reihenfolge.
function sponsorenFromRows(rows: any[], kundenId: string): SponsorData[] {
  return (rows || [])
    .filter((r: any) => String(r?.Kunden_ID || '').trim() === kundenId && isAktiv(r?.Aktiv))
    .map((r: any) => ({
      logoUrl: r.Logo_URL || undefined,
      // Wie der ONLANG-Ersatztext: Logo + Text + "Mehr erfahren →".
      // Ohne Banner-Text/-Link gelten Beschreibung und Website aus dem Admin.
      bannerText: String(r.Banner_Text || '').trim() || String(r.Beschreibung || '').trim() || undefined,
      bannerBildUrl: r.Banner_Bild_URL || undefined,
      linkUrl: r.Banner_Link_URL || sichererLink(r.Website) || undefined,
      gross: ['hervorgehoben', 'premium'].includes(String(r.Sponsor_Level || '').trim().toLowerCase())
    }));
}

async function getSponsoren(kundenId: string): Promise<SponsorData[]> {
  if (kundenId in sponsorCache) return sponsorCache[kundenId];
  if (kundenId in sponsorInflight) return sponsorInflight[kundenId]; // In-Flight-Dedup: genau EIN Request pro Kunde
  const p = (async () => {
    const rows = await loadSponsorsForKunde(kundenId);
    sponsorCache[kundenId] = sponsorenFromRows(rows, kundenId);
    delete sponsorInflight[kundenId];
    return sponsorCache[kundenId];
  })();
  sponsorInflight[kundenId] = p;
  return p;
}

// Einziger Standard-Sponsor: wird gezeigt, wenn ein Kunde keinen aktiven
// Sponsor hat. Der Text kommt in der App-Sprache aus translations.ts.
const DEFAULT_SPONSOR_LOGO = 'https://res.cloudinary.com/dhn90jugp/image/upload/v1790830639/ONLANG_Logo_f%C3%BCr_Instagram_am_03.07.2026_ziydyy.png';
const DEFAULT_SPONSOR_LINK = 'https://onlang.de';

// Ein gemeinsamer Takt fuer alle Partner-Bloecke: der Timer laeuft nur,
// solange mindestens ein Block mit mehreren Sponsoren sichtbar ist, und
// wird beendet, sobald der letzte Block verschwindet.
const SPONSOR_WECHSEL_MS = 5000;
let sponsorTakt = 0;
let sponsorTaktTimer: ReturnType<typeof setInterval> | null = null;
const sponsorTaktHoerer = new Set<(takt: number) => void>();

function sponsorTaktAbonnieren(hoerer: (takt: number) => void): () => void {
  sponsorTaktHoerer.add(hoerer);
  if (sponsorTaktTimer === null) {
    sponsorTaktTimer = setInterval(() => {
      sponsorTakt += 1;
      sponsorTaktHoerer.forEach(h => h(sponsorTakt));
    }, SPONSOR_WECHSEL_MS);
  }
  return () => {
    sponsorTaktHoerer.delete(hoerer);
    if (sponsorTaktHoerer.size === 0 && sponsorTaktTimer !== null) {
      clearInterval(sponsorTaktTimer);
      sponsorTaktTimer = null;
    }
  };
}

function useSponsorTakt(aktiv: boolean): number {
  const [takt, setTakt] = useState(sponsorTakt);
  useEffect(() => {
    if (!aktiv) return;
    setTakt(sponsorTakt);
    return sponsorTaktAbonnieren(setTakt);
  }, [aktiv]);
  return takt;
}

const SponsorBanner: React.FC<{ kundenId: string; initialSponsoren?: SponsorData[]; startIndex?: number }> = ({ kundenId, initialSponsoren, startIndex = 0 }) => {
  const { t } = useLanguage();
  const hasBootstrapSponsoren = initialSponsoren !== undefined;
  const [sponsoren, setSponsoren] = useState<SponsorData[]>(initialSponsoren ?? []);
  const [loaded, setLoaded] = useState(hasBootstrapSponsoren);

  useEffect(() => {
    if (!kundenId) return;

    if (initialSponsoren !== undefined) {
      sponsorCache[kundenId] = initialSponsoren;
      setSponsoren(initialSponsoren);
      setLoaded(true);
      return;
    }

    getSponsoren(kundenId).then(liste => {
      setSponsoren(liste);
      setLoaded(true);
    });
  }, [kundenId, initialSponsoren]);

  const standardSponsor: SponsorData = {
    logoUrl: DEFAULT_SPONSOR_LOGO,
    bannerText: t('sponsor_standard_text', 'Vereins-App powered by ONLANG – die Plattform für moderne Vereins-Apps.'),
    linkUrl: DEFAULT_SPONSOR_LINK,
  };
  const liste = sponsoren.length ? sponsoren : [standardSponsor];
  const takt = useSponsorTakt(loaded && liste.length > 1);

  if (!loaded) return null;
  const sichtbar = (startIndex + takt) % liste.length;

  const kasten = (s: SponsorData, extra?: React.CSSProperties, key?: number) => {
    const bannerInhalt = (
      <>
        {s.logoUrl && <div style={{ flexShrink: 0, width: s.gross ? 84 : 56, height: s.gross ? 84 : 56, borderRadius: 10, overflow: 'hidden', background: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 4, border: '1px solid #eee' }}><img src={cloudKlein(s.logoUrl, 300, 300)} alt="Partner Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} referrerPolicy="no-referrer" onError={aufOriginal(s.logoUrl)} /></div>}
        <div style={{ flex: 1, minWidth: 0 }}>
          {s.bannerText && <div style={{ fontSize: s.gross ? 15 : 13, lineHeight: 1.45, color: '#444', whiteSpace: 'pre-wrap' as const, fontWeight: 500 }}>{s.bannerText}</div>}
          {s.linkUrl && <div style={{ marginTop: 6, fontSize: 12, color: '#0057B7', fontWeight: 600 }}>{t('btn_mehr_erfahren', 'Mehr erfahren →')}</div>}
        </div>
      </>
    );
    return s.linkUrl ? (
      <a key={key} href={s.linkUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#f8f8f8', borderRadius: 12, padding: s.gross ? '14px 16px' : '10px 14px', border: '1px solid #eee', textDecoration: 'none', ...extra }}>{bannerInhalt}</a>
    ) : (
      <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#f8f8f8', borderRadius: 12, padding: s.gross ? '14px 16px' : '10px 14px', border: '1px solid #eee', ...extra }}>{bannerInhalt}</div>
    );
  };

  return (
    <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid #f0f0f0' }}>
      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '1.2px', textTransform: 'uppercase' as const, color: '#aaa', marginBottom: 8 }}>{t('lbl_partner', 'Partner')}</div>
      {liste.length === 1 ? kasten(liste[0]) : (
        // Alle Sponsoren liegen uebereinander, nur einer ist sichtbar.
        // So bleibt der Block gleich hoch und der Feed springt beim Wechsel nicht.
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)' }}>
          {liste.map((s, i) => kasten(s, {
            gridArea: '1 / 1',
            opacity: i === sichtbar ? 1 : 0,
            visibility: i === sichtbar ? 'visible' : 'hidden',
            transition: i === sichtbar ? 'opacity 0.5s ease' : 'opacity 0.5s ease, visibility 0s linear 0.5s',
          }, i))}
        </div>
      )}
    </div>
  );
};

const SocialBar: React.FC<{ b: any }> = ({ b }) => {
  const web = b?.WEB_URL || ''; const fb = b?.Facebook_URL || ''; const ig = b?.Instragram_URL || b?.Instagram_URL || ''; const yt = b?.Youtube_URL || ''; const tt = b?.TikTok_URL || '';
  if (!web && !fb && !ig && !yt && !tt) return null;
  return (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center', borderTop: '1px solid #f0f0f0', marginTop: 14, paddingTop: 12 }}>
      {web && <a href={web} target="_blank" rel="noopener noreferrer" style={{ lineHeight: 0 }}><svg width="36" height="36" viewBox="0 0 24 24" fill="#1a73e8"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg></a>}
      {fb && <a href={fb} target="_blank" rel="noopener noreferrer" style={{ lineHeight: 0 }}><svg width="36" height="36" viewBox="0 0 24 24" fill="#1877f2"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg></a>}
      {ig && <a href={ig} target="_blank" rel="noopener noreferrer" style={{ lineHeight: 0 }}><svg width="36" height="36" viewBox="0 0 24 24" fill="#e1306c"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg></a>}
      {yt && <a href={yt} target="_blank" rel="noopener noreferrer" style={{ lineHeight: 0 }}><svg width="36" height="36" viewBox="0 0 24 24" fill="#ff0000"><path d="M23.495 6.205a3.007 3.007 0 0 0-2.088-2.088c-1.87-.501-9.396-.501-9.396-.501s-7.507-.01-9.396.501A3.007 3.007 0 0 0 .527 6.205a31.247 31.247 0 0 0-.522 5.805 31.247 31.247 0 0 0 .522 5.783 3.007 3.007 0 0 0 2.088 2.088c1.868.502 9.396.502 9.396.502s7.506 0 9.396-.502a3.007 3.007 0 0 0 2.088-2.088 31.247 31.247 0 0 0 .5-5.783 31.247 31.247 0 0 0-.5-5.805zM9.609 15.601V8.408l6.264 3.602z"/></svg></a>}
      {tt && <a href={tt} target="_blank" rel="noopener noreferrer" style={{ lineHeight: 0 }}><svg width="36" height="36" viewBox="0 0 24 24" fill="#000"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.75a4.85 4.85 0 0 1-1.01-.06z"/></svg></a>}
    </div>
  );
};

// Fehlermeldung des App-Servers: bekannte Codes des E-Mail-Logins übersetzt,
// sonst der Text vom Server.
function fehlerTextFuer(d: any, t: (k: string, f?: string) => string): string {
  const code = String(d?.code || '');
  if (code === 'anderer_verein') return t('error_anderer_verein', 'Dieses Login gehört zu einem anderen Verein.');
  if (code === 'gesperrt') return t('error_testphase_beendet', 'Ihre Testphase ist beendet.');
  if (code === 'kein_login') return t('error_neu_anmelden', 'Bitte melden Sie sich neu an.');
  return String(d?.error || t('error_unbekannt', 'Unbekannt'));
}

const InfoPopup: React.FC<{ onClose: () => void; akzent: AkzentFarben }> = ({ onClose, akzent }) => {
  const { t } = useLanguage();
  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }} onClick={onClose}>
      <div style={{ background: 'white', borderRadius: 16, padding: 24, maxWidth: 420, width: '100%', boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>{t('lbl_bild_url_anleitung', '📸 Bild-URL Anleitung')}</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: '#999' }}>×</button>
        </div>
        <button onClick={onClose} style={{ width: '100%', marginTop: 16, padding: 12, borderRadius: 10, border: 'none', background: akzent.flaeche, color: akzent.schrift, fontWeight: 700, fontSize: 15, cursor: 'pointer' }}>{t('btn_verstanden', 'Verstanden ✓')}</button>
      </div>
    </div>
  );
};

// kategorieFest: beim Unteradmin ist die Kategorie nicht wählbar (der Proxy
// würde eine Änderung ohnehin ignorieren).
const EditPopup: React.FC<{ beitrag: any; themaFarbe: string; akzent: AkzentFarben; kundenId: string; kategorien: string[]; kategorieFest?: boolean; onClose: () => void; onSaved: (updated: any) => void }> = ({ beitrag, themaFarbe, akzent, kundenId, kategorien, kategorieFest, onClose, onSaved }) => {
  const { t } = useLanguage();
  const [titel, setTitel] = useState(beitrag.Titel || '');
  const [text, setText] = useState(beitrag.Text || '');
  const [bildUrl, setBildUrl] = useState(beitrag.Bild_URL || '');
  const [videoUrl, setVideoUrl] = useState(beitrag.Video_URL || beitrag.videoUrl || '');
  const [kategorie, setKategorie] = useState(String(beitrag.Kategorie || '').trim());
  // Aktuelle Kategorie immer anbieten, auch wenn sie nicht (mehr) in der
  // Liste steht - sonst würde sie beim Speichern stillschweigend geändert.
  const kategorieOptionen = kategorie && !kategorien.includes(kategorie) ? [kategorie, ...kategorien] : kategorien;
  const [saving, setSaving] = useState(false);
  const handleSave = async () => {
    setSaving(true);
    try {
      const bId = String(beitrag.id || beitrag.Id || '').trim();
      // Speichern nur über Supabase: Zugang (team_id + Kunden-ID + Passwort)
      // prüft der Proxy serverseitig, Passwort im Body statt in der URL.
      const res = await fetch(`${API_EXEC_URL}?action=beitragBearbeiten`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' , ...(await loginKopf()) },
        body: JSON.stringify({
          kundenId: sessionStorage.getItem('teamKundenId') || kundenId,
          teamId: sessionStorage.getItem('teamId') || '',
          passwort: sessionStorage.getItem('teamPasswort') || '',
          id: bId,
          titel,
          text,
          bildUrl: fixGoogleDriveUrl(bildUrl),
          videoUrl: fixGoogleDriveUrl(videoUrl),
          kategorie
        })
      });
      const data = await res.json();
      if (data.success) { onSaved({ ...beitrag, Titel: titel, Text: text, Bild_URL: bildUrl, Video_URL: videoUrl, Kategorie: kategorie || beitrag.Kategorie }); onClose(); }
      else { alert(t('status_fehler', 'Fehler: ') + (fehlerTextFuer(data, t))); }
    } catch { alert(t('error_verbindungsfehler', 'Verbindungsfehler')); } finally { setSaving(false); }
  };
  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }} onClick={onClose}>
      <div style={{ background: 'white', borderRadius: 16, padding: 24, maxWidth: 480, width: '100%', boxShadow: '0 20px 60px rgba(0,0,0,0.3)', maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>{t('btn_bearbeiten', '✏️ Beitrag bearbeiten')}</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: '#999' }}>×</button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div><label style={{ fontSize: 13, fontWeight: 600, color: '#555', display: 'block', marginBottom: 4 }}>{t('lbl_titel', 'Titel')}</label>
            <input value={titel} onChange={(e: any) => setTitel(e.target.value)} style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #ddd', fontSize: 14, boxSizing: 'border-box' as const, color: '#111' }} /></div>
          <div><label style={{ fontSize: 13, fontWeight: 600, color: '#555', display: 'block', marginBottom: 4 }}>{t('lbl_text', 'Text')}</label>
            <textarea value={text} onChange={(e: any) => setText(e.target.value)} rows={5} style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #ddd', fontSize: 14, boxSizing: 'border-box' as const, color: '#111', resize: 'vertical' as const }} /></div>
          <div><label style={{ fontSize: 13, fontWeight: 600, color: '#555', display: 'block', marginBottom: 4 }}>{t('lbl_beitragsbild', 'Bild URL')}</label>
            <input value={bildUrl} onChange={(e: any) => setBildUrl(e.target.value)} placeholder={t('hinweis_bild_url_beispiel', 'https://i.imgur.com/... oder Google Drive Link')} style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #ddd', fontSize: 14, boxSizing: 'border-box' as const, color: '#111' }} />
            <BildUploadButton onUploaded={(url) => setBildUrl(url)} themaFarbe={themaFarbe} />
            {bildUrl && <img src={optimizeImageUrl(bildUrl)} alt={t('lbl_vorschau', 'Vorschau')} style={{ marginTop: 8, width: '100%', maxHeight: 120, objectFit: 'cover', borderRadius: 6, border: '1px solid #eee' }} />}</div>
          <div><label style={{ fontSize: 13, fontWeight: 600, color: '#555', display: 'block', marginBottom: 4 }}>{t('lbl_video_url', '▶ YouTube URL')}</label>
            <input value={videoUrl} onChange={(e: any) => setVideoUrl(e.target.value)} placeholder="https://youtube.com/..." style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #ddd', fontSize: 14, boxSizing: 'border-box' as const, color: '#111' }} />
            <YouTubeHinweis url={videoUrl} /></div>
          {kategorieFest ? (
            <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid #ccc', background: '#f0f0f0', color: '#555', fontSize: 14 }}>{t('lbl_kategorie', 'Kategorie: ')}<strong>{translateKategorie(kategorie, t)}</strong></div>
          ) : kategorieOptionen.length > 0 && (
            <div><label style={{ fontSize: 13, fontWeight: 600, color: '#555', display: 'block', marginBottom: 4 }}>{t('lbl_kategorie_auswahl', 'Kategorie')}</label>
              <select value={kategorie} onChange={(e: any) => setKategorie(e.target.value)} style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #ddd', fontSize: 14, color: '#111' }}>
                {!kategorie && <option value="">—</option>}
                {kategorieOptionen.map(k => <option key={k} value={k}>{translateKategorie(k, t)}</option>)}
              </select></div>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 20 }}>
          <button onClick={onClose} style={{ flex: 1, padding: 12, borderRadius: 10, border: '1px solid #ddd', background: 'white', cursor: 'pointer', fontSize: 15, color: '#111' }}>{t('btn_abbrechen', 'Abbrechen')}</button>
          <button onClick={handleSave} disabled={saving} style={{ flex: 2, padding: 12, borderRadius: 10, border: 'none', background: akzent.flaeche, color: akzent.schrift, fontWeight: 700, fontSize: 15, cursor: 'pointer' }}>
            {saving ? t('btn_speichern_laeuft', 'Speichern...') : t('btn_speichern', '💾 Speichern')}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Dropdown Kategorien (wie BBK) ────────────────────────────
const KategorienDropdown: React.FC<{
  kategorien: string[];
  selected: string;
  onSelect: (k: string) => void;
  themaFarbe: string;
  akzent: AkzentFarben;
  anzahl?: number;
}> = ({ kategorien, selected, onSelect, themaFarbe, akzent, anzahl }) => {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const label = selected ? translateKategorie(selected, t) : t('lbl_alle_abteilungen', 'Alle Abteilungen');
  // Mannschafts-Archiv: bei gewählter Mannschaft die Anzahl ihrer Beiträge.
  const anzahlZeile = selected && typeof anzahl === 'number' ? ' · ' + anzahlText(anzahl, t) : '';
  // Mit Akzentfarbe: Fläche in Akzentfarbe (wie Website-Knöpfe), sonst wie bisher weiß mit Rand.
  const knopfFlaeche = akzent.aktiv ? akzent.flaeche : 'white';
  const knopfSchrift = akzent.aktiv ? akzent.schrift : themaFarbe;
  const knopfRand = akzent.aktiv ? akzent.flaeche : themaFarbe;
  return (
    <div style={{ position: 'relative', marginBottom: 12 }}>
      <button onClick={() => setOpen(o => !o)}
        style={{ width: "100%", padding: "14px 18px", borderRadius: 10, border: `2px solid ${knopfRand}`, background: knopfFlaeche, color: knopfSchrift, fontWeight: 700, fontSize: 16, cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: 'inherit' }}>
        <span>{label}{anzahlZeile && <span style={{ fontWeight: 400, opacity: 0.85 }}>{anzahlZeile}</span>}</span>
        <span style={{ color: knopfSchrift, fontSize: 18 }}>{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'white', border: '1px solid #ddd', borderRadius: 10, boxShadow: '0 8px 24px rgba(0,0,0,0.15)', zIndex: 100, overflow: 'hidden', marginTop: 4 }}>
          <div onClick={() => { onSelect(''); setOpen(false); }}
            style={{ padding: '12px 16px', cursor: 'pointer', fontWeight: selected === '' ? 700 : 400, color: selected === '' ? themaFarbe : '#111', background: selected === '' ? '#f5f5f5' : 'white', borderBottom: '1px solid #f0f0f0' }}>
            {t('lbl_alle_abteilungen', 'Alle Abteilungen')}
          </div>
          {kategorien.map(k => (
            <div key={k} onClick={() => { onSelect(k); setOpen(false); }}
              style={{ padding: '12px 16px', cursor: 'pointer', fontWeight: selected === k ? 700 : 400, color: selected === k ? themaFarbe : '#111', background: selected === k ? '#f5f5f5' : 'white', borderBottom: '1px solid #f0f0f0' }}>
              {translateKategorie(k, t)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

type Props = { onAdminClick?: () => void };
function formatBeitragDatum(
  datum: string,
  lang: 'de' | 'hu' | 'en'
): string {
  if (!datum) return '';

  const raw = String(datum).trim();

  // Format: 30.08.2026
  let match = raw.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);

  if (match) {
    const [, tag, monat, jahr] = match;

    if (lang === 'hu') {
      return `${jahr}.${monat.padStart(2, '0')}.${tag.padStart(2, '0')}.`;
    }

    if (lang === 'en') {
      return `${monat.padStart(2, '0')}/${tag.padStart(2, '0')}/${jahr}`;
    }

    return `${tag.padStart(2, '0')}.${monat.padStart(2, '0')}.${jahr}`;
  }

  // Zeitpunkt aus Supabase (z. B. 2026-11-17T13:30:00+00:00): Tag und
  // Uhrzeit in deutscher/ungarischer Zeit (beide Europe/Berlin-Zeitzone).
  // Genau 12:00:00 Weltzeit setzt das Studio, wenn nur ein früherer Tag
  // gewählt wurde – dann gibt es keine echte Uhrzeit und es bleibt beim Tag.
  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(raw)) {
    const zeitpunkt = new Date(raw.replace(' ', 'T'));
    if (!isNaN(zeitpunkt.getTime())) {
      const teile: Record<string, string> = {};
      for (const p of new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
      }).formatToParts(zeitpunkt)) teile[p.type] = p.value;
      const ohneUhrzeit = zeitpunkt.getUTCHours() === 12 && zeitpunkt.getUTCMinutes() === 0
        && zeitpunkt.getUTCSeconds() === 0 && zeitpunkt.getUTCMilliseconds() === 0;
      const tag = formatBeitragDatum(`${teile.year}-${teile.month}-${teile.day}`, lang);
      if (ohneUhrzeit) return tag;
      const uhr = `${teile.hour}:${teile.minute}`;
      return lang === 'hu' ? `${tag} ${uhr}` : `${tag}, ${uhr}`;
    }
  }

  // Falls das Backend einmal 2026-08-30 oder 2026-08-30T... liefert
  match = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);

  if (match) {
    const [, jahr, monat, tag] = match;

    if (lang === 'hu') {
      return `${jahr}.${monat.padStart(2, '0')}.${tag.padStart(2, '0')}.`;
    }

    if (lang === 'en') {
      return `${monat.padStart(2, '0')}/${tag.padStart(2, '0')}/${jahr}`;
    }

    return `${tag.padStart(2, '0')}.${monat.padStart(2, '0')}.${jahr}`;
  }

  return raw;
}

const Tab1: React.FC<Props> = ({ onAdminClick }) => {
  const { t, lang } = useLanguage();
  const { branding, bootstrapData, loading, reload, teamRolle, teamMannschaft, handleTeamLogout } = useContext(BrandingContext);
  const [beitraege, setBeitraege] = useState<any[]>([]);
  const [feedState, setFeedState] = useState<'loading' | 'ready' | 'empty' | 'error'>('loading');
  const feedLoadingRef = useRef(false);
  // Neu laden durch nach unten ziehen (ersetzt den Knopf oben rechts, 18.11.2026)
  const listeRef = useRef<HTMLDivElement>(null);
  const [ziehLaedt, setZiehLaedt] = useState(false);
  const ziehenLaden = useCallback(async () => {
    setZiehLaedt(true);
    try { await reload(); } finally { setZiehLaedt(false); }
  }, [reload]);
  const { weg: ziehWeg } = useZiehenZumLaden(listeRef, ziehenLaden, ziehLaedt);
  const [showForm, setShowForm] = useState(false);
  const [meldetPush, setMeldetPush] = useState(false);
  const [ohnePush, setOhnePush] = useState(false);
  const [titel, setTitel] = useState('');
  const [text, setText] = useState('');
  const [bildUrl, setBildUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [kategorie, setKategorie] = useState('');
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showBildInfo, setShowBildInfo] = useState(false);
  const [activeKategorie, setActiveKategorie] = useState<string>('');
  const [editBeitrag, setEditBeitrag] = useState<any | null>(null);

  const b = branding as any;
  const themaFarbe = b?.Thema_Farbe || '#b30000';
  // Knöpfe und Hervorhebungen: Akzentfarbe wie auf der Website (Kopf- und Fußzeile bleiben themaFarbe).
  const akzent = useMemo(() => akzentFarben(themaFarbe, b?.Akzent_Farbe), [themaFarbe, b?.Akzent_Farbe]);
  const logoUrl = b?.Logo_verein || b?.Logo_Verein || '';
  const sponsorLogoUrl = b?.Logo_Sponsor || b?.Logo_sponsor || '';
  const kundenId: string = String(branding?.Kunden_ID || '').trim();

  const bootstrapSponsors: any[] | null = Array.isArray(bootstrapData?.sponsors)
    ? bootstrapData.sponsors
    : null;

  const bootstrapSponsoren = useMemo<SponsorData[] | undefined>(() => {
    if (bootstrapSponsors === null) return undefined;
    return sponsorenFromRows(bootstrapSponsors, kundenId);
  }, [bootstrapSponsors, kundenId]);

  // Admin nur noch über den Team-Login (team_zugaenge, rolle='admin').
  const isAdmin = teamRolle === 'admin';
  const isTeam = teamRolle === 'team';
  const canPost = isAdmin || isTeam;

  const canDelete = (beitrag: any): boolean => {
    if (isAdmin) return true;
    // Wie im Proxy (darfKategorie): Leerzeichen am Rand zählen nicht, Groß-/Kleinschreibung zählt.
    if (isTeam) return !!teamMannschaft.trim() && String(beitrag.Kategorie || '').trim() === teamMannschaft.trim();
    return false;
  };

  const kategorienFinal: string[] = useMemo(() => {
    const kat = b?.Kategorien;
    if (Array.isArray(kat) && kat.length) return kat;
    if (typeof kat === 'string' && kat.trim()) return kat.split(',').map((k: string) => k.trim()).filter(Boolean);
    return ['News', 'Spiel', 'Training', 'Sonstiges'];
  }, [b?.Kategorien]);

  const sichtbareKategorien: string[] = useMemo(() => {
    if (isTeam && teamMannschaft) return kategorienFinal.filter(k => k === teamMannschaft);
    return kategorienFinal;
  }, [kategorienFinal, isTeam, teamMannschaft]);

  const ladeId = (b?.Parent_ID && String(b.Parent_ID).trim()) ? String(b.Parent_ID).trim() : (branding?.Kunden_ID || resolveCustomerId() || '');

  const ladeBeitraege = useCallback(async () => {
    if (!ladeId) return;
    if (feedLoadingRef.current) return;          // nur EIN kontrollierter Ladevorgang pro Kunde
    feedLoadingRef.current = true;
    setFeedState('loading');                     // während des Ladens: loading (nie empty)
    try {
      // Ein kontrollierter Feed-Aufruf über den kanonischen Proxy (Timeout 20s, Retry wie bisher).
      const data = await apiGet('get_beitraege', { kundenId: String(ladeId) }, false, 20000);
      if (data && data.success) {
        const rows = data.rows || data.beitraege || [];
        setBeitraege(rows);
        setFeedState(rows.length ? 'ready' : 'empty');   // empty NUR bei erfolgreicher leerer Liste
      } else {
        setFeedState('error');                            // kein success -> Fehler, nicht empty
      }
    } catch (err) {
      console.error('[Feed]', err);                       // Timeout/Netz/HTML statt JSON -> Fehler
      setFeedState('error');
    } finally {
      feedLoadingRef.current = false;
    }
  }, [ladeId]);

  useEffect(() => {
  if (Array.isArray(bootstrapData?.beitraege)) {
    const rows = bootstrapData.beitraege.map((x: any) => ({
      ...x,

      id:
        x.id ||
        x.Spiel_ID ||
        '',

      Titel:
        x.Titel ||
        x.Headline ||
        '',

      Kurztext:
        x.Kurztext ||
        x.Teaser ||
        '',

      Text:
        x.Text ||
        x.App ||
        stripHtmlText(x.Spielbericht) ||
        '',

      Bild_URL:
        x.Bild_URL ||
        '',

      Video_URL:
        x.Video_URL ||
        '',

      Datum:
        x.Datum ||
        x.Freigegeben_Am ||
        x.Erstellt_Am ||
        '',

      // SQL 057: Spieltag und Spielbeginn (leer = kein Spiel angegeben)
      Spiel_Datum:
        x.Spiel_Datum ||
        '',

      Spiel_Uhrzeit:
        x.Spiel_Uhrzeit ||
        '',

      Kategorie:
        x.Kategorie ||
        'News'
    }));

    setBeitraege(rows);
    setFeedState(rows.length ? 'ready' : 'empty');
    return;
  }

    // Solange der Bootstrap noch lädt, keinen parallelen get_beitraege-Request starten.
    if (loading) return;

    // Fallback nur wenn Bootstrap nicht verfügbar/fehlgeschlagen ist.
    ladeBeitraege();
  }, [bootstrapData, loading, ladeBeitraege]);

  // Häkchen "ohne Benachrichtigung": erst beim Öffnen des Formulars nachfragen
  useEffect(() => {
    if (showForm && kundenId) pushMeldetBeitraege(kundenId).then(setMeldetPush);
  }, [showForm, kundenId]);

  // Die App war offen und wurde über eine Benachrichtigung aufgerufen: neu laden
  useEffect(() => {
    const sw = navigator.serviceWorker;
    if (!sw) return;
    const hoere = (e: MessageEvent) => { if (e.data?.art === 'push-geoeffnet') ladeBeitraege(); };
    sw.addEventListener('message', hoere);
    return () => sw.removeEventListener('message', hoere);
  }, [ladeBeitraege]);

  useEffect(() => {
    if (!kundenId || bootstrapSponsoren === undefined) return;
    sponsorCache[kundenId] = bootstrapSponsoren;
  }, [kundenId, bootstrapSponsoren]);

  useEffect(() => {
    if (!sichtbareKategorien.length) return;
    if (isTeam && teamMannschaft) { setKategorie(teamMannschaft); setActiveKategorie(teamMannschaft); }
    else { setKategorie(prev => (!prev || prev === 'News') ? sichtbareKategorien[0] : prev); }
  }, [sichtbareKategorien, isTeam, teamMannschaft]);

  const gefilterteBeitraege = useMemo(() => {
    if (!activeKategorie) return beitraege;
    return beitraege.filter(b => String(b.Kategorie || '').trim() === activeKategorie);
  }, [beitraege, activeKategorie]);
  // Mannschafts-Archiv: Monats-Zwischenzeilen nur bei gewählter Mannschaft.
  const monatsZeile = useMemo(
    () => (activeKategorie ? monatsZeilen(gefilterteBeitraege, lang) : []),
    [gefilterteBeitraege, activeKategorie, lang]);

  const handleSubmit = async () => {
  if (!titel || !text) return;

  setSaving(true);

  const postKategorie =
    isTeam && teamMannschaft
      ? teamMannschaft
      : (kategorie || kategorienFinal[0] || 'News');

  const fixedBildUrl = fixGoogleDriveUrl(bildUrl);
  const fixedVideoUrl = fixGoogleDriveUrl(videoUrl);

  try {
    // Speichern nur über Supabase: Zugang (team_id + Kunden-ID + Passwort)
    // prüft der Proxy serverseitig, Passwort im Body statt in der URL.
    const data = await fetch(`${API_EXEC_URL}?action=beitragErstellen`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' , ...(await loginKopf()) },
      body: JSON.stringify({
        kundenId: sessionStorage.getItem('teamKundenId') || branding?.Kunden_ID || '',
        teamId: sessionStorage.getItem('teamId') || '',
        passwort: sessionStorage.getItem('teamPasswort') || '',
        titel,
        text,
        bildUrl: fixedBildUrl,
        videoUrl: fixedVideoUrl,
        kategorie: postKategorie,
        ohnePush: meldetPush && ohnePush
      })
    }).then(r => r.json());

    if (!data.success) {
      alert(t('status_fehler', 'Fehler: ') + (fehlerTextFuer(data, t)));
      return;
    }

    if (data.success) {
      setOhnePush(false);
      setSuccess(
        t('status_beitrag_gespeichert', '✅ Beitrag gespeichert!')
      );

      setTitel('');
      setText('');
      setBildUrl('');
      setVideoUrl('');
      setShowForm(false);

      // Wichtig:
      // neuen Feed vollständig abwarten
      await ladeBeitraege();

      setTimeout(() => setSuccess(''), 3000);
    }

  } catch {
    alert(t('error_verbindungsfehler', 'Verbindungsfehler'));
  } finally {
    setSaving(false);
  }
};

  const handleDelete = async (beitrag: any) => {
    const beitragId = String(beitrag.id || beitrag.Id || '').trim();
    if (!beitragId) { alert(t('error_keine_id', 'Keine ID.')); return; }
    if (!window.confirm(`"${beitrag.Titel}" wirklich löschen?`)) return;
    setDeletingId(beitragId);
    try {
      // Löschen nur über Supabase (nur Markierung geloescht=true): Zugang
      // prüft der Proxy serverseitig, Passwort im Body statt in der URL.
      const res = await fetch(`${API_EXEC_URL}?action=beitragLoeschen`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' , ...(await loginKopf()) },
        body: JSON.stringify({
          kundenId: sessionStorage.getItem('teamKundenId') || branding?.Kunden_ID || '',
          teamId: sessionStorage.getItem('teamId') || '',
          passwort: sessionStorage.getItem('teamPasswort') || '',
          id: beitragId
        })
      }).then(r => r.json());
      if (res.success) { setBeitraege(prev => prev.filter(item => String(item.id || item.Id || '') !== beitragId)); }
      else { alert(t('status_fehler', 'Fehler: ') + (fehlerTextFuer(res, t))); }
    } catch { alert(t('error_verbindungsfehler', 'Verbindungsfehler.')); } finally { setDeletingId(null); }
  };

  const handleEditSaved = (updated: any) => {
    setBeitraege(prev => prev.map(b => String(b.id || b.Id || '') === String(updated.id || updated.Id || '') ? updated : b));
  };

  // Testphase-Leiste nur fuer angemeldete Admins/Teams, nie fuer Besucher.
  const demoTage = (() => {
    if (!canPost) return null;
    if (String(b?.Status || '').trim().toUpperCase() === 'AKTIV') return null;
    const ende = b?.Demo_Ende;
    if (!ende) return null;
    const tage = Math.ceil((new Date(ende).getTime() - Date.now()) / 86400000);
    return tage > 0 ? tage : null;
  })();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      {showBildInfo && <InfoPopup onClose={() => setShowBildInfo(false)} akzent={akzent} />}
      {editBeitrag && <EditPopup beitrag={editBeitrag} themaFarbe={themaFarbe} akzent={akzent} kundenId={kundenId} kategorien={kategorienFinal} kategorieFest={isTeam} onClose={() => setEditBeitrag(null)} onSaved={handleEditSaved} />}

      <AppHeader title={b?.Short_Name || b?.Verein_Name || 'Sport App'}logoUrl={logoUrl} logoHintergrund={b?.Logo_Hintergrund} sponsorLogoUrl={sponsorLogoUrl} themaFarbe={themaFarbe} akzent={akzent} kundenId={branding?.Kunden_ID || resolveCustomerId() || ''} onAdminClick={onAdminClick} />

      <ZiehenAnzeige weg={ziehWeg} laedt={ziehLaedt} />
      <div ref={listeRef} style={{ flex: 1, overflowY: 'auto', padding: 16, backgroundColor: '#f0f0f0', overscrollBehaviorY: 'contain' }}>
        {teamRolle && (
          <div style={{ background: akzent.flaeche, borderRadius: 10, padding: '10px 14px', marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: akzent.schrift, fontWeight: 700, fontSize: 14 }}>
              {teamRolle === 'admin' ? t('lbl_rolle_hauptadmin', '👑 Hauptadmin') : [t('lbl_rolle_unteradmin', 'Unteradmin'), translateKategorie(teamMannschaft, t)].filter(Boolean).join(' · ')}
            </span>
            <button onClick={handleTeamLogout} style={{ background: akzent.hell ? 'rgba(17,17,17,0.12)' : 'rgba(255,255,255,0.2)', border: akzent.hell ? '1px solid rgba(17,17,17,0.3)' : '1px solid rgba(255,255,255,0.4)', color: akzent.schrift, borderRadius: 8, padding: '4px 10px', fontSize: 12, cursor: 'pointer' }}>{t('btn_abmelden', 'Abmelden')}</button>
          </div>
        )}
        {demoTage && (
  <div
    style={{
      backgroundColor: '#f0a500',
      borderRadius: 10,
      padding: '12px 16px',
      marginBottom: 12,
      textAlign: 'center',
      fontWeight: 'bold',
      color: 'white',
      fontSize: 15,
    }}
  >
    ⏱ {t(
      'app_demo_running',
      `Testphase: noch ${demoTage} Tage`
    ).replace('{tage}', String(demoTage))}
  </div>
)}
        <PushKnopf kundenId={branding?.Kunden_ID || resolveCustomerId() || ''} themaFarbe={themaFarbe} akzent={akzent} />

        {/* ─── Dropdown wie BBK ─── */}
        {sichtbareKategorien.length > 0 && !isTeam && (
          <KategorienDropdown
            kategorien={sichtbareKategorien}
            selected={activeKategorie}
            onSelect={setActiveKategorie}
            themaFarbe={themaFarbe}
            akzent={akzent}
            anzahl={activeKategorie ? gefilterteBeitraege.length : undefined}
          />
        )}

        {canPost && !showForm && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
            <button onClick={() => setShowForm(true)} style={{ width: '100%', padding: 14, borderRadius: 10, backgroundColor: akzent.flaeche, border: 'none', color: akzent.schrift, fontWeight: 'bold', fontSize: 16, cursor: 'pointer' }}>{t('btn_neuer_beitrag', '⊕ NEUEN BEITRAG ERSTELLEN')}</button>
          </div>
        )}
        {canPost && showForm && (
          <div style={{ background: '#f9f9f9', borderRadius: 12, padding: 16, marginBottom: 20, border: '1px solid #ddd' }}>
            <h3 style={{ marginTop: 0, color: themaFarbe }}>{t('title_neuer_beitrag', '📝 Neuer Beitrag')}</h3>
            <input placeholder={t('lbl_titel', 'Titel')} value={titel} onChange={(e: any) => setTitel(e.target.value)} style={{ width: '100%', padding: 10, marginBottom: 8, borderRadius: 8, border: '1px solid #ccc', boxSizing: 'border-box' as const, color: '#111' }} />
            <textarea placeholder={t('lbl_text', 'Text')} value={text} onChange={(e: any) => setText(e.target.value)} rows={4} style={{ width: '100%', padding: 10, marginBottom: 8, borderRadius: 8, border: '1px solid #ccc', boxSizing: 'border-box' as const, color: '#111' }} />
            <div style={{ position: 'relative', marginBottom: 8 }}>
              <input placeholder={t('lbl_bild_url_optional', 'Bild URL (optional)')} value={bildUrl} onChange={(e: any) => setBildUrl(e.target.value)} style={{ width: '100%', padding: 10, paddingRight: 44, borderRadius: 8, border: '1px solid #ccc', boxSizing: 'border-box' as const, color: '#111' }} />
              <button onClick={() => setShowBildInfo(true)} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', width: 28, height: 28, borderRadius: '50%', border: '2px solid #ccc', background: 'white', color: '#888', fontWeight: 700, fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>?</button>
            </div>
            <BildUploadButton onUploaded={(url) => setBildUrl(url)} themaFarbe={themaFarbe} />
            <input placeholder={t('lbl_video_url_optional', '▶ YouTube URL (optional)')} value={videoUrl} onChange={(e: any) => setVideoUrl(e.target.value)} style={{ width: '100%', padding: 10, marginBottom: 8, borderRadius: 8, border: '1px solid #ccc', boxSizing: 'border-box' as const, color: '#111' }} />
            <YouTubeHinweis url={videoUrl} />
            {isTeam && teamMannschaft ? (
              <div style={{ padding: '10px 12px', marginBottom: 12, borderRadius: 8, border: '1px solid #ccc', background: '#f0f0f0', color: '#555', fontSize: 14 }}>{t('lbl_kategorie', 'Kategorie: ')}<strong>{translateKategorie(teamMannschaft, t)}</strong></div>
            ) : (
              <select value={kategorie || kategorienFinal[0]} onChange={(e: any) => setKategorie(e.target.value)} style={{ width: '100%', padding: 10, marginBottom: 12, borderRadius: 8, border: '1px solid #ccc', color: '#111' }}>
                {kategorienFinal.map(k => <option key={k} value={k}>{translateKategorie(k, t)}</option>)}
              </select>
            )}
            {meldetPush && (
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, color: '#111', fontSize: 14 }}>
                <input type="checkbox" checked={ohnePush} onChange={(e: any) => setOhnePush(e.target.checked)} />
                {t('push_ohne', 'Ohne Benachrichtigung aufs Handy')}
              </label>
            )}
            {success && <p style={{ color: 'green' }}>{success}</p>}
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => setShowForm(false)} style={{ flex: 1, padding: 12, borderRadius: 8, border: '1px solid #ccc', backgroundColor: 'white', cursor: 'pointer', color: '#111' }}>{t('btn_abbrechen', 'Abbrechen')}</button>
              <button onClick={handleSubmit} disabled={saving} style={{ flex: 2, padding: 12, borderRadius: 8, border: 'none', backgroundColor: akzent.flaeche, color: akzent.schrift, fontWeight: 'bold', cursor: 'pointer' }}>{saving ? t('btn_publish_laeuft', 'Speichern...') : t('btn_publish', 'Veröffentlichen')}</button>
            </div>
          </div>
        )}
        {feedState === 'loading' ? (
          <p style={{ color: '#999', textAlign: 'center', marginTop: 32 }}>{t('status_laden', 'Wird geladen…')}</p>
        ) : feedState === 'error' ? (
          <div style={{ textAlign: 'center', marginTop: 32 }}>
            <p style={{ color: '#c0392b' }}>{t('fehler_laden', 'Die Daten können momentan nicht geladen werden.')}</p>
            <button onClick={() => ladeBeitraege()} style={{ marginTop: 8, padding: '8px 16px', borderRadius: 8, border: '1px solid #ccc', background: 'white', cursor: 'pointer', color: '#111' }}>{t('btn_erneut', 'Erneut laden')}</button>
          </div>
        ) : gefilterteBeitraege.length === 0 ? (
          <p style={{ color: '#999', textAlign: 'center', marginTop: 32 }}>{activeKategorie ? `Keine Beiträge in "${translateKategorie(activeKategorie, t)}".` : t('hinweis_keine_eintraege', 'Noch keine Beiträge.')}</p>
        ) : (
          gefilterteBeitraege.map((beitrag, i) => {
            const embedUrl = getYouTubeEmbedUrl(beitrag.Video_URL || beitrag.videoUrl || beitrag.youtubeUrl || '');
            const buttonLabel = beitrag.linkLabel || beitrag.LinkLabel || '';
            const buttonUrl = beitrag.youtubeUrl || beitrag.Video_URL || beitrag.videoUrl || beitrag.Bild_URL || '';
            const bId = String(beitrag.id || beitrag.Id || '');
            const isDeleting = deletingId === bId;
            const darfLoeschen = canDelete(beitrag);
            return (
              <React.Fragment key={bId || i}>
              {monatsZeile[i] && (
                <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#777', margin: i === 0 ? '4px 2px 8px' : '18px 2px 8px', paddingBottom: 6, borderBottom: '1px solid #ddd' }}>{monatsZeile[i]}</div>
              )}
              <div style={{ background: 'white', borderRadius: 12, padding: 16, marginBottom: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.1)', position: 'relative' }}>
                {darfLoeschen && (
                  <div style={{ position: 'absolute', top: 12, right: 12, display: 'flex', gap: 6, zIndex: 1 }}>
                    <button onClick={() => setEditBeitrag(beitrag)} style={{ background: akzent.flaeche, color: akzent.schrift, border: 'none', borderRadius: 8, padding: '4px 10px', fontSize: 13, cursor: 'pointer', fontWeight: 'bold' }}>✏️</button>
                    <button onClick={() => handleDelete(beitrag)} disabled={isDeleting} style={{ background: isDeleting ? '#ccc' : '#ff4444', color: 'white', border: 'none', borderRadius: 8, padding: '4px 10px', fontSize: 13, cursor: isDeleting ? 'default' : 'pointer', fontWeight: 'bold' }}>{isDeleting ? '...' : '🗑️'}</button>
                  </div>
                )}
                {beitrag.Bild_URL && (
<div
  style={{
    marginBottom: 8,
    borderRadius: 8,
    overflow: 'hidden',
    background: '#f2f2f2'
  }}
>
  <LazyBild
    src={optimizeImageUrl(beitrag.Bild_URL)}
    style={{ width: '100%', height: 'auto', display: 'block' }}
  />
</div>
)}
                <div style={{ fontSize: 12, color: '#999', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  {beitrag.Angeheftet_Am && (
                    // SQL 064: Stecknadel (Material-Symbol „push_pin“, Apache-2.0) statt Emoji
                    <span role="img" aria-label={t('beitrag_angeheftet')} title={t('beitrag_angeheftet')}
                      style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 20, height: 20, borderRadius: '50%', background: akzent.flaeche, color: akzent.schrift, flex: 'none' }}>
                      <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path fill="currentColor" d="M16 9V4h1c.55 0 1-.45 1-1s-.45-1-1-1H7c-.55 0-1 .45-1 1s.45 1 1 1h1v5c0 1.66-1.34 3-3 3v2h5.97v7l1 1 1-1v-7H19v-2c-1.66 0-3-1.34-3-3z" /></svg>
                    </span>
                  )}
                  <span>{translateKategorie(beitrag.Kategorie, t)} • {formatBeitragDatum(beitrag.Datum, lang)}</span>
                  {istTeilbar(beitrag) && (
                    <TeilenKnopf
                      link={beitragsLink(b?.Parent_ID ? '' : b?.Website_Adresse, ladeId, bId)}
                      titel={String(beitrag.Titel || '')} />
                  )}
                </div>
                {/^\d{4}-\d{2}-\d{2}/.test(String(beitrag.Spiel_Datum || '')) && (
                  <div style={{ fontSize: 13, color: '#666', fontWeight: 600, marginTop: -2, marginBottom: 8 }}>
                    {b?.Sportart === 'fussball' ? '⚽' : b?.Sportart === 'neutral' ? '📅' : '🏀'} {t('spiel_am')}: {formatBeitragDatum(String(beitrag.Spiel_Datum).slice(0, 10), lang)}
                    {/^\d{2}:\d{2}/.test(String(beitrag.Spiel_Uhrzeit || '')) ? ' · ' + String(beitrag.Spiel_Uhrzeit).slice(0, 5) : ''}
                  </div>
                )}
                <h3 style={{ margin: '0 0 10px 0', fontSize: 24, lineHeight: 1.25, color: '#222', paddingRight: darfLoeschen ? 90 : 0 }}>{beitrag.Titel}</h3>
                <BeitragsText text={beitrag.Text} titel={beitrag.Titel} />
                {embedUrl && (
                  <VideoVorschau youtubeId={youtubeId(beitrag.Video_URL || beitrag.videoUrl || beitrag.youtubeUrl || '')} titel={beitrag.Titel} style={{ marginTop: 12 }} />
                )}
                {buttonLabel && buttonUrl && (
                  <a href={buttonUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'block', marginTop: 14, padding: '12px 16px', backgroundColor: akzent.flaeche, color: akzent.schrift, borderRadius: 10, textAlign: 'center' as const, fontWeight: 700, fontSize: 15, textDecoration: 'none' }}>{buttonLabel}</a>
                )}
                <SocialBar b={b} />
                {kundenId && <SponsorBanner kundenId={kundenId} initialSponsoren={bootstrapSponsoren} startIndex={i} />}
              </div>
              </React.Fragment>
            );
          })
        )}

      {/* Footer: am Ende des Inhalts (scrollt mit), nicht fest am unteren Rand */}
      <div style={{ background: themaFarbe, padding: '16px 16px', margin: '24px -16px -16px', display: 'flex', justifyContent: 'center', gap: 20, flexWrap: 'wrap' as const }}>
        {branding?.Impressum_Link && <a href={branding.Impressum_Link} target="_blank" rel="noopener noreferrer" style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13, textDecoration: 'none', fontWeight: 700 }}>{t('lbl_impressum')}</a>}
        {branding?.Datenschutz_Link && <a href={branding.Datenschutz_Link} target="_blank" rel="noopener noreferrer" style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13, textDecoration: 'none', fontWeight: 700 }}>{t('lbl_datenschutz')}</a>}
        <a href="https://app.onlang.de/nutzungsbedingungen" target="_blank" rel="noopener noreferrer" style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13, textDecoration: 'none', fontWeight: 700 }}>{t('lbl_nutzungsbedingungen', '📋 Nutzungsbedingungen')}</a>
        <a href="https://app.onlang.de/bildverwaltung" target="_blank" rel="noopener noreferrer" style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13, textDecoration: 'none', fontWeight: 700 }}>{t('lbl_bildverwaltung', '📸 Bildverwaltung')}</a>
        <a href="mailto:info@onlang.de" style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13, textDecoration: 'none', fontWeight: 700 }}>✉️ info@onlang.de</a>
        <span style={{ color: 'rgba(255,255,255,0.5)', fontSize: 13, fontWeight: 600 }}>© 2026 ONLANG</span>
      </div>
      </div>
    </div>
  );
};

export default Tab1;
