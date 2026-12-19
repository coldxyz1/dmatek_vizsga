# dmatek_vizsga

Diszkrét matematika (SZE, BSc) vizsgafelkészítő oldal: https://coldxyz1.github.io/dmatek_vizsga/

## Részek
- **Leckék** (29 db, 6 témában): a jegyzet gondolatmenete lépésenként felfedhető kidolgozott példákkal, „fakuló” (befejezendő) példákkal, azonnali visszakérdezéssel, interaktív lejátszókkal (Euklidesz, Dijkstra, Prim, Kruskal, Ford–Fulkerson, értéktábla) és beágyazott gyakorlással.
- **Edzőterem**: 25 feladattípus-generátor végtelen sok új feladattal (a mintavizsgák típusai), automatikus ellenőrzéssel, tippekkel és hivatalos formátumú megoldással; interaktív feladatok (Dijkstra-tippelés, élek kattintása Kruskal/Prim sorrendben, saját javító utak Ford–Fulkersonnal, Euklidesz-táblázat és értéktábla kitöltése); vegyes gyakorlás.
- **Kártyák**: Leitner-dobozok (1, 2, 4, 8, 16 nap), húzható (swipe) kártyák, vizsgafeladatok + fogalmak.
- **Vizsgaszimulátor**: teljes, 51 pontos dolgozat a mintavizsgák szerkezetében, új számokkal, időzítővel és automatikus pontozással.
- **Mintavizsga 1–2**, a 6 feladattípus leírása, **megoldók**, **puska** (nyomtatható), **fogalomtár**, **haladás** (ajánlás a leggyengébb témára), kereső (Ctrl+K vagy /), sötét téma.

## Ellenőrzés
- A generátorokat Node-ban teszteltük: 25 típus × 300 seed = 7500 feladat, a saját válaszát mind elfogadja, a hibásat elutasítja; a számjegyes, anagramma- és szétosztásos feladatokat nyers erővel (teljes leszámlálással) is ellenőriztük.
- Hivatalos megoldásokkal egyező eredmények: max. folyam 19 / 18 / 15 / 20 / 14, RSA d = 253, 40399997^27 mod 2020 = 213, Prüfer-fák, DNF-ek, következtetések.
- Eltérések jelölve az oldalon: 2. mintavizsga 5c 1. indoklása (B, H elhagyása csak 2 komponenst ad), gyakorló 42. (a megoldólap szerint nem helyes, értéktáblával helyes).

## Tervezési források
- Kidolgozott példák kezdőknek, váltakozva gyakorlással; fakuló példák (worked-example effect, van Gog & Kester; Schwonke et al. 2009).
- Algoritmus-vizualizáció: tippelj előbb, aztán nézd meg a lépést (VisuAlgo e-lecture; predict-then-reveal).
- Vegyes (interleaved) gyakorlás: Rohrer et al. (2014, 2019) – jobb késleltetett teszteredmények.
- Leitner-rendszer (Sebastian Leitner, 1972) a kártyákhoz.
- Animációk: View Transitions (Kevin Powell), text scramble (Justin Windle CodePen), spotlight kártyák (Hyperplexed), SVG vonalrajzolás stroke-dasharray-jel (Jake Archibald / CSS-Tricks), swipe kártyák pointer eventekkel (Christian Heilmann; Frontend Masters – pointer events).

Forrás: a SzE-learning Diszkrét matematika kurzus anyagai.
