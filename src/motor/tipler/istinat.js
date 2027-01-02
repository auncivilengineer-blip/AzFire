/* Konsol istinat duvarı, 1 m şerit.
     TBDY 2018 16.8, 16.12, 16.13; TS 500 6.2.6, 7, 8.1.3, 9.1, 10.3, 11.2
     IBC 1807.2; ASCE 7-16 2.3, 2.4; ACI 318-19 7, 13.3.6, 20.5, 25.4, 25.5
     EN 1997-1 2.4.7, 6.5, 6.6, 9.6, 11.5, Ek A ve D; EN 1998-5 4.1.3, 7.3, Ek E; EN 1992-1-1 6, 7.3, 8, 9.3
   x: ön ampatmanın ucundan (0) arkaya; y: duvar boyunca; z = 0: temelin altı. Ölçüler cm; itki ve denge zemin.js'te, toptan göçme toptan.js'te, oturma oturma.js'te m ve kN. */
import { takim, prizma, n0, tr, yuvUst, ucGonye } from './ortak.js';
import { gonyeliYol, yuvarlat, yolBoyu, dagit } from '../yol.js';
import { enAz, enCok, dayanim, sart, bilgi, uyari, eksik } from '../bicim.js';
import { asM } from './plak.js';
import { kod } from '../kural.js';
import { bindirme } from '../malzeme.js';
import { serit } from '../serit.js';
import { GW, agirliklar, duvarDenge, govdeEtki, onEtki, arkaEtki, kAktif, kPasif, depremAcisi, tasimaGucu, tanB, ucSu } from '../zemin.js';
import { toptan, tabakalar, kesit, beton } from '../toptan.js';
import { duvarOturma } from '../oturma.js';
import { A } from '../aci/ortak.js';
import { E2, cnom } from '../ec/ortak.js';
import { ortamAlan } from '../catlak.js';

export const varsayilan = {
  Hs: 400, tu: 25, ta: 45, yuz: 'on', h: 45, on: 80, arka: 235, L: 600, pp: 5, pt: 5, ort: 'nem', dis: false, dk: 40, dg: 40, dyer: 'govde',
  gz: 18, fi: 32, beta: 0, del: 0, q: 10, dren: true, hwa: '', hwo: 0, gd: 20, gec: 'az', tan: 0.55, gb: 18, fb: 30, cb: 0, Df: 100, ona: true, hy: 50, tas: 'rapor', qt: 250, dw: '',
  kt: false, kat: [{ ad: 'Orta sıkı kum', t: 3, g: 18, fi: 32, c: 0, cu: '', Es: 35, cr: '' }, { ad: 'Katı kil', t: 6, g: 19, fi: 24, c: 8, cu: 80, Es: 15, cr: '' }], cuz: '', Es: 35, zk: '', bo: 0, bh: '', yd: true, otl: 50, FSg: '',
  r: '2', re: '1', kh: '', g9: true, psi: '', yak: 'da1', FSs: '',
  cv: 16, sv: 12.5, ek: 'filiz', lb: '', cf: 10, sf: 20, ch: 10, sh: 20, cax: 16, sax: 15, cay: 14, say: 20, cux: 16, sux: 12.5, cuy: 14, suy: 20, gon: 26, cd: 12, sd: 20
};
// Sonradan eklenen zemin bilgileri: eski dosyada yoksa örnek değer değil, boş gelir
export const sonradan = { Es: '', kat: [] };
const tr_ = (g, a) => kod(a) === 'tr', ac_ = (g, a) => kod(a) === 'aci', ec_ = (g, a) => kod(a) === 'ec', zm = (g, a) => kod(a) !== 'aci' && g.tas === 'hesap';
export const alanlar = [
  ['Boyutlar', [
    { k: 'Hs', ad: 'Gövde yüksekliği', b: 'cm', ip: 'Temelin üstünden duvarın tepesine' }, { k: 'tu', ad: 'Gövde kalınlığı, tepede', b: 'cm' }, { k: 'ta', ad: 'Gövde kalınlığı, dipte', b: 'cm' },
    { k: 'yuz', ad: 'Eğik yüz', t: 'secim', s: [['on', 'Ön (açık) yüz'], ['arka', 'Arka (toprak) yüzü']], ip: 'Tepe ve dip kalınlığı eşitse iki yüz de düşeydir', kosul: g => n0(g.ta) > n0(g.tu) },
    { k: 'h', ad: 'Temel kalınlığı', b: 'cm' }, { k: 'on', ad: 'Ön ampatman', b: 'cm', ip: 'Gövdenin ön yüzünden öne doğru' }, { k: 'arka', ad: 'Arka ampatman', b: 'cm', ip: 'Gövdenin arka yüzünden dolgunun altına doğru' },
    { k: 'L', ad: 'Duvarın boyu', b: 'cm', ip: 'İki derz arasındaki parça. Hesap 1 m için yapılır, metraj bu boy için çıkar' },
    { k: 'pp', ad: 'Net örtü, kalıplı yüzler', b: 'cm' }, { k: 'pt', ad: 'Net örtü, temel altı', b: 'cm' }, ortamAlan
  ]],
  ['Temel dişi', [
    { k: 'dis', ad: 'Temelin altında diş var', t: 'anahtar', ip: 'Kaymaya karşı önündeki zeminin pasif direncini artırır' }, { k: 'dk', ad: 'Diş derinliği', b: 'cm', kosul: g => g.dis }, { k: 'dg', ad: 'Diş genişliği', b: 'cm', kosul: g => g.dis },
    { k: 'dyer', ad: 'Dişin yeri', t: 'secim', s: [['govde', 'Gövdenin altında'], ['topuk', 'Arka uçta']], kosul: g => g.dis }
  ]],
  ['Arka dolgu', [
    { k: 'gz', ad: 'Dolgu birim ağırlığı', b: 'kN/m³' }, { k: 'fi', ad: 'İçsel sürtünme açısı φ′', b: '°', ip: 'Arka dolgunun; kohezyon güvenli tarafta kalmak için sayılmaz' }, { k: 'beta', ad: 'Dolgu yüzeyinin eğimi β', b: '°', ip: 'Yatayla açısı; φ′den küçük olmalı' },
    { k: 'del', ad: 'İtkinin eğimi δ', b: '°', ip: 'Arka ampatmanın ucundaki düşey düzlemde, yatayla. 0 güvenli taraftadır; en çok ⅔φ′ ve eğimli dolguda β' }, { k: 'q', ad: 'Dolgu üstünde ek yük', b: 'kN/m²', ip: 'Yol, depolama, yapı. Yoksa 0 yazın' },
    { k: 'dren', ad: 'Arkada drenaj var, su birikmiyor', t: 'anahtar', uzun: true, ip: 'Kapatırsanız duvar su basıncıyla da çözülür' },
    { k: 'hwa', ad: 'Arkadaki su düzeyi', b: 'cm', yer: 'girin', ip: 'Temelin altından; en yüksek düzey', kosul: g => !g.dren }, { k: 'hwo', ad: 'Öndeki su düzeyi', b: 'cm', ip: 'Temelin altından; en düşük düzey. Su yoksa 0', kosul: g => !g.dren }, { k: 'gd', ad: 'Dolgunun doygun birim ağırlığı', b: 'kN/m³', kosul: g => !g.dren },
    { k: 'gec', ad: 'Dolgunun geçirimliliği', t: 'secim', s: [['az', 'Az: k < 5·10⁻⁴ m/s'], ['cok', 'Çok: k ≥ 5·10⁻⁴ m/s']], ip: 'Depremde az geçirimli dolguda su zeminle birlikte hareket eder, çok geçirimlide duvara ayrıca basınç yapar', kosul: g => !g.dren }
  ]],
  ['Temel zemini', [
    { k: 'tan', ad: 'tan δ', b: '', ip: 'Temel tabanı ile zemin arasındaki sürtünme katsayısı' },
    { k: 'tas', ad: 'Taşıma gücü', t: 'secim', s: [['rapor', 'Zemin raporundan'], ['hesap', 'φ′ ve c′ ile hesapla']], kosul: (g, a) => kod(a) !== 'aci' }, { k: 'qt', ad: 'Tasarım dayanımı qt', b: 'kPa', ip: 'Zemin raporundaki qk / 1,4 (Tablo 16.2)', kosul: (g, a) => !zm(g, a) },
    { k: 'fb', ad: 'Temel zemini φ′', b: '°', ip: 'Pasif itki, taşıma gücü ve toptan göçme için' }, { k: 'cb', ad: 'Temel zemini c′', b: 'kPa', ip: 'Taşıma gücü ve toptan göçmede kullanılır; bilinmiyorsa 0 yazın' }, { k: 'gb', ad: 'Temel zemini birim ağırlığı', b: 'kN/m³' }, { k: 'dw', ad: 'Yeraltı suyu derinliği', b: 'cm', yer: 'yok', ip: 'Temelin altından aşağıya. Su yoksa boş bırakın', kosul: g => g.dren },
    { k: 'ona', ad: 'Öndeki dolguyu hesaba kat', t: 'anahtar', ip: 'Ağırlığı ve pasif itkisi sayılır. İleride kazılabilecekse kapatın' }, { k: 'Df', ad: 'Ön dolgunun yüksekliği', b: 'cm', ip: 'Temelin altından', kosul: g => g.ona }, { k: 'hy', ad: 'Pasif itkide sayılmayan derinlik', b: 'cm', ip: 'Ön dolgunun üstünden; don, kazı ve örselenme payı. Bu kalınlık yokmuş gibi hesaplanır', kosul: g => g.ona }
  ]],
  ['Toptan göçme ve oturma', [
    { k: 'kt', ad: 'Temelin altında birden çok tabaka var', t: 'anahtar', uzun: true, ip: 'Kapalıyken temel zemini tek tabaka sayılır' },
    { k: 'kat', t: 'yuk', ad: 'Temelin altındaki tabakalar (yukarıdan aşağı)', yeni: 'Tabaka', ip: 'Toptan göçme ve oturma hesabında kullanılır; son tabaka aşağı doğru sürer. cu: kilin drenajsız dayanımı, kumda boş bırakın. Es: yanal genişlemesi önlenmiş sıkışma modülü (1/mv). Cc/(1+e₀) yazılırsa oturma Es yerine ondan, kil normal yüklenmiş sayılarak bulunur.', sutun: [['ad', 'Tabaka'], ['t', 'Kalınlık', 'm'], ['g', 'γ', 'kN/m³'], ['fi', 'φ′', '°'], ['c', 'c′', 'kPa'], ['cu', 'cu', 'kPa'], ['Es', 'Es', 'MPa'], ['cr', 'Cc/(1+e₀)']], kosul: g => g.kt },
    { k: 'cuz', ad: 'Drenajsız dayanım cu', b: 'kPa', yer: 'yok', ip: 'Temel zemini kil ise; toptan göçme kısa süreli durum ve deprem için ayrıca bununla hesaplanır', kosul: g => !g.kt }, { k: 'Es', ad: 'Sıkışma modülü Es', b: 'MPa', yer: 'girin', ip: 'Yanal genişlemesi önlenmiş (ödometrik) modül, 1/mv; zemin raporundan', kosul: g => !g.kt },
    { k: 'zk', ad: 'Sıkışan zeminin kalınlığı', b: 'cm', yer: 'otomatik', ip: 'Temelin altından sağlam tabakaya. Boşsa gerilme artışı ilk gerilmenin %20’sine inene kadar' }, { k: 'otl', ad: 'İzin verilen oturma', b: 'mm', ip: '50 mm, EN 1997-1 Ek H’de ayrık temelli yapılar için verilen sınırdır; öteki yönetmelikler sayı vermez' },
    { k: 'yd', ad: 'Arka dolgu yeni yapılıyor', t: 'anahtar', uzun: true, ip: 'Dolgunun ağırlığı temelin altındaki zemini de oturtur. Duvar kazı tutuyorsa kapatın' },
    { k: 'bo', ad: 'Öndeki şevin eğimi', b: '°', ip: 'Duvarın önünde zemin iniyorsa; düzse 0. Şev varsa pasif itki sayılmaz' }, { k: 'bh', ad: 'Öndeki şevin yüksekliği', b: 'cm', yer: 'sürekli', kosul: g => n0(g.bo) > 0 },
    { k: 'FSg', ad: 'İstenen toptan göçme güvenliği', b: '', yer: '1,10', ip: 'Statik durum için. Zemin raporu ya da idare daha büyüğünü (çoğu kez 1,3–1,5) istiyorsa yazın', kosul: (g, a) => kod(a) !== 'ec' }
  ]],
  ['Deprem', [
    { k: 'r', ad: 'r katsayısı', t: 'secim', s: [['2', '2,0: 120·SDS mm ötelenebilir'], ['1.5', '1,5: 80·SDS mm ötelenebilir'], ['1', '1,0: ötelenmesine izin yok']], uzun: true, ip: 'TBDY Tablo 16.7. SDS Deprem sayfasından gelir', kosul: tr_ },
    { k: 'g9', ad: '0,9G birleşimini de denetle', t: 'anahtar', kosul: tr_ },
    { k: 'kh', ad: 'Yatay deprem katsayısı kh', b: '', yer: 'yok', ip: 'Zemin raporundan; izin verilen ötelenmeye göre çoğu kez SDS/2,5’in yarısı', kosul: ac_ },
    { k: 're', ad: 'r katsayısı', b: '', ip: 'EN 1998-5 Tablo 7.1: 300·α·S mm ötelenebilen duvarda 2, 200·α·S mm için 1,5, ötelenmeyen duvarda 1', kosul: ec_ }, { k: 'psi', ad: 'Ek yükün ψ2 katsayısı', b: '', yer: '0,3', kosul: ec_ }
  ]],
  ['Güvenlik', [
    { k: 'FSs', ad: 'İstenen toplam güvenlik katsayısı, statik', b: '', yer: 'yok', ip: 'Zemin raporu ya da idare katsayısız yüklerle bir güvenlik (örneğin 1,5) istiyorsa yazın; devrilme ve kayma için ayrıca denetlenir', kosul: tr_ },
    { k: 'yak', ad: 'Tasarım yaklaşımı', t: 'secim', s: [['da1', 'DA1'], ['da2', 'DA2']], ip: 'EN 1997-1 2.4.7.3.4; ulusal ek belirler', kosul: ec_ }
  ]],
  ['Gövde donatısı', [
    { k: 'cv', ad: 'Arka düşey çap', t: 'cap', ip: 'Toprak tarafı: asal donatı' }, { k: 'sv', ad: 'Arka düşey aralık', b: 'cm' }, { k: 'ek', ad: 'Düşey çubuklar', t: 'secim', s: [['filiz', 'Temelden filiz, bindirme'], ['tek', 'Tek parça']] }, { k: 'lb', ad: 'Bindirme boyu', b: 'cm', yer: 'otomatik', kosul: g => g.ek !== 'tek' },
    { k: 'cf', ad: 'Ön düşey çap', t: 'cap', ince: true }, { k: 'sf', ad: 'Ön düşey aralık', b: 'cm' }, { k: 'ch', ad: 'Yatay çap', t: 'cap', ince: true, ip: 'Her iki yüzde' }, { k: 'sh', ad: 'Yatay aralık', b: 'cm' }
  ]],
  ['Temel donatısı', [
    { k: 'cax', ad: 'Alt asal çap', t: 'cap', ip: 'Duvara dik; ön ampatmanın çekme donatısı' }, { k: 'sax', ad: 'Alt asal aralık', b: 'cm' }, { k: 'cux', ad: 'Üst asal çap', t: 'cap', ip: 'Duvara dik; arka ampatmanın çekme donatısı' }, { k: 'sux', ad: 'Üst asal aralık', b: 'cm' },
    { k: 'cay', ad: 'Alt boyuna çap', t: 'cap', ince: true, ip: 'Duvar boyunca' }, { k: 'say', ad: 'Alt boyuna aralık', b: 'cm' }, { k: 'cuy', ad: 'Üst boyuna çap', t: 'cap', ince: true }, { k: 'suy', ad: 'Üst boyuna aralık', b: 'cm' }, { k: 'gon', ad: 'Uç gönyesi', b: 'cm', ip: '0: düz çubuk' },
    { k: 'cd', ad: 'Diş firketesi çapı', t: 'cap', ince: true, kosul: g => g.dis }, { k: 'sd', ad: 'Diş firketesi aralığı', b: 'cm', kosul: g => g.dis }
  ]]
];

const X = [1, 0, 0], Y = [0, 1, 0], YU = [0, 0, 1], ASA = [0, 0, -1], D = Math.PI / 180;

/* Duvar, zemin.js'in beklediği biçimde (m, kN) */
const dolu = v => v !== '' && v != null && isFinite(+v);
export function duvar(g) {
  const c = k => n0(g[k]) / 100, H0 = c('Hs') + c('h'), ha = !g.dren && dolu(g.hwa) && n0(g.gd) > GW ? Math.min(H0, Math.max(0, c('hwa'))) : 0, su = ha > 0 ? { ha, ho: Math.min(ha, Math.max(0, c('hwo'))), gd: n0(g.gd), gec: g.gec === 'cok' } : null, on = c('on'), ta = Math.max(c('ta'), c('tu')), arka = c('arka'), B = on + ta + arka, dk = g.dis ? c('dk') : 0, dg = g.dis ? c('dg') : 0;
  return { Hs: c('Hs'), tu: c('tu'), ta, h: c('h'), on, arka, yuz: g.yuz === 'arka' ? 'arka' : 'on', gc: 25, gz: n0(g.gz), fi: n0(g.fi), beta: n0(g.beta), q: n0(g.q), Df: g.ona ? c('Df') : 0, gb: n0(g.gb), ona: !!g.ona, dk, dg, dx: Math.max(0, Math.min(B - dg, g.dyer === 'topuk' ? B - dg : on + (ta - dg) / 2)),
    su, yas: g.dren ? dolu(g.dw) ? Math.max(0, c('dw')) : null : 0, bo: Math.max(0, Math.min(80, n0(g.bo))), bh: Math.max(0, c('bh')) };
}
/* Öndeki zeminin pasif itkisi (karakteristik, kN/m), dişin altına kadar; üstteki hy kalınlığı yokmuş gibi. Su altındaki parçada efektif ağırlık alınır, deprem açısı büyür. Önde şev varsa sayılmaz */
export function pasif(g, w, phi, kh = 0, kv = 0) {
  const t = w.Df + w.dk, u = t - Math.min(t, g.ona ? n0(g.hy) / 100 : 0), s = Math.min(u, w.su ? w.su.ho + w.dk : w.yas != null ? Math.max(0, w.dk - w.yas) : 0), W = w.gb * u * u, E = W - GW * s * s;
  return w.bo > 0 || !(E > 0) ? 0 : kPasif(phi, { th: kh ? depremAcisi(kh * W / E, kv) : 0 }) * (1 - kv) * E / 2;
}

/* Yönetmeliğe göre deprem katsayıları ve yük birleşimleri.
   b: zemin.js duvarDenge katsayıları; gf: tanφ′ ve c′ için kısmi katsayı; gR: direnç katsayıları */
export function birlesimler(g, ayar) {
  const kk = kod(ayar), T = kk === 'tr', C = kk === 'aci', q = n0(g.q) > 0, dev = [], kay = [], zem = [], kes = [], cift = (l, a) => { l.push(a); if (q && a.b.Q) l.push({ ...a, ad: a.ad + ', ek yük topuğun da üstünde', b: { ...a.b, q: a.b.Q } }); };
  let kh = 0, kv = 0, r = 1, eks = '';
  if (T) { r = n0(g.r) || 1; if (n0(ayar.SDS) > 0) { kh = 0.4 * ayar.SDS / r; kv = kh / 2; } else eks = 'SDS bulunamadı: Deprem sayfasını doldurun; duvar yalnız statik itkiyle denetlendi'; }
  else if (C) { kh = n0(g.kh); if (!kh && g.kh !== 0 && g.kh !== '0' && /[DEF]/.test(ayar.sdc || (ayar.suneklik === 'yuksek' ? 'D' : '')) && n0(g.Hs) + n0(g.h) > 183) eks = 'SDC D, E, F’de 1,83 m’den yüksek dolgu tutan duvarda deprem itkisi gerekir (IBC 1803.5.12); kh girilmedi'; }
  else { r = Math.max(1, n0(g.re) || 1); if (n0(ayar.agS) > 0) { kh = ayar.agS / r; kv = kh / 2; } else eks = 'ag·S bulunamadı: Deprem sayfasını doldurun; duvar yalnız statik itkiyle denetlendi'; }
  const kvl = kh ? kv ? [kv, -kv] : [0] : [], yon = k => k ? `, kv ${k > 0 ? 'yukarı' : 'aşağı'}` : '';
  if (T) {
    const s9 = { ad: '0,9G+1,6H+1,6Q', b: { G: 0.9, H: 1.6, Q: 1.6, W: 1.4 } }, R = { gRh: 1.1, gRe: 1.4, pay: 0.3 };
    dev.push({ ...s9, lim: 1 }); kay.push({ ...s9, ...R }); cift(zem, { ad: '1,4G+1,6H+1,6Q', b: { G: 1.4, H: 1.6, Q: 1.6, W: 1.4 } }); zem.push(s9); // su: TS 500 6.2.6(e)
    for (const k of kvl) for (const G of g.g9 ? [1, 0.9] : [1]) { const a = { ad: `${G === 1 ? 'G+Q+H+E' : '0,9G+Q+H+E'}${yon(k)}`, dep: 1, b: { G, H: 1, Q: 1, E: 1, kh, kv: k, k1: kh * r } }; dev.push({ ...a, lim: 1.3 }); kay.push({ ...a, ...R }); if (G === 1) cift(zem, a); else zem.push(a); }
    kes.push(...zem);
  } else if (C) {
    const s = { ad: 'D+H+L', b: { G: 1, H: 1, Q: 1 } }, R = { gRh: 1, gRe: 1, pay: 1 }; dev.push({ ...s, lim: 1.5 }); kay.push({ ...s, ...R, lim: 1.5 }); cift(zem, s);
    cift(kes, { ad: '1,2D+1,6L+1,6H', b: { G: 1.2, H: 1.6, Q: 1.6 } }); kes.push({ ad: '1,4D+1,6H', b: { G: 1.4, H: 1.6, Q: 0 } }, { ad: '0,9D+1,6H', b: { G: 0.9, H: 1.6, Q: 0 } });
    if (kh) {
      for (const a of [{ ad: 'D+H+0,7E', dep: 1, b: { G: 1, H: 1, Q: 0, qE: 0, E: 0.7, kh, kv: 0 } }, ...(q ? [{ ad: 'D+H+0,75L+0,525E', dep: 1, b: { G: 1, H: 1, Q: 0.75, qE: 1, E: 0.525, kh, kv: 0 } }] : [])]) { dev.push({ ...a, lim: 1.1 }); kay.push({ ...a, ...R, lim: 1.1 }); cift(zem, a); }
      cift(kes, { ad: '1,2D+L+1,6H+E', dep: 1, b: { G: 1.2, H: 1.6, Q: 1, E: 1, kh, kv: 0 } }); kes.push({ ad: '0,9D+1,6H+E', dep: 1, b: { G: 0.9, H: 1.6, Q: 0, qE: 0, E: 1, kh, kv: 0 } });
    }
  } else {
    const p2 = g.psi === '' || g.psi == null ? 0.3 : n0(g.psi), D2 = g.yak === 'da2';
    dev.push({ ad: 'EQU', gf: 1.25, lim: 1, b: { G: 0.9, H: 1.1, Q: 1.5 } });
    for (const [ad, gf, gH, gQ, Gs, R] of D2 ? [['DA2', 1, 1.35, 1.5, [1, 1.35], { gRv: 1.4, gRh: 1.1, gRe: 1.4, pay: 1 }]] : [['DA1-1', 1, 1.35, 1.5, [1, 1.35], { gRv: 1, gRh: 1, gRe: 1, pay: 1 }], ['DA1-2', 1.25, 1, 1.3, [1], { gRv: 1, gRh: 1, gRe: 1, pay: 1 }]])
      for (const G of Gs) { const a = { ad: Gs.length > 1 ? `${ad}, ${tr(G, 2)}G` : ad, gf, ...R, b: { G, H: gH, Q: gQ } }; if (G === 1) kay.push(a); cift(zem, a); }
    for (const k of kvl) { const a = { ad: `G+ψ2Q+E${yon(k)}`, dep: 1, gf: 1.25, gRv: 1, gRh: 1, gRe: 1, pay: 0.3, b: { G: 1, H: 1, Q: p2, qE: p2, E: 1, kh, kv: k, k1: kh * r } }; dev.push({ ...a, lim: 1 }); kay.push(a); cift(zem, a); }
    kes.push(...zem);
  }
  return { kk, kh, kv, r, eks, dev, kay, zem, kes };
}

/* Duvarın bütün birleşimlerdeki dengesi ve en elverişsizleri. Arkada su varsa her birleşim suyun çekildiği durumda da çözülür */
export function hesap(g, ayar) {
  const w = duvar(g), a = agirliklar(w), Y_ = birlesimler(g, ayar), fi = n0(g.fi), del = Math.min(n0(g.del), 2 * fi / 3), hal = [{ w, a, ad: '' }]; if (w.su) { const k = { ...w, su: null, yas: 0 }; hal.push({ w: k, a: agirliklar(k), ad: 'su çekilince' }); }
  const D1 = (y, h = hal[0]) => duvarDenge(h.w, h.a, { phi: tanB(fi, y.gf || 1), del }, y.b), dz = l => hal.flatMap(h => l.map(y => ({ y: h.ad ? { ...y, ad: `${y.ad}, ${h.ad}` } : y, w: h.w, a: h.a, r: D1(y, h) }))), buyuk = (l, f) => l.reduce((m, x) => { const v = f(x); return !m || v > m.v ? { ...x, v } : m; }, null);
  const tb = Math.min(n0(g.tan), Y_.kk === 'tr' ? 0.6 : 9), fb = n0(g.fb);
  const dev = dz(Y_.dev).map(x => ({ ...x, o: x.r.MO * x.y.lim / x.r.MR }));
  const kay = dz(Y_.kay).map(x => { const { y, r } = x, gf = y.gf || 1, Rf = Math.max(0, r.N) * tb / gf / y.gRh, Rp = y.pay * pasif(g, x.w, tanB(fb, gf), y.b.E ? y.b.kh : 0, y.b.E ? y.b.kv : 0) / y.gRe; return { ...x, Rf, Rp, o: r.V * (y.lim || 1) / Math.max(1e-9, Rf + Rp) }; });
  const kendi = Y_.kk !== 'aci' && g.tas === 'hesap', qt = n0(g.qt);
  const zem = dz(Y_.zem).map(x => {
    const { y, r, w } = x, gf = y.gf || 1, dis = !!r.t.dis || r.N <= 0; if (dis) return { ...x, dis, q: Infinity, R: qt, o: Infinity };
    // Hesaplanan taşıma gücü efektif gerilmeyle; önde şev varsa yandaki zeminin ağırlığı sayılmaz
    if (kendi) { const sg = w.su ? 1 : w.yas != null ? Math.max(0, 1 - w.yas / r.B) : 0, k = tasimaGucu({ phi: tanB(fb, gf), c: n0(g.cb) / gf, q: w.bo > 0 ? 0 : w.gb * w.Df - (w.su ? GW * Math.min(w.su.ho, w.Df) : 0), gam: Math.max(0.1, w.gb - GW * sg), B: r.Bp, V: r.N, H: r.V }), q = r.N / r.Bp, R = k.qk / (Y_.kk === 'tr' ? 1.4 : y.gRv); return { ...x, k, q, R, o: q / R }; }
    // Rapordaki dayanım toplam basınçla karşılaştırılır: taban tepkisi ile suyun kaldırması
    const q = (Y_.kk === 'ec' ? r.N / r.Bp : r.t.qmax) + ucSu(w, r); return { ...x, q, R: qt, o: qt > 0 ? q / qt : q };
  });
  const et = dz(Y_.kes), s = { da: n0(g.h) - n0(g.pt) - n0(g.cax) / 20, du: n0(g.h) - n0(g.pp) - n0(g.cux) / 20, dg: 100 * w.ta - n0(g.pp) - n0(g.cv) / 20 }, T = Y_.kk === 'tr';
  const kes = { gM: buyuk(et, x => govdeEtki(x.w, x.r, w.Hs).M), gV: buyuk(et, x => govdeEtki(x.w, x.r, Math.max(0, w.Hs - s.dg / 100)).V), oM: buyuk(et, x => onEtki(x.w, x.r).M), oV: buyuk(et, x => onEtki(x.w, x.r, T ? 0 : s.da / 100).V), aM: buyuk(et, x => arkaEtki(x.w, x.a, x.r).M), aV: buyuk(et, x => Math.abs(arkaEtki(x.w, x.a, x.r).V)), oT: buyuk(et, x => -onEtki(x.w, x.r).M), aT: buyuk(et, x => -arkaEtki(x.w, x.a, x.r).M) };
  return { w, a, hal, Y: Y_, del, dev, kay, zem, kes, kendi, D1, ...s };
}

/* Dik olmayan bükümün boyu 90° formülünden biraz farklıdır; fark kısa kola yazılır, böylece kesim boyu çubuğun gerçek boyudur */
function egikL(p, cap, ayar) { const R = ((+ayar.icCapBoyuna || 6) + 1) * cap / 20, f = cap / 20, [a, b, c] = p, l1 = Math.hypot(a[0] - b[0], a[1] - b[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), yol = yuvarlat([a, b, c].map(([x, z]) => [x, 0, z]), R); return { yol, uzun: l2 + f, kisa: yolBoyu(yol) - l2 + f + 2 * R * (1 - Math.PI / 4) }; }

/* Toptan göçme ve oturma; çizimde kullanılan kesit de buradan çıkar (m) */
function zeminHesap(g, ayar, he) {
  const { w, a, hal, Y: Yb } = he, ec = Yb.kk === 'ec', p2 = !ec ? 1 : g.psi === '' || g.psi == null ? 0.3 : n0(g.psi), L = tabakalar(g), tg = toptan(g, ayar, hal, Yb, p2), es = L.length > 0 && L.every(k => k.Es > 0 || k.cr > 0) && L.every(k => k.g > 0);
  const ot = es ? hal.map(h => { const o = duvarOturma(h.w, h.a, he.D1({ b: { Q: p2, q: p2 } }, h), L, { yd: g.yd !== false, zk: n0(g.zk) / 100, qk: p2 * w.q }); return o && { ...o, enb: Math.max(o.on, o.arka), ad: h.ad }; }).reduce((p, x) => !x ? p : !p || x.enb > p.enb ? x : p, null) : null;
  const S = kesit(w, a, L.length ? L : [{ ad: '', t: 0, g: 0, fi: 0, c: 0, cu: 0 }]), ust = ad => S.kat.find(k => k.ad === ad)?.ust, bt = beton(w, a), dis = w.dk > 0 ? [[w.dx + w.dg, 0], [w.dx + w.dg, -w.dk], [w.dx, -w.dk], [w.dx, 0]] : [];
  return { tg, ot, es, zk: { duvar: [...bt, [a.B, 0], ...dis, [0, 0]], on: S.on, dolgu: ust('ön') || null, arka: ust('arka'), tab: L.map((k, i) => ({ ad: k.ad, ust: S.kat[S.kat.length - L.length + i].ust })), su: S.su ? w.su ? { on: w.su.ho, arka: w.su.ha } : { yas: S.su } : null, sta: tg.sta, dep: tg.dep, ot, H: a.H, B: a.B, q: w.q } };
}

export function uret(g, ayar) {
  const c = k => n0(g[k]), h = c('h'), Hs = c('Hs'), tu = c('tu'), ta = Math.max(c('ta'), tu), on = c('on'), arka = c('arka'), L = c('L'), pp = c('pp'), pt = c('pt'), B = on + ta + arka, e = ta - tu, H = h + Hs, T = [], f = k => c(k) / 10, he = hesap(g, ayar), dk = 100 * he.w.dk, dg = 100 * he.w.dg, dx = 100 * he.w.dx;
  const arkaE = g.yuz === 'arka', xr = z => on + ta - (arkaE ? e * (z - h) / Hs : 0), xo = z => on + (arkaE ? 0 : e * (z - h) / Hs), ca = Math.hypot(1, arkaE ? e / Hs : 0), co = Math.hypot(1, arkaE ? 0 : e / Hs);
  const govde = [prizma([[0, 0], ...(dk > 0 ? [[dx, 0], [dx, -dk], [dx + dg, -dk], [dx + dg, 0]] : []), [B, 0], [B, h], [xr(h), h], [xr(H), H], [xo(H), H], [xo(h), h], [0, h]].filter((p, i, l) => !i || Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 0.01), 0, L)];
  const yy = (s, cap, k = 0) => s > 0 ? dagit(pp + cap / 20 + 1.5, L - pp - cap / 20 - 4, s).map(y => y + k) : [], LY = L - 2 * pp, boyY = (rol, ad, cap, yer, yuz) => { if (cap && yer.length) T.push(takim(rol, ad, cap, 'DUZ', [LY], [[gonyeliYol([0, pp, -cap / 20], Y, YU, LY, 0, 0, cap, ayar)]], yer.map(([x, z]) => [x, 0, z, 0]), yuz && { yuz })); };
  /* Temel: asal çubuklar dışta */
  const ic = h - pt - pp, ga = ucGonye(c('gon'), c('cax'), ic), gu = ucGonye(c('gon'), c('cux'), ic - 2), izg = (rol, ad, cap, s, x0, z, yon, gn) => { if (cap && s > 0) T.push(takim(rol, ad, cap, gn ? 'U' : 'DUZ', [B - 2 * x0, gn, gn], [[gonyeliYol([x0, 0, z], X, yon, B - 2 * x0, gn, gn, cap, ayar)]], yy(s, cap).map(y => [0, y, 0, 0]))); };
  izg('boyuna', 'alt x', c('cax'), c('sax'), pp, pt, YU, ga); izg('ilave', 'üst x', c('cux'), c('sux'), pp + f('cax') + 0.3, h - pp, ASA, gu);
  const x0 = pp + f('cax') + f('cux') + 3; boyY('yatay', 'alt y', c('cay'), c('say') > 0 ? dagit(x0, B - x0, c('say')).map(x => [x, pt + f('cax') + f('cay') / 2]) : []); boyY('yatay', 'üst y', c('cuy'), c('suy') > 0 ? dagit(x0, B - x0, c('suy')).map(x => [x, h - pp - f('cux') - f('cuy') / 2]) : []);
  /* Gövde: düşeyler dışta, yataylar içte; tepede firkete */
  const cv = c('cv'), cf = c('cf'), ch = c('ch'), z0 = pt + f('cax') + f('cay'), ust = tu - 2 * pp >= 0.8 * cf + 1 && cf ? 1 : 0, zt = H - pp - (ust ? f('cf') : 0), goz = {};
  const dusey = (yuz, cap, s, xy, cs, ayak, zk) => {
    if (!cap || !(s > 0)) return; const yn = yuz === 'arka' ? -1 : 1, xe = z => xy(z) + yn * (pp + cap / 20) * cs, za = zk + cap / 20, k = Math.min(ayak, yn < 0 ? xe(za) - pp : B - pp - xe(za)), lo = bindirme(cap, ayar, false), lap = c('lb') > 0 ? c('lb') : yuvUst(lo, 5), tek = g.ek === 'tek' || lap > Hs - pp - 40, zs = tek ? zt : h + lap / cs, q = egikL([[xe(za) + yn * (k - cap / 20), za], [xe(za), za], [xe(zs), zs]], cap, ayar), yr = yy(s, cap);
    T.push(takim(tek ? yuz === 'arka' ? 'boyuna' : 'montaj' : 'filiz', `${yuz === 'arka' ? 'arka' : 'ön'} ${tek ? 'düşey' : 'filiz'}`, cap, 'L', [q.uzun, q.kisa], [[q.yol]], yr.map(y => [0, y, 0, 0]), { yuz }));
    if (!tek) T.push(takim(yuz === 'arka' ? 'boyuna' : 'montaj', yuz === 'arka' ? 'arka düşey' : 'ön düşey', cap, 'DUZ', [(zt - h) * cs], [[[[xe(h), 0, h], [xe(zt), 0, zt]]]], yr.map(y => [0, y + cap / 10, 0, 0]), { yuz }));
    goz[yuz] = { xe, lap: tek ? 0 : lap, lo, gom: (h - zk) * cs, ayak: k, tek };
  };
  const ayak = cap => Math.max(40, yuvUst(1.6 * cap, 5)); dusey('arka', cv, c('sv'), xr, ca, ayak(cv), z0); dusey('on', cf, c('sf'), xo, co, ayak(cf), z0 + f('cv'));
  const zy = c('sh') > 0 ? dagit(h + 6, zt - 5, c('sh')) : []; boyY('yatay', 'arka yatay', ch, zy.map(z => [xr(z) - (pp + f('cv') + f('ch') / 2) * ca, z]), 'arka'); boyY('yatay', 'ön yatay', ch, zy.map(z => [xo(z) + (pp + f('cf') + f('ch') / 2) * co, z]), 'on');
  if (ust) T.push(takim('ilave', 'tepe firketesi', cf, 'U', [tu - 2 * pp, 40, 40], [[gonyeliYol([xo(H) + pp, 0, H - pp], X, ASA, tu - 2 * pp, 40, 40, cf, ayar)]], yy(c('sf'), cf, f('cf') + f('cv') + 0.4).filter(y => y < L - pp - cf / 20).map(y => [0, y, 0, 0]), { yuz: 'tepe' }));
  const cd = c('cd'); let dl = 0;
  if (dk > 0 && cd && c('sd') > 0 && dg - 2 * pt >= 0.8 * cd) {
    dl = dk - pt + h - pp - f('cux') - f('cuy') - 1; T.push(takim('ilave', 'diş firketesi', cd, 'U', [dg - 2 * pt, dl, dl], [[gonyeliYol([dx + pt, 0, -dk + pt], X, YU, dg - 2 * pt, dl, dl, cd, ayar)]], yy(c('sd'), cd, f('cax') + 0.6).filter(y => y < L - pp - cd / 20).map(y => [0, y, 0, 0]), { yuz: 'dis' }));
    const a = pt + cd / 10 + c('cay') / 20 + 1.2 * cd / 10; boyY('yatay', 'diş boyuna', c('cay'), dagit(dx + a, dx + dg - a, 25).map(x => [x, -dk + pt + cd / 10 + f('cay') / 2]), 'dis');
  }
  const sb = (ad, H_, a, b) => { const cb = []; for (const [cap, s, y] of [a, b]) if (cap && s > 0) for (let x = -45; x <= 45; x += s) cb.push({ x, y, cap, rol: y === a[2] ? 'boyuna' : 'ilave' }); return { ad, b: 100, h: H_, plak: true, cubuk: cb, etriye: [], ciroz: [] }; }, Df = g.ona ? c('Df') : 0;
  /* Gövdenin iki yüzünün görünüşü: duvar boyunca y sağa, z yukarı; yüze dik ayaklar yana yatırılır */
  const yuzler = [['arka', 'Gövde donatısı, arka yüz (toprak tarafı)', 'Gövde, arka yüz'], ['on', 'Gövde donatısı, ön yüz', 'Gövde, ön yüz']].filter(([y]) => goz[y]).map(([y, ad, kisa]) => ({ ad, kisa, u: { takimlar: T.filter(t => t.yuz === y).map(t => ({ ...t, yuz: undefined, varyant: t.varyant.map(v => v.map(p => p.map(([a, b, d]) => [b, d, t.sekil === 'L' ? a - goz[y].xe(d) : 0]))), yer: t.yer.map(([, b, d, v]) => [b, d, 0, v]) })),
    govde: [{ tip: 'kutu', x: 0, y: 0, z: 0, dx: L, dy: h, dz: 1, komsu: true }, { tip: 'kutu', x: 0, y: h, z: 0, dx: L, dy: Hs, dz: 1 }], plan: { Lx: L, Ly: H, ek: 12, yuz: y } } }));
  return {
    takimlar: T, govde, beton: (B * h + (tu + ta) / 2 * Hs + dk * dg) * L / 1e6, kalip: (2 * (B + L) * h + Hs * (ca + co) * L + (tu + ta) * Hs) / 1e4, eksen: 'x', boy: B, bolgeler: [], nokta: true, acilim: 'yan', yuzler,
    plan: { Lx: B, Ly: L, ek: 12, zx: [0, on, on + ta, B], hat: [[on, 0, on, L], [on + ta, 0, on + ta, L]] },
    kesitler: [sb('Gövde dibi, 1 m şerit', ta, [cv, c('sv'), ta / 2 - pp - cv / 20], [cf, c('sf'), -ta / 2 + pp + cf / 20]), sb('Temel, 1 m şerit', h, [c('cax'), c('sax'), -h / 2 + pt + c('cax') / 20], [c('cux'), c('sux'), h / 2 - pp - c('cux') / 20])],
    zemin: [[[xr(H), H], [B + 40, H + (B + 40 - xr(H)) * Math.tan(c('beta') * D)]], ...(Df > h ? [[[-40, Df], [xo(Df), Df]]] : [])],
    olcu: [[0, -dk - 10, on, -dk - 10, 1], [on, -dk - 10, on + ta, -dk - 10, 1], [on + ta, -dk - 10, B, -dk - 10, 1], [B + 8, 0, B + 8, h, 1], [B + 8, h, B + 8, H, 1], [xo(H), H + 8, xr(H), H + 8], ...(dk > 0 ? [[dx - 6, -dk, dx - 6, 0]] : [])],
    ...(() => { const { zk, ...z } = zeminHesap(g, ayar, he); return { zk, ozet: { he, goz, ga, gu, B, dl, H, ...z } }; })()
  };
}

/* Öteki ölçüler aynı kalırken devrilme, kayma ve zemin gerilmesini birlikte sağlayan en kısa arka ampatman (cm); yoksa 0 */
export function yeterArka(g, ayar) {
  const olur = a => { const h = hesap({ ...g, arka: a }, ayar); return [...h.dev, ...h.kay, ...(h.kendi || n0(g.qt) > 0 ? h.zem : [])].every(x => x.o <= 1); }, ust = 3 * (n0(g.Hs) + n0(g.h));
  for (let a = n0(g.arka) + 25; a <= ust + 25; a += 25) if (olur(a)) { let b = a; while (b - 5 > n0(g.arka) && olur(b - 5)) b -= 5; return b; }
  return 0;
}


export function denetle(g, ayar, u) {
  const o = u.ozet, he = o.he, { w, a, kes, hal } = he, L = [], S = serit(ayar, L), { m, kk } = S, T = kk === 'tr', C = kk === 'aci', c = k => n0(g[k]), h = c('h'), k2 = (x, n = 1) => tr(x, n), Yb = he.Y, en = l => l.reduce((p, x) => !p || x.o > p.o ? x : p, null), ayir = l => [l.filter(x => !x.y.dep), l.filter(x => x.y.dep)];
  S.beton();
  if (g.q === '' || g.q == null) L.push(eksik(T ? 'TS 500 6.2.6' : C ? 'ASCE 7 2.3' : 'EN 1990 6.10', 'Ek yük', 'Dolgu üstündeki ek yük girilmedi; hesap ek yüksüz yapıldı. Yoksa 0 yazın'));
  if (c('beta') >= c('fi')) L.push(sart(T ? 'TBDY 16.12.2.4' : C ? 'IBC 1807.2.1' : 'EN 1998-5 Ek E', 'Dolgu eğimi', false, `β = ${k2(c('beta'))}°, φ′ = ${k2(c('fi'))}°: kohezyonsuz dolgu bu eğimde kendi başına duramaz`));
  const r0 = he.D1({ b: {} }), SU = T ? 'TBDY 16.12.3' : C ? 'IBC 1807.2.1' : 'EN 1997-1 9.6';
  if (!g.dren) {
    if (!dolu(g.hwa)) L.push(eksik(SU, 'Su basıncı', 'Arkada drenaj yok ama su düzeyi girilmedi: duvar bu durumda güvenli sayılamaz. Su düzeyini yazın ya da drenaj koyun'));
    else if (!(c('gd') > GW)) L.push(eksik(SU, 'Su basıncı', 'Dolgunun doygun birim ağırlığı girilmedi; su basıncı hesaplanmadı'));
    else if (w.su) {
      const d = he.dev.find(x => x.y.dep && x.w.su)?.r, E = d ? w.su.gec ? `; depremde suyun ek itkisi ${k2(d.Pd)} kN/m` : '; depremde su dolguyla birlikte hareket eder, toprak itkisinin deprem parçası γd/(γd − γsu) oranında büyür' : '';
      L.push(bilgi(SU, 'Su basıncı', `Arkada ${k2(w.su.ha, 2)} m, önde ${k2(w.su.ho, 2)} m su: itki ${k2(r0.Pw)} kN/m, tabanda kaldırma ${k2(r0.U)} kN/m`, { hesap: (T ? 'Statik birleşimlerde su basıncının katsayısı 1,4 (TS 500 6.2.6), depremde 1' : 'Su basıncı toprak itkisiyle aynı katsayıyı alır') + E + '. Denetimler suyun çekildiği durumda da yapıldı', ...(T && Yb.kh && { not: 'Temelin altı suya doygunken depremde kayma dayanımı zeminin drenajsız dayanımından bulunur (TBDY 16.8.4.6): tan δ’yı zemin raporundan buna göre alın' }) }));
      if (c('hwa') > o.H + 1e-6) L.push(uyari(SU, 'Su düzeyi', 'Arkadaki su düzeyi duvarın tepesinden yüksek girildi; tepe düzeyi alındı'));
    }
  }
  L.push(bilgi(T ? 'TBDY 16.12.2.4' : C ? 'IBC 1610.1' : 'EN 1997-1 Ek C', 'Toprak itkisi', `Ka = ${k2(r0.K, 3)}, H = ${k2(a.H, 2)} m: dolgudan ${k2(r0.ps)} kN/m${w.q > 0 ? `, ek yükten ${k2(r0.pq)} kN/m` : ''}${w.su ? `, sudan ${k2(r0.Pw)} kN/m` : ''}; ağırlık ${k2(a.W)} kN/m`, { hesap: `Arka ampatmanın ucundaki düşey düzlemde, katsayısız; φ′ = ${k2(c('fi'))}°, β = ${k2(w.beta)}°, δ = ${k2(he.del)}°` }));
  if (c('del') > 2 * c('fi') / 3 + 1e-9) L.push(uyari(T ? 'TBDY 16.12.2.9' : C ? 'IBC 1807.2.1' : 'EN 1998-5 Ek E', 'İtkinin eğimi', `δ en çok ⅔φ′ = ${k2(he.del)}° alındı`));
  if (Yb.eks) L.push(eksik(T ? 'TBDY 16.12.2.1' : C ? 'IBC 1803.5.12' : 'EN 1998-5 7.3.2.2', 'Deprem itkisi', Yb.eks));
  else if (Yb.kh) { const e = he.dev.find(x => x.y.dep), q = e.r; L.push(bilgi(T ? 'TBDY 16.12.2.1' : C ? 'ASCE 7 15.6.1' : 'EN 1998-5 7.3.2.2', 'Deprem itkisi', `kh = ${k2(Yb.kh, 3)}${Yb.kv ? `, kv = ±${k2(Yb.kv, 3)}` : ''}; toplam K = ${k2(q.Kt, 3)}`, { hesap: T ? `kh = 0,4·SDS/r, r = ${k2(Yb.r)}; itkinin depremden gelen parçası H/2’de, duvarın ve topuk üstü dolgunun ataleti ayrıca` : C ? 'Mononobe–Okabe; kh kullanıcıdan. Depremden gelen parça H/2’de, duvarın ve topuk üstü dolgunun ataleti ayrıca' : `kh = ag·S/(g·r), r = ${k2(Yb.r)}; φ′ 1,25’e bölündü. Depremden gelen parça H/2’de`, ...(T && Yb.r > 1 && { not: `Duvarın depremde ${tr((Yb.r >= 2 ? 120 : 80) * ayar.SDS, 0)} mm’ye kadar ötelenmesi kabul edilmiş olur: önünde ve üstünde buna dayanamayacak yapı varsa r = 1 seçin` }) })); }
  /* Devrilme ve kayma */
  const FS = x => x.r.MO > 0 ? x.r.MR / x.r.MO : Infinity;
  const DEV = { s: T ? 'TS 500 6.2.6' : C ? 'IBC 1807.2.3' : 'EN 1997-1 2.4.7.2', d: T ? 'TBDY 16.12.1.1' : C ? 'IBC 1807.2.3' : 'EN 1998-5 7.3.2.3' }, KAY = { s: T ? 'TBDY 16.8.4.1' : C ? 'IBC 1807.2.3' : 'EN 1997-1 6.5.3', d: T ? 'TBDY 16.8.4.1' : C ? 'IBC 1807.2.3' : 'EN 1998-5 7.3.2.3' }, ZEM = { s: T ? 'TBDY 16.8.3.1' : C ? 'IBC 1806.1' : 'EN 1997-1 6.5.2', d: T ? 'TBDY 16.8.3.1' : C ? 'IBC 1806.1' : 'EN 1998-5 7.3.2.3' };
  const sta = [], koy = x => { L.push(x); sta.push(x); };
  const r0s = hal.map(h => ({ w: h.w, a: h.a, r: he.D1({ b: {} }, h) })), fsS = { dev: Math.min(...r0s.map(FS)), kay: Math.min(...r0s.map(x => (Math.max(0, x.r.N) * Math.min(c('tan'), T ? 0.6 : 9) + pasif(g, x.w, c('fb'))) / x.r.V)) };
  ayir(he.dev).forEach((l, i) => {
    const x = en(l), ad = i ? 'Devrilme, deprem' : 'Devrilme, statik'; if (!x) return; const r = x.r;
    if (C) koy(enAz(i ? DEV.d : DEV.s, ad, FS(x), x.y.lim, '', { hesap: `${x.y.ad}: ön uca göre tutan ${k2(r.MR)}, deviren ${k2(r.MO)} kNm/m` }));
    else koy(dayanim(i ? DEV.d : DEV.s, ad, r.MO, r.MR / x.y.lim, 'kNm/m', { hesap: `${x.y.ad}: ön uca göre deviren ≤ tutan${x.y.lim > 1 ? ` / ${k2(x.y.lim)}` : ''}${i ? '' : `; katsayısız güvenlik ${k2(fsS.dev, 2)}`}` }));
  });
  ayir(he.kay).forEach((l, i) => {
    const x = en(l), ad = i ? 'Kayma, deprem' : 'Kayma, statik'; if (!x) return; const ek = `sürtünme ${k2(x.Rf)}${x.Rp > 0 ? `, pasif ${k2(x.Rp)} kN/m` : ' kN/m, pasif itki sayılmadı'}`;
    if (C) koy(enAz(i ? KAY.d : KAY.s, ad, (x.Rf + x.Rp) / x.r.V, x.y.lim, '', { hesap: `${x.y.ad}: ${ek}; yatay kuvvet ${k2(x.r.V)} kN/m` }));
    else koy(dayanim(i ? KAY.d : KAY.s, ad, x.r.V, x.Rf + x.Rp, 'kN/m', { hesap: `${x.y.ad}: ${ek}${T ? ' (Ptv·tanδ/1,1 + 0,3·Rpk/1,4)' : ''}${i ? '' : `; katsayısız güvenlik ${k2(fsS.kay, 2)}`}` }));
  });
  if (T && c('FSs') > 0) L.push(enAz('Zemin raporu', 'Devrilme, katsayısız yüklerle', fsS.dev, c('FSs'), '', { hesap: 'Kullanıcının istediği toplam güvenlik' }), enAz('Zemin raporu', 'Kayma, katsayısız yüklerle', fsS.kay, c('FSs'), '', { hesap: 'Kullanıcının istediği toplam güvenlik; pasif itkinin tamamı' }));
  if (T && c('tan') > 0.6) L.push(sart('TBDY 16.8.4.3', 'Sürtünme katsayısı', false, 'tan δ en çok 0,6; hesapta 0,6 kullanıldı'));
  /* Zemin gerilmesi */
  if (!he.kendi && !(c('qt') > 0)) L.push(eksik(ZEM.s, 'Zemin gerilmesi', 'Zemin dayanımı girilmedi; taban basıncı denetlenmedi'));
  else ayir(he.zem).forEach((l, i) => {
    const x = en(l), ad = i ? 'Zemin gerilmesi, deprem' : 'Zemin gerilmesi, statik', md = i ? ZEM.d : ZEM.s; if (!x) return;
    if (x.dis) return koy(sart(md, ad, false, `${x.y.ad}: bileşke kuvvet temel tabanının dışına çıkıyor`));
    koy(dayanim(md, ad, x.q, x.R, 'kPa', { hesap: `${x.y.ad}: N = ${k2(x.r.N)} kN/m, e = ${k2(x.r.e * 100)} cm; ` + (he.kendi || kk === 'ec' ? `N/B′, B′ = B − 2e = ${k2(x.r.Bp, 2)} m` : 'uçtaki en büyük basınç, doğrusal dağılım') + (!x.k && ucSu(x.w, x.r) > 0 ? `; suyun ${k2(ucSu(x.w, x.r))} kPa kaldırması dahil` : '') + (x.k ? `; Nq = ${k2(x.k.Nq)}, Nγ = ${k2(x.k.Ng)}${c('cb') > 0 ? `, Nc = ${k2(x.k.Nc)}` : ''}, iq = ${k2(x.k.iq, 2)}, iγ = ${k2(x.k.ig, 2)}` : '') }));
  });
  const kal = sta.filter(x => x.durum === 'uygunsuz');
  if (kal.length) { const b = yeterArka(g, ayar), t = b > 1.2 * o.H ? `Yalnız arka ampatmanla ${tr(b, 0)} cm gerekiyor; önce temel dişi ekleyin, zemini iyileştirin ya da ek yükü azaltın` : b ? `Öteki ölçüler aynı kalırsa arka ampatman ${tr(b, 0)} cm olunca devrilme, kayma ve zemin gerilmesi birlikte sağlanıyor` : 'Arka ampatmanı uzatmak tek başına yetmiyor: zemini iyileştirin, ek yükü azaltın ya da kazıklı temel düşünün'; for (const x of kal) x.not = t; }
  const ek = he.zem.filter(x => !x.y.dep && !x.dis).reduce((p, x) => !p || Math.abs(x.r.e) > Math.abs(p.r.e) ? x : p, null);
  if (ek) { const or = Math.abs(ek.r.e) / a.B, mt = `${ek.y.ad}: e = ${k2(ek.r.e * 100)} cm, B/${k2(1 / Math.max(or, 1e-3))}; tabanın %${tr(ek.r.t.temas * 100, 0)}’ı basınç altında`; L.push((kk === 'ec' && or > 1 / 3 ? uyari : bilgi)(T ? 'TS 500 10.3.1' : C ? 'ACI 318-19 13.3.1.1' : 'EN 1997-1 6.5.4', 'Dış merkezlik, statik', mt, kk === 'ec' ? { hesap: 'e > B/3 olursa özel önlem gerekir' } : {})); }
  if (w.bo > 0) L.push((he.kendi ? uyari : bilgi)(ZEM.s, 'Öndeki şev', he.kendi ? 'Taşıma gücü bağıntısı yatay zemin içindir: yandaki zeminin ağırlığı ve pasif itki sayılmadı, ama şevin taşıma gücünü ayrıca düşürmesi hesaplanmadı' : 'Pasif itki sayılmadı. Girilen zemin dayanımı öndeki şevi hesaba katmış olmalı'));
  /* Toptan göçme */
  { const { tg } = o, md = [T ? 'TBDY 16.13.11' : C ? 'IBC 1807.2.1' : 'EN 1997-1 11.5.1', T ? 'TBDY 16.13.11' : C ? 'IBC 1803.5.12' : 'EN 1998-5 4.1.3.3'], sev = Math.max(w.bo, w.beta) > 15;
    if (tg.eks) L.push(eksik(md[0], 'Toptan göçme', 'Temel zemininin birim ağırlığı ya da kayma dayanımı (φ′, c′ veya cu) girilmedi; toptan göçme hesaplanmadı'));
    else [tg.sta, tg.dep].forEach((x, i) => {
      if (!x) { if (!i) L.push(uyari(md[0], 'Toptan göçme, statik', 'Duvarın altından geçen elverişsiz bir daire bulunamadı; zemin raporunda incelenmelidir')); return; }
      const not = [x.F < x.lim ? 'Temeli derinleştirmek ya da genişletmek, zemini iyileştirmek, öndeki şevi yatırmak işe yarar' : '', T && !i && !(c('FSg') > 0) && x.F >= x.lim && x.F < 1.5 ? 'TBDY en az 1,10 ister; uygulamada statik durumda çoğu kez 1,3–1,5 aranır. Zemin raporundaki sınırı “İstenen toptan göçme güvenliği” alanına yazın' : '', i && sev && !C ? `Yüksek ve eğimi 15°’yi aşan şevde topoğrafik büyütme ayrıca alınır (${T ? 'TBDY 16.13.10' : 'EN 1998-5 Ek A'})` : ''].filter(Boolean).join('. ');
      L.push(enAz(md[i], i ? 'Toptan göçme, deprem' : 'Toptan göçme, statik', x.F, x.lim, '', { hesap: `${x.ad ? x.ad + ': ' : ''}Bishop yöntemi, ${i ? `kh = ${k2(x.kh, 3)}, ` : ''}R = ${k2(x.R)} m; en elverişsiz daire ön ucun ${k2(-x.xa)} m önünde çıkar, arka ucun ${k2(x.xb - a.B)} m arkasında başlar${kk === 'ec' ? g.yak === 'da2' && !i ? '; sınır 1,35 · 1,1' : '; tanφ′ ve c′ 1,25’e, cu 1,4’e bölündü' : C && !(c('FSg') > 0) ? '; IBC sayı vermez, sınır uygulamadaki değerdir' : ''}`, ...(not && { not }) }));
    });
  }
  /* Oturma */
  { const { ot, es } = o, md = T ? 'TBDY 16.8.3.4' : C ? 'IBC 1808.2' : 'EN 1997-1 6.6.2', mm = x => k2(x * 1000), lim = c('otl') > 0 ? c('otl') : 50;
    if (!es) L.push(eksik(md, 'Oturma', 'Temel zemininin sıkışma modülü Es girilmedi; oturma hesaplanmadı'));
    else if (!ot) L.push(eksik(md, 'Oturma', 'Katsayısız yüklerde bileşke kuvvet tabanın dışında; oturma hesaplanamadı'));
    else {
      const derin = !(c('zk') > 0) && ot.dip > (g.kt ? tabakalar(g).reduce((t, k) => t + k.t, 0) + .01 : 3 * a.B), not = [ot.enb * 1000 > lim ? 'Temeli genişletmek, zemini iyileştirmek ya da dolguyu duvardan önce yapıp beklemek oturmayı azaltır' : '', derin ? `${g.kt ? 'Son tabaka aşağı doğru sürdürüldü. ' : ''}Sağlam tabaka daha yukarıdaysa derinliğini “Sıkışan zeminin kalınlığı” alanına yazın; oturma küçülür` : ''].filter(Boolean).join('. ');
      L.push(enCok(md, 'Oturma', ot.enb * 1000, lim, 'mm', { hesap: `${ot.ad ? ot.ad + ': ' : ''}ön uçta ${mm(ot.on)}, arka uçta ${mm(ot.arka)}, ortalama ${mm(ot.ort)} mm; ${k2(ot.dip)} m derinliğe kadar${c('zk') > 0 ? '' : ' (gerilme artışı ilk gerilmenin %20’si)'}, ${kk === 'ec' ? 'G + ψ2Q' : 'katsayısız yüklerle'}${g.yd !== false ? '; arkadaki yeni dolgunun ağırlığı da sayıldı' : ''}`, ...(not && { not }) }));
      const t = (ot.on - ot.arka) / a.B * ot.H; L.push(bilgi(md, 'Duvarın dönmesi', Math.abs(t) < 5e-4 ? 'İki uç aynı oturuyor; duvar dönmüyor' : `Oturma farkından duvarın tepesi ${mm(Math.abs(t))} mm ${t > 0 ? 'öne' : 'arkaya'} gider (1/${tr(ot.H / Math.abs(t), 0)})`, { hesap: 'Gövdenin eğilmesi ve depremdeki ötelenme ayrıdır' }));
    }
  }
  /* Örtü ve kalınlık */
  const cb = Math.max(c('cv'), c('cux'));
  if (T) L.push(enAz('TS 500 9.5.1', 'Net beton örtüsü (zeminle temas)', Math.min(c('pp'), c('pt')) * 10, 50, 'mm'), enAz('TS 500 10.3.2', 'Temel kalınlığı', h, 25, 'cm'));
  else if (C) L.push(enAz(A + '20.5.1.3.1', 'Net beton örtüsü, temel altı', c('pt') * 10, 75, 'mm', { hesap: 'Zemine doğrudan dökülen yüz' }), enAz(A + '20.5.1.3.1', 'Net beton örtüsü, kalıplı yüzler', c('pp') * 10, cb > 16 ? 50 : 40, 'mm', { hesap: 'Zeminle temas eden kalıplı yüz' }), enAz(A + '13.3.1.2', 'Temelin faydalı yüksekliği', he.da * 10, 150, 'mm'));
  else L.push(enAz(E2 + '4.4.1.3(4)', 'Net beton örtüsü, temel altı', c('pt') * 10, 40, 'mm', { hesap: 'Grobeton üstüne; doğrudan zemine dökülüyorsa 75 mm' }), enAz(E2 + '4.4.1', 'Net beton örtüsü, kalıplı yüzler', c('pp') * 10, cnom(cb, 25), 'mm', { hesap: 'cnom = max(φ; cmin,dur; 10) + 10; XC4, plak (S3)' }));
  /* Kesitler */
  const Ag = asM(c('cv'), c('sv')), Ah = asM(c('ch'), c('sh')), Ax = asM(c('cax'), c('sax')), Ay = asM(c('cay'), c('say')), Ux = asM(c('cux'), c('sux')), Uy = asM(c('cuy'), c('suy')), ta = 100 * w.ta;
  S.asal(Ag, c('sv'), ta, he.dg, c('pp'), ', gövde');
  const dag = (As, s, asal, H_, yer) => { if (T) L.push(enAz('TS 500 11.2.3', 'Dağıtma donatısı, ' + yer, As, asal / 5, 'mm²/m', { hesap: 'Asal donatının 1/5’i' }), enCok('TS 500 11.2.3', 'Dağıtma aralığı, ' + yer, s, 30, 'cm')); else if (C) L.push(enAz(A + '24.4.3.2', 'Dağıtma donatısı, ' + yer, 2 * As, 18 * H_, 'mm²/m', { hesap: 'İki yüzün toplamı; büzülme ve sıcaklık, 0,0018·Ag' }), enCok(A + '24.4.3.3', 'Dağıtma aralığı, ' + yer, s * 10, Math.min(50 * H_, 450), 'mm', { hesap: 'min(5h; 450) mm' })); else L.push(enAz(E2 + '9.3.1.1(2)', 'Dağıtma donatısı, ' + yer, As, 0.2 * asal, 'mm²/m', { hesap: 'Asal donatının %20’si' }), enCok(E2 + '9.3.1.1(3)', 'Dağıtma aralığı, ' + yer, s * 10, Math.min(30 * H_, 400), 'mm', { hesap: 'min(3h; 400) mm' })); };
  dag(Ah, c('sh'), Ag, ta, 'gövde');
  if (T) for (const [ad, As, s, d] of [['alt asal', Ax, c('sax'), he.da], ['üst asal', Ux, c('sux'), he.du], ['alt boyuna', Ay, c('say'), he.da - c('cax') / 20 - c('cay') / 20], ['üst boyuna', Uy, c('suy'), he.du - c('cux') / 20 - c('cuy') / 20]]) L.push(enAz('TS 500 10.3.3', `Temelde donatı oranı, ${ad}`, As / (1e4 * d) * 100, 0.2, '%'), enCok('TS 500 10.3.3', `Temelde donatı aralığı, ${ad}`, s, 25, 'cm'));
  else { S.asal(Ax, c('sax'), h, he.da, c('pt'), ', temel altı'); S.asal(Ux, c('sux'), h, he.du, c('pp'), ', temel üstü'); dag(Math.min(Ay, Uy), Math.max(c('say'), c('suy')), Math.max(Ax, Ux), h, 'temel'); }
  const E = (ad, x, As, d) => S.egilme(ad, Math.max(0, x.v), As, d, x.y.ad), rg = E('Gövde dibi', kes.gM, Ag, he.dg), ro = E('Ön ampatman, alt', kes.oM, Ax, he.da), ra = E('Arka ampatman, üst', kes.aM, Ux, he.du);
  if (kes.oT.v > 0.5) E('Ön ampatman, üst', kes.oT, Ux, he.du); if (kes.aT.v > 0.5) E('Arka ampatman, alt', kes.aT, Ax, he.da);
  const Rpk = w.dk > 0 ? (() => { const t = w.Df + w.dk, K = kPasif(c('fb')); return K * w.gb * (t * t - w.Df * w.Df) / 2; })() : 0, gd = kk === 'ec' ? 1.35 : 1.6;
  if (w.dk > 0) { const t = w.Df, kol = w.dk * (3 * t + 2 * w.dk) / (3 * (2 * t + w.dk)), d = 100 * w.dg - c('pt') - c('cd') / 20; S.egilme('Temel dişi', gd * Rpk * kol, asM(c('cd'), c('sd')), d, `${k2(gd, 2)} × önündeki pasif itki ${k2(Rpk)} kN/m`); S.kenetle('Diş firketesi, temelde', o.dl - 100 * w.dk + c('pt'), c('cd'), { h, oran: gd * Rpk * kol / S.satir.at(-1).Mr, fazla: true }); }
  S.sunek();
  const V = (x, As, d, kisa, ad, yer) => { S.kesme(Math.max(0, x.v), As, d, `${x.y.ad}; ${yer}`); L.at(-1).ad = ad; S.kesmeler.at(-1).ad = kisa; };
  V(kes.gV, Ag, he.dg, 'Gövde dibi', 'Gövdede kesme (etriyesiz)', 'temelin üstünden d yukarıda'); V(kes.oV, Ax, he.da, 'Ön ampatman', 'Ön ampatmanda kesme (etriyesiz)', T ? 'gövde yüzünde' : 'gövde yüzünden d uzakta'); V(kes.aV, Ux, he.du, 'Arka ampatman', 'Arka ampatmanda kesme (etriyesiz)', 'gövde yüzünde');
  /* Kenetlenme ve ek */
  const z = o.goz.arka, kan = (gn, cap) => gn >= 1.6 * cap - 1e-6;
  if (z) { S.kenetle('Gövde donatısı, temelde', z.gom, c('cv'), { h: 0, kanca: true, oran: Math.max(0, kes.gM.v) / rg.Mr, s: c('sv'), ek: '90° kanca' }); if (!z.tek) L.push(enAz(T ? 'TS 500 9.2.5' : C ? A + '25.5.2.1' : E2 + '8.7.3', 'Gövde dibinde bindirme', z.lap, z.lo, 'cm', { hesap: T ? 'ℓ0 = 1,5·ℓb: bütün çubuklar aynı kesitte ekli' : C ? 'B sınıfı ek, 1,3·ℓd' : 'l0 = α6·lb,rqd' })); }
  S.kenetle('Ön ampatman donatısı', c('on') - c('pp'), c('cax'), { h, kanca: kan(o.ga, c('cax')), oran: Math.max(0, kes.oM.v) / ro.Mr, s: c('sax') });
  S.kenetle('Arka ampatman donatısı', Math.min(c('arka'), c('on') + ta) - c('pp'), c('cux'), { ust: true, h, kanca: kan(o.gu, c('cux')), oran: Math.max(0, kes.aM.v) / ra.Mr, s: c('sux') });
  /* Çatlak: katsayısız yükler, φ′ karakteristik; Eurocode’da yarı kalıcı birleşim */
  { const p2 = kk !== 'ec' ? 1 : g.psi === '' || g.psi == null ? 0.3 : n0(g.psi), rl = hal.map(h => ({ ...h, r: he.D1({ b: { Q: p2 } }, h) })), eb = f => Math.max(...rl.map(f)), q = (ad, M, As, d, cap, s, h) => ({ ad, G: Math.max(0, M), Q: 0, As, d, cap, ara: s, h, cc: h - d - cap / 20 });
    S.catlak([q('gövde dibi', eb(x => govdeEtki(x.w, x.r, w.Hs).M), Ag, he.dg, c('cv'), c('sv'), ta), q('ön ampatman', eb(x => onEtki(x.w, x.r).M), Ax, he.da, c('cax'), c('sax'), h), q('arka ampatman', eb(x => arkaEtki(x.w, x.a, x.r).M), Ux, he.du, c('cux'), c('sux'), h)], { h, ort: g.ort || 'nem', duvar: true }); }
  L.push(uyari(T ? 'TBDY 16.6, 16.13' : C ? 'IBC 1803.5' : 'EN 1997-1 10, EN 1998-5 4.1.4', 'Hesabın dışında kalanlar', 'Sıvılaşma, suyun temelin altından sızıp zemini sürüklemesi, daire olmayan kayma yüzeyleri ve oturmanın ne kadar süreceği hesaplanmadı; zemin raporunda incelenmelidir'));
  return { liste: L, kapasite: S.kapasite([['Devrilme güvenliği, katsayısız', k2(fsS.dev, 2)], ['Kayma güvenliği, katsayısız', k2(fsS.kay, 2)], ...(o.tg.sta && kk !== 'ec' ? [['Toptan göçme güvenliği', k2(o.tg.sta.F, 2)]] : []), ...(o.ot ? [['Oturma', k2(o.ot.enb * 1000, 0) + ' mm']] : []), ['Temel genişliği', k2(a.B, 2) + ' m'], ['Toplam yükseklik', k2(o.H / 100, 2) + ' m']]) };
}
export const etiket = g => `H ${tr((n0(g.Hs) + n0(g.h)) / 100, 2)} m · B ${tr((n0(g.on) + Math.max(n0(g.ta), n0(g.tu)) + n0(g.arka)) / 100, 2)} m`;
