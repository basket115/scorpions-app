import { ladeBildHoch, UPLOAD_ZIEL } from './bildUpload';

jest.mock('./vereinsLogin', () => ({ loginKopf: () => Promise.resolve({ Authorization: 'Bearer tok' }) }));

function attrappe(signatur: any, upload: any = { secure_url: 'https://res.cloudinary.com/dhn90jugp/image/upload/v1/studio/T001/a.jpg' }) {
  const aufrufe: { url: string; init: any }[] = [];
  (window as any).fetch = (url: string, init: any) => {
    aufrufe.push({ url, init });
    const d = url === UPLOAD_ZIEL ? upload : signatur;
    return Promise.resolve({ ok: true, json: () => Promise.resolve(d) });
  };
  return aufrufe;
}

const gut = { success: true, upload: { url: UPLOAD_ZIEL, felder: { folder: 'studio/T001', signature: 'abc' } } };
const datei = () => new File(['x'], 'a.jpg', { type: 'image/jpeg' });

test('Unterschrift mit Login, Upload mit genau diesen Feldern', async () => {
  const aufrufe = attrappe(gut);
  await expect(ladeBildHoch(datei(), 'T001')).resolves.toContain('/studio/T001/');
  expect(aufrufe[0].url).toBe('/api/proxy?action=bildSignatur');
  expect(aufrufe[0].init.headers.Authorization).toBe('Bearer tok');
  expect(JSON.parse(aufrufe[0].init.body).kundenId).toBe('T001');
  const fd = aufrufe[1].init.body as any;
  expect([fd.get('folder'), fd.get('signature'), fd.get('upload_preset')]).toEqual(['studio/T001', 'abc', null]);
});

test('abgelehnt oder fremdes Ziel: nichts hochladen', async () => {
  for (const antwort of [{ success: false }, { success: true, upload: { url: 'https://boese.example', felder: {} } }]) {
    const aufrufe = attrappe(antwort);
    await expect(ladeBildHoch(datei(), 'T001')).rejects.toThrow('signatur');
    expect(aufrufe.length).toBe(1);
  }
});
