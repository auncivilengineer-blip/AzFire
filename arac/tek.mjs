// Tek dosyalık sürümü proje köküne koyar: .tek/index.html → AzFire.html
import { readFileSync, writeFileSync, rmSync, statSync } from 'node:fs';
const kok = new URL('../', import.meta.url);
// Kitaplıkların metin sabitlerindeki U+FFFD, bozuk kodlama sanılmasın diye kaçış dizisi olarak yazılır
const html = readFileSync(new URL('.tek/index.html', kok), 'utf8').replaceAll('\uFFFD', '\\uFFFD');
writeFileSync(new URL('AzFire.html', kok), html);
rmSync(new URL('.tek/', kok), { recursive: true, force: true });
console.log(`AzFire.html  ${(statSync(new URL('AzFire.html', kok)).size / 1024).toFixed(0)} kB`);
