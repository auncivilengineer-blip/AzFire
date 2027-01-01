/* Yönetmelik seçici: Ayarlar'da ve giriş sayfasında aynı üç seçenek */
import { EN, dilSec } from '../dil.js';
import { YONETMELIK, kod } from '../motor/kural.js';
import { kodSec } from './depo.js';
export const KodSec = ({ ayar, ince }) => <div class={'kds' + (ince ? ' ince' : '')} role="radiogroup" aria-label="Yönetmelik">{Object.entries(YONETMELIK).map(([k, y]) => <label key={k}><input type="radio" name={ince ? 'kod1' : 'kod'} checked={kod(ayar) === k} onChange={() => kodSec(k)} /><span><b>{ince ? y.ince : y.ad}</b><small>{y.ulke}</small></span></label>)}</div>;
/* Öteki dile geçiş; düğmenin yazısı geçilecek dildedir */
export const DilSec = () => <button class="yalin dilsec" lang={EN ? 'tr' : 'en'} title={EN ? 'Türkçe sürüm' : 'English version'} onClick={() => dilSec(EN ? 'tr' : 'en')}>{EN ? <>Türkçe</> : <>English</>}</button>;
