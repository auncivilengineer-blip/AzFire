/* Seçilen yönetmeliğin denetim modülü. TBDY 2018 + TS 500 denetimleri tipler/ altında, ACI ve Eurocode denetimleri aci/ ve ec/ altında.
   Kısa konsol, balkon, merdiven ve dişli döşeme gibi türlerde üç yönetmeliğin denetimi tek dosyadadır (tipler/). */
import { kod } from './kural.js';
import * as aKolon from './aci/kolon.js';
import * as eKolon from './ec/kolon.js';
import * as aKiris from './aci/kiris.js';
import * as eKiris from './ec/kiris.js';
import * as aPerde from './aci/perde.js';
import * as ePerde from './ec/perde.js';
import * as aDoseme from './aci/doseme.js';
import * as aTemel from './aci/temel.js';
import * as aRadye from './aci/radye.js';
import * as aBag from './aci/bagkirisi.js';
import * as aDugum from './aci/dugum.js';
import * as eDoseme from './ec/doseme.js';
import * as eTemel from './ec/temel.js';
import * as eRadye from './ec/radye.js';
import * as eBag from './ec/bagkirisi.js';
import * as eDugum from './ec/dugum.js';

const MOD = {
  aci: { kolon: aKolon, kiris: aKiris, perde: aPerde, kperde: aPerde, doseme: aDoseme, temel: aTemel, radye: aRadye, bagkirisi: aBag, dugum: aDugum },
  ec: { kolon: eKolon, kiris: eKiris, perde: ePerde, kperde: ePerde, doseme: eDoseme, temel: eTemel, radye: eRadye, bagkirisi: eBag, dugum: eDugum }
};
export const denetle = (tip, trMod, g, ayar, u, ctx) => { const M = MOD[kod(ayar)]; return (M && M[tip] || trMod).denetle(g, ayar, u, ctx); };
