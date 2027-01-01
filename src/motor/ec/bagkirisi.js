/* Temel bağ kirişi: EN 1998-1 5.8.2, EN 1998-5 5.4.1.2 */
import { malzeme, alan, n0, tr } from '../tipler/ortak.js';
import { enAz, enCok, dayanim, bilgi, uyari, eksik } from '../bicim.js';
import { E2, E8 } from './ortak.js';

export function denetle(g, ayar, u) {
  const o = u.ozet, m = malzeme(ayar), L = [], a1 = alan(n0(g.cb)), As = o.n * a1, b = n0(g.b), h = n0(g.h), Ac = b * h * 100, r = E8 + '5.8.2', r5 = 'EN 1998-5 5.4.1.2', d = h - n0(g.pp) - n0(g.ce) / 10 - n0(g.cb) / 20, ro = n => n * a1 / (b * d * 100) * 100;
  L.push(enAz(E2 + '3.1.2', 'Beton sınıfı', m.fck, 12, 'MPa'), enAz(r, 'Genişlik', b, 25, 'cm'), enAz(r, 'Yükseklik', h, 40, 'cm', { hesap: 'Üç kata kadar 0,40 m; bodrum hariç dört ve daha çok katta 0,50 m' }));
  if (h >= 40 && h < 50) L.push(uyari(r, 'Kat sayısı', 'Bodrum hariç dört ve daha çok katlı binada yükseklik en az 50 cm olmalı'));
  L.push(enAz(r, 'Üst donatı oranı', ro(Math.max(2, n0(g.nu))), 0.4, '%', { hesap: 'As/(b·d)' }), enAz(r, 'Alt donatı oranı', ro(Math.max(2, n0(g.na))), 0.4, '%', { hesap: 'As/(b·d)' }), enCok(E2 + '9.2.2(6)', 'Etriye aralığı', n0(g.s) * 10, 7.5 * d, 'mm', { hesap: '0,75d' }), enAz(E2 + '9.2.2(5)', 'Etriye oranı', 2 * alan(n0(g.ce)) / (b * 10 * n0(g.s) * 10) * 100, 8 * Math.sqrt(m.fck) / m.fywk, '%', { hesap: '0,08·√fck/fyk' }));
  L.push(enAz(E2 + '4.4.1.3(4)', 'Net beton örtüsü (zeminle temas)', n0(g.pp) * 10, 40, 'mm', { hesap: 'Grobeton üstüne döküm', not: 'Doğrudan zemine dökülüyorsa 75 mm' }), enAz(E2 + '8.4.4', 'Temel içinde kenetlenme', o.uz, o.lb, 'cm', { hesap: 'ℓbd' }));
  const z = String(g.zemin || ayar.zemin || '').replace('Z', ''), k = ({ B: 0.3, C: 0.4, D: 0.6, E: 0.6 })[z], aS = n0(g.SDS) || n0(ayar.agS), Nb = k && aS ? k * aS * n0(g.Nk) : 0;
  if (z === 'A') L.push(bilgi(r5, 'Zemin A', 'Bu zeminde bağ kirişi zorunlu değil'));
  else if (Nb) L.push(dayanim(r5, 'Eksenel çekme', Nb, As * m.fyd / 1e3, 'kN', { hesap: `±${tr(k, 1)}·α·S·NEd = ${tr(k, 1)}·${tr(aS, 3)}·${tr(g.Nk, 0)}; zemin ${z}, NEd bağlanan elemanların ortalaması${z === 'E' ? '; E için D değeri alındı' : ''}` }), dayanim(r5, 'Eksenel basınç', Nb, (m.fcd * (Ac - As) + m.fyd * As) / 1e3, 'kN', { hesap: 'fcd·(Ac − As) + fyd·As; burkulma zeminle tutulu kabul edildi' }));
  else L.push(eksik(r5, 'Eksenel kuvvet', 'α·S, zemin sınıfı ve kolon yükü girilince denetlenir'));
  return { liste: L, kapasite: { Nb, Nr: As * m.fyd / 1e3 } };
}
