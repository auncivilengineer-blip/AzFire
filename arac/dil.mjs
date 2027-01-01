/* Çeviri derleyicisi. Kaynakta metinler Türkçe yazılır; derlemede sözlükte karşılığı olan her metin iki dilli hâle gelir:
     'Kolon'            → ($E ? "Column" : "Kolon")
     `N = ${a} kN`      → $d($E ? "…{0}…" : "…{0}…", a)
     <p>Çap {a} mm</p>  → <p>{$z($E ? … : …, a)}</p>
   $E, $d, $z: src/dil.js içindeki EN, doldur, dizi
   Dil sayfa açılırken bir kez seçilir (src/dil.js). Sözlük: dil/en/*.json, anahtar Türkçe metnin kendisi.
   Testler kaynağı bu dönüşüm olmadan çalıştırır; İngilizce koşu için arac/dil-yukle.mjs kullanılır. */
import { parse } from '@babel/parser';
import MagicString from 'magic-string';
import fs from 'node:fs';
import path from 'node:path';

export function sozlukOku(kok) {
  const d = path.join(kok, 'dil', 'en'), s = new Map();
  for (const f of fs.existsSync(d) ? fs.readdirSync(d).filter(f => f.endsWith('.json')).sort() : []) for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')))) s.set(k, v);
  return s;
}
/* Madde numarasıyla başlayan kısa metinler: "Tablo 21.2.1" → "Table 21.2.1" */
const MADDE = /^(Tablo|Denk\.|Bölüm|Ek|Şekil) ([\dA-Z][\w.\-–()]*)$/, M_EN = { Tablo: 'Table', 'Denk.': 'Eq.', Bölüm: 'Chapter', Ek: 'Annex', Şekil: 'Figure' };
const bul = (s, k) => s.has(k) ? s.get(k) : MADDE.test(k) ? k.replace(MADDE, (_, a, b) => M_EN[a] + ' ' + b) : undefined;
export const otomatik = k => MADDE.test(k);
/* Dil işlevleri ve örnek binanın verisi (kendi çevirisi var) taranmaz */
export const disarida = f => /(^|[\\/])(dil|bina)\.js$/.test(f);

/* JSX metninin boşluk kuralı: satır sonu çevresindeki boşluk atılır, satırlar tek boşlukla birleşir */
const jsxMetin = t => { const l = t.split(/\r\n|\n|\r/); let s = ''; l.forEach((x, i) => { let y = x.replace(/\t/g, ' '); if (i) y = y.replace(/^ +/, ''); if (i < l.length - 1) y = y.replace(/ +$/, ''); if (y) s += (s && i ? ' ' : '') + y; }); return s; };
const HARF = /[A-Za-zÇĞİÖŞÜçğıöşü%]/;
const NITELIK_YOK = /^(class|className|style|d|id|key|href|src|type|name|role|rel|target|viewBox|fill|stroke|stroke-.*|text-anchor|transform|for|tabIndex|data-.*|xmlns|preserveAspectRatio|inputMode|autocomplete|pattern|accept|s|k|v|kind)$/;

/* Dosyadaki çevrilebilir yerler: {k: anahtar, tip, n: düğüm, …} */
export function yerler(kod, dosya) {
  const ast = parse(kod, { sourceType: 'module', plugins: ['jsx'], sourceFilename: dosya, createParenthesizedExpressions: true }), l = [];
  const ekle = (k, tip, n, ek) => { const on = k.match(/^\s*/)[0], son = k.slice(on.length).match(/\s*$/)[0], oz = k.trim(); if (oz && (HARF.test(oz.replace(/\{\d+\}/g, '')) || /\d,\d/.test(oz))) l.push({ k: oz, on, son, tip, n, satir: n.loc.start.line, ...ek }); };
  const gez = (n, ust, ad) => {
    if (!n || typeof n.type !== 'string') return;
    switch (n.type) {
      case 'ImportDeclaration': case 'ExportAllDeclaration': case 'Directive': return;
      case 'StringLiteral':
        if ((ust.type === 'ObjectProperty' || ust.type === 'MemberExpression') && (ad === 'key' || ad === 'property')) return;
        if (ust.type === 'ImportExpression' || (ust.type === 'CallExpression' && ust.callee.type === 'Import')) return;
        ekle(n.value, ust.type === 'JSXAttribute' ? 'nitelik' : 'dizgi', n, { ust: ust.type, baglam: ust.type === 'JSXAttribute' ? ust.name.name : ust.type === 'BinaryExpression' ? ust.operator : ust.type === 'SwitchCase' ? 'case' : '', yok: ust.type === 'JSXAttribute' && NITELIK_YOK.test(String(ust.name.name)) }); return;
      case 'TaggedTemplateExpression': gez(n.quasi, n, 'quasi-etiketli'); return;
      case 'TemplateLiteral': if (ad !== 'quasi-etiketli') ekle(n.quasis.map((q, i) => q.value.cooked + (i < n.expressions.length ? `{${i}}` : '')).join(''), 'sablon', n); n.expressions.forEach(e => gez(e, n, 'expressions')); return;
      case 'JSXElement': case 'JSXFragment': {
        if (n.openingElement) for (const a of n.openingElement.attributes) a.type === 'JSXSpreadAttribute' ? gez(a.argument, a, 'argument') : a.value && gez(a.value, a, 'value');
        const c = n.children.filter(x => !(x.type === 'JSXExpressionContainer' && x.expression.type === 'JSXEmptyExpression') && !(x.type === 'JSXText' && !jsxMetin(x.value))); let i = 0;
        if (c.some(x => x.type === 'JSXText' && HARF.test(x.value))) ekle(c.map(x => x.type === 'JSXText' ? jsxMetin(x.value).replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&') : `{${i++}}`).join(''), 'jsx', n, { c });
        for (const x of c) if (x.type !== 'JSXText') gez(x.type === 'JSXExpressionContainer' ? x.expression : x, n, 'children'); return;
      }
    }
    for (const k of Object.keys(n)) { if (k === 'loc' || k === 'extra' || /Comments$/.test(k)) continue; const v = n[k]; if (Array.isArray(v)) v.forEach(x => gez(x, n, k)); else if (v && typeof v.type === 'string') gez(v, n, k); }
  };
  gez(ast.program, ast, 'program'); return l;
}

export function cevir(kod, dosya, sozluk, dilYolu) {
  const s = new MagicString(kod), J = JSON.stringify, kul = new Set(), koy = (a, b, t) => a === b ? s.appendLeft(a, t) : s.overwrite(a, b, t); // bitişik iki etiketin arası boştur
  for (const y of yerler(kod, dosya)) {
    const en = y.yok ? undefined : bul(sozluk, y.k); if (en === undefined || en === y.k) continue;
    const sec = `$E?${J(y.on + en + y.son)}:${J(y.on + y.k + y.son)}`, n = y.n; kul.add('EN as $E');
    if (y.tip === 'dizgi') s.overwrite(n.start, n.end, `(${sec})`); else if (y.tip === 'nitelik') s.overwrite(n.start, n.end, `{${sec}}`);
    else if (y.tip === 'sablon') {
      if (!n.expressions.length) { s.overwrite(n.start, n.end, `(${sec})`); continue; } kul.add('doldur as $d');
      n.expressions.forEach((e, i) => { const bas = i ? n.expressions[i - 1].end : n.start; s.overwrite(bas, kod.lastIndexOf('{', e.start) + 1, i ? ',' : `$d(${sec},`); }); s.overwrite(n.expressions.at(-1).end, n.end, ')');
    } else {
      const ic = y.c.filter(x => x.type !== 'JSXText'), a = (n.openingElement || n.openingFragment).end, b = (n.closingElement || n.closingFragment).start;
      if (!ic.length) { s.overwrite(a, b, `{${sec}}`); continue; } kul.add('dizi as $z'); let p = a;
      ic.forEach((x, i) => { const e = x.type === 'JSXExpressionContainer' ? x.expression : x; koy(p, e.start, i ? ',' : `{$z(${sec},`); p = e.end; }); koy(p, b, ')}');
    }
  }
  if (!kul.size) return null;
  s.prepend(`import{${[...kul].join(',')}}from${J(dilYolu)};`); return { code: s.toString(), map: s.generateMap({ source: dosya, hires: true }) };
}

/* Vite eklentisi */
export const dilEklenti = kok => { let soz; const src = path.join(kok, 'src').replace(/\\/g, '/'); return {
  name: 'azfire-dil', enforce: 'pre', buildStart() { soz = sozlukOku(kok); },
  transform(kod, id) { const f = id.replace(/\\/g, '/').split('?')[0]; if (!f.startsWith(src) || !/\.jsx?$/.test(f) || disarida(f)) return null; return cevir(kod, f, soz, src + '/dil.js'); }
}; };
