import React from 'react';
import ReactDOM from 'react-dom';
import BildUploadButton from './BildUploadButton';

jest.mock('../i18n/LanguageContext', () => ({ useLanguage: () => ({ t: (_: string, s: string) => s }) }));
jest.mock('../utils/bildUpload', () => ({ ladeBildHoch: () => Promise.resolve('https://bild') }));

// Echtes Browser-Ereignis: nur so verhält sich React wie in der App.
it('leert das Dateifeld nach dem Upload ohne Fehler', async () => {
  const fehler: unknown[] = [];
  const merken = (grund: unknown) => fehler.push(grund);
  process.on('unhandledRejection', merken);
  const hochgeladen = jest.fn();
  const d = document.createElement('div');
  document.body.appendChild(d);
  ReactDOM.render(<BildUploadButton onUploaded={hochgeladen} themaFarbe="#000" kundenId="T001" />, d);
  const feld = d.querySelector('input') as HTMLInputElement;
  const gesetzt = jest.fn();
  Object.defineProperty(feld, 'files', { value: [new File(['x'], 'a.png', { type: 'image/png' })] });
  Object.defineProperty(feld, 'value', { set: gesetzt, get: () => '' });
  feld.dispatchEvent(new Event('change', { bubbles: true }));
  await new Promise((fertig) => setTimeout(fertig, 30));
  process.removeListener('unhandledRejection', merken);
  expect(hochgeladen).toHaveBeenCalledWith('https://bild');
  expect(gesetzt).toHaveBeenCalledWith('');
  expect(fehler).toEqual([]);
  ReactDOM.unmountComponentAtNode(d);
  d.remove();
});
