import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { fileURLToPath } from 'node:url';
import { dilEklenti } from './arac/dil.mjs';

/* Çevrimdışı açılış için sw.js: derlemede çıkan dosyaların listesini içine yazar */
const swYaz = () => ({
  name: 'azfire-sw', apply: 'build',
  generateBundle(_, paket) {
    const l = ['./', ...Object.keys(paket).filter(f => !f.endsWith('.map') && f !== 'index.html'), 'manifest.webmanifest', 'simge.svg'];
    const surum = l.join('|').split('').reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36);
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: `const AD='azfire-${surum}',L=${JSON.stringify(l)};
addEventListener('install',e=>e.waitUntil(caches.open(AD).then(c=>c.addAll(L)).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('azfire-')&&x!==AD).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
e.respondWith(r.mode==='navigate'?fetch(r).catch(()=>caches.match('./')):caches.match(r).then(x=>x||fetch(r)))});\n` });
  }
});

/* Simge ve uygulama bilgisi yalnız site sürümüne girer; tek dosyada simge gömülüdür */
const baslik = tek => ({ name: 'azfire-baslik', transformIndexHtml: () => tek ? [] : [{ tag: 'link', attrs: { rel: 'icon', type: 'image/svg+xml', href: './simge.svg' }, injectTo: 'head' }, { tag: 'link', attrs: { rel: 'manifest', href: './manifest.webmanifest' }, injectTo: 'head' }] });

export default defineConfig(({ mode }) => {
  const tek = mode === 'tek', dil = () => dilEklenti(fileURLToPath(new URL('.', import.meta.url)));
  return {
    base: './',
    publicDir: tek ? false : 'public',
    define: { __TEK__: JSON.stringify(tek) },
    plugins: [dil(), preact(), baslik(tek), ...(tek ? [viteSingleFile({ removeViteModuleLoader: true })] : [swYaz()])],
    worker: { format: 'iife', plugins: () => [dil()] },
    build: { outDir: tek ? '.tek' : 'site', emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 2000 }
  };
});
