/* Eleman türü simgeleri: betonun kenarı ince, donatı kalın */
const S = {
  temel: ['M3 30h42v10H3zM18 30V8h12v22', 'M6 37v-4M6 37h36M42 37v-4M21 12v21M27 12v21'], radye: ['M2 28h44v11H2zM9 28V14h6v14M33 28V14h6v14', 'M5 35.5h38M5 31.5h38'], bagkirisi: ['M12 20h24v11H12zM2 14h10v24H2zM36 14h10v24H36z', 'M6 23h36M6 28h36'],
  kolon: ['M15 3h18v42H15z', 'M19 5v38M29 5v38M19 10h10M19 15h10M19 21h10M19 28h10M19 34h10M19 39h10'], perde: ['M4 5h40v38H4z', 'M8 7v34M12 7v34M36 7v34M40 7v34M8 14h32M8 24h32M8 34h32'], kiris: ['M7 16h34v15H7zM2 8h5v32H2zM41 8h5v32h-5z', 'M4 20h40M4 27h40M12 20v7M17 20v7M24 20v7M31 20v7M36 20v7'],
  kperde: ['M6 42h36V8h-8v26H14V8H6z', 'M9 11v28h30V11M11 11v25.5M37 11v25.5M9 17h5M9 24h5M34 17h5M34 24h5M18 34v8M24 34v8M30 34v8'],
  doseme: ['M12 12h32L36 36H4z', 'M9.5 20h32M7 28h32M20 12l-8 24M28 12l-8 24M36 12l-8 24'], dugum: ['M17 3h14v14h14v14H31v14H17V31H3V17h14z', 'M21 5v38M27 5v38M5 21h38M5 27h38']
};
export const TipSimge = ({ t, b = 48 }) => <svg width={b} height={b} viewBox="0 0 48 48" fill="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d={S[t][0]} fill="var(--beton2)" stroke="var(--cizgi2)" stroke-width="1.2" /><path d={S[t][1]} stroke="var(--mavi)" stroke-width="1.8" /></svg>;
