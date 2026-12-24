// Bild-Upload der App: erst eine Unterschrift vom App-Server holen (er prüft
// Login bzw. App-Passwort), dann direkt zu Cloudinary hochladen. Eine offene
// Upload-Voreinstellung gibt es nicht mehr.

import { loginKopf } from './vereinsLogin';

export const UPLOAD_ZIEL = 'https://api.cloudinary.com/v1_1/dhn90jugp/image/upload';

export async function ladeBildHoch(datei: File, kundenId: string): Promise<string> {
  const sig = await fetch('/api/proxy?action=bildSignatur', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(await loginKopf()) },
    body: JSON.stringify({
      kundenId: sessionStorage.getItem('teamKundenId') || kundenId,
      teamId: sessionStorage.getItem('teamId') || '',
      passwort: sessionStorage.getItem('teamPasswort') || '',
    }),
  }).then(r => r.json());
  if (!sig.success || !sig.upload || sig.upload.url !== UPLOAD_ZIEL) throw new Error('signatur');

  const formData = new FormData();
  Object.entries(sig.upload.felder as Record<string, string>).forEach(([name, wert]) => formData.append(name, wert));
  formData.append('file', datei);
  const res = await fetch(UPLOAD_ZIEL, { method: 'POST', body: formData });
  const data = await res.json();
  if (res.ok && data.secure_url) return data.secure_url;
  throw new Error('upload');
}
