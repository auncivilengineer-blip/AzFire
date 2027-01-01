// Programla dağıtılan kitaplıkların lisans metinlerini UCUNCU_TARAF.md dosyasına yazar: node arac/lisans.mjs
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const kok = new URL('../', import.meta.url), kilit = JSON.parse(readFileSync(new URL('package-lock.json', kok), 'utf8'));
const dogrudan = Object.keys(kilit.packages[''].dependencies), metin = new Map(), liste = [];
for (const [yol, k] of Object.entries(kilit.packages)) {
  if (!yol || k.dev || k.optional || k.peer) continue;
  const d = new URL(yol + '/', kok); if (!existsSync(d)) continue;
  const p = JSON.parse(readFileSync(new URL('package.json', d), 'utf8')), ad = p.name + ' ' + p.version, lis = typeof p.license === 'string' ? p.license : p.license?.type || p.licenses?.map(x => x.type).join(' ya da ') || 'bildirilmemiş';
  const f = readdirSync(d).find(x => /^(licen[cs]e|copying)/i.test(x)), t = f ? readFileSync(new URL(f, d), 'utf8').replace(/\r/g, '').trim() : '';
  const tel = t.split('\n').map(s => s.trim()).filter(s => /^(copyright|\(c\)|©)/i.test(s) && !/notice|owner|holder|license|statement/i.test(s)).slice(0, 3), govde = t.split('\n').filter(s => !tel.includes(s.trim())).join('\n').replace(/\s+/g, ' ').trim().toLowerCase();
  liste.push({ ad, isim: p.name, lis, tel: tel.join('; ').replace(/\|/g, '/') }); if (t) { if (!metin.has(govde)) metin.set(govde, { t, adlar: [] }); metin.get(govde).adlar.push(ad); }
}
liste.sort((a, b) => dogrudan.includes(b.isim) - dogrudan.includes(a.isim) || a.ad.localeCompare(b.ad));
const satir = l => l.map(x => `| ${x.ad} | ${x.lis} | ${x.tel} |`).join('\n'), bas = '| Kitaplık | Lisans | Telif |\n|---|---|---|\n', d1 = liste.filter(x => dogrudan.includes(x.isim)), d2 = liste.filter(x => !dogrudan.includes(x.isim));
writeFileSync(new URL('UCUNCU_TARAF.md', kok), `# Üçüncü taraf kitaplıklar\n\nAzFire aşağıdaki açık kaynak kitaplıkları kullanır. Lisans metinleri dosyanın sonundadır. Bu dosya \`node arac/lisans.mjs\` ile üretilir.\n\n## Doğrudan kullanılanlar\n\n${bas}${satir(d1)}\n\n## Bunların kullandıkları\n\n${bas}${satir(d2)}\n\n## Lisans metinleri\n\n${[...metin.values()].map(m => `### ${m.adlar.join(', ')}\n\n\`\`\`text\n${m.t.replaceAll('```', "'''")}\n\`\`\``).join('\n\n')}\n`);
console.log(liste.length, 'kitaplık', metin.size, 'farklı metin');
