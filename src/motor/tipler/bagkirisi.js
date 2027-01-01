/* Temel bağ kirişi: TBDY 2018 16.8.5 */
import { ADET, EN } from '../../dil.js';
import { takim, malzeme, alan, n0, tr } from './ortak.js';
import { kenet } from '../malzeme.js';
import { gonyeliYol, etriyeYolu, cevir, dagit } from '../yol.js';
import { enAz, enCok, dayanim, bilgi, eksik } from '../bicim.js';

export const varsayilan = { b: 30, h: 50, ln: 340, ms: 130, pp: 5, nu: 3, na: 3, cb: 16, ce: 8, s: 15, Nk: 1750, SDS: '', zemin: '' };
export const alanlar = [
  ['Boyutlar', [{ k: 'b', ad: 'Genişlik', b: 'cm' }, { k: 'h', ad: 'Yükseklik', b: 'cm' }, { k: 'ln', ad: 'Temel yüzleri arası', b: 'cm' }, { k: 'ms', ad: 'Temel içinde boy (kolon yüzüne)', b: 'cm' }, { k: 'pp', ad: 'Net örtü', b: 'cm' }]],
  ['Donatı', [{ k: 'nu', ad: 'Üst çubuk', b: ADET }, { k: 'na', ad: 'Alt çubuk', b: ADET }, { k: 'cb', ad: 'Çap', t: 'cap' }, { k: 'ce', ad: 'Etriye çapı', t: 'cap', ince: true }, { k: 's', ad: 'Etriye aralığı', b: 'cm' }]],
  ['Tasarım etkileri', [{ k: 'Nk', ad: 'Bağlanan kolonların en büyük N’i', b: 'kN' }, { k: 'SDS', ad: 'SDS', b: '', yer: 'Deprem sayfasından' }, { k: 'zemin', ad: 'Zemin sınıfı', t: 'secim', s: [['', 'Deprem sayfasından'], ...['ZA', 'ZB', 'ZC', 'ZD', 'ZE', 'ZF'].map(z => [z, z])] }]]
];
export function uret(g, ayar) {
  const b = n0(g.b), h = n0(g.h), ln = n0(g.ln), ms = n0(g.ms), pp = n0(g.pp), c = n0(g.cb), ce = n0(g.ce), fe = ce / 10, lb = kenet(c, ayar), uz = Math.max(10, Math.min(ms - 5, Math.ceil(lb / 5) * 5)), T = [], nu = Math.max(2, n0(g.nu)), na = Math.max(2, n0(g.na));
  const Y = b / 2 - pp - fe - c / 20, ys = n => Array.from({ length: n }, (_, i) => -Y + 2 * Y * i / (n - 1)), za = pp + fe + c / 20, zu = h - za, a = ln + 2 * uz, X = [1, 0, 0];
  for (const [ad, n, z] of [['üst', nu, zu], ['alt', na, za]]) T.push(takim('boyuna', ad, c, 'DUZ', [a], [[gonyeliYol([-uz, 0, z - c / 20], X, [0, 0, 1], a, 0, 0, c, ayar)]], ys(n).map(y => [0, y, 0, 0])));
  const A = b - 2 * pp, B = h - 2 * pp, e = etriyeYolu(A, B, ce, ayar), d = s => cevir(e, (x, y, z) => [z, s * x, y]), xs = dagit(5, ln - 5, n0(g.s) || 20);
  T.push(takim('etriye', EN ? 'stirrup' : 'etriye', ce, 'ETR', [A, B], [[d(1)], [d(-1)]], xs.map((x, i) => [x, 0, h / 2, i % 2])));
  const cub = [...ys(nu).map(x => ({ x, y: zu - h / 2, cap: c, rol: 'boyuna' })), ...ys(na).map(x => ({ x, y: za - h / 2, cap: c, rol: 'boyuna' }))];
  return { takimlar: T, govde: [{ tip: 'kutu', x: 0, y: -b / 2, z: 0, dx: ln, dy: b, dz: h }, { tip: 'kutu', komsu: true, x: -ms, y: -b * 1.5, z: 0, dx: ms, dy: 3 * b, dz: h }, { tip: 'kutu', komsu: true, x: ln, y: -b * 1.5, z: 0, dx: ms, dy: 3 * b, dz: h }], beton: b * h * ln / 1e6, kalip: 2 * h * ln / 1e4, eksen: 'x', boy: ln, bolgeler: [{ ad: 'Etriye', bas: 5, son: ln - 5, s: n0(g.s) }], kesitler: [{ ad: 'Kesit', b, h, cubuk: cub, etriye: [{ a: A, b: B, x: 0, y: 0, cap: ce }], ciroz: [] }], ozet: { uz, lb, n: nu + na } };
}
export function denetle(g, ayar, u) {
  const o = u.ozet, m = malzeme(ayar), L = [], As = o.n * alan(n0(g.cb)), Ac = n0(g.b) * n0(g.h) * 100, r = 'TBDY 16.8.5';
  L.push(enAz('TBDY 7.2.5.1', 'Beton sınıfı', m.fck, 25, 'MPa'), enAz(r, 'Genişlik', n0(g.b), 30, 'cm'), enAz(r, 'Yükseklik', n0(g.h), 30, 'cm'), enAz(r, 'Boyuna donatı oranı', As / Ac * 100, 0.5, '%'), enAz(r, 'Etriye çapı', n0(g.ce), 8, 'mm'), enCok(r, 'Etriye aralığı', n0(g.s), 20, 'cm'));
  L.push(enAz('TS 500 9.5.1', 'Net beton örtüsü (zeminle temas)', n0(g.pp) * 10, 50, 'mm'), enAz('TS 500 9.1.2', 'Temel içinde kenetlenme', o.uz, o.lb, 'cm', { hesap: 'ℓb' }));
  const SDS = n0(g.SDS) || n0(ayar.SDS), Nb = 0.1 * SDS * n0(g.Nk);
  if ((g.zemin || ayar.zemin) === 'ZA') L.push(bilgi(r, 'Zemin ZA', 'Bağ kirişi yapılmayabilir'));
  if (Nb) L.push(dayanim(r, 'Eksenel çekme', Nb, As * m.fyd / 1e3, 'kN', { hesap: `Nb = 0,10·SDS·N = 0,10·${tr(SDS, 3)}·${tr(g.Nk, 0)}; çekmenin tamamı donatıyla` }), dayanim(r, 'Eksenel basınç', Nb, 0.9 * m.fcd * Ac / 1e3, 'kN', { hesap: 'TS 500 Denk. 7.7: 0,9·fcd·Ac' }));
  else L.push(eksik(r, 'Eksenel kuvvet', 'SDS ve kolon yükü girilince denetlenir'));
  return { liste: L, kapasite: { Nb, Nr: As * m.fyd / 1e3 } };
}
export const etiket = g => `${tr(g.b, 0)}×${tr(g.h, 0)} · ${n0(g.nu) + n0(g.na)}Ø${g.cb}`;
