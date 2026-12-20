# v4 előnézet – „a vizsgalap”

A Diszkrét matek vizsga oldal második designja, összehasonlításra: https://coldxyz1.github.io/dmatek_vizsga/uj/

- Világ: a valódi vizsgalap (LaTeX, Times + Computer Modern, „(8 pont)”). Nyomtatott lap = fekete, a te válaszaid = kék toll, javítás = piros.
- Egy kiemelőszín (kék tinta), egy hideg szürke család, sugarak 4/8 px, Lucide ikonok, STIX Two Text + rendszer-Helvetica.
- Kezdőlap: a 6 vizsgafeladat a pontszámokkal és a saját állapotoddal, mellette élő, ellenőrizhető gyakorlófeladat.
- Mozgás: tintás betöltőképernyő, lapváltás View Transitionnel (a feladat sorszáma átúszik a témaoldalra), a címsor „megíródik”, a h2 alá görgetésre kék tintavonal rajzolódik, a helyes válasznál pipa rajzolódik, kör alakú témaváltás, fényfolt a lapokon. Csökkentett mozgásnál minden kikapcsol.
- Az anti-ui-slop skill (UIZZE) szerint készült: design-szerződés, egy kiemelőszín, egységes sugárskála és ikonkészlet, valódi állapotok (betöltés, üres, hiba, siker), `count-finish.mjs` ellenőrzés.

Build: `./build.sh`, majd az előrenderelés (hős + első gyakorlófeladat) a fő repóban leírt szkriptekkel.
