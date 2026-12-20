# dmatek_vizsga

Diszkrét matematika (SZE, BSc) vizsgafelkészítő oldal: https://coldxyz1.github.io/dmatek_vizsga/

## Részek
- **Leckék** (29 db, 6 témában): a jegyzet gondolatmenete lépésenként felfedhető kidolgozott példákkal, „fakuló” (befejezendő) példákkal, azonnali visszakérdezéssel, interaktív lejátszókkal (Euklidesz, Dijkstra, Prim, Kruskal, Ford–Fulkerson, értéktábla) és beágyazott gyakorlással.
- **Edzőterem**: 25 feladattípus-generátor végtelen sok új feladattal (a mintavizsgák típusai), automatikus ellenőrzéssel, tippekkel és hivatalos formátumú megoldással; interaktív feladatok (Dijkstra-tippelés, élek kattintása Kruskal/Prim sorrendben, saját javító utak Ford–Fulkersonnal, Euklidesz-táblázat és értéktábla kitöltése); vegyes gyakorlás.
- **Kártyák**: Leitner-dobozok (1, 2, 4, 8, 16 nap), húzható (swipe) kártyák, vizsgafeladatok + fogalmak.
- **Vizsgaszimulátor**: teljes, 51 pontos dolgozat a mintavizsgák szerkezetében, új számokkal, időzítővel és automatikus pontozással.
- **Mintavizsga 1–2**, a 6 feladattípus leírása, **megoldók**, **puska** (nyomtatható), **fogalomtár**, **haladás** (ajánlás a leggyengébb témára), kereső (Ctrl+K vagy /), sötét téma.

## Design (v4) – „a vizsgalap”
- A valódi vizsgalap világa (LaTeX, Times + Computer Modern, „(8 pont)” minden feladat után): nyomtatott lap = fekete, a te válaszaid = kék toll, javítás = piros.
- Az [anti-ui-slop](https://github.com/uizze/uizze/tree/main/skills/anti-ui-slop) skill szerint: design-szerződés, egy kiemelőszín (kék tinta), egy hideg szürke család, sugarak 4 px (vezérlők) / 8 px (felületek), Lucide ikonok, STIX Two Text + rendszer-Helvetica, valódi állapotok (betöltés, üres, hiba, siker), `count-finish.mjs` ellenőrzés.
- Kezdőlap: a 6 vizsgafeladat a pontszámokkal és a saját állapotoddal, mellette élő, azonnal ellenőrizhető gyakorlófeladat és a folytatás.
- Mozgás: tintás betöltőképernyő, lapváltás View Transitionnel (a feladat sorszáma átúszik a témaoldalra), a címsor „megíródik”, a h2 alá görgetésre kék tintavonal rajzolódik, helyes válasznál pipa rajzolódik, hibánál a mező megremeg, kör alakú témaváltás, fényfolt a lapokon, feltöltődő sávok, felpörgő számlálók. Csökkentett mozgásnál minden kikapcsol.

## Teljesítmény
Lighthouse (mobil, 5 futás mediánja, ugyanazon a gzip-es szerveren, váltakozva futtatva):

| | pontszám | FCP | LCP | TBT | CLS | méret |
|---|---|---|---|---|---|---|
| v2 | 99 | 1549 ms | 1663 ms | 1 ms | 0.015 | 240 KB |
| v3 | 100 | 1454 ms | 1492 ms | 14 ms | 0.005 | 236 KB |
| v4 | 100 | 1413 ms | 1561 ms* | 6 ms | 0.006 | 174 KB |

\* Az LCP futásonként 1465–1748 ms (két mérési sorozat mediánja 1488 és 1561 ms) – a v3-mal azonos sávban.

Hogyan:
- a kezdőlap felső része és az első gyakorlófeladat (rögzített seed) előre ki van renderelve az `index.html`-ben, így az LCP nem vár a JS-re;
- méretre hangolt tartalék betűk (`size-adjust`, fonttools-szal mérve), így a betűcsere nem tördeli át a lapot (CLS);
- egyetlen webes betűcsalád (STIX Two Text), a kezelőfelület rendszerbetűvel – 62 KB-tal kisebb lap;
- a JS két minifikált csomag (`build.sh` → `core.min.js` + `app.min.js`), a CSS minifikált;
- csak transform/opacity/clip-path/stroke animációk; `content-visibility:auto` a hosszú listákon.

Forrásfájlok szerkesztése után: `./build.sh`, majd az előrenderelés frissítése: `node prerender.js "$PWD"` (hős) és `python3 prerender_prob.py "$PWD" http://localhost:8000/` (első feladat, helyi szerverrel).

## Ellenőrzés
- Automatikus bejárás Chromiumban és WebKitben (Safari-motor), asztali, mobil és sötét nézetben: mind a 89 útvonal (29 lecke, 25 edzés, megoldók, mintavizsgák, kártyák, szimulátor) konzolhiba, kilógó elem, hibás szöveg (undefined/NaN), halott link és címke nélküli vezérlő nélkül; véletlenszerű kattintás/gépelés stresszteszt (~2000 művelet motoronként); mind a 32 lecke-kérdés elfogadja a helyes választ.
- Magyar ragok és névelők számok és pontbetűk után automatikusan egyeztetve (pl. „20-nál”, „az 5-ös”, „A-ból”), szövegszkennerrel ellenőrizve.
- A generátorokat Node-ban teszteltük: 25 típus × 300 seed = 7500 feladat, a saját válaszát mind elfogadja, a hibásat elutasítja; a számjegyes, anagramma- és szétosztásos feladatokat nyers erővel (teljes leszámlálással) is ellenőriztük.
- Hivatalos megoldásokkal egyező eredmények: max. folyam 19 / 18 / 15 / 20 / 14, RSA d = 253, 40399997^27 mod 2020 = 213, Prüfer-fák, DNF-ek, következtetések.
- Eltérések jelölve az oldalon: 2. mintavizsga 5c 1. indoklása (B, H elhagyása csak 2 komponenst ad), gyakorló 42. (a megoldólap szerint nem helyes, értéktáblával helyes).

## Tervezési források
- Kidolgozott példák kezdőknek, váltakozva gyakorlással; fakuló példák (worked-example effect, van Gog & Kester; Schwonke et al. 2009).
- Algoritmus-vizualizáció: tippelj előbb, aztán nézd meg a lépést (VisuAlgo e-lecture; predict-then-reveal).
- Vegyes (interleaved) gyakorlás: Rohrer et al. (2014, 2019) – jobb késleltetett teszteredmények.
- Leitner-rendszer (Sebastian Leitner, 1972) a kártyákhoz.
- Design v4: UIZZE anti-ui-slop skill (design-szerződés, finish gate); CSS scroll-driven animációk (developer.chrome.com – Scroll-driven animations, Bramus videósorozat; Kevin Powell – CSS-only scroll animations); `view-transition-name` morf (MDN, Chrome for Developers); `content-visibility` (web.dev); fix háttér görgetési költsége (web.dev – rendering performance).
- Animációk: View Transitions és témaváltás (Kevin Powell – View transitions crash course, Easy theme transitions), spotlight (Hyperplexed), SVG vonalrajzolás stroke-dashoffset-tel (Jake Archibald – Animated line drawing in SVG; CSS-Tricks), swipe kártyák pointer eventekkel (Christian Heilmann; Frontend Masters – pointer events).

Forrás: a SzE-learning Diszkrét matematika kurzus anyagai.
