/* Temel bağ kirişi: ACI 318-19 18.13.3, 18.13.4 */
import { malzeme, alan, n0, tr } from '../tipler/ortak.js';
import { enAz, enCok, dayanim, eksik } from '../bicim.js';
import { A, malzemeSat } from './ortak.js';

export function denetle(g, ayar, u) {
  const o = u.ozet, m = malzeme(ayar), L = [], As = o.n * alan(n0(g.cb)), b = n0(g.b), h = n0(g.h), Ac = b * h * 100, k = Math.min(b, h) * 10, r = A + '18.13.3', r4 = A + '18.13.4';
  malzemeSat(L, m, ayar, false);
  L.push(enAz(r, 'En küçük kesit boyutu', k, Math.min(n0(g.ln) * 10 / 20, 450), 'mm', { hesap: 'min(ℓn/20; 450) mm' }), enCok(r, 'Etriye aralığı', n0(g.s) * 10, Math.min(k / 2, 300), 'mm', { hesap: 'min(en küçük boyut/2; 300) mm' }), enAz(A + '25.7.2.2', 'Etriye çapı', n0(g.ce), 9.5, 'mm', { hesap: 'No. 10' }));
  L.push(enAz(A + '20.5.1.3.1', 'Net beton örtüsü (zeminle temas)', n0(g.pp) * 10, n0(g.ce) <= 16 ? 40 : 50, 'mm', { hesap: 'Kalıpta dökülüp zeminle temas eden beton', not: 'Doğrudan zemine dökülüyorsa 75 mm' }), enAz(A + '25.4.2', 'Temel içinde kenetlenme', o.uz, o.lb, 'cm', { hesap: 'ℓd' }));
  const SDS = n0(g.SDS) || n0(ayar.SDS), Nb = 0.1 * SDS * n0(g.Nk);
  if (Nb) L.push(dayanim(r4, 'Eksenel çekme', Nb, 0.9 * As * m.fyd / 1e3, 'kN', { hesap: `0,10·SDS·Pu = 0,10·${tr(SDS, 3)}·${tr(g.Nk, 0)}; φ = 0,9, çekmenin tamamı donatıyla` }), dayanim(r4, 'Eksenel basınç', Nb, 0.65 * 0.8 * (0.85 * m.fck * (Ac - As) + m.fyd * As) / 1e3, 'kN', { hesap: '22.4.2.1: φ·0,80·Po' }));
  else L.push(eksik(r4, 'Eksenel kuvvet', 'SDS ve kolon yükü girilince denetlenir'));
  return { liste: L, kapasite: { Nb, Nr: 0.9 * As * m.fyd / 1e3 } };
}
