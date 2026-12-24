// src/i18n/translations.ts
//
// Lokaler Fallback für UI-Texte, solange das Backend (Google Apps Script)
// keinen eigenen Übersetzungs-Endpunkt liefert (siehe Prüfung in App.tsx-Bericht).
// Sobald ein Endpunkt wie `action=getTranslations` verfügbar ist, kann dieses
// Objekt durch die Sheet-Daten ersetzt/überschrieben werden, ohne dass sich
// die t()-API (LanguageContext) ändert.
//
// Key-Namenskonvention folgt dem bestehenden Google-Sheet "Sprache"
// (btn_, lbl_, hinweis_, status_, error_ ...). HU/EN-Werte sind vorläufige
// Übersetzungen und sollten mit dem Sheet abgeglichen werden, sobald es
// eingesehen werden kann.

export type Lang = 'de' | 'hu' | 'en';

export type TranslationRow = { de: string; hu: string; en: string };

export const translations: Record<string, TranslationRow> = {
  // Teilen-Knopf am Beitrag (08.12.2026), gleiche Texte wie die Website
  teilen: { de: 'Teilen', hu: 'Megosztás', en: 'Share' },
  teilen_whatsapp: { de: 'WhatsApp', hu: 'WhatsApp', en: 'WhatsApp' },
  teilen_facebook: { de: 'Facebook', hu: 'Facebook', en: 'Facebook' },
  teilen_kopieren: { de: 'Link kopieren', hu: 'Link másolása', en: 'Copy link' },
  teilen_kopiert: { de: 'Link kopiert', hu: 'Link kimásolva', en: 'Link copied' },
  // SQL 057: Zeile "🏀 Spiel: …" an Beitraegen mit Spieltag
  spiel_am: { de: 'Spiel', hu: 'Mérkőzés', en: 'Game' },
  // SQL 064: Stecknadel am oben angehefteten Beitrag
  beitrag_angeheftet: { de: 'Oben angeheftet', hu: 'Felülre kitűzve', en: 'Pinned' },
  // Live-Knopf im Fußbereich (nur Vereine mit Live-Zugang)
  btn_spiel_uebertragen: { de: 'Spiel übertragen', hu: 'Mérkőzés közvetítése', en: 'Stream a game' },
  // Live-Zeichen oben rechts (18.11.2026) + Fenster Zuschauen / Kamera starten
  live_titel: { de: 'Live', hu: 'Élő', en: 'Live' },
  live_jetzt: { de: 'Jetzt live', hu: 'Most élőben', en: 'Live now' },
  live_kein_spiel: { de: 'Gerade läuft kein Spiel. Sie können die Seite trotzdem öffnen – das Bild erscheint, sobald die Übertragung beginnt.', hu: 'Jelenleg nincs élő mérkőzés. Az oldalt így is megnyithatja – a kép megjelenik, amint a közvetítés elindul.', en: 'No game is live right now. You can still open the page – the picture appears as soon as the stream starts.' },
  btn_live_zuschauen: { de: 'Zuschauen', hu: 'Megnézem', en: 'Watch' },
  live_zuschauen_hinweis: { de: 'Ohne Anmeldung, für alle.', hu: 'Bejelentkezés nélkül, mindenkinek.', en: 'No sign-in, open to everyone.' },
  btn_live_kamera: { de: 'Kamera starten', hu: 'Kamera indítása', en: 'Start camera' },
  live_kamera_hinweis: { de: 'Nur für den Verein: Anmeldung mit dem Live-Zugang.', hu: 'Csak az egyesületnek: bejelentkezés az élő hozzáféréssel.', en: 'Club only: sign in with the live access.' },
  // Neu laden durch nach unten ziehen (ersetzt den Knopf oben rechts)
  ziehen_weiter: { de: 'Nach unten ziehen zum Aktualisieren', hu: 'Húzza lefelé a frissítéshez', en: 'Pull down to refresh' },
  ziehen_loslassen: { de: 'Loslassen zum Aktualisieren', hu: 'Engedje el a frissítéshez', en: 'Release to refresh' },
  // ── App.tsx: Admin-/Team-Login ──────────────────────────────
  login_password_placeholder: { de: 'Passwort eingeben', hu: 'Jelszó megadása', en: 'Enter password' },
  status_laden: { de: 'Laden...', hu: 'Betöltés...', en: 'Loading...' },
  hinweis_team_login: { de: 'Bitte mit Ihrem Team-Passwort anmelden.', hu: 'Kérjük, jelentkezzen be a csapat jelszavával.', en: 'Please sign in with your team password.' },
  // Zahnrad: Anmeldung mit E-Mail + Passwort (derselbe Login wie Studio/Admin)
  hinweis_email_login: { de: 'Mit derselben E-Mail-Adresse und demselben Passwort wie im Studio und im Admin.', hu: 'Ugyanazzal az e-mail-címmel és jelszóval, mint a Stúdióban és az Adminban.', en: 'With the same email address and password as in the Studio and admin.' },
  login_email_placeholder: { de: 'E-Mail-Adresse', hu: 'E-mail-cím', en: 'Email address' },
  login_passwort_placeholder: { de: 'Passwort', hu: 'Jelszó', en: 'Password' },
  btn_passwort_vergessen: { de: 'Passwort vergessen?', hu: 'Elfelejtette a jelszavát?', en: 'Forgot your password?' },
  btn_alter_zugang: { de: 'Alter Zugang mit App-Passwort', hu: 'Régi belépés alkalmazásjelszóval', en: 'Old access with app password' },
  btn_email_zugang: { de: 'Zurück zur Anmeldung mit E-Mail', hu: 'Vissza az e-mailes bejelentkezéshez', en: 'Back to sign-in with email' },
  error_login_email: { de: 'E-Mail oder Passwort stimmt nicht.', hu: 'Az e-mail-cím vagy a jelszó nem megfelelő.', en: 'Email or password is not correct.' },
  error_anderer_verein: { de: 'Dieses Login gehört zu einem anderen Verein.', hu: 'Ez a belépés egy másik egyesülethez tartozik.', en: 'This login belongs to another club.' },
  error_kein_zugang_app: { de: 'Für dieses Login ist kein Verein freigeschaltet. Bitte melden Sie sich bei info@onlang.de.', hu: 'Ehhez a belépéshez nincs egyesület engedélyezve. Kérjük, írjon az info@onlang.de címre.', en: 'No club is enabled for this login. Please contact info@onlang.de.' },
  error_testphase_beendet: { de: 'Ihre Testphase ist beendet. Wenn Sie weitermachen möchten, antworten Sie einfach auf unsere E-Mail oder schreiben Sie an info@onlang.de.', hu: 'Lejárt a próbaideje. Ha folytatni szeretné, válaszoljon egyszerűen e-mailünkre, vagy írjon az info@onlang.de címre.', en: 'Your trial has ended. If you would like to continue, simply reply to our email or write to info@onlang.de.' },
  error_neu_anmelden: { de: 'Bitte melden Sie sich neu an.', hu: 'Kérjük, jelentkezzen be újra.', en: 'Please sign in again.' },
  btn_login: { de: 'Einloggen', hu: 'Bejelentkezés', en: 'Log in' },
  btn_login_laeuft: { de: 'Einloggen...', hu: 'Bejelentkezés...', en: 'Logging in...' },
  btn_weiter_ohne_login: { de: 'Weiter ohne Login →', hu: 'Tovább bejelentkezés nélkül →', en: 'Continue without login →' },
  lbl_admin_login: { de: 'Admin Login', hu: 'Admin bejelentkezés', en: 'Admin login' },
  btn_zurueck_zur_app: { de: '← Zurück zur App', hu: '← Vissza az alkalmazáshoz', en: '← Back to app' },
  error_falsches_passwort: { de: 'Falsches Passwort!', hu: 'Hibás jelszó!', en: 'Incorrect password!' },
  error_verbindungsfehler: { de: 'Verbindungsfehler', hu: 'Kapcsolati hiba', en: 'Connection error' },
  error_login_fehlgeschlagen: { de: 'Login Fehler', hu: 'Bejelentkezési hiba', en: 'Login error' },
  app_demo_running: {
  de: 'Testphase: noch {tage} Tage',
  hu: 'Próbaidő: még {tage} nap',
  en: 'Trial: {tage} days left'
},

  // ── AppHeader.tsx ────────────────────────────────────────────
  lbl_partner: { de: 'PARTNER', hu: 'PARTNER', en: 'PARTNER' },
  lbl_admin_tooltip: { de: 'Admin', hu: 'Admin', en: 'Admin' },
  btn_app_installieren: { de: 'App installieren', hu: 'Alkalmazás telepítése', en: 'Install app' },
  install_anleitung_ios: {
    de: 'Tippen Sie auf das Teilen-Symbol (Quadrat mit Pfeil nach oben) und dann auf „Zum Home-Bildschirm“.',
    hu: 'Koppintson a Megosztás ikonra (négyzet felfelé mutató nyíllal), majd a „Főképernyőhöz adás” lehetőségre.',
    en: 'Tap the Share icon (square with an arrow pointing up) and then “Add to Home Screen”.'
  },
  install_anleitung_inapp: {
    de: 'Hier kann die App nicht installiert werden. Öffnen Sie diese Seite in Safari bzw. Chrome: Tippen Sie auf das Menü (⋯) und dann auf „Im Browser öffnen“.',
    hu: 'Itt az alkalmazás nem telepíthető. Nyissa meg ezt az oldalt a Safariban, illetve a Chrome-ban: koppintson a menüre (⋯), majd a „Megnyitás böngészőben” lehetőségre.',
    en: 'The app cannot be installed here. Open this page in Safari or Chrome: tap the menu (⋯) and then “Open in browser”.'
  },
  install_anleitung_firefox: {
    de: 'Tippen Sie auf das Menü (⋮) und dann auf „Installieren“.',
    hu: 'Koppintson a menüre (⋮), majd a „Telepítés” lehetőségre.',
    en: 'Tap the menu (⋮) and then “Install”.'
  },

  // ── PushKnopf.tsx ─────────────────────────────────────────────
  push_moment: { de: 'Einen Moment …', hu: 'Egy pillanat …', en: 'One moment …' },
  push_ohne: { de: 'Ohne Benachrichtigung aufs Handy', hu: 'Telefonos értesítés nélkül', en: 'Without phone notification' },
  push_pausiert: { de: 'Ihr Verein sendet zurzeit keine Benachrichtigungen.', hu: 'Egyesülete jelenleg nem küld értesítéseket.', en: 'Your club is not sending notifications at the moment.' },
  push_titel: { de: 'Benachrichtigungen', hu: 'Értesítések', en: 'Notifications' },
  push_erklaerung: { de: 'Erhalten Sie Neuigkeiten Ihres Vereins direkt auf dieses Gerät.', hu: 'Kapja meg egyesülete híreit közvetlenül erre a készülékre.', en: 'Get your club’s news directly on this device.' },
  push_btn_ein: { de: 'Benachrichtigungen einschalten', hu: 'Értesítések bekapcsolása', en: 'Turn on notifications' },
  push_an: { de: 'Benachrichtigungen sind auf diesem Gerät eingeschaltet.', hu: 'Az értesítések be vannak kapcsolva ezen a készüléken.', en: 'Notifications are turned on for this device.' },
  push_btn_test: { de: 'Test-Nachricht senden', hu: 'Próbaüzenet küldése', en: 'Send test message' },
  push_test_gesendet: { de: 'Test-Nachricht gesendet.', hu: 'A próbaüzenet elküldve.', en: 'Test message sent.' },
  push_btn_aus: { de: 'Ausschalten', hu: 'Kikapcsolás', en: 'Turn off' },
  push_aus_ok: { de: 'Benachrichtigungen sind ausgeschaltet.', hu: 'Az értesítések ki vannak kapcsolva.', en: 'Notifications are turned off.' },
  push_ios: { de: 'Auf dem iPhone gehen Benachrichtigungen nur in der installierten App: Tippen Sie auf das Teilen-Symbol, dann auf „Zum Home-Bildschirm“, und öffnen Sie die App von dort.', hu: 'iPhone-on az értesítések csak a telepített alkalmazásban működnek: koppintson a Megosztás ikonra, majd a „Főképernyőhöz adás” lehetőségre, és onnan nyissa meg az alkalmazást.', en: 'On iPhone, notifications only work in the installed app: tap the Share icon, then “Add to Home Screen”, and open the app from there.' },
  push_inapp: { de: 'Hier gehen keine Benachrichtigungen. Öffnen Sie diese Seite in Safari bzw. Chrome.', hu: 'Itt nem működnek az értesítések. Nyissa meg ezt az oldalt a Safariban, illetve a Chrome-ban.', en: 'Notifications don’t work here. Open this page in Safari or Chrome.' },
  push_gesperrt: { de: 'Benachrichtigungen sind gesperrt. Bitte in den Einstellungen des Geräts bzw. Browsers erlauben.', hu: 'Az értesítések le vannak tiltva. Engedélyezze őket a készülék, illetve a böngésző beállításaiban.', en: 'Notifications are blocked. Please allow them in your device or browser settings.' },
  push_warten: { de: 'Bitte kurz warten und dann noch einmal versuchen.', hu: 'Várjon egy kicsit, majd próbálja újra.', en: 'Please wait a moment and try again.' },
  push_fehler: { de: 'Das hat nicht geklappt. Bitte später noch einmal versuchen.', hu: 'Ez nem sikerült. Kérjük, próbálja meg később.', en: 'That didn’t work. Please try again later.' },
  push_datenschutz: { de: 'Dafür speichern wir eine technische Kennung dieses Geräts. Die Nachrichten laufen über den Dienst Ihres Browsers (z. B. Google oder Apple). Sie können jederzeit wieder ausschalten.', hu: 'Ehhez elmentjük a készülék egy technikai azonosítóját. Az üzenetek az Ön böngészőjének szolgáltatásán (pl. Google vagy Apple) keresztül érkeznek. Bármikor kikapcsolhatja.', en: 'For this we store a technical ID of this device. Messages are delivered through your browser’s service (e.g. Google or Apple). You can turn them off at any time.' },

  // ── Tab1.tsx: Beitrags-Feed, Formulare, Popups, Footer ────────
  error_upload_fehlgeschlagen: { de: 'Upload fehlgeschlagen.', hu: 'A feltöltés sikertelen volt.', en: 'Upload failed.' },
  status_wird_hochgeladen: { de: '⏳ Bild wird hochgeladen...', hu: '⏳ Kép feltöltése...', en: '⏳ Uploading image...' },
  btn_bild_hochladen: { de: '📁 Bild vom Computer hochladen', hu: '📁 Kép feltöltése a számítógépről', en: '📁 Upload image from computer' },
  sponsor_standard_text: {
    de: 'Vereins-App powered by ONLANG – die Plattform für moderne Vereins-Apps.',
    hu: 'Az egyesületi alkalmazást az ONLANG biztosítja – a modern egyesületi kommunikáció platformja.',
    en: 'Club app powered by ONLANG – the platform for modern club apps.',
  },
  btn_mehr_erfahren: { de: 'Mehr erfahren →', hu: 'Tudjon meg többet →', en: 'Learn more →' },
  lbl_bild_url_anleitung: { de: '📸 Bild-URL Anleitung', hu: '📸 Kép-URL útmutató', en: '📸 Image URL guide' },
  btn_verstanden: { de: 'Verstanden ✓', hu: 'Értem ✓', en: 'Got it ✓' },
  status_fehler: { de: 'Fehler: ', hu: 'Hiba: ', en: 'Error: ' },
  error_unbekannt: { de: 'Unbekannt', hu: 'Ismeretlen', en: 'Unknown' },
  btn_abbrechen: { de: 'Abbrechen', hu: 'Mégse', en: 'Cancel' },
  btn_speichern_laeuft: { de: 'Speichern...', hu: 'Mentés...', en: 'Saving...' },
  btn_bearbeiten: { de: '✏️ Beitrag bearbeiten', hu: '✏️ Bejegyzés szerkesztése', en: '✏️ Edit post' },
  lbl_titel: { de: 'Titel', hu: 'Cím', en: 'Title' },
  lbl_text: { de: 'Text', hu: 'Szöveg', en: 'Text' },
  lbl_beitragsbild: { de: 'Bild URL', hu: 'Kép URL', en: 'Image URL' },
  hinweis_bild_url_beispiel: { de: 'https://i.imgur.com/... oder Google Drive Link', hu: 'https://i.imgur.com/... vagy Google Drive link', en: 'https://i.imgur.com/... or Google Drive link' },
  lbl_vorschau: { de: 'Vorschau', hu: 'Előnézet', en: 'Preview' },
  lbl_video_url: { de: '▶ YouTube URL', hu: '▶ YouTube URL', en: '▶ YouTube URL' },
  hinweis_youtube_nicht_erkannt: { de: '⚠️ YouTube-Link nicht erkannt', hu: '⚠️ A YouTube-link nem ismerhető fel', en: '⚠️ YouTube link not recognized' },
  lbl_kategorie_auswahl: { de: 'Kategorie', hu: 'Kategória', en: 'Category' },
  btn_speichern: { de: '💾 Speichern', hu: '💾 Mentés', en: '💾 Save' },
  lbl_alle_abteilungen: { de: 'Alle Abteilungen', hu: 'Összes csapat', en: 'All departments' },
  // Mannschafts-Archiv (08.12.2026): Anzahl bei gewählter Mannschaft
  anzahl_beitraege: { de: '{n} Beiträge', hu: '{n} bejegyzés', en: '{n} posts' },
  anzahl_beitrag_eins: { de: '1 Beitrag', hu: '1 bejegyzés', en: '1 post' },
  status_beitrag_gespeichert: { de: '✅ Beitrag gespeichert!', hu: '✅ Bejegyzés mentve!', en: '✅ Post saved!' },
  error_keine_id: { de: 'Keine ID.', hu: 'Nincs azonosító.', en: 'No ID.' },
  lbl_rolle_hauptadmin: { de: '👑 Hauptadmin', hu: '👑 Főadminisztrátor', en: '👑 Main admin' },
  lbl_rolle_unteradmin: { de: 'Unteradmin', hu: 'Aladminisztrátor', en: 'Sub-admin' },
  btn_abmelden: { de: 'Abmelden', hu: 'Kijelentkezés', en: 'Log out' },
  btn_neuer_beitrag: { de: '⊕ NEUEN BEITRAG ERSTELLEN', hu: '⊕ ÚJ BEJEGYZÉS LÉTREHOZÁSA', en: '⊕ CREATE NEW POST' },
  title_neuer_beitrag: { de: '📝 Neuer Beitrag', hu: '📝 Új bejegyzés', en: '📝 New post' },
  lbl_bild_url_optional: { de: 'Bild URL (optional)', hu: 'Kép URL (opcionális)', en: 'Image URL (optional)' },
  lbl_video_url_optional: { de: '▶ YouTube URL (optional)', hu: '▶ YouTube URL (opcionális)', en: '▶ YouTube URL (optional)' },
  lbl_kategorie: { de: 'Kategorie: ', hu: 'Kategória: ', en: 'Category: ' },
  btn_publish_laeuft: { de: 'Speichern...', hu: 'Mentés...', en: 'Saving...' },
  btn_publish: { de: 'Veröffentlichen', hu: 'Közzététel', en: 'Publish' },
  hinweis_keine_eintraege: { de: 'Noch keine Beiträge.', hu: 'Még nincsenek bejegyzések.', en: 'No posts yet.' },
  lbl_nutzungsbedingungen: { de: '📋 Nutzungsbedingungen', hu: '📋 Felhasználási feltételek', en: '📋 Terms of use' },
  lbl_impressum: { de: '⚖️ Impressum', hu: '⚖️ Impresszum', en: '⚖️ Legal notice' },
  lbl_datenschutz: { de: '🔒 Datenschutz', hu: '🔒 Adatvédelem', en: '🔒 Privacy' },
  lbl_bildverwaltung: { de: '📸 Bildverwaltung', hu: '📸 Képkezelés', en: '📸 Image management' },

  // ── Tab1.tsx: Kategorien (nur bekannte, im Kunden_Master gepflegte
  //    Bezeichnungen; siehe translateKategorie() unten) ───────────
  kategorie_news: { de: 'News', hu: 'Hírek', en: 'News' },
  kategorie_vorstand: { de: 'Vorstand', hu: 'Vezetőség', en: 'Board' },
  kategorie_senioren: {
  de: 'Senioren',
  hu: 'Felnőttek',
  en: 'Adults'
},
  kategorie_jugend: { de: 'Jugend', hu: 'Utánpótlás', en: 'Youth' },
  kategorie_ergebnisse: { de: 'Ergebnisse', hu: 'Eredmények', en: 'Results' },
  kategorie_spielplan: { de: 'Spielplan', hu: 'Menetrend', en: 'Schedule' },
  kategorie_damen: { de: 'Damen', hu: 'Női csapat', en: 'Women' },
  kategorie_herren: { de: 'Herren', hu: 'Férfi csapat', en: 'Men' },
  kategorie_infos: { de: 'Infos', hu: 'Információk', en: 'Information' },
  kategorie_live: { de: 'Live', hu: 'Élő', en: 'Live' },
  kategorie_verein: { de: 'Verein', hu: 'Egyesület', en: 'Club' },
};

// Ordnet den technischen Kategorienamen aus dem Kunden_Master (Spalte
// "Kategorien", z.B. "News", "Vorstand", "Damen") auf den passenden
// Übersetzungs-Key ab. Nur exakt hier gelistete Namen werden übersetzt;
// alles andere (Mannschaftscodes wie U10/U12/U16/BBL/ProB/Academy,
// Eigennamen etc.) bleibt bewusst unangetastet.
const KATEGORIE_KEYS: Record<string, string> = {
  News: 'kategorie_news',
  Vorstand: 'kategorie_vorstand',
  Jugend: 'kategorie_jugend',
  Ergebnisse: 'kategorie_ergebnisse',
  Spielplan: 'kategorie_spielplan',
  Damen: 'kategorie_damen',
  Herren: 'kategorie_herren',
  Senioren: 'kategorie_senioren',
  Infos: 'kategorie_infos',
  Live: 'kategorie_live',
  Verein: 'kategorie_verein',
};

// Übersetzt nur den ANGEZEIGTEN Kategorienamen. Der technische Wert
// (Filterwert, gespeicherter Kategoriename, API-Parameter) bleibt in
// jedem Aufrufer unverändert - diese Funktion wird ausschließlich an
// Anzeige-Stellen verwendet, nie zum Setzen von State oder Vergleichen.
export function translateKategorie(kategorie: string, t: (key: string, fallback?: string) => string): string {
  if (!kategorie) return kategorie;
  const key = KATEGORIE_KEYS[kategorie];
  if (!key) return kategorie;
  return t(key, kategorie);
}
