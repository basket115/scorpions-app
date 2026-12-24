import React, { useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { ladeBildHoch } from '../utils/bildUpload';

const BildUploadButton: React.FC<{ onUploaded: (url: string) => void; themaFarbe: string; kundenId: string }> = ({ onUploaded, themaFarbe, kundenId }) => {
  const { t } = useLanguage();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const inputRef = React.useRef<HTMLInputElement>(null);
  const handleFile = async (e: any) => {
    // Feld merken: nach dem Warten ist e.target in React 16 leer.
    const feld = e.target;
    const file = feld.files?.[0];
    if (!file) return;
    setUploading(true); setError('');
    try { const url = await ladeBildHoch(file, kundenId); onUploaded(url); }
    catch { setError(t('error_upload_fehlgeschlagen', 'Upload fehlgeschlagen.')); }
    finally { setUploading(false); feld.value = ''; }
  };
  return (
    <div style={{ marginBottom: 8 }}>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFile} style={{ display: 'none' }} />
      <button onClick={() => inputRef.current?.click()} disabled={uploading}
        style={{ width: '100%', padding: '10px 14px', borderRadius: 8, border: `2px dashed #ccc`, background: uploading ? '#f5f5f5' : 'white', color: uploading ? '#aaa' : themaFarbe, fontWeight: 700, fontSize: 14, cursor: uploading ? 'default' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        {uploading ? t('status_wird_hochgeladen', '⏳ Bild wird hochgeladen...') : t('btn_bild_hochladen', '📁 Bild vom Computer hochladen')}
      </button>
      {error && <p style={{ color: 'red', fontSize: 13, margin: '4px 0 0' }}>{error}</p>}
    </div>
  );
};

export default BildUploadButton;
