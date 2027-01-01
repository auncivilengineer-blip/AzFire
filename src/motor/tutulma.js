/* Çubukların etriye ve çirozla tutulması. Konumlar cm, çap mm, sonuçlar mm. */
/* poz: yüz boyunca çubuk merkezleri, tut: tutulan iç çubuklar (uçtakiler her zaman tutulur).
   ara: tutulan çubuklar arası en büyük merkez aralığı, acik: tutulmayan çubuktan en yakın tutulana en büyük net uzaklık,
   yan: yan yana tutulmayan iki çubuk var mı */
export function yuzTut(poz, tut, cap) {
  const p = [...poz].sort((a, b) => a - b), n = p.length, t = p.map((x, i) => i === 0 || i === n - 1 || tut.some(y => Math.abs(x - y) < 0.05)), T = p.filter((_, i) => t[i]);
  let ara = 0, acik = 0, yan = false; const dizi = [];
  for (let i = 1; i < T.length; i++) { const d = (T[i] - T[i - 1]) * 10; ara = Math.max(ara, d); dizi.push(d); }
  p.forEach((x, i) => { if (!t[i]) { acik = Math.max(acik, Math.min(...T.map(y => Math.abs(y - x))) * 10 - cap); if (!t[i + 1] && i + 1 < n) yan = true; } });
  return { ara, acik, yan, dizi, n: T.length };
}
/* Etriye kolunun tuttuğu çubuk: kola en yakın çubuk, 4 cm içindeyse */
export const kolCubuk = (poz, kol) => kol.map(y => poz.reduce((a, x) => Math.abs(x - y) < Math.abs(a - y) ? x : a, Infinity)).filter((x, i) => Math.abs(x - kol[i]) <= 4);
/* Dikdörtgen kesit (kolon ya da perde uç bölgesi): X × Y köşe çubuğu yarı aralıkları */
export function kesitTut({ X, Y, nx, ny, kolX, kolY, cap }) {
  const d = (R, n) => Array.from({ length: n }, (_, i) => -R + 2 * R * i / (n - 1)), a = yuzTut(d(X, nx), kolX, cap), b = yuzTut(d(Y, ny), kolY, cap);
  return { b: a, h: b, ara: Math.max(a.ara, b.ara), acik: Math.max(a.acik, b.acik), yan: a.yan || b.yan, n: 2 * (a.n + b.n) - 4, dizi: [...a.dizi, ...a.dizi, ...b.dizi, ...b.dizi], hepsi: a.n === nx && b.n === ny };
}
