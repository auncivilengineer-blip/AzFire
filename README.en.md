# AzFire

[Türkçe](README.md) · **English**

Enter the dimensions, reinforcement and internal forces of a reinforced concrete member. AzFire checks it clause by clause against the design code you choose, builds the rebar in 3D, and produces the bar schedule, a cutting plan, DXF drawings and a printable calculation report. It runs in the browser, with no account, server or installation.

| Design code | Seismic detailing |
|---|---|
| ACI 318-19 + ASCE 7-16 | Special, Intermediate, Ordinary |
| Eurocode 2 + Eurocode 8 (first generation, recommended values) | DCH, DCM, DCL |
| TBDY 2018 + TS 500 (Türkiye) | High and limited ductility |

The interface, report, Excel and DXF files come in English or Turkish. Language and design code are chosen separately.

[![AzFire intro video, 3 minutes](belgeler/en-intro.webp)](https://github.com/auncivilengineer-blip/AzFire/releases/latest/download/AzFire-intro-en.mp4)

[**Open in the browser**](https://auncivilengineer-blip.github.io/AzFire/?lang=en) · [Download the program (AzFire.html)](https://github.com/auncivilengineer-blip/AzFire/releases/latest/download/AzFire.html) · [Watch the 3-minute video](https://github.com/auncivilengineer-blip/AzFire/releases/latest/download/AzFire-intro-en.mp4) · [Report a calculation error](https://github.com/auncivilengineer-blip/AzFire/issues/new/choose)

> **AzFire does not analyze the building in 3D.** You bring the seismic and wind forces from your own analysis software; the program solves only continuous beams under gravity load. Checking and signing the results is the job of the engineer of record.

![Settings page with the three design codes](belgeler/en-code.webp)

## Try it

1. Open the [web page](https://auncivilengineer-blip.github.io/AzFire/?lang=en), or download [AzFire.html](https://github.com/auncivilengineer-blip/AzFire/releases/latest/download/AzFire.html) and double-click it. The file works offline.
2. Choose the design code and open the sample project.
3. Change the tie spacing of a column; the clauses that are no longer satisfied are listed at once.

Your project stays in the browser you use and is not sent anywhere. Use **File > Save to file** to keep a copy.

## What it does, and what it does not

| Does | Does not |
|---|---|
| Checks isolated footings, rafts, tie beams, columns, walls, flanged walls (L, U, T, I and box), beams, slabs, beam-column joints, stairs, balconies, corbels, ribbed slabs, retaining walls and pile foundations | Analyze the structure in 3D |
| Solves adjacent beams as a continuous beam: places the live load on the worst spans, draws the moment and shear envelopes and writes the result to the beams | Include seismic load, moment redistribution or support settlement in a beam line |
| Suggests the lightest reinforcement that passes the checks, for every member type except beam-column joints | Change the section size on its own; if the rebar is not enough, it lists the clauses that are not satisfied |
| Imports an internal force table from ETABS, SAP2000 or another program, from Excel or by copy and paste | Assess existing buildings or design strengthening |
| Combines dead, live, snow, wind and seismic loads with the factors of the code you selected | Cover high-rise, base-isolated, precast or prestressed buildings |
| Shows the clause number, the limit and the working on every line | Replace the geotechnical report; you enter the soil values |
| Calculates water pressure, overall stability and settlement for retaining walls | Calculate liquefaction, slopes without a wall, or the settlement of footings, rafts and piles |
| Calculates the equivalent lateral force and story drift; checks torsional and soft-story irregularity with ASCE 7 and TBDY | Check the other irregularities, or the regularity criteria of Eurocode 8 |
| Shows the rebar in 3D; produces quantities and the bending list | Calculate torsion in walls, or coupling beams with diagonal reinforcement |
| Calculates the deflection of beams, slabs, stairs, balconies and ribbed slabs with cracking, creep and shrinkage, and torsion reinforcement in beams | Calculate the deflection of rafts and tie beams |
| Calculates the crack width of beams, slabs, stairs, balconies, ribbed slabs and retaining walls (EN 1992-1-1 7.3.4, TS 500 13.3) | Calculate crack width in footings, rafts, pile caps, columns and walls; ACI does not limit the width, so with ACI it is only an estimate |
| Cuts stock bars with the least waste and keeps offcuts in stock | Use US customary units or inch bars; SI units and metric bars apply with ACI too |
| Writes DXF drawings, an Excel schedule and a printable report | Read DWG, DXF or PDF |

The **Design code** page in the program lists what is outside the scope for the code you selected. For Eurocode, national annex values are not included; for ACI, 18.12, 18.14 and 18.10.8 are among the sections not covered.

## Screens

| | |
|---|---|
| ![Column checks to ACI 318, three clauses not satisfied](belgeler/en-checks.webp) | ![3D rebar of an I-shaped wall](belgeler/en-wall.webp) |
| Tie spacing set to 20 cm in a special moment frame column | An I-shaped wall, solved as one section |
| ![Beam line with moment and shear envelopes](belgeler/en-beam-line.webp) | ![Suggest rebar window, current and suggested reinforcement of a beam](belgeler/en-suggest.webp) |
| Beam lines: moment and shear envelopes of two spans | Suggest rebar: the lightest reinforcement that passes, for a beam that did not |

## How far can you trust the results?

- **83 published worked examples** were recalculated with AzFire: 24 for ACI 318, 28 for Eurocode and 31 for TBDY and TS 500. 482 of 550 results match the source within 2%. The other 68 differ, and the reason is written on the line. The comparison is on the **Design code** page of the program and is recalculated every time you open it.
- **ACI and Eurocode** examples mostly cover section strength, shear, punching, confinement, torsion, deflection and seismic load. No published example was found for joints, rafts and coupling beams. These two options are newer than the Turkish one, so compare your first projects with your own software.
- **Load combinations** use the factors in the code text. Only one gravity combination (ACI, 1.2D + 1.6L) could be compared with a published example.
- **Stairs, balconies, corbels and ribbed slabs** were compared with published examples for all three codes. No published example was found that gives the reinforcement of a balcony with a railing load at the tip; only its moment and shear were compared.
- **Beam lines** were compared with six published examples across the three codes, and **crack width** with five.
- **Suggested reinforcement** does not come from a separate formula; every trial goes through the same checks. The result is the lightest found among the bar sizes and spacings that were tried.
- **Retaining walls and pile foundations** were compared with 18 published examples; seven of them cover water pressure, overall stability and settlement. None was found for a pile cap to ACI 318-19 or TS 500, for the reinforcement of a retaining wall to TBDY, or for a cantilever wall under seismic load to ASCE 7 or EN 1998-5.
- **T, I and box walls:** the axial-moment strength is compared with an independent fiber solution.
- **242 automated tests** run on every change.

None of this proves that the program is free of errors. It has not been reviewed by an independent body. Published worked examples for ACI or Eurocode joints, rafts and coupling beams are the most useful contribution you can make.

## Build from source

Node.js 22 or newer is required.

```sh
npm install
npm run dev     # development server
npm test        # calculation tests
npm run build   # site/ folder and AzFire.html
```

The source is written in Turkish. English text comes from the dictionaries in `dil/en`, and a test fails if a Turkish text has no English entry. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). Libraries used: [UCUNCU_TARAF.md](UCUNCU_TARAF.md).
