/* Üst üste gelen düşey elemanlar: çubukların kat arasında nasıl geçtiği ve aradaki denetimler.
   Alttaki eleman üsttekinin `alt` alanında durur; ctx.ust o elemanın üstüne oturanlardır. */
import { enAz, enCok, uyari, bilgi, n0, tr } from './bicim.js';
import { alan } from './malzeme.js';

export const altAlan = (tip, ad) => ({ k: 'alt', ad: ad === 'kolon' ? 'Alttaki kolon' : 'Alttaki perde', t: 'secim', s: c => [['', 'Seçilmedi'], ...(c ? c.elemanlar.filter(e => e.tip === tip).map(e => [e.id, e.ad]) : [])], kosul: g => g.konum !== 'temel', ip: 'Donatının kattan kata sürekliliği denetlenir' });
export const altBul = (g, ctx, tip) => g.konum !== 'temel' && g.alt && ctx ? (ctx.elemanlar || []).find(e => e.id === g.alt && e.tip === tip && e.g !== g) || null : null;

/* Üst çubukları alttakilerle bire bir eşler (cm). olur(d, üst, alt): bu çift geçebilir mi?
   Yakın çiftler önce alınır; açıkta kalan çubuk için eşler kaydırılır, böylece eşleşen sayı en büyük olur. */
export function eslestir(ust, alt, dx, dy, olur) {
  const uz = ust.map(u => alt.map(a => Math.hypot(u.x + dx - a.x, u.y + dy - a.y))), kom = uz.map((l, i) => l.map((d, j) => [d, j]).filter(([d, j]) => olur(d, ust[i], alt[j])).sort((p, q) => p[0] - q[0]).map(p => p[1]));
  const A = new Map(), U = new Map(), c = kom.flatMap((l, i) => l.map(j => [uz[i][j], i, j])).sort((p, q) => p[0] - q[0]);
  for (const [, i, j] of c) if (!U.has(i) && !A.has(j)) { U.set(i, j); A.set(j, i); }
  const dene = (i, gor) => { for (const j of kom[i]) { if (gor.has(j)) continue; gor.add(j); if (!A.has(j) || dene(A.get(j), gor)) { A.set(j, i); U.set(i, j); return true; } } return false; };
  ust.forEach((_, i) => { if (!U.has(i)) dene(i, new Set()); });
  return { cift: [...U].map(([i, j]) => ({ u: ust[i], a: alt[j], d: uz[i][j] })), acik: ust.flatMap((u, i) => U.has(i) ? [] : [{ u, d: Math.min(Infinity, ...uz[i]) }]), bosA: alt.length - A.size };
}
export const alanTop = l => l.reduce((t, c) => t + alan(c.cap), 0);
const yok = (g, ctx, madde, ne) => g.alt && !altBul(g, ctx, ne) ? uyari(madde, 'Alt katla süreklilik', 'Seçilen alt kat elemanı projede yok; süreklilik denetlenmedi') : bilgi(madde, 'Alt katla süreklilik', 'Alttaki eleman seçilmedi; donatının kattan kata sürekliliği denetlenmedi');
const konumlar = (alt, L, madde) => { if (alt.g.konum === 'son') L.push(uyari(madde, 'Alt katla süreklilik', `${alt.ad} son kat olarak tanımlı, donatısı gönyeyle bitiyor; kat konumunu “Ara kat” yapın`)); };

/* o, a: uret() özetleri; lb: alttaki çubuğun kenetlenme boyu (cm) */
export function kolonSurek(g, o, ctx, { a, alt, lb, madde, oran, ust = 6, ken: kenY, manson }) {
  const L = [];
  if (g.konum === 'temel') return L;
  if (!alt) return [yok(g, ctx, madde, 'kolon')];
  konumlar(alt, L, madde);
  const kx = n0(g.kx), ky = n0(g.ky), hk = Math.max(1, n0(alt.g.hk)), cu = n0(g.cb), ca = n0(alt.g.cb), e = eslestir(o.cub, a.cub, kx, ky, d => d / hk <= 1 / 6 + 1e-9), fazlaU = Math.max(0, o.cub.length - a.cub.length), don = e.acik.length - fazlaU, fazlaA = e.bosA - Math.max(0, don);
  const mk = Math.max(0, ...e.cift.map(p => p.d)), As = o.cub.length * alan(cu) + a.cub.length * alan(ca), tasma = Math.max(o.b / 2 + Math.abs(kx) - a.b / 2, o.h / 2 + Math.abs(ky) - a.h / 2);
  if (tasma > 0.05) L.push(uyari(madde, 'Kesitin alt kolona oturması', `Kolon ${alt.ad} kesitinden ${tr(tasma, 1)} cm taşıyor. Taşan kısmın donatısı altta yok; yükün alt kolona nasıl geçtiği ayrıca gösterilmeli`));
  const ken = kenY || `alttaki çubuk karşı kirişin içinde en az ${tr(Math.max(1.5 * lb, 4 * ca), 0)} cm (1,5ℓb ve 40φ) kenetlenir, üst kat çubuğu ayrı filizle başlar`;
  if (don <= 0) L.push(enCok(madde, 'Birleşimde çubuk eğimi', mk / hk, 1 / 6, '', { hesap: `En büyük kayma ${tr(mk, 1)} cm, birleşim derinliği ${tr(hk, 0)} cm (${alt.ad})` }));
  else L.push(uyari(madde, 'Birleşimde çubuk eğimi', `${don} çubuk 1/6 eğimle geçemiyor (en büyük kayma ${tr(Math.max(...e.acik.map(p => p.d)), 1)} cm, birleşim ${tr(hk, 0)} cm): ${ken}`));
  if (fazlaU) L.push(uyari(madde, 'Alt katta karşılığı olmayan çubuk', `${fazlaU}Ø${cu} çubuğun altında ${alt.ad} donatısı yok; alt kolona kenetlenen ayrı filiz gerekir`));
  if (fazlaA > 0) L.push(bilgi(madde, 'Bu katta biten çubuk', `${alt.ad} donatısından ${fazlaA}Ø${ca} çubuk bu kata geçmiyor; kirişin içinde kenetlenir`));
  if (g.ekTip === 'manson') { if (cu !== ca) L.push(uyari(manson || madde.replace(/7\.3\.3\.2|7\.7\.3/, x => x === '7.7.3' ? x : '7.3.3.3'), 'Manşon çapı', `Alttaki çubuk Ø${ca}, bu kattaki Ø${cu}: çap geçişli (redüksiyon) manşon gerekir`)); }
  else L.push(enCok(oran, 'Bindirmede gerçek donatı oranı', As / (o.Ac * 100) * 100, ust, '%', { hesap: `${alt.ad} ${a.cub.length}Ø${ca} + bu kat ${o.cub.length}Ø${cu}` }));
  return L;
}

/* kur: { ek, don, boy, taban, ara(ℓ0, çap) → cm, araYaz } ACI ve Eurocode için; verilmezse TBDY 2018 ve TS 500 */
export function perdeSurek(g, o, ctx, { a, alt, md, parca, kur }) {
  const L = [], madde = kur ? kur.ek : 'TS 500 9.2.2', mDon = kur ? kur.don : md('7.6.5.1'), mBoy = kur ? kur.boy : md('7.6.2.2'), mTab = kur ? kur.taban : md('7.6.6.3');
  if (g.konum === 'temel') return L;
  if (!alt) return [yok(g, ctx, madde, parca ? 'kperde' : 'perde')];
  konumlar(alt, L, madde);
  const kx = n0(g.kx), ky = n0(g.ky), ayir = (l, r) => l.filter(c => c.rol === r);
  // Bitişik olmayan bindirmede net aralık ℓ0/6 ve 100 mm ile sınırlıdır; gövde çubuğu alttaki uç bölgesi çubuğuna da eklenebilir
  const l0R = { boyuna: o.l0u, govde: o.l0d }, net = (d, u, q) => Math.max(0, d - (u.cap + q.cap) / 20), mans = r => r === 'boyuna' && o.manson, sinirR = (r, c) => mans(r) ? 0.5 : kur ? kur.ara(l0R[r], c) : Math.min(l0R[r] / 6, 10), e = eslestir(o.cubuk, a.cubuk, kx, ky, (d, u, q) => (mans(u.rol) ? d : net(d, u, q)) <= sinirR(u.rol, Math.min(u.cap, q.cap)) + 1e-9);
  for (const [rol, ad, l0, uyKat] of [['boyuna', 'uç bölgesi', o.l0u, 1], ['govde', 'gövde', o.l0d, 0]]) {
    const U = ayir(o.cubuk, rol), A = ayir(a.cubuk, rol); if (!U.length) continue;
    const iyi = e.cift.filter(p => p.u.rol === rol), kotu = e.acik.filter(p => p.u.rol === rol).length, sinir = sinirR(rol, Math.min(...U.map(c => c.cap), ...A.map(c => c.cap))), ara = p => net(p.d, p.u, p.a);
    if (mans(rol)) { L.push(kotu ? uyari(madde, 'Manşonlu çubukların hizası', `${kotu} çubuk ${alt.ad} çubuğuyla aynı eksende değil; manşon takılamaz`) : bilgi(madde, 'Manşonlu çubukların hizası', `${iyi.length} çubuk ${alt.ad} çubuğuyla aynı eksende`)); } else
    if (!kotu) L.push(enCok(madde, `Alt kat çubuğuyla bindirme aralığı, ${ad}`, Math.max(0, ...iyi.map(ara)) * 10, sinir * 10, 'mm', { hesap: `${kur ? kur.araYaz : 'min(ℓ0/6; 100 mm)'}, ℓ0 = ${tr(l0, 0)} cm; ${alt.ad} ile ${iyi.length} çubuk eşleşti` }));
    else L.push(uyari(madde, `Alt kat çubuğuyla bindirme aralığı, ${ad}`, `${kotu} çubuğun yakınında ${alt.ad} çubuğu yok (aralık sınırı ${tr(sinir, 1)} cm); alt perdeye kenetlenen ayrı filiz gerekir`));
    if (uyKat && A.length) {
      const AU = alanTop(U), AA = alanTop(A);
      if (AU > AA * 1.001) L.push(uyari(mDon, 'Uç bölgesi donatısı yukarıda artıyor', `${alt.ad}: ${tr(AA, 0)} mm², bu kat: ${tr(AU, 0)} mm²; artan donatı altta sürmüyor`));
      else if (AU < AA * 0.999 || Math.abs(n0(g.lu) - n0(alt.g.lu)) > 0.1) L.push(bilgi(mDon, 'Uç bölgesi geçişi', `Uç bölgesi donatısı ${alt.ad} perdesine göre %${tr((1 - AU / AA) * 100, 0)} az${kur ? '' : '; geometri ve donatı geçişi üç kat boyunca kademeli yapılır'}`));
    }
  }
  if (!parca) {
    const Lu = n0(g.Lw), La = n0(alt.g.Lw);
    if (Lu > La + 0.05) L.push(uyari(mBoy, 'Perde boyu yukarıda artıyor', `${alt.ad}: ${tr(La, 0)} cm, bu kat: ${tr(Lu, 0)} cm; taşan kısmın altında perde yok`));
    if (!kur && Lu < 0.8 * La && !g.kritik) L.push(uyari(mBoy, 'Kritik perde yüksekliği', `Perde boyu ${alt.ad} perdesine göre %${tr((1 - Lu / La) * 100, 0)} kısa (> %20): kritik yükseklik bu kattan yeniden başlar`));
  }
  if (g.taban && !alt.g.taban && g.taban !== alt.id) L.push(uyari(mTab, 'Taban ve alt kat seçimi', `${alt.ad} taban kesiti olarak tanımlı, bu perde ise başka bir taban gösteriyor`));
  return L;
}
