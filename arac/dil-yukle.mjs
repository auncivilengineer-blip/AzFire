/* Testler için: kaynak dosyaları derleyicinin yaptığı gibi çevirerek yükler.
   AZ_DIL=en node --import ./arac/dil-yukle.mjs --test "test/*.test.js" */
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { cevir, sozlukOku, disarida } from './dil.mjs';
const kok = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), soz = sozlukOku(kok), src = pathToFileURL(path.join(kok, 'src')).href + '/', dil = src + 'dil.js';
registerHooks({
  load(url, ctx, sonraki) {
    const r = sonraki(url, ctx); if (!url.startsWith(src) || !url.endsWith('.js') || disarida(url) || r.source == null) return r;
    const c = cevir(String(r.source), fileURLToPath(url), soz, dil); return c ? { ...r, source: c.code } : r;
  }
});
