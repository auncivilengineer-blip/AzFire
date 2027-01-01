/* Seçilen yönetmeliğin denetim modülü. TBDY 2018 + TS 500 denetimleri tipler/ altında, ACI ve Eurocode denetimleri aci/ ve ec/ altında. */
import { kod } from './kural.js';
import * as aKolon from './aci/kolon.js';
import * as eKolon from './ec/kolon.js';

const MOD = { aci: { kolon: aKolon }, ec: { kolon: eKolon } };
export const denetle = (tip, trMod, g, ayar, u, ctx) => { const M = MOD[kod(ayar)]; return (M ? M[tip] : trMod).denetle(g, ayar, u, ctx); };
