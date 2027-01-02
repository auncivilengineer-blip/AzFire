/* Binanın iş parçacığı: üç boyutlu çözüm ve eleman elemanına donatı önerisi */
import { binaCoz } from '../motor/tasiyici/analiz.js';
import { oner } from '../motor/oner.js';
import { onerOz } from './binaOner.js';
import { ORNEK_BINA } from '../motor/ornekBina.js';
let D = null;
onmessage = async e => {
  const { no, tur } = e.data, yaz = m => postMessage({ no, ...m }); yaz({ ses: 1 });
  try {
    if (tur === 'coz') { const s = binaCoz(e.data.D, { ilerle: ad => yaz({ ad }) }); yaz({ s }); }
    else if (tur === 'ornek') yaz({ s: ORNEK_BINA.map(o => o.hesap()) });
    else if (tur === 'veri') D = e.data.D;
    else if (tur === 'oner') yaz({ i: e.data.i, s: onerOz(await oner(D.elemanlar.find(x => x.id === e.data.id), D.ayar, D.elemanlar, e.data.o)) });
  } catch (h) { yaz({ i: e.data.i, hata: String(h && h.message || h) }); }
};
