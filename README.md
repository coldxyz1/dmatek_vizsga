# dmatek_vizsga

Diszkrét matematika (SZE, BSc) vizsgafelkészítő oldal: https://coldxyz1.github.io/dmatek_vizsga/

## Részek
- **Leckék** (29 db, 6 témában): a jegyzet gondolatmenete lépésenként felfedhető kidolgozott példákkal, „fakuló” (befejezendő) példákkal, azonnali visszakérdezéssel, interaktív lejátszókkal (Euklidesz, Dijkstra, Prim, Kruskal, Ford–Fulkerson, értéktábla) és beágyazott gyakorlással.
- **Edzőterem**: 25 feladattípus-generátor végtelen sok új feladattal (a mintavizsgák típusai), automatikus ellenőrzéssel, tippekkel és hivatalos formátumú megoldással; interaktív feladatok (Dijkstra-tippelés, élek kattintása Kruskal/Prim sorrendben, saját javító utak Ford–Fulkersonnal, Euklidesz-táblázat és értéktábla kitöltése); vegyes gyakorlás.
- **Kártyák**: Leitner-dobozok (1, 2, 4, 8, 16 nap), húzható (swipe) kártyák, vizsgafeladatok + fogalmak.
- **Vizsgaszimulátor**: teljes, 51 pontos dolgozat a mintavizsgák szerkezetében, új számokkal, időzítővel és automatikus pontozással.
- **Mintavizsga 1–2**, a 6 feladattípus leírása, **megoldók**, **puska** (nyomtatható), **fogalomtár**, **haladás** (ajánlás a leggyengébb témára), kereső (Ctrl+K vagy /), sötét téma.

## Design (v3) – „kiemelő-füzet, maximumon”
- Minden vizsgatémának saját kiemelőszíne van (sárga, rózsaszín, kék, zöld, narancs, lila); ez fut végig a navigáción, az indexkártyákon, a leckéken, feladatokon és kártyákon.
- Sötét téma = **UV-mód**: a kiemelők világítanak, mint feketefényben.
- Kezdőlap: kinetikus címsor kiemelő-húzással, kattintható Dijkstra-gráf (bármelyik pontból újraindul), képletszalag, bento-rács (folytatás körgyűrűvel, edzőterem-ízelítő, kártyák, szimulátor), indexkártyák haladássávval, cetlik.
- A téma sorszáma View Transitionnel átúszik a témaoldalra; a h2-k alá görgetésre húzódik a kiemelő; a leckéknél olvasási sáv – mindkettő CSS scroll-driven animáció (nem a fő szálon fut).
- Neobrutál gombok (vastag körvonal, kemény árnyék, lenyomás), kiemelőhegy-kurzor.

## Teljesítmény
Lighthouse (mobil, 5 futás mediánja, ugyanazon a gzip-es szerveren, váltakozva futtatva):

| | pontszám | FCP | LCP | TBT | CLS | Speed Index | méret |
|---|---|---|---|---|---|---|---|
| v2 | 99 | 1549 ms | 1663 ms | 1 ms | 0.015 | 2005 ms | 240 KB |
| v3 | 100 | 1423 ms | 1439 ms | 2 ms | 0.005 | 1851 ms | 236 KB |

Mért (throttling nélküli) LCP: v2-ben a JS-renderelés után jött, v3-ban egybeesik az első festéssel.

Hogyan:
- a kezdőlap hős-szövege előre ki van renderelve az `index.html`-ben, így az LCP nem vár a JS-re (a JS az első betöltéskor csak mellé rakja a többit, nem cseréli le);
- a JS két minifikált csomag (`build.sh` → `core.min.js` + `app.min.js`, 2 kérés 8 helyett, két rövid fő szálas feladat), a CSS minifikált;
- csak transform/opacity animációk; a címsor szavanként animál (betűnként kétszer annyi stílusszámítás volt), és csak a betöltőképernyő után indul;
- a kockás háttér fix pszeudo-elemen (`background-attachment:fixed` helyett, ami minden görgetésnél újrafest);
- a kurzor rAF-ciklusa nyugalomban leáll; a hős-animáció csak látható, aktív lapon fut (IntersectionObserver + `document.hidden`);
- `content-visibility:auto` a hajtás alatti részeken és a hosszú listákon.

Kipróbált, de elvetett: saját tárhelyű, szűkített betűk (kevesebb bájt, de rosszabb FCP), `defer` szkriptek (FCP jobb, TBT rosszabb).

Forrásfájlok szerkesztése után: `./build.sh`.

## Ellenőrzés
- A generátorokat Node-ban teszteltük: 25 típus × 300 seed = 7500 feladat, a saját válaszát mind elfogadja, a hibásat elutasítja; a számjegyes, anagramma- és szétosztásos feladatokat nyers erővel (teljes leszámlálással) is ellenőriztük.
- Hivatalos megoldásokkal egyező eredmények: max. folyam 19 / 18 / 15 / 20 / 14, RSA d = 253, 40399997^27 mod 2020 = 213, Prüfer-fák, DNF-ek, következtetések.
- Eltérések jelölve az oldalon: 2. mintavizsga 5c 1. indoklása (B, H elhagyása csak 2 komponenst ad), gyakorló 42. (a megoldólap szerint nem helyes, értéktáblával helyes).

## Tervezési források
- Kidolgozott példák kezdőknek, váltakozva gyakorlással; fakuló példák (worked-example effect, van Gog & Kester; Schwonke et al. 2009).
- Algoritmus-vizualizáció: tippelj előbb, aztán nézd meg a lépést (VisuAlgo e-lecture; predict-then-reveal).
- Vegyes (interleaved) gyakorlás: Rohrer et al. (2014, 2019) – jobb késleltetett teszteredmények.
- Leitner-rendszer (Sebastian Leitner, 1972) a kártyákhoz.
- Design v3: 2026-os trendek (neobrutalizmus, kinetikus tipográfia, bento-rács); CSS scroll-driven animációk (developer.chrome.com – Scroll-driven animations, Bramus videósorozat; Kevin Powell – CSS-only scroll animations); `view-transition-name` morf (MDN, Chrome for Developers); `content-visibility` (web.dev); fix háttér görgetési költsége (web.dev – rendering performance).
- Animációk: View Transitions (Kevin Powell), text scramble (Justin Windle CodePen), spotlight kártyák (Hyperplexed), SVG vonalrajzolás stroke-dasharray-jel (Jake Archibald / CSS-Tricks), swipe kártyák pointer eventekkel (Christian Heilmann; Frontend Masters – pointer events).

Forrás: a SzE-learning Diszkrét matematika kurzus anyagai.
