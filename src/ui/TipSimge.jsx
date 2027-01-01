/* Eleman türü simgeleri: betonun kenarı ince, donatı kalın */
const S = {
  temel: ['M3 30h42v10H3zM18 30V8h12v22', 'M6 37v-4M6 37h36M42 37v-4M21 12v21M27 12v21'], radye: ['M2 28h44v11H2zM9 28V14h6v14M33 28V14h6v14', 'M5 35.5h38M5 31.5h38'], bagkirisi: ['M12 20h24v11H12zM2 14h10v24H2zM36 14h10v24H36z', 'M6 23h36M6 28h36'],
  kolon: ['M15 3h18v42H15z', 'M19 5v38M29 5v38M19 10h10M19 15h10M19 21h10M19 28h10M19 34h10M19 39h10'], perde: ['M4 5h40v38H4z', 'M8 7v34M12 7v34M36 7v34M40 7v34M8 14h32M8 24h32M8 34h32'], kiris: ['M7 16h34v15H7zM2 8h5v32H2zM41 8h5v32h-5z', 'M4 20h40M4 27h40M12 20v7M17 20v7M24 20v7M31 20v7M36 20v7'],
  kperde: ['M6 42h36V8h-8v26H14V8H6z', 'M9 11v28h30V11M11 11v25.5M37 11v25.5M9 17h5M9 24h5M34 17h5M34 24h5M18 34v8M24 34v8M30 34v8'],
  kkonsol: ['M6 2h16v44H6zM22 13h21v9L22 34z', 'M10 4v40M18 4v40M10 25V17h29v4M10 21.5h27M10 26h21M10 30.5h13'], balkon: ['M2 3h11v42H2zM13 17h33v10H13z', 'M5 26v-6h38v4M19 20v4M26 20v4M33 20v4M40 20v4'],
  kazikli: ['M4 16h40v12H4zM18 16V3h12v13M8 28h9v17H8zM31 28h9v17h-9z', 'M7 20v5h34v-5M10.500 22v21M14.500 22v21M33.500 22v21M37.500 22v21M10.500 32l4 2M10.500 37l4 2M33.500 32l4 2M33.500 37l4 2M22 5v18M26 5v18'],
  istinat: ['M3 36h42v9H3zM15 36V4h6l4 32z', 'M6 42h36M6 39.5h36M22 7l2.500 34h-8M18 7v34'],
  merdiven: ['M2 45V36h8v-6h7v-6h7v-6h7v-6h15v8H34L13 45z', 'M5 41.5h7L33.500 16.500H45M14 37l-3-3M20.500 30l-3-3M27 23.500l-3-3'], asmolen: ['M2 10h44v8h-7v19h-9V18H18v19H9V18H2z', 'M4 14h40M13.500 14v19M34.500 14v19M12 33h3M33 33h3'],
  doseme: ['M12 12h32L36 36H4z', 'M9.5 20h32M7 28h32M20 12l-8 24M28 12l-8 24M36 12l-8 24'], dugum: ['M17 3h14v14h14v14H31v14H17V31H3V17h14z', 'M21 5v38M27 5v38M5 21h38M5 27h38']
};
export const TipSimge = ({ t, b = 48 }) => <svg width={b} height={b} viewBox="0 0 48 48" fill="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d={S[t][0]} fill="var(--beton2)" stroke="var(--cizgi2)" stroke-width="1.2" /><path d={S[t][1]} stroke="var(--mavi)" stroke-width="1.8" /></svg>;
