/* Hazır eleman adlarının öneki dile göre değişir: S101 İngilizcede C101 olur.
   Kullanıcının yazdığı adlara dokunulmaz; yalnız yeni eleman, örnek proje ve örnek bina adları buradan geçer. */
import { EN } from '../dil.js';
const ON = { S: 'C', K: 'B', P: 'W', PK: 'CW', D: 'S', T: 'F', BK: 'TB', R: 'M', B: 'J', KK: 'CB', BL: 'BC', M: 'ST', AD: 'RS', IP: 'RW', KT: 'PC' };
export const onEk = s => EN && ON[s] || s;
export const adCevir = s => EN ? s.replace(/(^|–)(PK|BK|KK|BL|AD|IP|KT|[SKPDTRBM])(?=\d)/g, (_, a, b) => a + ON[b]) : s;
/* Boş bırakılan kutunun yer tutucusu; 'yok' aynı zamanda seçenek kimliği olduğu için sözlükte değil, burada */
const YER = { otomatik: 'automatic', yok: 'none' };
export const yerAd = s => EN && YER[s] || s;
