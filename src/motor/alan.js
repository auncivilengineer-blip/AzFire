/* Form alanlarının ve ilk değerlerin yönetmeliğe göre değişen yanları. Temel tanım tipler/*.js içinde, TBDY 2018 + TS 500 içindir.
   null: bu yönetmelikte o alan hesapta kullanılmaz, gösterilmez. */
import { kod } from './kural.js';

const TUR = ['tur', 'Denetim', '', [['', 'Hepsi'], ['zemin', 'Yalnız zemin'], ['kesit', 'Yalnız beton']]];
const perdeA = { tutulu: null, tamam: null, k714: null, VD: null, VDx: null, VDy: null, kritik: { ad: 'Kritik kesit bölgesinde (taban)' }, Ndm: { ad: 'Pu, depremli en büyük' } };
const perdeE = { ...perdeA, kritik: { ad: 'Kritik bölgede (hcr)' }, Ndm: { ad: 'NEd, depremli en büyük' } };
const DU = { k: 'du', ad: 'Tasarım yerdeğiştirmesi δu/hwcs', b: '%', yer: '0,5', ip: 'Duvar tepesinde, kritik kesitten ölçülür; uç bölgesi buna göre denetlenir (18.10.6.2)', kosul: (g, a) => a.suneklik === 'yuksek' };
const tmA = { qt: { ad: 'Zemin dayanımı', ip: 'Yük katsayılı birleşimle φqn (ASCE 7, 12.13.5), hizmet yüküyle qa' }, tan: { ip: 'Zemin raporundaki sürtünme katsayısı' }, yukler: { ekSutun: [TUR], ip: 'Zemini hizmet yüküyle denetliyorsanız o birleşimi “Yalnız zemin”, yük katsayılıları “Yalnız beton” seçin.' } };
const ORY = { ort: null }; // ACI 318 çatlak genişliğini ortama göre sınırlamaz
const ALAN = {
  aci: {
    doseme: ORY, balkon: ORY, merdiven: ORY, asmolen: ORY,
    kolon: { Ndm: { ad: 'Pu, depremli en büyük' }, Rm: { ad: 'Sürekli yük oranı βdns', ip: '6.6.4.4.4' }, VDb: { ad: 'Kesme üst sınırı, b yönü', ip: a => a.suneklik === 'yuksek' ? 'Yalnız kirişlerin Mpr’leriyle sınırlanan V (18.7.6.1.1); Ω0·E burada kullanılamaz. Boşsa kolonun kendi Mpr’si' : 'Ω0·E alınarak bulunan V (18.4.3.1, 18.3.3); boşsa kolonun kendi Mn’si' }, VDh: { ad: 'Kesme üst sınırı, h yönü' } },
    kiris: { ...ORY, pd: { ad: 'Düşey yük 1,2D + L + Ev', ip: 'Düşey yük kesmesi bu yükten bulunur' }, VD: { ad: 'E iki kat alınarak bulunan V', ip: '18.4.2.3(b)', kosul: (g, a) => a.suneklik === 'sinirli' }, Vd: { ad: 'Çözümlemedeki Vu' }, Nd: { ad: 'Eksenel basınç Nu' } },
    perde: perdeA, kperde: perdeA, temel: tmA,
    radye: { qt: { ad: 'Zemin dayanımı', ip: 'qo ile aynı düzeyde: yük katsayılıysa φqn, hizmet yüküyle qa' }, kolonlar: { ad: 'Zımbalama denetlenecek kolonlar' } },
    bagkirisi: { zemin: null }, dugum: { Vkol: { ad: 'Kolon kesmesi Vcol' } },
    kkonsol: { Vd: { ad: 'Düşey yük Vu' }, Hd: { ad: 'Yatay çekme Nuc', ip: 'Yük katsayılı. Boşsa 16.2.2.3’teki en küçük değer alınır' }, onlem: null },
    kazikli: { Qks: { ip: 'Tek kazık, son değer' }, Qku: { ip: 'Tek kazık, son değer' }, qb: { ip: 'Son değer, kazık ucunda' }, Qty: { ad: 'Tek kazığın izin verilen yatay yükü', ip: 'Hizmet yüküyle; grup etkisi işlenmiş olmalı' }, yukler: { ekSutun: [TUR], ip: 'Zemin hizmet yüküyle (D+L, D+0,7E), beton yük katsayılı birleşimle denetlenir: her satırın neyi denetleyeceğini Denetim sütunundan seçin' } },
    istinat: { ...ORY, qt: { ad: 'İzin verilen zemin basıncı qa', ip: 'Hizmet yüküyle karşılaştırılır (IBC 1806.1)' }, tan: { ip: 'Zemin raporundan ya da IBC Tablo 1806.2’den' }, fb: { ip: 'Öndeki zeminin pasif itkisi ve toptan göçme için' }, cb: { ip: 'Toptan göçmede kullanılır; bilinmiyorsa 0 yazın' }, FSg: { yer: '1,5', ip: 'Statik durum için. IBC sayı vermez; uygulamada çoğu kez 1,5 aranır' } }
  },
  ec: {
    kolon: { Ndm: { ad: 'NEd, depremli en büyük' }, Rm: null, VDb: { ad: 'Kesme üst sınırı, b yönü', ip: 'Kiriş mafsallarıyla sınırlanan kapasite kesmesi (5.4.2.3); boşsa kolonun kendi MRc’si' }, VDh: { ad: 'Kesme üst sınırı, h yönü' } },
    kiris: { pd: { ad: 'Düşey yük G + ψ2·Q', ip: 'Düşey yük kesmesi bu yükten bulunur' }, VD: null, Vd: { ad: 'Çözümlemedeki VEd' }, Nd: { ad: 'Eksenel basınç NEd' } },
    perde: perdeE, kperde: perdeE,
    temel: { qt: { ad: 'Tasarım taşıma gücü Rd/A′', ip: 'EN 1997-1; etkili alan A′ için' }, tan: { ip: 'Yerinde dökme betonda δ = φ′cv (EN 1997-1, 6.5.3)' }, yukler: { ekSutun: [TUR], ip: 'Zemin ve beton için ayrı birleşim kullanıyorsanız (EN 1997-1, DA1) Denetim sütunundan seçin.' } },
    radye: { qt: { ad: 'Tasarım taşıma gücü Rd/A′', ip: 'EN 1997-1' }, kolonlar: { ad: 'Zımbalama denetlenecek kolonlar' } },
    kkonsol: { Vd: { ad: 'Düşey yük FEd' }, Hd: { ad: 'Yatay çekme HEd' }, onlem: null, mu: null },
    kazikli: { yukler: { ekSutun: [TUR], ip: 'Başlık ve dolgu ağırlığı G katsayısıyla çarpılıp eklenir. DA1’de zemin iki satırla denetlenir: katsayısı 1’den büyük satır R1, 1,0G+1,3Q satırı R4 ile' } },
    istinat: { qt: { ad: 'Tasarım taşıma gücü Rd/A′', ip: 'EN 1997-1; etkili alan A′ için' }, tan: { ad: 'tan δk', ip: 'Yerinde dökme betonda δ = φ′cv (EN 1997-1, 6.5.3); kısmi katsayı program tarafından uygulanır' } },
    bagkirisi: { SDS: { ad: 'α·S (ag·S/g)' }, zemin: { s: [['', 'Deprem sayfasından'], ...['A', 'B', 'C', 'D', 'E'].map(z => [z, z])] } }, dugum: { Vkol: { ad: 'Kolon kesmesi VC' } }
  }
};
const SE = [['kirik', { k: 'fi', ad: 'Sünme katsayısı φ(∞,t0)', b: '', yer: '2,5', ip: 'EN 1992-1-1 3.1.4' }], ['kirik', { k: 'ecs', ad: 'Rötre birim kısalması εcs', b: '‰', yer: '0,4', ip: 'EN 1992-1-1 3.1.4(6)' }]];
/* [hangi alandan sonra, alan] */
const EK = {
  aci: { kkonsol: [['Hd', { k: 'Vs', ad: 'Düşey yükün kalıcı kısmı', b: 'kN', ip: 'Katsayısız. Yatay çekmenin en küçük değeri bundan bulunur (16.2.2.3)' }]], perde: [['Md', DU]], kperde: [['Mdy', DU]] },
  ec: { kiris: SE, doseme: SE, balkon: SE, merdiven: SE, asmolen: SE, kolon: [['m12', { k: 'fef', ad: 'Etkili sünme oranı φef', b: '', ip: '5.8.4' }], ['Ndm', { k: 'gucluK', ad: 'Güçlü kolon koşulu sağlanıyor', t: 'anahtar', ip: 'DCH: taban dışındaki kritik bölgelerde daha az sargı istenir', kosul: (g, a) => a.suneklik === 'yuksek' }]] }
};

const coz = (f, o, g, ayar, elemanlar) => {
  if (o === null) return null; const kos = o && o.kosul || f.kosul; if (kos && !kos(g, ayar)) return null;
  const r = { ...f, ...o }; if (typeof r.s === 'function') { r.uzun = true; r.s = r.s({ elemanlar: elemanlar || [], ayar }); } if (r.ekSutun) r.sutun = [...r.sutun, ...r.ekSutun]; if (typeof r.ip === 'function') r.ip = r.ip(ayar); return r;
};
/* Elemanın bu yönetmelikte ve bu ölçülerle görünen alanları: [[grup, [alan…]]…] */
export function alanlar(el, mod, ayar, elemanlar) {
  const k = kod(ayar), A = (ALAN[k] || {})[el.tip] || {}, X = (EK[k] || {})[el.tip] || [];
  return mod.alanlar.map(([ad, l]) => [ad, l.flatMap(f => [f, ...X.filter(x => x[0] === f.k).map(x => x[1])]).map(f => coz(f, A[f.k], el.g, ayar, elemanlar)).filter(Boolean)]).filter(x => x[1].length);
}
/* Kuvvet tablosu aktarımı gibi yerlerde tek alan */
export const alanBul = (el, mod, k, ayar, elemanlar) => alanlar(el, mod, ayar, elemanlar).flatMap(x => x[1]).find(f => f.k === k);

/* Yeni eklenen elemanın ilk ölçüleri: TBDY değerlerinden farklı olanlar */
const KY = [{ ad: '1,2D+1,6L', N: 2350, Mb: 40, Mh: 55, Vb: 25, Vh: 32, E: false }, { ad: '1,2D+L+E(x)', N: 2500, Mb: 215, Mh: 60, Vb: 95, Vh: 40, E: true }, { ad: '1,2D+L+E(y)', N: 2600, Mb: 70, Mh: 235, Vb: 45, Vh: 105, E: true }, { ad: '0,9D−E(y)', N: 1150, Mb: 60, Mh: 220, Vb: 40, Vh: 100, E: true }];
const yeniAd = (l, a) => l.map((y, i) => ({ ...y, ad: a[i] })), EA = ['1,35G+1,5Q', 'G+0,3Q+E(x)', 'G+0,3Q+E(y)', 'G−E(y)'];
const PY = [{ N: 3400, M: 4000, V: 480, E: true }, { N: 1500, M: 3700, V: 460, E: true }], PK = [{ N: 4800, Mx: 6800, My: 900, Vx: 540, Vy: 120, E: true }, { N: 4800, Mx: 1900, My: 3100, Vx: 160, Vy: 330, E: true }, { N: 2400, Mx: 6500, My: 800, Vx: 530, Vy: 120, E: true }, { N: 2400, Mx: 1800, My: 2900, Vx: 160, Vy: 320, E: true }];
const TY = [{ N: 1750, Mx: 25, My: 20, Vx: 15, Vy: 12, kg: 1.2, tur: '' }, { N: 1450, Mx: 165, My: 40, Vx: 85, Vy: 25, kg: 1.2, tur: '' }, { N: 780, Mx: 160, My: 35, Vx: 80, Vy: 22, kg: 0.9, tur: '' }], ET = [1.35, 1, 1];
const olcek = (l, k) => l.map(y => Object.fromEntries(Object.entries(y).map(([a, v]) => [a, typeof v === 'number' ? Math.round(v * k / 10) * 10 : v])));
const VARS = {
  aci: s => ({
    kolon: { pp: 5, so: s === 'yuksek' ? 12 : 15, yukler: KY, ...(s === 'yuksek' && { pp: 5.2, ce: 12, sc: 9, sj: 9 }) },
    kiris: { pp: 4, ce: 10, kol: s === 'yuksek' ? '4' : '2', na: 4, nu: 4, nis: 2, nid: 2, ...(s === 'yuksek' && { so: 10 }) },
    perde: { bw: 30, lu: 60, nu: 14, cuc: 5, ce: 10, se: 7.5, pp: 4, cd: 12, sd: 20, sy: 15, ekTip: 'manson', du: s === 'yuksek' ? 1 : '', cm2: 18, yukler: yeniAd(PY, ['1,2D+L+E', '0,9D+E']) },
    kperde: { Lg: 300, bg: 30, bk: 30, lu: 60, nu: 12, cuc: 4, ce: 10, se: 7.5, pp: 4, cd: 12, sd: 20, sy: 15, ekTip: 'manson', du: s === 'yuksek' ? 1 : '', cm2: 18, yukler: olcek(yeniAd(PK, ['1,2D+L+Ex', '1,2D+L+Ey', '0,9D+Ex', '0,9D+Ey']), 0.85) },
    kkonsol: { pp: 4, n1: 7 }, balkon: { pp: 4, h: 17, hic: 17, su: 10, sd: 15 }, merdiven: { h: 19, hs: 19, sd: 12.5 }, doseme: { say: 17 }, temel: { pp: 7.5, yukler: yeniAd(TY, ['1,2D+1,6L', '1,2D+L+E(x)', '0,9D−E(x)']) },
    radye: { pp: 7.5, h: 70, Vd: 200 }, bagkirisi: { ce: 10, pp: 7.5 }, istinat: { pt: 7.5, ch: 12, sh: 25 },
    kazikli: { gm: 8, pt: 10, cax: 22, cay: 22, cp: 18, cs: 12, ss: 8, Ls: 195, yukler: [{ ad: 'D+L', N: 2700, Mx: 40, My: 35, Vx: 20, Vy: 15, kg: 1, tur: 'zemin' }, { ad: 'D+0,7E(x)', N: 2300, Mx: 320, My: 90, Vx: 150, Vy: 45, kg: 1, tur: 'zemin' }, { ad: '1,2D+1,6L', N: 3700, Mx: 60, My: 50, Vx: 30, Vy: 25, kg: 1.2, tur: 'kesit' }, { ad: '1,2D+L+E(x)', N: 3200, Mx: 450, My: 130, Vx: 220, Vy: 65, kg: 1.2, tur: 'kesit' }, { ad: '0,9D−E(x)', N: 1900, Mx: 440, My: 120, Vx: 210, Vy: 60, kg: 0.9, tur: 'kesit' }] }
  }),
  ec: s => ({
    kolon: { pp: 3.5, yukler: yeniAd(KY, EA), ...(s === 'yuksek' ? { pp: 4, ce: 12, sc: 7, sj: 6 } : { sc: 8, sj: 8 }) },
    kiris: { pp: 3.5, ui: 140, ...(s === 'yuksek' && { sc: 8, ca: 14, na: 5, cu: 14, nu: 4, ci: 14 }) },
    perde: { bw: 30, lu: 90, nu: 14, cuc: 5, pp: 3, se: 7.5, cy: 12, sy: 20, Ndm: 3600, yukler: yeniAd(PY, ['G+0,3Q+E', 'G+E']), ...(s === 'yuksek' && { bw: 25, lu: 60, nu: 12, cuc: 4, se: 5, pp: 3.5, sy: 15, Ndm: 1350, yukler: [{ ad: 'G+0,3Q+E', N: 1350, M: 2100, V: 230, E: true }, { ad: 'G+E', N: 800, M: 2000, V: 220, E: true }] }) },
    kperde: { bg: 30, bk: 30, lu: 75, nu: 12, cuc: 4, pp: 3, se: 7.5, yukler: yeniAd(PK, ['G+0,3Q+Ex', 'G+0,3Q+Ey', 'G+Ex', 'G+Ey']), ...(s === 'yuksek' && { sekil: 'kutu', Lg: 300, bg: 25, bk: 25, nek: 4, cu: 14, pp: 3.5, se: 5, cd: 12, sd: 15, sy: 12, Ndm: 1060, yukler: olcek(yeniAd(PK, ['G+0,3Q+Ex', 'G+0,3Q+Ey', 'G+Ex', 'G+Ey']), 0.22) }) },
    doseme: { pp: 2.5 }, balkon: { pp: 3.5, h: 16, hic: 16, su: 10 }, merdiven: { pp: 2.5, h: 16, hs: 16 }, temel: { yukler: yeniAd(TY, ['1,35G+1,5Q', 'G+0,3Q+E(x)', 'G−E(x)']).map((y, i) => ({ ...y, kg: ET[i] })) }, radye: { h: 70, Vd: 200 },
    kazikli: { yukler: [{ ad: '1,35G+1,5Q', N: 4000, Mx: 60, My: 50, Vx: 30, Vy: 25, kg: 1.35, tur: '' }, { ad: 'G+1,3Q', N: 3050, Mx: 45, My: 40, Vx: 25, Vy: 20, kg: 1, tur: 'zemin' }, { ad: 'G+0,3Q+E(x)', N: 3000, Mx: 450, My: 130, Vx: 220, Vy: 65, kg: 1, tur: '' }, { ad: 'G−E(x)', N: 2100, Mx: 440, My: 120, Vx: 210, Vy: 60, kg: 1, tur: '' }] }
  })
};
export const kodVars = (tip, ayar) => { const f = VARS[kod(ayar)]; return f ? f(ayar.suneklik)[tip] || {} : {}; };
