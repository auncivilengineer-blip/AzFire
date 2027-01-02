/* Excel dosyası: ara hücreler formüllüdür, çap boyu ya da adet değişince toplamlar da değişir. */
import * as A from '../motor/cekirdek.js';
import { birim } from '../motor/malzeme.js';
import { tr } from '../motor/bicim.js';
import { planOzeti } from '../motor/proje.js';
import { proDeprem, SIMGE } from '../motor/sismik.js';
import { kod, YONETMELIK } from '../motor/kural.js';
import { belge } from '../motor/belge.js';
import { TIP } from '../motor/eleman.js';
import { karsilasMetni } from './metin.js';
import { adHarita } from '../ui/PlanCiz.jsx';
import { cm, bugun } from '../ui/parcalar.jsx';
import { binaSatirlari, katTablo, tabanTablo } from '../ui/BinaSonuc.jsx';
import { halAd, haller, durumVek, elKuvvet, KUVVET_BAS } from '../ui/binaAd.js';
import { yerAdi } from '../motor/tasiyici/aktar.js';

/* bina: üç boyutlu çözüm; varsa katlar, modlar, taban tepkileri ve çubuk kuvvetleri de yazılır */
export async function excelKur(D, P, sonuc, bina = null) {
  const m1 = await import('exceljs'), ExcelJS = m1.default?.Workbook ? m1.default : m1;
  const w = new ExcelJS.Workbook(), ay = P.ayar, ZEM = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDDE3FA' } }, ince = { style: 'thin', color: { argb: 'FFBFC3C1' } }, cer = { top: ince, left: ince, bottom: ince, right: ince };
  w.creator = 'AzFire'; const yatay = { pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToHeight: 0 } }, dik = { pageSetup: { paperSize: 9, fitToPage: true, fitToHeight: 0 } };
  const harf = n => { let s = ''; while (n) { s = String.fromCharCode(65 + (n - 1) % 26) + s; n = Math.floor((n - 1) / 26); } return s; }, F = (formula, result) => ({ formula, result });
  const bas = (s, t) => { s.addRow([t]).font = { bold: true, size: 14 }; s.addRow([[ay.proje, ay.santiye, bugun()].filter(Boolean).join(' · ')]); s.addRow([]); };
  const baslik = (s, l) => { const r = s.addRow(l); r.eachCell(c => { c.font = { bold: true }; c.fill = ZEM; c.border = cer; c.alignment = { wrapText: true, vertical: 'middle' }; }); return r.number; };
  const cizgi = r => { r.eachCell({ includeEmpty: true }, c => { c.border = cer; }); return r; }, gen = (s, l) => l.forEach((x, i) => { s.getColumn(i + 1).width = x; });
  const l = P.pozlar.filter(p => !A.dogrula(p).length), m = P.metraj, caps = m.cap.map(c => c.cap), k0 = kod(ay), TR = k0 === 'tr', sm = SIMGE[k0];

  let s = w.addWorksheet('Metraj Cetveli', yatay);
  bas(s, 'Donatı metraj cetveli'); const hb = baslik(s, ['Poz', 'İmalat', 'Yeri', 'Şekil', 'Çap (mm)', 'a (cm)', 'b (cm)', 'c (cm)', 'Kesim boyu (m)', 'Adet', 'Benzer', 'Toplam adet', ...caps.map(c => 'Ø' + c + ' (m)')]);
  s.views = [{ state: 'frozen', ySplit: hb }]; const i0 = hb + 1;
  for (const p of l) {
    const h = A.pozHesap(p, ay), n = s.rowCount + 1, o = A.SEKIL[p.sekil].olcu, B = p.benzer === '' || p.benzer == null ? 1 : +p.benzer;
    const r = cizgi(s.addRow([p.poz, p.imalat || 'Genel', p.not, A.SEKIL[p.sekil].ad + (p.sekil === 'KIRIK' ? ', d = ' + tr(p.d, 1) : ''), +p.cap, ...['a', 'b', 'c'].map(k => o.includes(k) ? +p[k] : null), h.L / 1000, +p.adet, B, F(`J${n}*K${n}`, h.adet), ...caps.map((c, i) => F(`IF($E${n}=${harf(13 + i)}$${hb + l.length + 2},$I${n}*$L${n},0)`, +p.cap === c ? h.L * h.adet / 1000 : 0))]));
    r.getCell(9).numFmt = '0.00'; caps.forEach((c, i) => { r.getCell(13 + i).numFmt = '#,##0.00;-#,##0.00;'; });
  }
  const i1 = s.rowCount; let rT = 0;
  if (l.length) {
    const alt = (t, f, fmt, kalin) => { const r = s.addRow([...Array(11).fill(null), t, ...caps.map(f)]); r.eachCell(c => { c.border = cer; if (kalin) c.font = { bold: true }; }); caps.forEach((c, i) => { r.getCell(13 + i).numFmt = fmt; }); return r.number; };
    rT = alt('Toplam (m)', (c, i) => F(`SUM(${harf(13 + i)}${i0}:${harf(13 + i)}${i1})`, m.cap[i].metre), '#,##0.00');
    alt('Çap (mm)', c => c, '0'); const rB = alt('kg/m', c => birim(c), '0.000');
    const rK = alt('Ağırlık (kg)', (c, i) => F(`${harf(13 + i)}${rT}*${harf(13 + i)}${rB}`, m.cap[i].netKg), '#,##0.0', true);
    const g = s.addRow([...Array(11).fill(null), 'Genel toplam (kg)', F(`SUM(M${rK}:${harf(12 + caps.length)}${rK})`, m.netKg)]); g.font = { bold: true }; g.getCell(13).numFmt = '#,##0.0'; g.getCell(13).fill = ZEM;
  }
  gen(s, [8, 24, 32, 16, 8, 8, 8, 8, 11, 8, 8, 17, ...caps.map(() => 12)]);

  s = w.addWorksheet('Hakediş Özeti', dik); bas(s, 'Çaplara göre özet'); baslik(s, ['Çap (mm)', 'Boy (m)', 'kg/m', 'Ağırlık (kg)', 'Ek bindirmesi (kg, metraja dahil değil)', ...(TR ? ['ÇŞB pozu'] : [])]);
  const o0 = s.rowCount + 1; m.cap.forEach((c, i) => { const n = s.rowCount + 1, r = cizgi(s.addRow([c.cap, F(`'Metraj Cetveli'!${harf(13 + i)}${rT}`, c.metre), birim(c.cap), F(`B${n}*C${n}`, c.netKg), c.ekKg || 0, ...(TR ? [A.pozNo(c.cap) || '-'] : [])])); r.getCell(2).numFmt = '#,##0.00'; r.getCell(3).numFmt = '0.000'; r.getCell(4).numFmt = r.getCell(5).numFmt = '#,##0.0'; });
  const o1 = s.rowCount; s.addRow([]);
  if (TR && l.length) for (const [k, t] of [['15.160.1003', 'Ø8–Ø12 nervürlü çelik'], ['15.160.1004', 'Ø14–Ø28 nervürlü çelik']]) { const v = m.cap.filter(c => A.pozNo(c.cap) === k).reduce((a, c) => a + c.netKg, 0) / 1000, r = s.addRow([k, t, null, F(`SUMIF(F${o0}:F${o1},"${k}",D${o0}:D${o1})/1000`, v), 'ton']); r.font = { bold: true }; r.getCell(4).numFmt = '0.000'; }
  gen(s, [14, 24, 10, 14, 22, 15]);

  s = w.addWorksheet('Beton ve Kalıp', dik); bas(s, 'Beton, kalıp ve donatı oranı'); baslik(s, ['Eleman', 'Tür', 'İmalat', 'Adet', 'Beton, biri (m³)', 'Beton (m³)', 'Kalıp, biri (m²)', 'Kalıp (m²)', 'Donatı (kg)', 'kg/m³']);
  const b0 = s.rowCount + 1; for (const e of D.elemanlar) { const u = P.H.get(e.id)?.u, x = P.elm.find(y => y.id === e.id); if (!u || TIP[e.tip].sayimsiz) continue; const n = s.rowCount + 1, r = cizgi(s.addRow([e.ad, TIP[e.tip].ad, e.imalat, +e.benzer || 0, u.beton, F(`D${n}*E${n}`, x.beton), u.kalip, F(`D${n}*G${n}`, x.kalip), x.kg, F(`IF(F${n}=0,0,I${n}/F${n})`, x.oran)])); for (const c of [5, 6, 7, 8]) r.getCell(c).numFmt = '#,##0.00'; r.getCell(9).numFmt = r.getCell(10).numFmt = '#,##0.0'; }
  if (s.rowCount >= b0) { const n = s.rowCount, r = s.addRow(['Toplam', null, null, null, null, F(`SUM(F${b0}:F${n})`, P.beton), null, F(`SUM(H${b0}:H${n})`, P.kalip), F(`SUM(I${b0}:I${n})`, P.elm.reduce((t, x) => t + x.kg, 0)), F(`IF(F${n + 1}=0,0,I${n + 1}/F${n + 1})`, P.beton ? P.elm.reduce((t, x) => t + x.kg, 0) / P.beton : 0)]); r.font = { bold: true }; for (const c of [6, 8]) r.getCell(c).numFmt = '#,##0.00'; r.getCell(9).numFmt = r.getCell(10).numFmt = '#,##0.0'; }
  gen(s, [14, 16, 24, 8, 12, 12, 12, 12, 12, 10]);

  s = w.addWorksheet('Denetimler', yatay); bas(s, `Yönetmelik denetimleri, ${YONETMELIK[k0].ad}`); const dh = baslik(s, ['Eleman', 'Madde', 'Denetim', 'Hesaplanan ve sınır', 'Kullanım', 'Sonuç', 'Açıklama']); s.views = [{ state: 'frozen', ySplit: dh }];
  const AD = { uygun: 'Uygun', uygunsuz: 'UYGUN DEĞİL', uyari: 'Dikkat', bilgi: 'Bilgi' }, sat = (ad, x) => { const r = cizgi(s.addRow([ad, x.madde, x.ad, karsilasMetni(x) || '', x.oran != null && isFinite(x.oran) ? x.oran : null, AD[x.durum], [x.metin, x.hesap, x.not].filter(Boolean).join(' · ')])); r.getCell(5).numFmt = '0%'; r.getCell(7).alignment = { wrapText: true, vertical: 'top' }; if (x.durum === 'uygunsuz') r.getCell(6).font = { bold: true, color: { argb: 'FFB81F17' } }; };
  const iki = proDeprem(D), dep = iki.x, im = x => x.madde + x.ad + x.durum + (x.deger ?? x.metin), iv = new Set(iki.liste.map(im)); iki.liste.forEach(x => sat('Bina', x)); if (bina) binaSatirlari(bina).filter(x => !iv.has(im(x))).forEach(x => sat('Bina', x)); for (const e of D.elemanlar) { const h = P.H.get(e.id); h.hata ? s.addRow([e.ad, '', h.hata]) : h.liste.forEach(x => sat(e.ad, x)); }
  s.autoFilter = { from: { row: dh, column: 1 }, to: { row: s.rowCount, column: 7 } }; gen(s, [14, 20, 34, 26, 10, 14, 70]);

  if (dep.kat) {
    s = w.addWorksheet('Deprem', yatay); bas(s, belge(ay).excelDeprem);
    for (const [a, v] of dep.girdi) s.addRow([a, null, v]);
    for (const [yad, dep] of [[iki.y ? 'X yönü' : '', iki.x], ['Y yönü', iki.y]]) {
    if (!dep) continue; if (yad) { s.addRow([]); s.addRow([yad]).font = { bold: true }; }
    const pr = (a, v, f) => { const r = s.addRow([a, null, v]); r.getCell(3).numFmt = f; r.getCell(3).alignment = { horizontal: 'left' }; return r.number; }; pr(`Hâkim periyot ${sm.T} (s)`, dep.Tp, '0.000'); pr(sm.S + (k0 === 'aci' ? '' : ' (g)'), dep.SaR, '0.0000'); const rV = pr(`Taban kesmesi ${sm.V} (kN)`, dep.Vt, '#,##0'), rF = TR ? pr('Tepe kuvveti ΔFN (kN)', dep.dF, '#,##0') : 0, us = k0 === 'aci' ? pr('Dağılım üssü k', dep.k, '0.00') : 0; s.addRow([]);
    baslik(s, ['Kat', 'h (m)', 'H (m)', 'w (kN)', us ? 'w·H^k' : 'w·H', 'Fi (kN)', 'Vi (kN)', `Göreli öteleme ${sm.oran}`]); const ks = s.rowCount + 1, kn = ks + dep.kat.length - 1;
    dep.kat.forEach((k, i) => { const n = s.rowCount + 1, r = cizgi(s.addRow([k.ad, k.h, F(i ? `C${n - 1}+B${n}` : `B${n}`, k.H), k.w, us ? F(`D${n}*C${n}^$C$${us}`, k.w * k.H ** dep.k) : F(`C${n}*D${n}`, k.w * k.H), F(`${rF ? `($C$${rV}-$C$${rF})` : `$C$${rV}`}*E${n}/SUM($E$${ks}:$E$${kn})${rF && i === dep.kat.length - 1 ? `+$C$${rF}` : ''}`, k.F), F(`SUM(F${n}:F${kn})`, k.V), k.oran ?? null])); r.getCell(3).numFmt = '0.00'; r.getCell(5).numFmt = r.getCell(6).numFmt = r.getCell(7).numFmt = '#,##0'; r.getCell(8).numFmt = '0.00000'; });
    }
    gen(s, [24, 10, 14, 12, 14, 12, 12, 18]);
  }

  if (bina) {
    const d = bina.dep && !bina.dep.hata ? bina.dep : null, kl = katTablo(bina), e1 = (r, n, f) => { for (const c of n) r.getCell(c).numFmt = f; return r; }, mm = x => x == null ? null : x;
    s = w.addWorksheet('Bina Katlar', yatay); bas(s, 'Üç boyutlu çözüm: katlar, modlar ve taban kuvvetleri');
    baslik(s, ['Kat', 'Kot (m)', 'Ağırlık (kN)', ...(d ? ['Fx (kN)', 'Fy (kN)', 'Vx (kN)', 'Vy (kN)', `${sm.oran}, X`, `${sm.oran}, Y`, `${sm.eta}, X`, `${sm.eta}, Y`] : [])]); const k0_ = s.rowCount + 1;
    for (const k of [...kl].reverse()) { const r = cizgi(s.addRow([k.ad, k.z, k.w, ...(d ? [mm(k.Fx), mm(k.Fy), mm(k.Vx), mm(k.Vy), mm(k.ox), mm(k.oy), mm(k.ex), mm(k.ey)] : [])])); e1(r, [2], '0.00'); e1(r, [3, 4, 5, 6, 7], '#,##0'); e1(r, [8, 9], '0.00000'); e1(r, [10, 11], '0.00'); }
    { const n = s.rowCount, r = s.addRow(['Toplam', null, F(`SUM(C${k0_}:C${n})`, kl.reduce((t, k) => t + k.w, 0))]); r.font = { bold: true }; e1(r, [3], '#,##0'); }
    s.addRow([]); baslik(s, ['Mod', 'T (s)', 'X kütlesi', 'Y kütlesi', 'Burulma', 'X toplamı', 'Y toplamı']); const m0 = s.rowCount + 1; let mx = 0, my = 0;
    bina.mod.forEach((m, i) => { const n = s.rowCount + 1; mx += m.mx; my += m.my; const r = cizgi(s.addRow([i + 1, m.T, m.mx, m.my, m.mt, F(`SUM(C${m0}:C${n})`, mx), F(`SUM(D${m0}:D${n})`, my)])); e1(r, [2], '0.000'); e1(r, [3, 4, 5, 6, 7], '0.0%'); });
    s.addRow([]); s.addRow(['Taban kuvvetleri; EX depreminde X, EY depreminde Y yönündeki kesme ve moment. N basınçta artıdır.']); const ex = !!bina.hal.Ex; baslik(s, ['Eleman', 'Yer', 'N, G (kN)', 'N, Q (kN)', ...(ex ? ['N, EX (kN)', 'V, EX (kN)', 'M, EX (kNm)', 'N, EY (kN)', 'V, EY (kN)', 'M, EY (kNm)'] : [])]);
    for (const q of tabanTablo(bina)) e1(cizgi(s.addRow([q.ad, q.yer, mm(q.G), mm(q.Q), ...(ex ? [q.Nx, q.Vx, q.Mx, q.Ny, q.Vy, q.My].map(mm) : [])])), [3, 4, 5, 6, 7, 8, 9, 10], '#,##0.0'); gen(s, [16, 14, 13, 13, 13, 13, 13, 13, 13, 13, 13]);

    const hl = haller(bina).filter(h => h !== 'G+Q').map(h => [h, durumVek(bina, h).v]), B = bina.B;
    for (const [tip, sayfa] of [['kolon', 'Kolon Kuvvetleri'], ['perde', 'Perde Kuvvetleri'], ['kiris', 'Kiriş Kuvvetleri']]) {
      const l = bina.Dz[tip]; if (!l.length) continue; s = w.addWorksheet(sayfa, yatay); bas(s, `${sayfa}, katsayısız yük durumları`); const K = KUVVET_BAS[tip], bh = baslik(s, ['Eleman', 'Kat', 'Yer', 'Yük durumu', ...K.map(([a, b]) => b ? `${a}, ${b}` : a)]); s.views = [{ state: 'frozen', ySplit: bh }];
      for (const q of l) { const e = B[tip].find(x => x.no === q.no); if (!e) continue; const yer = tip === 'kolon' ? yerAdi(B, +e.x, +e.y) : yerAdi(B, +e.x1, +e.y1, +e.x2, +e.y2); for (const [h, v] of hl) { const u = elKuvvet(bina, v, tip, q.k, e); if (u) e1(s.addRow([e.p, B.kat[q.k].ad, yer, halAd(h), ...u]), K.map((_, i) => 5 + i), '#,##0.0'); } }
      s.addRow([tip === 'kiris' ? 'Açıklık momenti artı, mesnet momenti eksi işaretlidir.' : 'N basınçta artıdır.']); s.autoFilter = { from: { row: bh, column: 1 }, to: { row: s.rowCount - 1, column: 4 + K.length } }; gen(s, [10, 12, 14, 28, ...K.map(() => 14)]);
    }
  }

  s = w.addWorksheet('Sipariş', dik); bas(s, 'Demir sipariş listesi'); baslik(s, ['Çap (mm)', 'Çubuk boyu (m)', 'Adet', 'kg/m', 'Ağırlık (ton)', 'Not']); const s0 = s.rowCount + 1;
  for (const r of sonuc) { const n = s.rowCount + 1; if (!r.plan && !r.kangal) continue; const q = cizgi(r.kangal ? s.addRow([r.cap, r.kangalMm / 1000, 1, birim(r.cap), F(`B${n}*C${n}*D${n}/1000`, r.kangalMm * birim(r.cap) / 1e6), 'Kangal, toplam metre']) : s.addRow([r.cap, r.stok / 1000, r.plan.yeniCubuk, birim(r.cap), F(`B${n}*C${n}*D${n}/1000`, r.stok * r.plan.yeniCubuk * birim(r.cap) / 1e6), ''])); q.getCell(4).numFmt = '0.000'; q.getCell(5).numFmt = '0.000'; }
  if (s.rowCount >= s0) { const n = s.rowCount, r = s.addRow(['Toplam', null, null, null, F(`SUM(E${s0}:E${n})`, planOzeti(sonuc).yeniKg / 1000)]); r.font = { bold: true }; r.getCell(5).numFmt = '0.000'; } else s.addRow(['Kesilecek açık poz yok.']);
  gen(s, [10, 16, 10, 10, 14, 24]);

  s = w.addWorksheet('Kesim Planı', yatay); bas(s, 'Kesim planı'); baslik(s, ['Çap (mm)', 'Kaynak', 'Çubuk boyu (cm)', 'Çubuk adedi', 'Bir çubuktan kesilecekler', 'Artan (cm)', 'Artan parça']);
  for (const r of sonuc) if (r.plan) { const ad = adHarita(r); for (const k of r.plan.kaliplar) { const q = cizgi(s.addRow([r.cap, k.kaynak === 'artik' ? 'Stok ' + k.artikId : 'Yeni', k.stokBoy / 10, k.adet, k.parcalar.map(x => `${x.adet} × ${cm(x.boy)} (${ad.get(x.boy).join(', ')})`).join(' + '), k.artan / 10, k.artan <= 0 ? '-' : k.artan >= r.esik ? 'Stoka' : 'Hurda'])); q.getCell(5).alignment = { wrapText: true }; } }
  gen(s, [10, 12, 12, 12, 70, 11, 12]);

  s = w.addWorksheet('Artık Stoku', dik); bas(s, 'Artık parça stoku'); baslik(s, ['Kod', 'Çap (mm)', 'Boy (cm)', 'Adet', 'Kaynak']); for (const a of D.stok) cizgi(s.addRow([a.id, a.cap, a.boy, a.adet, a.kaynak])); gen(s, [10, 10, 10, 10, 20]);
  return w;
}
// Her çalışma sayfası: { ad, sat }; sat.nos özgün satır numaraları
export async function excelSayfalar(f) {
  if (/\.xls$/i.test(f.name)) throw new Error('Eski .xls biçimi okunmuyor. Excel’de .xlsx olarak kaydedin.');
  if (!/\.xlsx$/i.test(f.name)) { const s = A.metniAyir(await f.text()), n = Math.max(0, ...s.map(x => x.length)), y = s.map(x => [...x, ...Array(n - x.length).fill('')]); return y.length ? [{ ad: f.name, sat: y }] : []; }
  const m1 = await import('exceljs'), ExcelJS = m1.default?.Workbook ? m1.default : m1, w = new ExcelJS.Workbook(); await w.xlsx.load(await f.arrayBuffer());
  const d = v => v == null ? '' : typeof v === 'object' ? (v.result !== undefined ? d(v.result) : v.richText ? v.richText.map(x => x.text).join('') : v.text !== undefined ? d(v.text) : v instanceof Date ? v.toLocaleDateString('tr-TR') : '') : v, cik = [];
  w.eachSheet(s => { const r = []; s.eachRow(x => { const a = []; for (let i = 1; i <= Math.min(30, s.columnCount); i++) a.push(d(x.getCell(i).value)); if (a.some(y => y !== '')) { a.no = x.number; r.push(a); } }); if (!r.length) return; const k = r[0].map((_, i) => r.some(x => x[i] !== '')), y = r.map(x => x.filter((_, i) => k[i])); y.nos = r.map(x => x.no); cik.push({ ad: s.name, sat: y }); });
  if (!cik.length) throw new Error('Dosyada dolu satır bulunamadı.');
  return cik;
}
export async function excelOku(f) { const l = await excelSayfalar(f), puan = s => A.haritaOner(s.sat).harita.filter(Boolean).length; return l.reduce((a, b) => puan(b) > puan(a) ? b : a, l[0])?.sat || []; }
// Tek tablolu çalışma kitabı
export async function tabloVer(ad, sat) {
  const m1 = await import('exceljs'), ExcelJS = m1.default?.Workbook ? m1.default : m1, w = new ExcelJS.Workbook(), s = w.addWorksheet(ad, { views: [{ state: 'frozen', ySplit: 1 }] }); w.creator = 'AzFire';
  s.addRows(sat); s.getRow(1).font = { bold: true }; sat[0].forEach((_, i) => { s.getColumn(i + 1).width = Math.min(34, 3 + Math.max(...sat.map(r => String(r[i] ?? '').length))); });
  return new Blob([await w.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
